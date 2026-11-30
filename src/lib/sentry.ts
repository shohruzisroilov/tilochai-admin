import * as Sentry from '@sentry/react';

/**
 * Xatolarni kuzatish (Sentry). VITE_SENTRY_DSN berilmasa o'chiq: hech narsa yuborilmaydi.
 *
 * Maxfiylik: Telegram Mini App URL'ining hash/query qismida foydalanuvchining imzolangan
 * ma'lumoti (tgWebAppData, initData) bor. U Sentry'ga ketmasin, shuning uchun har bir hodisa va
 * navigatsiya breadcrumb'idagi URL'dan hash va query olib tashlanadi. IP va cookie
 * standart holatda yuborilmaydi; performance tracing o'chiq (bepul tarif kvotasi xatolarga qolsin).
 */
const stripUrl = (url?: string) => (url ? url.split('#')[0].split('?')[0] : url);

export function initSentry(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    tracesSampleRate: 0,
    initialScope: { tags: { app: 'tiloch-admin' } },
    beforeSend(event) {
      if (event.request?.url) event.request.url = stripUrl(event.request.url);
      if (event.request) delete event.request.query_string;
      return event;
    },
    beforeBreadcrumb(crumb) {
      if (crumb.data?.url) crumb.data.url = stripUrl(String(crumb.data.url));
      if (crumb.data?.from) crumb.data.from = stripUrl(String(crumb.data.from));
      if (crumb.data?.to) crumb.data.to = stripUrl(String(crumb.data.to));
      return crumb;
    },
  });
}

export function captureError(error: unknown, extra?: Record<string, unknown>): void {
  if (!import.meta.env.VITE_SENTRY_DSN) return;
  Sentry.captureException(error, extra ? { extra } : undefined);
}
