/**
 * Senior DB smoke test against live Supabase via Prisma.
 * Exits 1 on any failure. Leaves no leftover rows (cleans temp data).
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const prisma = new PrismaClient();
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

test('DB smoke: connection + migrate history', async () => {
  const one = await prisma.$queryRaw`SELECT 1::int AS ok`;
  assert.equal(one[0].ok, 1);

  const migrations = await prisma.$queryRaw`
    SELECT migration_name, finished_at IS NOT NULL AS applied
    FROM "_prisma_migrations"
    ORDER BY started_at
  `;
  assert.ok(migrations.length >= 3, `expected >=3 migrations, got ${migrations.length}`);
  assert.ok(migrations.every((m) => m.applied), 'all migrations must be finished');
});

test('DB smoke: native types (uuid / varchar / int money)', async () => {
  const rows = await prisma.$queryRaw`
    SELECT table_name, column_name, udt_name, character_maximum_length
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (
        (column_name = 'id' AND table_name IN ('User','Plan','Payment','Order','Workspace','Wallet'))
        OR (table_name = 'Payment' AND column_name IN ('amountMinor','providerPaymentId','currency','status'))
        OR (table_name = 'User' AND column_name IN ('email','status'))
        OR (table_name = 'Plan' AND column_name IN ('priceMinor','currency'))
      )
  `;
  const map = Object.fromEntries(rows.map((r) => [`${r.table_name}.${r.column_name}`, r]));

  for (const t of ['User', 'Plan', 'Payment', 'Order', 'Workspace', 'Wallet']) {
    assert.equal(map[`${t}.id`].udt_name, 'uuid', `${t}.id`);
  }
  assert.equal(map['Payment.amountMinor'].udt_name, 'int4');
  assert.equal(map['Plan.priceMinor'].udt_name, 'int4');
  assert.equal(map['Payment.providerPaymentId'].udt_name, 'varchar');
  assert.equal(map['Payment.currency'].character_maximum_length, 3);
  assert.equal(map['User.email'].udt_name, 'varchar');
});

test('DB smoke: RLS enabled on all public app tables', async () => {
  const tables = await prisma.$queryRaw`
    SELECT c.relname AS table_name, c.relrowsecurity AS rls
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
      AND c.relname NOT LIKE '_prisma%'
  `;
  assert.ok(tables.length >= 20, `expected many tables, got ${tables.length}`);
  const off = tables.filter((t) => !t.rls).map((t) => t.table_name);
  assert.deepEqual(off, [], `RLS disabled on: ${off.join(', ')}`);
});

test('DB smoke: seed integrity (login, plans, packs, workspace)', async () => {
  const user = await prisma.user.findUnique({
    where: { email: 'demo@marketpulse.ai' },
    include: { memberships: { include: { workspace: { include: { wallet: true } } } } },
  });
  assert.ok(user, 'demo user missing');
  assert.match(user.id, UUID_RE);
  assert.equal(user.role, 'platform_admin');
  assert.ok(user.passwordHash);
  assert.equal(await bcrypt.compare('Password123!', user.passwordHash), true);
  assert.ok(user.memberships.length >= 1, 'demo membership missing');
  assert.ok(user.memberships[0].workspace.wallet, 'wallet missing');

  const plans = await prisma.plan.findMany({ orderBy: { priceMinor: 'asc' } });
  assert.equal(plans.length, 3);
  assert.deepEqual(
    plans.map((p) => p.name),
    ['Starter', 'Growth', 'Agency'],
  );
  assert.ok(plans.every((p) => Number.isInteger(p.priceMinor) && p.priceMinor > 0));
  assert.ok(plans.every((p) => UUID_RE.test(p.id)));

  const packs = await prisma.creditPack.count({ where: { active: true } });
  assert.equal(packs, 5);

  const rates = await prisma.creditRate.count();
  assert.ok(rates >= 3, 'credit rates missing');
});

test('DB smoke: FK + unique constraints reject bad writes', async () => {
  await assert.rejects(
    () =>
      prisma.wallet.create({
        data: {
          workspaceId: '00000000-0000-4000-8000-000000000099',
          availableCredits: 1,
        },
      }),
    /Foreign key constraint|P2003/i,
  );

  const existing = await prisma.user.findUnique({ where: { email: 'demo@marketpulse.ai' } });
  await assert.rejects(
    () =>
      prisma.user.create({
        data: {
          email: existing.email,
          name: 'Dup',
          passwordHash: 'x',
        },
      }),
    /Unique constraint|P2002/i,
  );
});

test('DB smoke: CRUD roundtrip + cascade cleanup', async () => {
  const stamp = Date.now();
  const email = `dbtest+${stamp}@marketpulse.ai`;

  const created = await prisma.user.create({
    data: {
      email,
      name: 'DB Smoke',
      passwordHash: await bcrypt.hash('TempPass1!', 10),
      role: 'user',
      status: 'active',
    },
  });
  assert.match(created.id, UUID_RE);

  const ws = await prisma.workspace.create({
    data: {
      name: `Smoke WS ${stamp}`,
      slug: `smoke-${stamp}`,
      ownerUserId: created.id,
      members: { create: { userId: created.id, role: 'owner' } },
      wallet: { create: { availableCredits: 42, reservedCredits: 0 } },
    },
    include: { wallet: true, members: true },
  });
  assert.match(ws.id, UUID_RE);
  assert.equal(ws.wallet.availableCredits, 42);

  const plan = await prisma.plan.findFirst({ where: { name: 'Starter' } });
  const sub = await prisma.subscription.create({
    data: {
      workspaceId: ws.id,
      planId: plan.id,
      status: 'active',
      currentPeriodEnd: new Date(Date.now() + 30 * 86400000),
    },
  });
  assert.match(sub.id, UUID_RE);

  const order = await prisma.order.create({
    data: {
      workspaceId: ws.id,
      orderNumber: `SMOKE-${stamp}`,
      orderType: 'credit_pack',
      status: 'pending_payment',
      subtotalMinor: 19900,
      taxMinor: 0,
      totalMinor: 19900,
      creditsToGrant: 100,
      idempotencyKey: `smoke-idem-${stamp}`,
    },
  });
  const payment = await prisma.payment.create({
    data: {
      workspaceId: ws.id,
      orderId: order.id,
      provider: 'razorpay',
      providerPaymentId: `pay_smoke_${stamp}`,
      status: 'created',
      amountMinor: 19900,
      currency: 'INR',
    },
  });
  assert.equal(typeof payment.amountMinor, 'number');
  assert.match(payment.id, UUID_RE);

  // cascade: deleting workspace removes wallet/order/payment/sub/member
  await prisma.workspace.delete({ where: { id: ws.id } });
  assert.equal(await prisma.wallet.findUnique({ where: { workspaceId: ws.id } }), null);
  assert.equal(await prisma.order.findUnique({ where: { id: order.id } }), null);
  assert.equal(await prisma.payment.findUnique({ where: { id: payment.id } }), null);
  assert.equal(await prisma.subscription.findUnique({ where: { id: sub.id } }), null);

  await prisma.user.delete({ where: { id: created.id } });
  assert.equal(await prisma.user.findUnique({ where: { email } }), null);
});

test('DB smoke: transaction rollback does not persist', async () => {
  const before = await prisma.creditPack.count();
  try {
    await prisma.$transaction(async (tx) => {
      await tx.creditPack.create({
        data: {
          name: `__rollback_${Date.now()}`,
          credits: 1,
          priceMinor: 100,
          currency: 'INR',
          active: false,
          sortOrder: 9999,
        },
      });
      throw new Error('force_rollback');
    });
  } catch (e) {
    assert.equal(e.message, 'force_rollback');
  }
  assert.equal(await prisma.creditPack.count(), before);
});

test('DB smoke: orphan FK counts are zero', async () => {
  const orphans = await prisma.$queryRaw`
    SELECT 'WorkspaceMember.userId' AS issue, count(*)::int AS n
    FROM "WorkspaceMember" wm LEFT JOIN "User" u ON u.id = wm."userId" WHERE u.id IS NULL
    UNION ALL
    SELECT 'Wallet.workspaceId', count(*)::int
    FROM "Wallet" w LEFT JOIN "Workspace" ws ON ws.id = w."workspaceId" WHERE ws.id IS NULL
    UNION ALL
    SELECT 'Subscription.planId', count(*)::int
    FROM "Subscription" s LEFT JOIN "Plan" p ON p.id = s."planId" WHERE p.id IS NULL
    UNION ALL
    SELECT 'Payment.orderId', count(*)::int
    FROM "Payment" pay LEFT JOIN "Order" o ON o.id = pay."orderId" WHERE o.id IS NULL
  `;
  for (const row of orphans) {
    assert.equal(row.n, 0, `orphan rows for ${row.issue}`);
  }
});

test.after(async () => {
  await prisma.$disconnect();
});
