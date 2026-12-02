import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  api,
  getAdminUsers,
  grantAdminPremium,
  registerUnauthorizedHandler,
  SESSION_EXPIRED_MESSAGE,
} from '../src/api/adminApi.js';

describe('Admin API Client', () => {
  const originalAdapter = api.defaults.adapter;

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
  });

  it('sends Bearer authorization and encoded filters in getAdminUsers', async () => {
    let capturedUrl = '';
    let capturedAuth = '';
    api.defaults.adapter = async (config) => {
      capturedUrl = String(config.url || '');
      capturedAuth = String((config.headers as any)?.Authorization || '');
      return {
        data: { users: [], total: 0 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const res = await getAdminUsers('tok_abc', 'john & jane', 2, 20, 'blocked');
    assert.deepEqual(res, { users: [], total: 0 });
    assert.equal(capturedAuth, 'Bearer tok_abc');
    assert.equal(capturedUrl, '/admin/users?q=john%20%26%20jane&page=2&limit=20&filter=blocked');
  });

  it('sends telegram_id or stringified user_id in grantAdminPremium', async () => {
    const payloads: any[] = [];
    api.defaults.adapter = async (config) => {
      payloads.push(JSON.parse(String(config.data || '{}')));
      return { data: { success: true }, status: 200, statusText: 'OK', headers: {}, config };
    };

    await grantAdminPremium('tok_abc', 123456, 3, false);
    await grantAdminPremium('tok_abc', 'uuid-99', 1, true);
    assert.deepEqual(payloads, [
      { telegram_id: 123456, months: 3 },
      { user_id: 'uuid-99', months: 1 },
    ]);
  });

  it('triggers unauthorized handler on 401/403 except on /admin/login', async () => {
    const reasons: Array<string | undefined> = [];
    const unregister = registerUnauthorizedHandler((reason) => reasons.push(reason));

    api.defaults.adapter = async (config) => {
      const err: any = new Error('Unauthorized');
      err.config = config;
      err.response = { status: 401, data: {} };
      return Promise.reject(err);
    };

    try {
      await assert.rejects(() => api.post('/admin/login', { secret: 'bad' }));
      assert.equal(reasons.length, 0);

      await assert.rejects(() => getAdminUsers('expired_tok'));
      assert.deepEqual(reasons, [SESSION_EXPIRED_MESSAGE]);
    } finally {
      unregister();
    }
  });
});
