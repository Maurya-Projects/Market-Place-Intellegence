/**
 * Assert production column types on Supabase/Postgres.
 * Expects: primary key `id` columns are uuid (not text).
 * Money columns stay integer. Provider payment ids stay character (not int).
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const rows = await prisma.$queryRaw`
  SELECT table_name, column_name, data_type, udt_name
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND (
      (column_name = 'id' AND table_name IN (
        'User','Plan','Payment','Order','Workspace','Wallet','Subscription'
      ))
      OR (table_name = 'Payment' AND column_name IN ('amountMinor','providerPaymentId'))
      OR (table_name = 'Plan' AND column_name = 'priceMinor')
    )
  ORDER BY table_name, column_name
`;

const byKey = Object.fromEntries(
  rows.map((r) => [`${r.table_name}.${r.column_name}`, r]),
);

const failures = [];

for (const table of ['User', 'Plan', 'Payment', 'Order', 'Workspace', 'Wallet', 'Subscription']) {
  const col = byKey[`${table}.id`];
  if (!col || col.udt_name !== 'uuid') {
    failures.push(`${table}.id expected uuid, got ${col?.udt_name ?? 'missing'}`);
  }
}

const amount = byKey['Payment.amountMinor'];
if (!amount || amount.udt_name !== 'int4') {
  failures.push(`Payment.amountMinor expected int4, got ${amount?.udt_name ?? 'missing'}`);
}

const price = byKey['Plan.priceMinor'];
if (!price || price.udt_name !== 'int4') {
  failures.push(`Plan.priceMinor expected int4, got ${price?.udt_name ?? 'missing'}`);
}

const providerPay = byKey['Payment.providerPaymentId'];
// Razorpay ids are opaque strings (pay_xxx) — must NOT be integer
if (!providerPay || !['text', 'varchar', 'bpchar'].includes(providerPay.udt_name)) {
  failures.push(
    `Payment.providerPaymentId expected varchar/text, got ${providerPay?.udt_name ?? 'missing'}`,
  );
}

if (failures.length) {
  console.error('SCHEMA TYPE CHECK FAILED:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}

console.log('SCHEMA TYPE CHECK PASSED');
await prisma.$disconnect();
