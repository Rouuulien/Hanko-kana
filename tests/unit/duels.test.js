import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../../src/data/kana.js';
import { LOOKALIKE } from '../../src/data/lookalike.js';

test('sosies : chaque groupe a une aide, des kana existants de même écriture et de lectures différentes', () => {
  assert.ok(LOOKALIKE.length >= 20);
  for (const g of LOOKALIKE) {
    assert.ok(g.k.length >= 2 && g.hint.length > 10, g.k.join());
    for (const c of g.k) assert.ok(ITEMS[c], c);
    assert.equal(new Set(g.k.map(c => ITEMS[c].s)).size, 1, g.k.join());
    assert.equal(new Set(g.k.map(c => ITEMS[c].r)).size, g.k.length, g.k.join());
  }
  for (const c of ['シ', 'ツ', 'ソ', 'ン', 'ぬ', 'め', 'わ', 'ね', 'れ', 'ば', 'ぱ', 'バ', 'パ'])
    assert.ok(
      LOOKALIKE.some(g => g.k.includes(c)),
      c,
    );
});
