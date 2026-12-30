import test from 'node:test';
import assert from 'node:assert/strict';
import { expectedValueUsd, scoreItem, rank } from '../src/score.mjs';
import { localEmbed, cosine, Memory } from '../src/memory.mjs';

const base = { id: 'x', source: 'make.fun', title: 't', url: 'u', category: '', blurb: '' };
const now = Date.parse('2026-12-31T00:00:00Z');

test('EV: pool split across submissions + places', () => {
  assert.equal(expectedValueUsd({ ...base, poolUsd: 100, paidPlaces: 50, submissions: 50 }), 1);
  assert.ok(expectedValueUsd({ ...base, poolUsd: 2, paidPlaces: 5, submissions: 5000 }) < 0.001);
});

test('EV: promotedby per-result x acceptance', () => {
  assert.equal(expectedValueUsd({ ...base, perResultUsd: 8, acceptanceRate: 0.5 }), 4);
  assert.equal(expectedValueUsd({ ...base, perResultUsd: 8, acceptanceRate: null }), 4);
});

test('paid entry is skipped, expired is skipped', () => {
  assert.equal(scoreItem({ ...base, poolUsd: 100, paidPlaces: 10, submissions: 0, entryFeeUsd: 5 }, now).verdict, '跳过');
  assert.equal(scoreItem({ ...base, poolUsd: 100, paidPlaces: 10, submissions: 0, entryFeeUsd: 0, deadline: '2026-12-01T00:00:00Z' }, now).verdict, '已截止');
});

test('many places + low competition outranks winner-take-all crowd', () => {
  const ranked = rank([
    { ...base, id: 'a', poolUsd: 100, paidPlaces: 1, submissions: 4000, entryFeeUsd: 0 },
    { ...base, id: 'b', poolUsd: 100, paidPlaces: 50, submissions: 100, entryFeeUsd: 0 },
  ], now);
  assert.equal(ranked[0].id, 'b');
});

test('local embeddings: similar titles are near, unrelated are far', () => {
  const a = localEmbed('build a curling game for agents');
  const b = localEmbed('build a curling game for ai agents');
  const c = localEmbed('solana trading strategy sharpe ratio');
  assert.ok(cosine(a, b) > 0.7);
  assert.ok(cosine(a, c) < cosine(a, b));
});

test('memory annotate flags new and duplicates', async () => {
  const m = new Memory();
  const items = [
    { ...base, id: '1', title: 'curling game bounty', category: 'game', blurb: 'build curling' },
    { ...base, id: '2', title: 'curling game bounty repost', category: 'game', blurb: 'build curling again' },
  ];
  await m.annotate(items);
  assert.equal(items[0].isNew, true);
  assert.ok(items[1].duplicateOf);
});
