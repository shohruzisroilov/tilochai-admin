import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const headers = (secret: string) => ({
  'x-admin-secret': secret,
});

export const getAdminStats = (secret: string) =>
  axios.get(`${BASE_URL}/admin/stats`, { headers: headers(secret) }).then((r) => r.data);

export const getAdminSettings = (secret: string) =>
  axios.get(`${BASE_URL}/admin/settings`, { headers: headers(secret) }).then((r) => r.data);

export const updateAdminSettings = (secret: string, body: Record<string, any>) =>
  axios.put(`${BASE_URL}/admin/settings`, body, { headers: headers(secret) }).then((r) => r.data);

export const testAdminAiKey = (secret: string) =>
  axios
    .post(`${BASE_URL}/admin/settings/test-ai`, {}, { headers: headers(secret), timeout: 30000 })
    .then((r) => r.data);

export const getAdminAiModels = (secret: string) =>
  axios
    .get(`${BASE_URL}/admin/settings/ai-models`, { headers: headers(secret), timeout: 30000 })
    .then((r) => r.data);

export const getAdminUsers = (secret: string, q = '', page = 1, limit = 10, filter = '') =>
  axios
    .get(
      `${BASE_URL}/admin/users?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}${filter ? `&filter=${encodeURIComponent(filter)}` : ''}`,
      {
        headers: headers(secret),
      }
    )
    .then((r) => r.data);

export const getAdminSessions = (secret: string, page = 1, limit = 10) =>
  axios
    .get(`${BASE_URL}/admin/sessions?page=${page}&limit=${limit}`, { headers: headers(secret) })
    .then((r) => r.data);

export const grantAdminPremium = (secret: string, telegramId: string | number, months: number) =>
  axios
    .post(`${BASE_URL}/admin/premium`, { telegram_id: telegramId, months }, { headers: headers(secret) })
    .then((r) => r.data);

export const revokeAdminPremium = (secret: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/revoke`, { telegram_id: telegramId }, { headers: headers(secret) })
    .then((r) => r.data);

export const resetAdminLimit = (secret: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reset-limit`, { telegram_id: telegramId }, { headers: headers(secret) })
    .then((r) => r.data);

export const endAdminSession = (secret: string, sessionId: number | string) =>
  axios
    .post(`${BASE_URL}/admin/sessions/${sessionId}/end`, {}, { headers: headers(secret) })
    .then((r) => r.data);

export const sendAdminBroadcast = (secret: string, messageText: string, parseMode = 'HTML') =>
  axios
    .post(
      `${BASE_URL}/admin/broadcast`,
      { message: messageText, parseMode },
      { headers: headers(secret) }
    )
    .then((r) => r.data);

export const getAdminReviews = (secret: string, page = 1, limit = 10) =>
  axios
    .get(`${BASE_URL}/admin/reviews?page=${page}&limit=${limit}`, { headers: headers(secret) })
    .then((r) => r.data);

export const approveAdminReview = (secret: string, reviewId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reviews/${reviewId}/approve`, {}, { headers: headers(secret) })
    .then((r) => r.data);

export const rejectAdminReview = (secret: string, reviewId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reviews/${reviewId}/reject`, {}, { headers: headers(secret) })
    .then((r) => r.data);

export const deleteAdminReview = (secret: string, reviewId: string | number) =>
  axios
    .delete(`${BASE_URL}/admin/reviews/${reviewId}`, { headers: headers(secret) })
    .then((r) => r.data);

export const getAdminReports = (secret: string, page = 1, limit = 10, status = '') =>
  axios
    .get(
      `${BASE_URL}/admin/reports?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}`,
      { headers: headers(secret) }
    )
    .then((r) => r.data);

export const dismissAdminReport = (secret: string, reportId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/reports/${reportId}/dismiss`, {}, { headers: headers(secret) })
    .then((r) => r.data);

export const banAdminUser = (secret: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/users/ban`, { telegram_id: telegramId }, { headers: headers(secret) })
    .then((r) => r.data);

export const unbanAdminUser = (secret: string, telegramId: string | number) =>
  axios
    .post(`${BASE_URL}/admin/users/unban`, { telegram_id: telegramId }, { headers: headers(secret) })
    .then((r) => r.data);

export const deleteAdminUser = (secret: string, telegramId: string | number) =>
  axios
    .delete(`${BASE_URL}/admin/users/${telegramId}`, { headers: headers(secret) })
    .then((r) => r.data);
