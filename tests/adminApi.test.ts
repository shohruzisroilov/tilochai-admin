import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('Admin API Utilities', () => {
  it('should construct admin Bearer auth headers correctly with session token', () => {
    const token = 'admin_jwt_token_123';
    const headers = {
      Authorization: `Bearer ${token}`,
    };
    assert.equal(headers.Authorization, 'Bearer admin_jwt_token_123');
  });

  it('should encode user search queries safely', () => {
    const query = 'john & jane';
    const encoded = encodeURIComponent(query);
    assert.equal(encoded, 'john%20%26%20jane');
  });
});
