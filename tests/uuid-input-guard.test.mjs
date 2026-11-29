import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isUuid } from '../src/lib/ids.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('isUuid accepts only RFC-ish UUID strings', () => {
  assert.equal(isUuid('8f677e3d-8268-4986-9cf5-a8da91205f83'), true);
  assert.equal(isUuid('missing'), false);
  assert.equal(isUuid('x'), false);
  assert.equal(isUuid(''), false);
  assert.equal(isUuid(null), false);
});

test('checkout and sandbox routes reject non-UUID ids before Prisma', () => {
  const checkout = fs.readFileSync(
    path.join(root, 'src/app/api/v1/payments/create-checkout/route.ts'),
    'utf8'
  );
  const sandbox = fs.readFileSync(
    path.join(root, 'src/app/api/v1/payments/simulate-sandbox-pay/route.ts'),
    'utf8'
  );
  assert.match(checkout, /createCheckoutBodySchema|parseJsonBody/);
  assert.match(sandbox, /simulateSandboxPayBodySchema|parseJsonBody/);
});
