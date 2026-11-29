import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import {
  RequestValidator,
  ValidationError,
  loginBodySchema,
  createCheckoutBodySchema,
  scrapeJobCreateBodySchema,
  quoteLineItemSchema,
} from '../src/lib/validation/index.ts';
import { Saga } from '../src/lib/saga/saga.ts';

test('RequestValidator rejects invalid login and accepts typed valid input', () => {
  const validator = new RequestValidator(loginBodySchema);
  assert.throws(() => validator.parse({ email: 'bad', password: '' }), ValidationError);
  const ok = validator.parse({ email: 'demo@marketpulse.ai', password: 'Password123!' });
  assert.equal(ok.email, 'demo@marketpulse.ai');
  // compile-time-ish: inferred shape must include email+password
  assert.equal(typeof ok.password, 'string');
});

test('createCheckoutBodySchema requires uuid packId or planId', () => {
  const validator = new RequestValidator(createCheckoutBodySchema);
  assert.throws(() => validator.parse({ packId: 'missing' }), ValidationError);
  const ok = validator.parse({ packId: '8f677e3d-8268-4986-9cf5-a8da91205f83' });
  assert.equal(ok.packId, '8f677e3d-8268-4986-9cf5-a8da91205f83');
});

test('scrape job + quote line item schemas are typed', () => {
  assert.throws(
    () => new RequestValidator(scrapeJobCreateBodySchema).parse({ quoteId: 'x' }),
    ValidationError
  );
  const line = new RequestValidator(quoteLineItemSchema).parse({
    productId: '8f677e3d-8268-4986-9cf5-a8da91205f83',
    marketplace: 'AMAZON_IN',
    identifier: 'B0TESTASIN1',
    pincode: '560001',
    creditsPerTarget: 5,
  });
  assert.equal(line.creditsPerTarget, 5);
  assert.ok(typeof line.productId === 'string');
});

test('Saga compensates completed steps in reverse when a later step fails', async () => {
  const log = [];
  await assert.rejects(
    () =>
      new Saga().run(async (saga) => {
        await saga.step(
          'reserve',
          async () => {
            log.push('reserve');
          },
          async () => {
            log.push('undo-reserve');
          }
        );
        await saga.step(
          'create-job',
          async () => {
            log.push('create-job');
            throw new Error('job write failed');
          },
          async () => {
            log.push('undo-create-job');
          }
        );
      }),
    /job write failed/
  );
  assert.deepEqual(log, ['reserve', 'create-job', 'undo-reserve']);
});

test('Zod schema exports are objects with safeParse', () => {
  for (const schema of [loginBodySchema, createCheckoutBodySchema, scrapeJobCreateBodySchema]) {
    assert.equal(typeof schema.safeParse, 'function');
    assert.ok(schema instanceof z.ZodType || schema._zod || schema.def);
  }
});
