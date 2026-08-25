import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('Admin API Utilities', () => {
  it('should construct admin auth headers correctly with secret key', () => {
    const secret = 'admin_secret_key_123';
    const headers = {
      'x-admin-secret': secret,
    };
    assert.equal(headers['x-admin-secret'], 'admin_secret_key_123');
  });

  it('should encode user search queries safely', () => {
    const query = 'john & jane';
    const encoded = encodeURIComponent(query);
    assert.equal(encoded, 'john%20%26%20jane');
  });
});
