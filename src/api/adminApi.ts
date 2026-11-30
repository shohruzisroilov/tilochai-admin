import axios from 'axios';

/**
 * Dev'da Vite proxy, production'da VITE_API_URL.
 *
 * Ilgari production fallback '/api' edi — Vercel'ning catch-all rewrite'i tufayli
 * u index.html qaytarardi va xato "server javob bermadi" ko'rinishida chiqardi.
 */
function resolveBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  if (configured) return configured;

  if (import.meta.env.PROD) {
    // vite.config.ts fails the build when this is missing. Reaching here means the
    // panel will 404 against Vercel's catch-all rewrite — say so plainly.
    console.error(
      '[admin-api] VITE_API_URL is not set in this production build. Falling back to /api.'
    );
  }

  return '/api';
}

const BASE_URL = resolveBaseUrl();

let onUnauthorizedCallback: (() => void) | null = null;

export function registerUnauthorizedHandler(cb: () => void): () => void {
  onUnauthorizedCallback = cb;
  return () => {
    if (onUnauthorizedCallback === cb) onUnauthorizedCallback = null;
  };
}

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    if ((status === 401 || status === 403) && !url.includes('/admin/login')) {
      onUnauthorizedCallback?.();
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
  axios.post(`${BASE_URL}/admin/login`, { secret }).then((r) => r.data);

export const getAdminStats = (token: string) =>
  axios.get(`${BASE_URL}/admin/stats`, { headers: headers(token) }).then((r) => r.data);

export interface SourceFunnelRow {
  source: string;
  signups: number;
  onboarded: number;
  talked: number;
  premium: number;
}

export const getAdminSourceStats = (token: string, days = 30): Promise<{ days: number; sources: SourceFunnelRow[] }> =>
  axios.get(`${BASE_URL}/admin/stats/sources`, { headers: headers(token), params: { days } }).then((r) => r.data);

export const getAdminSettings = (token: string) =>
  axios.get(`${BASE_URL}/admin/settings`, { headers: headers(token) }).then((r) => r.data);

export const updateAdminSettings = (token: string, body: Record<string, any>) =>
  axios.put(`${BASE_URL}/admin/settings`, body, { headers: headers(token) }).then((r) => r.data);

export const testAdminAiKey = (token: string) =>
  axios
    // Pings the chat model and the grader separately, and a reasoning grader thinks
    // before it answers, so this needs more room than the other admin calls.
    .post(`${BASE_URL}/admin/settings/test-ai`, {}, { headers: headers(token), timeout: 90000 })
    .then((r) => r.data);

export const getAdminAiModels = (token: string) =>
  axios
    .get(`${BASE_URL}/admin/settings/ai-models`, { headers: headers(token), timeout: 30000 })
    .then((r) => r.data);

export const getAdminUsers = (token: string, q = '', page = 1, limit = 10, filter = '') =>
  axios
    .get(
      `${BASE_URL}/admin/users?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}${filter ? `&filter=${encodeURIComponent(filter)}` : ''}`,
      {
        headers: headers(token),
      }
    )
    .then((r) => r.data);

export const getAdminSessions = (token: string, page = 1, limit = 10) =>
  axios
    .get(`${BASE_URL}/admin/sessions?page=${page}&limit=${limit}`, { headers: headers(token) })
    .then((r) => r.data);

export const grantAdminPremium = (token: string, identifier: string | number, months: number, isUserId = false) =>
  axios
    .post(
      `${BASE_URL}/admin/premium`,
      isUserId ? { user_id: String(identifier), months } : { telegram_id: identifier, months },
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const revokeAdminPremium = (token: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/revoke`, { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const resetAdminLimit = (token: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reset-limit`, { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const cleanupAdminBlockedUsers = (token: string) =>
  axios
    .post(`${BASE_URL}/admin/cleanup-blocked`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const endAdminSession = (token: string, sessionId: number | string) =>
  axios
    .post(`${BASE_URL}/admin/sessions/${sessionId}/end`, {}, { headers: headers(token) })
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

  return axios
    .post(`${BASE_URL}/admin/broadcast`, body, { headers: headers(token) })
    .then((r) => r.data);
};

export const getAdminBroadcastStatus = (token: string): Promise<{ job: BroadcastJob | null }> =>
  axios
    .get(`${BASE_URL}/admin/broadcast/status`, { headers: headers(token) })
    .then((r) => r.data);

export const getAdminReviews = (token: string, page = 1, limit = 10) =>
  axios
    .get(`${BASE_URL}/admin/reviews?page=${page}&limit=${limit}`, { headers: headers(token) })
    .then((r) => r.data);

export const approveAdminReview = (token: string, reviewId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reviews/${reviewId}/approve`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const rejectAdminReview = (token: string, reviewId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reviews/${reviewId}/reject`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const deleteAdminReview = (token: string, reviewId: string | number) =>
  axios
    .delete(`${BASE_URL}/admin/reviews/${reviewId}`, { headers: headers(token) })
    .then((r) => r.data);

export const getAdminReports = (token: string, page = 1, limit = 10, status = '') =>
  axios
    .get(
      `${BASE_URL}/admin/reports?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}`,
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const dismissAdminReport = (token: string, reportId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reports/${reportId}/dismiss`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const banAdminUser = (token: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/users/ban`, { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const unbanAdminUser = (token: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/users/unban`, { telegram_id: telegramId }, { headers: headers(token) })
    .then((r) => r.data);

export const deleteAdminUser = (token: string, telegramId: string | number) =>
  axios
    .delete(`${BASE_URL}/admin/users/${telegramId}`, { headers: headers(token) })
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
  axios
    .get(
      `${BASE_URL}/admin/listings?status=${status}&type=${type}&search=${encodeURIComponent(search)}&page=${page}&limit=${limit}`,
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const updateAdminListingStatus = (
  token: string,
  id: string,
  status: 'approved' | 'rejected',
  adminNote?: string
) =>
  axios
    .patch(
      `${BASE_URL}/admin/listings/${id}/status`,
      { status, adminNote },
      { headers: headers(token) }
    )
    .then((r) => r.data);

export const toggleAdminListingActive = (token: string, id: string) =>
  axios
    .patch(`${BASE_URL}/admin/listings/${id}/toggle-active`, {}, { headers: headers(token) })
    .then((r) => r.data);

export const updateAdminListing = (token: string, id: string, body: Record<string, any>) =>
  axios
    .put(`${BASE_URL}/admin/listings/${id}`, body, { headers: headers(token) })
    .then((r) => r.data);

export const deleteAdminListing = (token: string, id: string) =>
  axios
    .delete(`${BASE_URL}/admin/listings/${id}`, { headers: headers(token) })
    .then((r) => r.data);

