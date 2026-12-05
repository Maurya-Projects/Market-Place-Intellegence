import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/lib/prisma.ts';
import { parseListQuery } from '../src/lib/http/list-query.ts';

test('paged product reads return only the current view and stay fast under load', async () => {
  const stamp = Date.now();
  const user = await prisma.user.findFirst();
  assert.ok(user);

  const ws = await prisma.workspace.create({
    data: {
      name: `List Page WS ${stamp}`,
      slug: `list-page-ws-${stamp}`,
      ownerUserId: user.id,
    },
  });

  try {
    const rows = Array.from({ length: 80 }, (_, i) => ({
      workspaceId: ws.id,
      marketplace: i % 2 === 0 ? 'AMAZON_IN' : 'FLIPKART',
      identifier: `S${String(stamp).slice(-6)}${String(i).padStart(3, '0')}`,
      title: `Stress SKU ${i}`,
      brand: i < 40 ? 'SleepyHug' : 'Wakefit',
      productType: i % 5 === 0 ? 'competitor' : 'own',
      createdBy: user.id,
    }));
    await prisma.product.createMany({ data: rows });

    const where = { workspaceId: ws.id, status: 'active' };
    const page1 = parseListQuery(new URLSearchParams('page=1&limit=25'));
    const page2 = parseListQuery(new URLSearchParams('page=2&limit=25'));
    const page4 = parseListQuery(new URLSearchParams('page=4&limit=25'));

    const started = Date.now();
    const [total, first, second, last, amazonView] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page1.offset,
        take: page1.limit,
        select: { id: true, identifier: true },
      }),
      prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page2.offset,
        take: page2.limit,
        select: { id: true },
      }),
      prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page4.offset,
        take: page4.limit,
        select: { id: true },
      }),
      prisma.product.findMany({
        where: { ...where, marketplace: 'AMAZON_IN' },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 25,
        select: { id: true, marketplace: true },
      }),
    ]);
    const elapsedMs = Date.now() - started;

    assert.equal(total, 80);
    assert.equal(first.length, 25);
    assert.equal(second.length, 25);
    assert.equal(last.length, 5);

    const firstIds = new Set(first.map((row) => row.id));
    const secondIds = new Set(second.map((row) => row.id));
    for (const id of secondIds) {
      assert.equal(firstIds.has(id), false, 'next page must not repeat the current view');
    }

    assert.ok(amazonView.every((row) => row.marketplace === 'AMAZON_IN'));
    assert.ok(elapsedMs < 4000, `paged reads took ${elapsedMs}ms`);

    for (let round = 0; round < 3; round += 1) {
      const again = await prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page1.offset,
        take: page1.limit,
        select: { identifier: true },
      });
      assert.deepEqual(
        again.map((row) => row.identifier),
        first.map((row) => row.identifier)
      );
    }
  } finally {
    await prisma.workspace.delete({ where: { id: ws.id } });
  }
});
