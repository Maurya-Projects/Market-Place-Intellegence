import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const authSrc = fs.readFileSync(path.join(root, 'src', 'lib', 'auth.ts'), 'utf8');
const razorpaySrc = fs.readFileSync(path.join(root, 'src', 'lib', 'payments', 'razorpay.ts'), 'utf8');

test('JWT_SECRET has no hardcoded production fallback secret', () => {
  assert.doesNotMatch(
    authSrc,
    /JWT_SECRET\s*\|\|\s*['"]marketpulse-secret-key/
  );
});

test('razorpay client loads without CommonJS require() (ESM-safe)', () => {
  assert.match(razorpaySrc, /createRequire\(/);
  assert.doesNotMatch(razorpaySrc, /\brequire\(['"]razorpay['"]\)/);
});
