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
