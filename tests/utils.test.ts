import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cn } from '../src/lib/utils.js';

describe('Admin Utility Functions', () => {
  it('should merge classnames correctly using cn helper', () => {
    const result = cn('bg-red-500', 'text-white', false && 'hidden', 'px-4');
    assert.equal(result, 'bg-red-500 text-white px-4');
  });

  it('should handle tailwind class conflicts gracefully', () => {
    const result = cn('p-4', 'p-6');
    assert.equal(result, 'p-6');
  });
});
