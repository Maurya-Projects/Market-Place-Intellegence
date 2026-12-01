import test from 'node:test';
import assert from 'node:assert/strict';
import { createProviderOrder, PaymentOrderError } from '../src/lib/payments/razorpay.ts';

test('Razorpay provider order creation', async (t) => {
  await t.test('rejects amounts below 100 paise without calling Razorpay', async () => {
    let called = false;
    const client = { orders: { create: async () => { called = true; return { id: 'order_x' }; } } };

    await assert.rejects(
      () => createProviderOrder(client, { amountMinor: 99, receipt: 'MP-1' }),
      (err) => err instanceof PaymentOrderError && err.status === 400
    );
    assert.strictEqual(called, false);
  });

  await t.test('surfaces Razorpay API errors as 500 instead of a fake order id', async () => {
    const client = {
      orders: {
        create: async () => {
          throw { statusCode: 401, error: { description: 'Authentication failed' } };
        },
      },
    };

    await assert.rejects(
      () => createProviderOrder(client, { amountMinor: 11682, receipt: 'MP-2' }),
      (err) => err instanceof PaymentOrderError && err.status === 500 && /Authentication failed/.test(err.message)
    );
  });

  await t.test('returns the Razorpay order id and sends paise, INR and receipt', async () => {
    let sent;
    const client = { orders: { create: async (body) => { sent = body; return { id: 'order_abc123' }; } } };

    const id = await createProviderOrder(client, { amountMinor: 11682, receipt: 'MP-3', notes: { workspaceId: 'w1' } });

    assert.strictEqual(id, 'order_abc123');
    assert.strictEqual(sent.amount, 11682);
    assert.strictEqual(sent.currency, 'INR');
    assert.strictEqual(sent.receipt, 'MP-3');
  });
});
