import { useState, useRef, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Send,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  XCircle,
  BellOff,
  Link as LinkIcon,
  Smile,
  Trash2,
  Sparkles,
} from 'lucide-react';
import ReactQuill from 'react-quill-new';
import DOMPurify from 'dompurify';
import 'react-quill-new/dist/quill.snow.css';
import { sendAdminBroadcast, getAdminBroadcastStatus, type BroadcastJob } from '../api/adminApi';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';

const broadcastSchema = z.object({
  messageText: z.string().min(5, "Xabar juda qisqa, kamida 5 ta belgi bo'lishi kerak."),
  buttonText: z.string().max(64).optional(),
  buttonUrl: z.string().max(512).optional(),
  disableNotification: z.boolean().optional(),
});

type BroadcastFormData = z.infer<typeof broadcastSchema>;

interface AdminBroadcastProps {
  secret: string;
}

/**
 * Converts Quill-generated HTML into clean, Telegram-compatible HTML.
 *
 * Fixes:
 * - Replaces non-breaking spaces (\u00A0 and &nbsp;) with standard spaces so
 *   Telegram clients do not split or clip words awkwardly across lines.
 * - Separates paragraphs cleanly with \n\n without excessive runaway spacing.
 * - Formats lists cleanly (unordered as •, ordered as 1., 2.).
 * - Supports blockquotes: <blockquote>...</blockquote>.
 * - Trims inside formatting tags: <b> text </b> ->  <b>text</b>  so formatting does not break words.
 * - Safely escapes HTML entities (&, <, >) in plain text nodes.
 * - Caps multiple consecutive blank lines at 2.
 */
export function convertQuillHtmlToTelegramHtml(html: string): string {
  if (!html || html === '<p><br></p>' || html === '<p></p>') return '';

  // 1. Immediately replace all non-breaking spaces
  const cleanInput = html
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00A0/g, ' ');

  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanInput, 'text/html');

  function cleanText(str: string): string {
    return str
      .replace(/\u00A0/g, ' ')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function wrapTag(tag: string, content: string): string {
    if (!content || !content.trim()) return content;
    const leadingMatch = content.match(/^(\s+)/);
    const trailingMatch = content.match(/(\s+)$/);
    const leading = leadingMatch ? leadingMatch[1] : '';
    const trailing = trailingMatch ? trailingMatch[1] : '';
    const trimmed = content.trim();
    return `${leading}<${tag}>${trimmed}</${tag}>${trailing}`;
  }

  function processNode(node: Node, listIndex?: number): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return cleanText(node.textContent || '');
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const elem = node as HTMLElement;
    const tagName = elem.tagName.toLowerCase();

    // Check for empty paragraphs with just <br>
    if (tagName === 'p') {
      const isOnlyBr =
        elem.childNodes.length === 0 ||
        (elem.childNodes.length === 1 && (elem.childNodes[0] as HTMLElement).tagName?.toLowerCase() === 'br');
      if (isOnlyBr) {
        return '\n';
      }
    }

    let innerContent = '';
    const childNodes = Array.from(elem.childNodes);

    if (tagName === 'ol') {
      let counter = 1;
      for (const child of childNodes) {
        if (child.nodeType === Node.ELEMENT_NODE && (child as HTMLElement).tagName.toLowerCase() === 'li') {
          innerContent += processNode(child, counter++);
        } else {
          innerContent += processNode(child);
        }
      }
    } else {
      for (const child of childNodes) {
        innerContent += processNode(child);
      }
    }

    switch (tagName) {
      case 'strong':
      case 'b':
        return wrapTag('b', innerContent);
      case 'em':
      case 'i':
        return wrapTag('i', innerContent);
      case 'u':
      case 'ins':
        return wrapTag('u', innerContent);
      case 's':
      case 'strike':
      case 'del':
        return wrapTag('s', innerContent);
      case 'code':
        return wrapTag('code', innerContent);
      case 'pre':
        return `<pre>${innerContent.trim()}</pre>\n\n`;
      case 'blockquote':
        return `<blockquote>${innerContent.trim()}</blockquote>\n\n`;
      case 'a': {
        const rawHref = elem.getAttribute('href') || '';
        const href = rawHref.trim().replace(/&/g, '&amp;');
        if (!href || !innerContent.trim()) return innerContent;
        return `<a href="${href}">${innerContent.trim()}</a>`;
      }
      case 'p':
        return innerContent.trim() ? `${innerContent.trim()}\n\n` : '\n';
      case 'br':
        return '\n';
      case 'li': {
        const prefix = listIndex !== undefined ? `${listIndex}. ` : '• ';
        return `${prefix}${innerContent.trim()}\n`;
      }
      case 'ul':
      case 'ol':
        return `${innerContent.trimEnd()}\n\n`;
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        return innerContent.trim() ? `<b>${innerContent.trim()}</b>\n\n` : '';
      case 'div':
        return innerContent ? `${innerContent}\n` : '';
      default:
        return innerContent;
    }
  }

  let result = '';
  for (let i = 0; i < doc.body.childNodes.length; i++) {
    result += processNode(doc.body.childNodes[i]);
  }

  return result
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const QUICK_EMOJIS = ['📢', '🔔', '🚀', '🎁', '✨', '👉', '⚡', '🎉', '💡', '⚠️', '💬', '🌐', '🤝', '🔥'];

export default function AdminBroadcast({ secret }: AdminBroadcastProps) {
  const [loading, setLoading] = useState(false);
  const [textValue, setTextValue] = useState('');
  const [customBtnText, setCustomBtnText] = useState('Open App');
  const [customBtnUrl, setCustomBtnUrl] = useState('');
  const [silentMode, setSilentMode] = useState(false);

  /** The running or last-finished job. Drives the progress dialog. */
  const [job, setJob] = useState<BroadcastJob | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const quillRef = useRef<any>(null);

  const {
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BroadcastFormData>({
    resolver: zodResolver(broadcastSchema),
    defaultValues: {
      messageText: '',
      buttonText: 'Open App',
      buttonUrl: '',
      disableNotification: false,
    },
  });

  const modules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      ['blockquote', 'code', 'code-block'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      ['link'],
      ['clean'],
    ],
  };

  const formats = [
    'bold',
    'italic',
    'underline',
    'strike',
    'blockquote',
    'code',
    'code-block',
    'list',
    'bullet',
    'link',
  ];

  const insertEmoji = (emoji: string) => {
    if (quillRef.current) {
      const quill = quillRef.current.getEditor();
      const range = quill.getSelection(true) || { index: quill.getLength() };
      quill.insertText(range.index, emoji);
      quill.setSelection(range.index + emoji.length);

      const htmlContent = quill.root.innerHTML;
      setValue('messageText', htmlContent);
      setTextValue(htmlContent);
    }
  };

  const handleClear = () => {
    if (quillRef.current) {
      const quill = quillRef.current.getEditor();
      quill.setText('');
    }
    setValue('messageText', '');
    setTextValue('');
  };

  const telegramHtml = convertQuillHtmlToTelegramHtml(textValue);
  const charCount = telegramHtml.length;
  const isOverLimit = charCount > 4096;

  /**
   * Builds the preview markup for dangerouslySetInnerHTML.
   */
  function renderPreviewText(html: string) {
    const placeholder =
      '<span class="text-muted-foreground italic">Matn kiriting (Real-time Preview)...</span>';

    if (!html || html === '<p><br></p>' || html === '<p></p>') {
      return placeholder;
    }
    const converted = convertQuillHtmlToTelegramHtml(html);
    if (!converted) {
      return placeholder;
    }

    return DOMPurify.sanitize(converted.replace(/\n/g, '<br/>'), {
      ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 's', 'a', 'code', 'pre', 'br', 'span', 'blockquote'],
      ALLOWED_ATTR: ['href', 'class'],
      ALLOWED_URI_REGEXP: /^(https?|tg):\/\//i,
    });
  }

  const isRunning = job?.state === 'running';

  /**
   * Picks up a broadcast that is already in flight.
   */
  useEffect(() => {
    let cancelled = false;
    getAdminBroadcastStatus(secret)
      .then(({ job: existing }) => {
        if (cancelled || !existing) return;
        setJob(existing);
        if (existing.state === 'running') setResultOpen(true);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [secret]);

  /**
   * Polls while running.
   */
  useEffect(() => {
    if (!isRunning) return;

    let cancelled = false;
    const id = window.setInterval(async () => {
      try {
        const { job: latest } = await getAdminBroadcastStatus(secret);
        if (cancelled || !latest) return;
        setJob(latest);
        if (latest.state !== 'running') {
          window.clearInterval(id);
        }
      } catch {
        // dropped poll retry
      }
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isRunning, secret]);

  const dismissResult = useCallback(() => {
    if (job?.state === 'running') return;
    setResultOpen(false);
  }, [job?.state]);

  async function handleFinish(data: BroadcastFormData) {
    const formattedHtml = convertQuillHtmlToTelegramHtml(data.messageText);

    if (!formattedHtml || !formattedHtml.trim()) {
      return;
    }

    if (formattedHtml.length > 4096) {
      setStartError("Xabar uzunligi Telegram chegarasidan (4096 belgi) oshib ketgan. Iltimos, matnni qisqartiring.");
      return;
    }

    setLoading(true);
    setStartError(null);
    try {
      const res = await sendAdminBroadcast(secret, {
        message: formattedHtml,
        parseMode: 'HTML',
        buttonText: customBtnText.trim() || 'Open App',
        buttonUrl: customBtnUrl.trim() || undefined,
        disableNotification: silentMode,
      });
      setJob(res.job);
      setResultOpen(true);
      reset();
      handleClear();
    } catch (err: any) {
      const status = err?.response?.status;
      setStartError(
        status === 409
          ? "Hozir boshqa e'lon tarqatilmoqda. U tugagach qayta urinib ko'ring."
          : err?.response?.data?.error ||
              "E'lonni boshlab bo'lmadi. Internet aloqasini tekshirib, qayta urinib ko'ring."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor Form */}
        <Card className="lg:col-span-7 bg-card border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                <CardTitle>Telegram orqali xabar tarqatish</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  className="text-xs text-muted-foreground hover:text-destructive h-7 px-2"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Tozalash
                </Button>
              </div>
            </div>
            <CardDescription>
              Ushbu yozilgan xabar bazadagi barcha foydalanuvchilarning Telegram botiga shaxsiy xabar sifatida yuboriladi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Muhim: Tarqatma xabar barcha faol foydalanuvchilarga darhol yetib boradi.</span>
            </div>

            <form onSubmit={handleSubmit(handleFinish)} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">
                    E'lon matni
                  </label>
                  <span
                    className={`text-xs font-mono font-medium ${
                      isOverLimit
                        ? 'text-destructive font-bold'
                        : charCount > 3500
                        ? 'text-amber-400'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {charCount} / 4096 belgi
                  </span>
                </div>

                {/* Quick Emoji Bar */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1.5 pt-0.5">
                  <span className="text-[11px] text-muted-foreground mr-1 flex items-center shrink-0">
                    <Smile className="h-3.5 w-3.5 mr-1 inline" /> Emojilar:
                  </span>
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => insertEmoji(emoji)}
                      className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-muted text-sm transition-transform active:scale-90 shrink-0"
                      title={emoji}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                <div className="rounded-lg border border-border bg-secondary overflow-hidden focus-within:ring-1 focus-within:ring-primary">
                  <ReactQuill
                    ref={quillRef}
                    modules={modules}
                    formats={formats}
                    placeholder="E'lon xabarini bu yerga yozing..."
                    theme="snow"
                    readOnly={loading}
                    onChange={(content) => {
                      setValue('messageText', content);
                      setTextValue(content);
                    }}
                  />
                </div>
                {errors.messageText && (
                  <p className="text-xs text-destructive" role="alert">
                    {errors.messageText.message}
                  </p>
                )}
              </div>

              {/* Action Button & Notification Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border border-border bg-secondary">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> Tugma matni:
                  </label>
                  <input
                    type="text"
                    value={customBtnText}
                    onChange={(e) => setCustomBtnText(e.target.value)}
                    placeholder="Open App"
                    maxLength={64}
                    className="w-full h-8 px-2.5 rounded-md border border-border bg-secondary text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    <LinkIcon className="h-3.5 w-3.5 text-primary" /> Maxsus havola (ixtiyoriy):
                  </label>
                  <input
                    type="url"
                    value={customBtnUrl}
                    onChange={(e) => setCustomBtnUrl(e.target.value)}
                    placeholder="Standart: Mini App URL"
                    className="w-full h-8 px-2.5 rounded-md border border-border bg-secondary text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="sm:col-span-2 pt-1">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={silentMode}
                      onChange={(e) => setSilentMode(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <BellOff className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Ovozsiz yuborish (Silent notification - foydalanuvchilarning telefoni ovoz chiqarmaydi)</span>
                  </label>
                </div>
              </div>

              {startError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{startError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse items-stretch gap-3 pt-2 sm:flex-row sm:items-center sm:justify-end">
                {isRunning && (
                  <button
                    type="button"
                    onClick={() => setResultOpen(true)}
                    className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    Joriy tarqatishni ko'rish
                  </button>
                )}
                <Button
                  type="submit"
                  disabled={loading || isRunning || isOverLimit}
                  size="lg"
                  className="font-semibold shadow-lg"
                >
                  {loading || isRunning ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" aria-hidden="true" />
                  )}
                  {isRunning ? 'Tarqatilmoqda…' : 'Barchaga yuborish'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Live Preview */}
        <Card className="lg:col-span-5 bg-card border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-emerald-400" />
                <CardTitle>Live Telegram Preview</CardTitle>
              </div>
              <span className="text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                Telegram ko'rinishi
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {/* Telegram dark mode wrapper */}
            <div className="rounded-2xl border border-[#1b2b3a] bg-[#0e1621] p-4 min-h-[340px] flex flex-col justify-start">
              <div className="rounded-2xl bg-[#182533] p-3.5 text-[13.5px] text-[#f5f5f5] space-y-3 max-w-[95%] sm:max-w-[85%] shadow-md border border-[#233345] break-words">
                {/* Formatted body */}
                <div
                  className="leading-relaxed tg-preview-content"
                  dangerouslySetInnerHTML={{
                    __html: renderPreviewText(textValue),
                  }}
                />

                {/* Inline button */}
                <div className="rounded-xl bg-[#2b5278] hover:bg-[#346291] transition-colors py-2 text-center text-xs font-semibold text-white cursor-pointer select-none shadow-sm flex items-center justify-center gap-1.5">
                  <span>{customBtnText.trim() || 'Open App'}</span>
                </div>

                {/* Telegram timestamp & double check */}
                <div className="text-[10px] text-right text-[#6c7883] font-mono flex items-center justify-end gap-1">
                  <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="text-[#4ba3e3]">✓✓</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Broadcast progress / result */}
      <Dialog open={resultOpen} onOpenChange={(v) => (v ? setResultOpen(true) : dismissResult())}>
        <DialogHeader>
          {job?.state === 'running' && (
            <div className="flex items-center gap-2 text-primary">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              <DialogTitle>E'lon tarqatilmoqda…</DialogTitle>
            </div>
          )}
          {job?.state === 'completed' && (
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              <DialogTitle>E'lon tarqatildi</DialogTitle>
            </div>
          )}
          {job?.state === 'failed' && (
            <div className="flex items-center gap-2 text-destructive">
              <XCircle className="h-6 w-6" aria-hidden="true" />
              <DialogTitle>E'lon to'liq tarqatilmadi</DialogTitle>
            </div>
          )}

          <DialogDescription className="pt-3 space-y-3">
            {job && (
              <>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={job.total}
                  aria-valuenow={job.processed}
                  aria-label="E'lon tarqatish jarayoni"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                    style={{
                      width: `${job.total > 0 ? Math.min(100, (job.processed / job.total) * 100) : 0}%`,
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <p>
                    Yuborildi:{' '}
                    <strong className="text-foreground">
                      {job.processed} / {job.total}
                    </strong>
                  </p>
                  <p>
                    Yetkazildi: <strong className="text-emerald-400">{job.succeeded}</strong>
                  </p>
                  <p>
                    Yetib bormadi: <strong className="text-destructive">{job.failed}</strong>
                  </p>
                </div>

                {job.state === 'running' && (
                  <p className="text-xs text-muted-foreground">
                    Telegram limitidan oshib ketmaslik uchun sekundiga 20 tadan
                    yuborilmoqda. Bu oynani yopsangiz ham tarqatish davom etadi.
                  </p>
                )}
                {job.error && <p className="text-xs text-destructive">{job.error}</p>}
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={dismissResult} disabled={job?.state === 'running'}>
            {job?.state === 'running' ? 'Tarqatilmoqda…' : 'Yopish'}
          </Button>
        </DialogFooter>
      </Dialog>

      <style>{`
        .ql-toolbar.ql-snow {
          background: hsl(var(--muted)/0.5) !important;
          border-color: hsl(var(--border)) !important;
        }
        .ql-container.ql-snow {
          border-color: hsl(var(--border)) !important;
          min-height: 200px;
          color: hsl(var(--foreground)) !important;
          background: hsl(var(--secondary));
          font-size: 14px;
        }
        .ql-editor {
          min-height: 200px;
          line-height: 1.6;
        }
        .tg-preview-content b, .tg-preview-content strong {
          font-weight: 700;
          color: #ffffff;
        }
        .tg-preview-content a {
          color: #5bb2ec;
          text-decoration: underline;
        }
        .tg-preview-content code {
          background: #243547;
          padding: 2px 5px;
          border-radius: 4px;
          font-family: monospace;
          font-size: 12px;
          color: #ff9999;
        }
        .tg-preview-content pre {
          background: #141e28;
          padding: 8px;
          border-radius: 6px;
          font-family: monospace;
          font-size: 12px;
          overflow-x: auto;
          color: #ff9999;
          margin: 4px 0;
        }
        .tg-preview-content blockquote {
          border-left: 3px solid #5bb2ec;
          padding-left: 8px;
          margin: 4px 0;
          color: #b0c4de;
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
