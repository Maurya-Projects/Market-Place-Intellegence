import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const walletSrc = fs.readFileSync(path.join(root, 'src', 'lib', 'billing', 'wallet.ts'), 'utf8');

test('atomicReserveCredits uses conditional wallet update to prevent overspend races', () => {
  // Root cause: read-then-write without a balance predicate lets two concurrent
  // reservations both pass when only one should. updateMany/decrement with gte
  // makes the check and debit one database operation.
  const reserveFn = walletSrc.slice(walletSrc.indexOf('async function atomicReserveCredits'));
  const settleStart = reserveFn.indexOf('async function atomicSettleAndRelease');
  const body = settleStart === -1 ? reserveFn : reserveFn.slice(0, settleStart);
  assert.ok(body.includes('updateMany'));
  assert.ok(body.includes('availableCredits: { gte: creditsRequired }'));
});

test('atomicDebitCredits uses conditional wallet update to prevent overspend races', () => {
  const debitFn = walletSrc.slice(walletSrc.indexOf('async function atomicDebitCredits'));
  const refundStart = debitFn.indexOf('async function atomicRefundCredits');
  const body = refundStart === -1 ? debitFn : debitFn.slice(0, refundStart);
  assert.ok(body.includes('updateMany'));
  assert.ok(body.includes('availableCredits: { gte: credits }'));
});
