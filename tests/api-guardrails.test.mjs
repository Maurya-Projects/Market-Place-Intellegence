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

test('Fetch page header removes Live Connected and 50x hype', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'app', 'dashboard', 'fetch', 'page.tsx'), 'utf8');
  assert.doesNotMatch(src, /Live Connected|50x\s*(Batch|Concurrency|Engine)/i);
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
