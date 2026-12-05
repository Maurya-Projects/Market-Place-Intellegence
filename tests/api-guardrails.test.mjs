import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function readApi(relPath) {
  return fs.readFileSync(path.join(root, 'src', 'app', 'api', 'v1', relPath), 'utf8');
}

test('product PATCH/DELETE enforce edit_catalog (viewers must not mutate catalog)', () => {
  const src = readApi(path.join('products', '[id]', 'route.ts'));
  assert.match(src, /hasPermission\([^,]+,\s*['"]edit_catalog['"]\)/);
  assert.match(src, /export async function PATCH/);
  assert.match(src, /export async function DELETE/);
});

test('competitor-mapping mutate routes enforce edit_catalog', () => {
  const postSrc = readApi(path.join('competitor-mappings', 'route.ts'));
  const delSrc = readApi(path.join('competitor-mappings', '[id]', 'route.ts'));
  assert.match(postSrc, /hasPermission\([^,]+,\s*['"]edit_catalog['"]\)/);
  assert.match(delSrc, /hasPermission\([^,]+,\s*['"]edit_catalog['"]\)/);
});

test('checkout create enforces manage_billing', () => {
  const src = readApi(path.join('payments', 'create-checkout', 'route.ts'));
  assert.match(src, /hasPermission\([^,]+,\s*['"]manage_billing['"]\)/);
});

test('sandbox simulate-pay is blocked in production', () => {
  const src = readApi(path.join('payments', 'simulate-sandbox-pay', 'route.ts'));
  assert.match(src, /NODE_ENV|isSandboxPaymentSimulationAllowed/);
  assert.match(src, /production|FORBIDDEN|not available/i);
});

test('insights overview route enforces auth and workspace isolation', () => {
  const src = readApi(path.join('insights', 'overview', 'route.ts'));
  assert.match(src, /getAuthContext/);
  assert.match(src, /workspaceId\s*=\s*auth\.workspace\.id|workspaceId:\s*auth\.workspace\.id/);
});

test('AppShell navigation exposes Action Center and Reviews without Live/50x hype', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'components', 'dashboard', 'AppShell.tsx'), 'utf8');
  assert.match(src, /\/dashboard\/actions/);
  assert.match(src, /\/dashboard\/reviews/);
  assert.doesNotMatch(src, /50x|\bLive\b/);
});

test('AppShell keeps the sidebar fixed and only the main pane scrolls', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'components', 'dashboard', 'AppShell.tsx'), 'utf8');
  assert.match(src, /h-dvh/);
  assert.match(src, /fixed inset-0/);
  assert.match(src, /overflow-y-auto overflow-x-hidden/);
  assert.doesNotMatch(src, /p-3 flex-1 overflow-y-auto/);
  assert.doesNotMatch(src, /min-h-screen flex flex-col/);
});

test('AppShell left chip opens a workspace menu separate from the profile menu', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'components', 'dashboard', 'AppShell.tsx'), 'utf8');
  assert.match(src, /workspaceMenuOpen/);
  assert.match(src, /profileMenuOpen/);
  assert.match(src, /Switch workspace/);
  assert.match(src, /workspaceRoleLabel/);
});

test('workspace create API enforces owned-workspace quota', () => {
  const src = readApi(path.join('workspaces', 'route.ts'));
  assert.match(src, /getOwnedWorkspaceQuota/);
  assert.match(src, /WORKSPACE_LIMIT/);
});

test('workspace DELETE is owner-only and hard-deletes the tenant row', () => {
  const src = readApi(path.join('workspaces', '[id]', 'route.ts'));
  assert.match(src, /export async function DELETE/);
  assert.match(src, /role === ['"]owner['"]/);
  assert.match(src, /prisma\.workspace\.delete/);
  assert.match(src, /setSessionCookies|TOKEN_COOKIE_NAME/);

  const settings = fs.readFileSync(
    path.join(root, 'src', 'app', 'dashboard', 'settings', 'page.tsx'),
    'utf8'
  );
  assert.match(settings, /Delete workspace/);
  assert.match(settings, /method:\s*['"]DELETE['"]/);
});

test('Fetch page header removes Live Connected and 50x hype', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'app', 'dashboard', 'fetch', 'page.tsx'), 'utf8');
  assert.doesNotMatch(src, /Live Connected|50x\s*(Batch|Concurrency|Engine)/i);
});

test('paid monthly checkout activates a workspace subscription used by quota', () => {
  const payments = fs.readFileSync(path.join(root, 'src', 'lib', 'payments', 'razorpay.ts'), 'utf8');
  assert.match(payments, /activatePaidSubscription/);
  assert.match(payments, /planId/);

  const quota = fs.readFileSync(path.join(root, 'src', 'lib', 'permissions.ts'), 'utf8');
  assert.match(quota, /activatePaidSubscription/);

  const shell = fs.readFileSync(path.join(root, 'src', 'components', 'dashboard', 'AppShell.tsx'), 'utf8');
  assert.match(shell, /installApiCache/);
});

test('checkout catalog follows packs vs monthly plans instead of hardcoding credit packs', () => {
  const modal = fs.readFileSync(
    path.join(root, 'src', 'components', 'billing', 'CheckoutModal.tsx'),
    'utf8'
  );
  assert.match(modal, /catalog\?:?\s*['"]packs['"]\s*\|\s*['"]plans['"]/);
  assert.match(modal, /\/api\/v1\/billing\/plans/);
  assert.match(modal, /\/api\/v1\/billing\/credit-packs/);
  assert.match(modal, /planId:\s*selectedPack\.id|planId:\s*selected\.id/);
  assert.match(modal, /Select Monthly Plan|Select plan/i);

  const plansRoute = readApi(path.join('billing', 'plans', 'route.ts'));
  assert.match(plansRoute, /prisma\.plan\.findMany/);
  assert.match(plansRoute, /includedCredits/);

  const billing = fs.readFileSync(
    path.join(root, 'src', 'app', 'dashboard', 'billing', 'page.tsx'),
    'utf8'
  );
  assert.match(billing, /catalog:\s*['"]plans['"]|['"]plans['"]/);
  assert.match(billing, /\/api\/v1\/billing\/plans/);

  const team = fs.readFileSync(path.join(root, 'src', 'app', 'dashboard', 'team', 'page.tsx'), 'utf8');
  assert.match(team, /catalog=["']plans["']/);
  assert.doesNotMatch(team, /preselectedPackId=["']growth["']/);
});

test('Schedules routes enforce auth, workspace isolation, and run_scrapes permission', () => {
  const listCreate = readApi(path.join('schedules', 'route.ts'));
  const itemRoute = readApi(path.join('schedules', '[id]', 'route.ts'));
  const runRoute = readApi(path.join('schedules', '[id]', 'run', 'route.ts'));
  assert.match(listCreate, /getAuthContext/);
  assert.match(listCreate, /hasPermission\([^,]+,\s*['"]run_scrapes['"]\)/);
  assert.match(itemRoute, /workspaceId/);
  assert.match(runRoute, /hasPermission\([^,]+,\s*['"]run_scrapes['"]\)/);

  const appShell = fs.readFileSync(path.join(root, 'src', 'components', 'dashboard', 'AppShell.tsx'), 'utf8');
  assert.match(appShell, /\/dashboard\/schedules/);
});
