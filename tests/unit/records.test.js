import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beats } from '../../src/core/records.js';
import { merge } from '../../src/core/merge.js';
import { fresh } from '../../src/core/state.js';

const K = 'brush-h-10-L2';

test('Pinceau : la justesse passe avant la vitesse', () => {
  const old = { ms: 60000, n: 10, acc: 90 };
  assert.equal(beats(K, { ms: 30000, n: 10, acc: 60 }, old), false, 'plus rapide mais moins juste');
  assert.equal(beats(K, { ms: 90000, n: 10, acc: 100 }, old), true, 'plus juste, même plus lent');
  assert.equal(beats(K, { ms: 50000, n: 10, acc: 90 }, old), true, 'aussi juste et plus rapide');
  assert.equal(beats(K, { ms: 60000, n: 10, acc: 90 }, old), false, 'identique');
  assert.equal(beats(K, { ms: 99000, n: 12, acc: 10 }, old), true, 'autre nombre de kana : remplace');
  assert.equal(beats(K, { ms: 1, n: 10, acc: 1 }, undefined), true, 'premier record');
});

test('Rafale : règles inchangées', () => {
  assert.equal(beats('deck-h-all', { ms: 30000, n: 46, acc: 50 }, { ms: 40000, n: 46, acc: 100 }), true);
  assert.equal(beats('time-h-all-60', { kpm: 40, acc: 80 }, { kpm: 30, acc: 100 }), true);
  assert.equal(beats('time-h-all-60', { kpm: 30, acc: 100 }, { kpm: 40, acc: 80 }), false);
});

test('fusion : un record Pinceau plus rapide mais moins juste ne gagne pas', () => {
  const a = { ...fresh(), best: { [K]: { ms: 60000, n: 10, acc: 90 } }, at: 1 },
    b = { ...fresh(), best: { [K]: { ms: 30000, n: 10, acc: 60 } }, at: 2 };
  assert.deepEqual(merge(a, b).best[K], { ms: 60000, n: 10, acc: 90 });
  assert.deepEqual(merge(b, a).best[K], { ms: 60000, n: 10, acc: 90 });
});
