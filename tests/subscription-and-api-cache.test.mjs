import test from 'node:test';
import assert from 'node:assert/strict';
import { planIdFromPaidOrder } from '../src/lib/billing/subscription.ts';
import {
  API_CACHE_TTL_MS,
  shouldCacheApiRequest,
  readCachedApiResponse,
  writeCachedApiResponse,
  invalidateApiCache,
} from '../src/lib/http/api-cache.ts';
import { workspaceCreateLimit } from '../src/lib/workspace-quota.ts';

test('agency paid plan with 2 owned workspaces can create another', () => {
  const quota = workspaceCreateLimit({
    ownedCount: 2,
    isMonthlyPlan: true,
    planName: 'Agency',
    limitsJson: JSON.stringify({ workspaces: 5, pincodes: 10, frequencyHours: 6 }),
  });
  assert.equal(quota.limit, 5);
  assert.equal(quota.canCreate, true);
  assert.equal(quota.isFree, false);
});

test('planIdFromPaidOrder prefers billingDetailsJson then matching monthly plan', () => {
  const plans = [
    { id: 'plan-starter', includedCredits: 1000, priceMinor: 149900 },
    { id: 'plan-agency', includedCredits: 15000, priceMinor: 1299900 },
  ];
  assert.equal(
    planIdFromPaidOrder(
      { orderType: 'subscription', creditsToGrant: 15000, subtotalMinor: 1299900, billingDetailsJson: JSON.stringify({ planId: 'plan-agency' }) },
      plans
    ),
    'plan-agency'
  );
  assert.equal(
    planIdFromPaidOrder(
      { orderType: 'subscription', creditsToGrant: 15000, subtotalMinor: 1299900, billingDetailsJson: null },
      plans
    ),
    'plan-agency'
  );
  assert.equal(
    planIdFromPaidOrder(
      { orderType: 'credit_pack', creditsToGrant: 8000, subtotalMinor: 149900, billingDetailsJson: null },
      plans
    ),
    null
  );
});

test('GET dashboard APIs cache with TTL; mutations and payments do not', () => {
  assert.equal(shouldCacheApiRequest('/api/v1/auth/me', 'GET'), true);
  assert.equal(shouldCacheApiRequest('/api/v1/billing/plans', 'GET'), true);
  assert.equal(shouldCacheApiRequest('/api/v1/auth/me', 'POST'), false);
  assert.equal(shouldCacheApiRequest('/api/v1/payments/create-checkout', 'GET'), false);
  assert.equal(shouldCacheApiRequest('/api/v1/auth/logout', 'POST'), false);
  assert.ok(API_CACHE_TTL_MS >= 30_000);

  const store = memoryStorage();
  assert.equal(readCachedApiResponse('/api/v1/auth/me', store), null);
  writeCachedApiResponse('/api/v1/auth/me', { status: 200, body: '{"ok":true}' }, 60_000, store);
  assert.deepEqual(readCachedApiResponse('/api/v1/auth/me', store), { status: 200, body: '{"ok":true}' });
  writeCachedApiResponse('/api/v1/auth/me', { status: 200, body: '{"ok":true}' }, -1, store);
  assert.equal(readCachedApiResponse('/api/v1/auth/me', store), null);
  writeCachedApiResponse('/api/v1/auth/me', { status: 200, body: '{"ok":true}' }, 60_000, store);
  invalidateApiCache(store);
  assert.equal(readCachedApiResponse('/api/v1/auth/me', store), null);
});

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}
