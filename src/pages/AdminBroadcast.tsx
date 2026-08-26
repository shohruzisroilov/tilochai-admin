import React, { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send, Eye, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import ReactQuill from 'react-quill-new';
import DOMPurify from 'dompurify';
import 'react-quill-new/dist/quill.snow.css';
import { sendAdminBroadcast } from '../api/adminApi';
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
  const [successModal, setSuccessModal] = useState<{
    open: boolean;
    total: number;
    succeeded: number;
    failed: number;
  }>({ open: false, total: 0, succeeded: 0, failed: 0 });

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

  async function handleFinish(data: BroadcastFormData) {
    const telegramHtml = convertQuillHtmlToTelegramHtml(data.messageText);

    if (!telegramHtml || !telegramHtml.trim()) {
      return;
    }

    setLoading(true);
    try {
      const res = await sendAdminBroadcast(secret, telegramHtml, 'HTML');
      setSuccessModal({
        open: true,
        total: res.total,
        succeeded: res.succeeded,
        failed: res.failed,
      });
      reset();
      setTextValue('');
    } catch (err) {
      console.error(err);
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
                  <p className="text-xs text-destructive">{errors.messageText.message}</p>
                )}
              </div>

              <div className="pt-2 text-right">
                <Button type="submit" disabled={loading} size="lg">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Barchaga yuborish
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

      {/* Success Result Modal */}
      <Dialog open={successModal.open} onOpenChange={(v) => setSuccessModal((prev) => ({ ...prev, open: v }))}>
        <DialogHeader>
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
            <DialogTitle>E'lon muvaffaqiyatli tarqatildi!</DialogTitle>
          </div>
          <DialogDescription className="pt-2 space-y-1">
            <p>Jami foydalanuvchilar: <strong className="text-foreground">{successModal.total}</strong></p>
            <p>Muvaffaqiyatli yetkazildi: <strong className="text-emerald-400">{successModal.succeeded}</strong></p>
            <p>Etib bormadi: <strong className="text-destructive">{successModal.failed}</strong></p>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={() => setSuccessModal((prev) => ({ ...prev, open: false }))}>
            Yopish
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
