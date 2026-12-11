import axios from 'axios';

/**
 * Dev'da Vite proxy, production'da VITE_API_URL.
 *
 * Ilgari production fallback '/api' edi — Vercel'ning catch-all rewrite'i tufayli
 * u index.html qaytarardi va xato "server javob bermadi" ko'rinishida chiqardi.
 */
function resolveBaseUrl(): string {
  const configured = import.meta.env?.VITE_API_URL?.trim();
  if (configured) return configured;

  if (import.meta.env?.PROD) {
    // vite.config.ts fails the build when this is missing. Reaching here means the
    // panel will 404 against Vercel's catch-all rewrite — say so plainly.
    console.error(
      '[admin-api] VITE_API_URL is not set in this production build. Falling back to /api.'
    );
  }

  return '/api';
}

const BASE_URL = resolveBaseUrl();

export const SESSION_EXPIRED_MESSAGE = 'Sessiya muddati tugadi, qayta kiring.';

let onUnauthorizedCallback: ((reason?: string) => void) | null = null;

export function registerUnauthorizedHandler(cb: (reason?: string) => void): () => void {
  onUnauthorizedCallback = cb;
  return () => {
    if (onUnauthorizedCallback === cb) onUnauthorizedCallback = null;
  };
}

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    if ((status === 401 || status === 403) && !url.includes('/admin/login')) {
      onUnauthorizedCallback?.(SESSION_EXPIRED_MESSAGE);
    }
    return Promise.reject(error);
  }
);

/**
 * Every call carries a short-lived admin session token, not the raw admin secret.
 * The secret is exchanged for one once, at login, by adminLogin().
 */
const headers = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

/** Exchanges the admin secret for a session token. The secret is never stored. */
export const adminLogin = (secret: string): Promise<{ token: string; expiresIn: string }> =>
  api.post('/admin/login', { secret }).then((r) => r.data);

export const getAdminStats = (token: string) =>
  api.get('/admin/stats', { headers: headers(token) }).then((r) => r.data);

export interface SourceFunnelRow {
  source: string;
  signups: number;
  onboarded: number;
  talked: number;
  premium: number;
}

export const getAdminSourceStats = (token: string, days = 30): Promise<{ days: number; sources: SourceFunnelRow[] }> =>
  api.get('/admin/stats/sources', { headers: headers(token), params: { days } }).then((r) => r.data);

export interface GrowthRatio {
  eligible: number;
  retained: number;
  pct: number | null;
}

export interface AdminGrowthStats {
  retention: {
    cohortSize: number;
    everTalked: number;
    d1: GrowthRatio;
    d7: GrowthRatio;
    d30: GrowthRatio;
    activation: { eligible: number; activated: number; pct: number | null };
  };
  durations: { under_1?: number; m1_3?: number; m3_10?: number; over_10?: number; total?: number; median_sec?: number };
  speakingHour: Array<{ day: string; searching: number; matched: number; matchRate: number | null }>;
  active: { wau?: number; new_7d?: number };
}

/** Retention, aktivatsiya, suhbat davomiyligi va Speaking Hour (backend GET /admin/stats/growth). */
export const getAdminGrowth = (token: string): Promise<AdminGrowthStats> =>
  api.get('/admin/stats/growth', { headers: headers(token) }).then((r) => r.data);

export const getAdminSettings = (token: string) =>
  api.get('/admin/settings', { headers: headers(token) }).then((r) => r.data);

export const updateAdminSettings = (token: string, body: Record<string, any>) =>
  api.put('/admin/settings', body, { headers: headers(token) }).then((r) => r.data);

export const getAdminUsers = (token: string, q = '', page = 1, limit = 10, filter = '') =>
  api
    .get(
      `/admin/users?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}${filter ? `&filter=${encodeURIComponent(filter)}` : ''}`,
      {
        headers: headers(token),
      }
    )
    .then((r) => r.data);

export const getAdminSessions = (token: string, page = 1, limit = 10) =>
  api
    .get(`/admin/sessions?page=${page}&limit=${limit}`, { headers: headers(token) })
    .then((r) => r.data);

export const grantAdminPremium = (token: string, identifier: string | number, months: number, isUserId = false) =>
  api
    .post(
      '/admin/premium',
      isUserId ? { user_id: String(identifier), months } : { telegram_id: identifier, months },
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const revokeAdminPremium = (token: string, telegramId: string | number) =>
  api
    .post('/admin/revoke', { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const resetAdminLimit = (token: string, telegramId: string | number) =>
  api
    .post('/admin/reset-limit', { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const cleanupAdminBlockedUsers = (token: string) =>
  api
    .post('/admin/cleanup-blocked', {}, { headers: headers(token) })
    .then((r) => r.data);

export const endAdminSession = (token: string, sessionId: number | string) =>
  api
    .post(`/admin/sessions/${sessionId}/end`, {}, { headers: headers(token) })
    .then((r) => r.data);

/**
 * Progress of a broadcast. Sending is a background job on the server — a run to a few
 * thousand chats takes minutes at a rate Telegram accepts — so the panel starts it and
 * then polls this shape until `state` is no longer 'running'.
 */
export interface BroadcastJob {
  id: string;
  state: 'running' | 'completed' | 'failed';
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
}

export interface SendBroadcastPayload {
  message: string;
  parseMode?: string;
  buttonText?: string;
  buttonUrl?: string;
  disableNotification?: boolean;
}

/** Queues the broadcast. Resolves as soon as the job is accepted, not when it is sent. */
export const sendAdminBroadcast = (
  token: string,
  payloadOrMessage: string | SendBroadcastPayload,
  parseMode = 'HTML'
): Promise<{ success: boolean; job: BroadcastJob }> => {
  const body =
    typeof payloadOrMessage === 'string'
      ? { message: payloadOrMessage, parseMode }
      : payloadOrMessage;

  return api
    .post('/admin/broadcast', body, { headers: headers(token) })
    .then((r) => r.data);
};

export const getAdminBroadcastStatus = (token: string): Promise<{ job: BroadcastJob | null }> =>
  api
    .get('/admin/broadcast/status', { headers: headers(token) })
    .then((r) => r.data);

export const getAdminReviews = (token: string, page = 1, limit = 10) =>
  api
    .get(`/admin/reviews?page=${page}&limit=${limit}`, { headers: headers(token) })
    .then((r) => r.data);

export const approveAdminReview = (token: string, reviewId: string | number) =>
  api
    .post(`/admin/reviews/${reviewId}/approve`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const rejectAdminReview = (token: string, reviewId: string | number) =>
  api
    .post(`/admin/reviews/${reviewId}/reject`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const deleteAdminReview = (token: string, reviewId: string | number) =>
  api
    .delete(`/admin/reviews/${reviewId}`, { headers: headers(token) })
    .then((r) => r.data);

export const getAdminReports = (token: string, page = 1, limit = 10, status = '') =>
  api
    .get(
      `/admin/reports?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}`,
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const dismissAdminReport = (token: string, reportId: string | number) =>
  api
    .post(`/admin/reports/${reportId}/dismiss`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const banAdminUser = (token: string, telegramId: string | number) =>
  api
    .post('/admin/users/ban', { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const unbanAdminUser = (token: string, telegramId: string | number) =>
  api
    .post('/admin/users/unban', { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const deleteAdminUser = (token: string, telegramId: string | number) =>
  api
    .delete(`/admin/users/${telegramId}`, { headers: headers(token) })
    .then((r) => r.data);

// ─── Admin Partner Listings Moderation ───────────────────────────────────────
export const getAdminListings = (
  token: string,
  status = 'all',
  type = 'all',
  search = '',
  page = 1,
  limit = 15
) =>
  api
    .get(
      `/admin/listings?status=${status}&type=${type}&search=${encodeURIComponent(search)}&page=${page}&limit=${limit}`,
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const updateAdminListingStatus = (
  token: string,
  id: string,
  status: 'approved' | 'rejected',
  adminNote?: string
) =>
  api
    .patch(
      `/admin/listings/${id}/status`,
      { status, adminNote },
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const toggleAdminListingActive = (token: string, id: string) =>
  api
    .patch(`/admin/listings/${id}/toggle-active`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const updateAdminListing = (token: string, id: string, body: Record<string, any>) =>
  api
    .put(`/admin/listings/${id}`, body, { headers: headers(token) })
    .then((r) => r.data);

export const deleteAdminListing = (token: string, id: string) =>
  api
    .delete(`/admin/listings/${id}`, { headers: headers(token) })
    .then((r) => r.data);
