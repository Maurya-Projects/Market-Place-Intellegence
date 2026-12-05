import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listMeta, parseListQuery } from '../src/lib/http/list-query.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('parseListQuery defaults to page 1 and limit 25', () => {
  const q = parseListQuery(new URLSearchParams());
  assert.equal(q.limit, 25);
  assert.equal(q.offset, 0);
  assert.equal(q.page, 1);
});

test('parseListQuery uses page to compute offset and clamps junk values', () => {
  const q = parseListQuery(new URLSearchParams('page=3&limit=10'));
  assert.equal(q.limit, 10);
  assert.equal(q.page, 3);
  assert.equal(q.offset, 20);

  const clamped = parseListQuery(new URLSearchParams('page=-4&limit=9999&offset=abc'));
  assert.equal(clamped.limit, 100);
  assert.equal(clamped.page, 1);
  assert.equal(clamped.offset, 0);
});

test('parseListQuery prefers explicit offset over page', () => {
  const q = parseListQuery(new URLSearchParams('page=9&offset=40&limit=10'));
  assert.equal(q.offset, 40);
  assert.equal(q.limit, 10);
  assert.equal(q.page, 5);
});

test('listMeta reports total, pageCount, and hasMore without leaking extra rows', () => {
  const meta = listMeta({ total: 80, limit: 25, offset: 50, page: 3, requestId: 'req_1' });
  assert.equal(meta.total, 80);
  assert.equal(meta.limit, 25);
  assert.equal(meta.offset, 50);
  assert.equal(meta.page, 3);
  assert.equal(meta.pageCount, 4);
  assert.equal(meta.hasMore, true);
  assert.equal(meta.requestId, 'req_1');

  const last = listMeta({ total: 80, limit: 25, offset: 75, page: 4, requestId: 'req_2' });
  assert.equal(last.hasMore, false);
  assert.equal(last.pageCount, 4);
});

test('list APIs keep one route and page with limit/offset', () => {
  const files = [
    path.join('products', 'route.ts'),
    path.join('scrape-jobs', 'route.ts'),
    path.join('competitor-mappings', 'route.ts'),
    path.join('reviews', 'route.ts'),
    path.join('actions', 'route.ts'),
    path.join('billing', 'ledger', 'route.ts'),
    path.join('billing', 'invoices', 'route.ts'),
    path.join('pricing', 'matrix', 'route.ts'),
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(root, 'src', 'app', 'api', 'v1', rel), 'utf8');
    assert.match(src, /parseListQuery/, `${rel} must reuse parseListQuery`);
    assert.match(src, /skip:\s*offset|skip:\s*page/, `${rel} must skip to the current view`);
    assert.match(src, /take:\s*limit/, `${rel} must limit the current view`);
    assert.match(src, /listMeta/, `${rel} must return page meta on the same route`);
  }
});
