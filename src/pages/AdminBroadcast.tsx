import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send, Eye, AlertTriangle, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import ReactQuill from 'react-quill-new';
import DOMPurify from 'dompurify';
import 'react-quill-new/dist/quill.snow.css';
import { sendAdminBroadcast, getAdminBroadcastStatus, type BroadcastJob } from '../api/adminApi';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';

const broadcastSchema = z.object({
  messageText: z.string().min(5, 'Xabar juda qisqa, kamida 5 ta belgi bo\'lishi kerak.'),
});

type BroadcastFormData = z.infer<typeof broadcastSchema>;

interface AdminBroadcastProps {
  secret: string;
}

export function convertQuillHtmlToTelegramHtml(html: string): string {
  if (!html || html === '<p><br></p>' || html === '<p></p>') return '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  function processNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const elem = node as HTMLElement;
    const tagName = elem.tagName.toLowerCase();

    if (
      tagName === 'p' &&
      elem.childNodes.length === 1 &&
      (elem.childNodes[0] as HTMLElement).tagName?.toLowerCase() === 'br'
    ) {
      return '\n';
    }

    let innerContent = '';
    for (let i = 0; i < elem.childNodes.length; i++) {
      innerContent += processNode(elem.childNodes[i]);
    }

    switch (tagName) {
      case 'strong':
      case 'b':
        return `<b>${innerContent}</b>`;
      case 'em':
      case 'i':
        return `<i>${innerContent}</i>`;
      case 'u':
        return `<u>${innerContent}</u>`;
      case 's':
      case 'strike':
      case 'del':
        return `<s>${innerContent}</s>`;
      case 'code':
        return `<code>${innerContent}</code>`;
      case 'pre':
        return `<pre>${innerContent}</pre>`;
      case 'a':
        const href = elem.getAttribute('href') || '';
        return `<a href="${href.replace(/&/g, '&amp;')}">${innerContent}</a>`;
      case 'p':
        return innerContent + '\n';
      case 'br':
        return '\n';
      case 'li':
        return `• ${innerContent}\n`;
      case 'ul':
      case 'ol':
      case 'div':
        return innerContent + '\n';
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        return `<b>${innerContent}</b>\n\n`;
      default:
        return innerContent;
    }
  }

  let result = '';
  for (let i = 0; i < doc.body.childNodes.length; i++) {
    result += processNode(doc.body.childNodes[i]);
  }

  return result.replace(/\n+$/, '').trim();
}

export default function AdminBroadcast({ secret }: AdminBroadcastProps) {
  const [loading, setLoading] = useState(false);
  const [textValue, setTextValue] = useState('');
  /** The running or last-finished job. Drives the progress dialog. */
  const [job, setJob] = useState<BroadcastJob | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  /** Set when starting failed outright — previously this was only console.error'd, so
   *  a rejected broadcast looked identical to one that had not been pressed. */
  const [startError, setStartError] = useState<string | null>(null);

  const quillRef = useRef<any>(null);

  const {
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BroadcastFormData>({
    resolver: zodResolver(broadcastSchema),
    defaultValues: { messageText: '' },
  });

  const modules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      ['code', 'code-block'],
      [{ list: 'bullet' }],
      ['link'],
      ['clean'],
    ],
  };

  const formats = ['bold', 'italic', 'underline', 'strike', 'code', 'code-block', 'list', 'bullet', 'link'];

  const insertEmoji = (emoji: string) => {
    if (quillRef.current) {
      const quill = quillRef.current.getEditor();
      const range = quill.getSelection(true);
      quill.insertText(range.index, emoji);
      quill.setSelection(range.index + emoji.length);

      const htmlContent = quill.root.innerHTML;
      setValue('messageText', htmlContent);
      setTextValue(htmlContent);
    }
  };

  /**
   * Builds the preview markup for dangerouslySetInnerHTML.
   *
   * The editor produces HTML that we inject verbatim, so anything the pasted content
   * carries would execute on the admin origin — where the session token lives.
   * Sanitising down to the tags Telegram actually renders removes that path and
   * makes the preview a truer picture of what will be sent.
   */
  function renderPreviewText(html: string) {
    const placeholder =
      '<span class="text-muted-foreground italic">Matn kiriting (Real-time Preview)...</span>';

    if (!html || html === '<p><br></p>' || html === '<p></p>') {
      return placeholder;
    }
    const telegramHtml = convertQuillHtmlToTelegramHtml(html);
    if (!telegramHtml) {
      return placeholder;
    }

    return DOMPurify.sanitize(telegramHtml.replace(/\n/g, '<br/>'), {
      // Telegram's own HTML subset, plus <br> for the preview's line breaks.
      ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 's', 'a', 'code', 'pre', 'br', 'span'],
      ALLOWED_ATTR: ['href', 'class'],
      ALLOWED_URI_REGEXP: /^https?:\/\//i,
    });
  }

  const isRunning = job?.state === 'running';

  /**
   * Picks up a broadcast that is already in flight.
   *
   * The job lives on the server, so reloading the panel — or opening it on another
   * machine — must show the run in progress rather than an idle form that invites a
   * second send of the same message.
   */
  useEffect(() => {
    let cancelled = false;
    getAdminBroadcastStatus(secret)
      .then(({ job: existing }) => {
        if (cancelled || !existing) return;
        setJob(existing);
        if (existing.state === 'running') setResultOpen(true);
      })
      .catch(() => {
        /* No running job is the normal case; nothing to report. */
      });
    return () => {
      cancelled = true;
    };
  }, [secret]);

  useEffect(() => {
    if (!isRunning) return;

    let cancelled = false;
    const id = window.setInterval(async () => {
      try {
        const { job: latest } = await getAdminBroadcastStatus(secret);
        if (!cancelled && latest) setJob(latest);
      } catch {
        /* A dropped poll is not a failed broadcast — the next tick retries. */
      }
    }, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isRunning, secret]);

  const dismissResult = useCallback(() => {
    // A run still in flight keeps its dialog: closing it would hide the only progress
    // indicator there is.
    if (job?.state === 'running') return;
    setResultOpen(false);
  }, [job?.state]);

  async function handleFinish(data: BroadcastFormData) {
    const telegramHtml = convertQuillHtmlToTelegramHtml(data.messageText);

    if (!telegramHtml || !telegramHtml.trim()) {
      return;
    }

    setLoading(true);
    setStartError(null);
    try {
      const res = await sendAdminBroadcast(secret, telegramHtml, 'HTML');
      setJob(res.job);
      setResultOpen(true);
      reset();
      setTextValue('');
    } catch (err: any) {
      const status = err?.response?.status;
      setStartError(
        status === 409
          ? 'Hozir boshqa e\'lon tarqatilmoqda. U tugagach qayta urinib ko\'ring.'
          : err?.response?.data?.error ||
              'E\'lonni boshlab bo\'lmadi. Internet aloqasini tekshirib, qayta urinib ko\'ring.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor Form */}
        <Card className="lg:col-span-7 bg-card/80 border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Send className="h-5 w-5 text-primary" />
              <CardTitle>Telegram orqali xabar tarqatish</CardTitle>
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
                <label className="text-xs font-semibold text-muted-foreground uppercase">E'lon matni</label>
                <div className="rounded-lg border border-border bg-background overflow-hidden">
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
                {/* Disabled while a run is in flight: the server rejects a second
                    broadcast with 409, and an enabled button invites the operator to
                    try anyway. */}
                <Button type="submit" disabled={loading || isRunning} size="lg">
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
        <Card className="lg:col-span-5 bg-card/80 border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-emerald-400" />
              <CardTitle>Live Telegram Preview</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-border bg-[#0f1621] p-4 min-h-[300px]">
              <div className="rounded-xl bg-[#182533] p-3 text-sm text-foreground space-y-3 max-w-[90%] shadow-md border border-[#233345]">
                <div
                  className="leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: renderPreviewText(textValue),
                  }}
                />
                <div className="rounded-lg bg-[#213040] border border-[#2f3f50] py-1.5 text-center text-xs font-semibold text-[#4ba3e3]">
                  Open App
                </div>
                <div className="text-[10px] text-right text-muted-foreground font-mono">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
          min-height: 180px;
          color: hsl(var(--foreground)) !important;
        }
        .ql-editor {
          min-height: 180px;
        }
      `}</style>
    </div>
  );
}
