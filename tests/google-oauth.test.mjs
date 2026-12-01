import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  pkceChallenge,
  googleAuthorizeUrl,
  assertGoogleIdentity,
  oauthStateMatches,
  safeOAuthReturnPath,
  googleAuthErrorMessage,
  decideGoogleAccount,
  googleNewUserPath,
  publicRequestOrigin,
  resolveAppOrigin,
  GoogleAuthError,
} from '../src/lib/google-oauth.ts';

const CLIENT_ID = 'google-client-id.apps.googleusercontent.com';

function claims(overrides = {}) {
  return {
    iss: 'https://accounts.google.com',
    aud: CLIENT_ID,
    sub: 'google-sub-1',
    email: 'Ada@Brand.in',
    email_verified: true,
    name: 'Ada Brand',
    ...overrides,
  };
}

test('Google OAuth helpers', async (t) => {
  await t.test('PKCE S256 challenge matches the spec hash of the verifier', () => {
    const verifier = 'a'.repeat(43);
    const expected = createHash('sha256').update(verifier).digest('base64url');
    assert.equal(pkceChallenge(verifier), expected);
  });

  await t.test('authorize URL is the code flow with PKCE and openid email scope', () => {
    const url = new URL(googleAuthorizeUrl({
      clientId: CLIENT_ID,
      redirectUri: 'http://localhost:3000/api/v1/auth/google/callback',
      state: 'state-1',
      codeChallenge: 'challenge-1',
      nonce: 'nonce-1',
    }));

    assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
    assert.equal(url.searchParams.get('response_type'), 'code');
    assert.equal(url.searchParams.get('scope'), 'openid email profile');
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
    assert.equal(url.searchParams.get('client_id'), CLIENT_ID);
    assert.equal(url.searchParams.get('redirect_uri'), 'http://localhost:3000/api/v1/auth/google/callback');
    assert.equal(url.searchParams.get('state'), 'state-1');
    assert.equal(url.searchParams.get('code_challenge'), 'challenge-1');
    assert.equal(url.searchParams.get('nonce'), 'nonce-1');
    assert.equal(url.searchParams.get('prompt'), 'select_account');
  });

  await t.test('accepts a verified Google identity and normalizes email', () => {
    const identity = assertGoogleIdentity(claims(), CLIENT_ID);
    assert.deepEqual(identity, {
      sub: 'google-sub-1',
      email: 'ada@brand.in',
      name: 'Ada Brand',
      emailVerified: true,
    });
  });

  await t.test('rejects unverified email, wrong audience, wrong issuer, and missing subject', () => {
    assert.throws(() => assertGoogleIdentity(claims({ email_verified: false }), CLIENT_ID), GoogleAuthError);
    assert.throws(() => assertGoogleIdentity(claims({ aud: 'other-client' }), CLIENT_ID), GoogleAuthError);
    assert.throws(() => assertGoogleIdentity(claims({ iss: 'https://evil.example' }), CLIENT_ID), GoogleAuthError);
    assert.throws(() => assertGoogleIdentity(claims({ sub: '' }), CLIENT_ID), GoogleAuthError);
    assert.throws(() => assertGoogleIdentity(claims({ email: 'not-an-email' }), CLIENT_ID), GoogleAuthError);
  });

  await t.test('state compare is exact and rejects missing or different-length values', () => {
    assert.equal(oauthStateMatches('abc', 'abc'), true);
    assert.equal(oauthStateMatches('abc', 'abd'), false);
    assert.equal(oauthStateMatches('abc', 'abcd'), false);
    assert.equal(oauthStateMatches(undefined, 'abc'), false);
    assert.equal(oauthStateMatches('abc', null), false);
  });

  await t.test('OAuth errors only render known messages', () => {
    assert.equal(googleAuthErrorMessage('google_denied'), 'Google sign-in was cancelled.');
    assert.equal(googleAuthErrorMessage('google_state'), 'Sign-in expired. Please try again.');
    assert.equal(googleAuthErrorMessage('<script>'), null);
    assert.equal(googleAuthErrorMessage(null), null);
  });

  await t.test('return path cannot leave login or signup', () => {
    assert.equal(safeOAuthReturnPath('signup'), '/signup');
    assert.equal(safeOAuthReturnPath('login'), '/login');
    assert.equal(safeOAuthReturnPath('https://evil.example'), '/login');
    assert.equal(safeOAuthReturnPath('/dashboard'), '/login');
    assert.equal(safeOAuthReturnPath(null), '/login');
  });

  await t.test('app origin ignores a non-http configured URL', () => {
    assert.equal(resolveAppOrigin('https://app.marketpulse.ai/', 'http://localhost:3000'), 'https://app.marketpulse.ai');
    assert.equal(resolveAppOrigin('javascript:alert(1)', 'http://localhost:3000'), 'http://localhost:3000');
    assert.equal(resolveAppOrigin(undefined, 'http://localhost:3000/'), 'http://localhost:3000');
  });

  await t.test('behind a proxy (Render) the public origin comes from forwarded headers, not localhost', () => {
    const render = new Headers({
      host: 'localhost:10000',
      'x-forwarded-host': 'market-place-intellegence.onrender.com',
      'x-forwarded-proto': 'https',
    });
    assert.equal(publicRequestOrigin(render, 'http://localhost:10000'), 'https://market-place-intellegence.onrender.com');
    assert.equal(
      resolveAppOrigin('http://localhost:3000', publicRequestOrigin(render, 'http://localhost:10000')),
      'https://market-place-intellegence.onrender.com'
    );
    assert.equal(
      publicRequestOrigin(new Headers({ 'x-forwarded-host': 'a.example.com, b.example.com', 'x-forwarded-proto': 'https,http' }), 'http://localhost:3000'),
      'https://a.example.com'
    );
    assert.equal(publicRequestOrigin(new Headers({ host: 'localhost:3000' }), 'http://localhost:3000'), 'http://localhost:3000');
    assert.equal(publicRequestOrigin(new Headers({ 'x-forwarded-host': 'evil.com/path' }), 'http://localhost:3000'), 'http://localhost:3000');
    assert.equal(publicRequestOrigin(new Headers({ 'x-forwarded-host': 'a.example.com', 'x-forwarded-proto': 'javascript' }), 'http://localhost:3000'), 'http://a.example.com');
  });

  await t.test('on Render, RENDER_EXTERNAL_URL wins over a localhost app URL even if proxy headers are missing', () => {
    const renderUrl = 'https://market-place-intellegence.onrender.com';
    assert.equal(resolveAppOrigin('http://localhost:3000', 'http://localhost:10000', renderUrl), renderUrl);
    assert.equal(resolveAppOrigin(undefined, 'http://localhost:10000', renderUrl), renderUrl);
    assert.equal(resolveAppOrigin('https://app.marketpulse.ai', 'http://localhost:10000', renderUrl), 'https://app.marketpulse.ai');
    assert.equal(resolveAppOrigin('http://localhost:3000', 'http://localhost:3000', undefined), 'http://localhost:3000');
  });

  await t.test('a localhost app URL is ignored on a deployed host, so Google returns to the real site', () => {
    assert.equal(resolveAppOrigin('http://localhost:3000', 'https://app.marketpulse.ai'), 'https://app.marketpulse.ai');
    assert.equal(resolveAppOrigin('http://127.0.0.1:3000', 'https://app.marketpulse.ai'), 'https://app.marketpulse.ai');
    assert.equal(resolveAppOrigin('http://localhost:3000', 'http://localhost:3000'), 'http://localhost:3000');
    assert.equal(resolveAppOrigin('https://app.marketpulse.ai', 'http://localhost:3000'), 'https://app.marketpulse.ai');
  });

  await t.test('links a verified Google email to an existing account, otherwise creates one', () => {
    assert.deepEqual(
      decideGoogleAccount({
        bySub: { id: 'user-sub', status: 'active', email: 'ada@brand.in' },
        byEmail: null,
        sub: 'google-sub-1',
      }),
      { action: 'login', userId: 'user-sub' }
    );

    assert.deepEqual(
      decideGoogleAccount({
        bySub: null,
        byEmail: { id: 'user-email', status: 'active', googleSub: null },
        sub: 'google-sub-1',
      }),
      { action: 'link', userId: 'user-email' }
    );

    assert.deepEqual(
      decideGoogleAccount({
        bySub: null,
        byEmail: { id: 'user-email', status: 'active', googleSub: 'other-sub' },
        sub: 'google-sub-1',
      }),
      { action: 'conflict' }
    );

    assert.deepEqual(
      decideGoogleAccount({
        bySub: { id: 'user-sub', status: 'disabled', email: 'ada@brand.in' },
        byEmail: null,
        sub: 'google-sub-1',
      }),
      { action: 'inactive' }
    );

    assert.deepEqual(
      decideGoogleAccount({ bySub: null, byEmail: null, sub: 'google-sub-1' }),
      { action: 'create' }
    );
  });

  await t.test('a Google identity with no account goes to signup to fill details', () => {
    assert.equal(googleNewUserPath('create'), '/signup');
    assert.equal(googleNewUserPath('login'), '/dashboard');
    assert.equal(googleNewUserPath('link'), '/dashboard');
  });
});
