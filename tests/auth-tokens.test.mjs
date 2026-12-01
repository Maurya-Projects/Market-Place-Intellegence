import test from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT, decodeJwt } from 'jose';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  createSessionToken,
  createRefreshToken,
  verifySessionToken,
  verifyRefreshToken,
  resolveAuthSession,
  createGooglePendingToken,
  verifyGooglePendingToken,
} from '../src/lib/auth-tokens.ts';

const payload = {
  userId: 'u1',
  email: 'a@b.co',
  name: 'A',
  role: 'owner',
  activeWorkspaceId: 'w1',
};

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'marketpulse-dev-only-jwt-secret');

test('access token lives 30 minutes, refresh token 30 days', async () => {
  assert.equal(ACCESS_TOKEN_TTL_SECONDS, 30 * 60);
  assert.equal(REFRESH_TOKEN_TTL_SECONDS, 30 * 24 * 3600);
  const a = decodeJwt(await createSessionToken(payload));
  assert.equal(a.exp - a.iat, 30 * 60);
  const r = decodeJwt(await createRefreshToken(payload));
  assert.equal(r.exp - r.iat, 30 * 24 * 3600);
});

test('a refresh token is never accepted as an access token, and vice versa', async () => {
  const access = await createSessionToken(payload);
  const refresh = await createRefreshToken(payload);
  assert.equal((await verifySessionToken(access))?.userId, 'u1');
  assert.equal(await verifySessionToken(refresh), null);
  assert.equal((await verifyRefreshToken(refresh))?.userId, 'u1');
  assert.equal(await verifyRefreshToken(access), null);
});

test('resolveAuthSession: valid access token needs no refresh', async () => {
  const out = await resolveAuthSession(await createSessionToken(payload), undefined);
  assert.equal(out?.session.userId, 'u1');
  assert.equal(out?.newAccessToken, undefined);
});

test('resolveAuthSession: expired/missing access + valid refresh mints a fresh access token', async () => {
  const expired = await new SignJWT({ ...payload, tokenType: 'access' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
    .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
    .sign(secret);
  const refresh = await createRefreshToken(payload);

  for (const access of [expired, undefined]) {
    const out = await resolveAuthSession(access, refresh);
    assert.equal(out?.session.userId, 'u1');
    assert.equal(out?.session.activeWorkspaceId, 'w1');
    const fresh = await verifySessionToken(out.newAccessToken);
    assert.equal(fresh?.userId, 'u1');
    assert.equal(decodeJwt(out.newAccessToken).exp - decodeJwt(out.newAccessToken).iat, 30 * 60);
  }
});

test('google pending token carries identity and cannot open a session', async () => {
  const token = await createGooglePendingToken({ sub: 'sub-1', email: 'ada@brand.in', name: 'Ada' });
  assert.deepEqual(await verifyGooglePendingToken(token), { sub: 'sub-1', email: 'ada@brand.in', name: 'Ada' });
  assert.equal(await verifySessionToken(token), null);
  assert.equal(await verifyRefreshToken(token), null);
  assert.equal(await verifyGooglePendingToken(await createSessionToken(payload)), null);
});

test('resolveAuthSession: no valid token pair means no session', async () => {
  assert.equal(await resolveAuthSession(undefined, undefined), null);
  assert.equal(await resolveAuthSession('garbage', 'garbage'), null);
  // an access token in the refresh slot must not grant a session
  assert.equal(await resolveAuthSession(undefined, await createSessionToken(payload)), null);
});
