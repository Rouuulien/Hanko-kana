import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../../src/data/kana.js';
import { LOOKALIKE } from '../../src/data/lookalike.js';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { pairKey, lookalikes, noteMix, confusions, duelQueue } from '../../src/core/duels.js';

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

const neuf = (learned = [], mix = {}) => {
  replaceState(fresh());
  for (const c of learned) S.learned[c] = { box: 2, due: 0 };
  Object.assign(S.mix, mix);
};
const avecDate = (t, f) => {
  const d = Date.now;
  Date.now = () => t;
  try {
    f();
  } finally {
    Date.now = d;
  }
};

test('pairKey : clé triée, la même dans les deux sens', () => {
  assert.equal(pairKey('ツ', 'シ'), 'シ|ツ');
  assert.equal(pairKey('シ', 'ツ'), 'シ|ツ');
});

test('lookalikes : les autres kana des groupes, sans le kana lui-même', () => {
  assert.ok(lookalikes('ね').includes('わ') && lookalikes('ね').includes('れ'));
  assert.ok(lookalikes('ク').includes('タ') && lookalikes('ク').includes('ケ'));
  assert.ok(!lookalikes('あ').includes('あ'));
  assert.deepEqual(lookalikes('ん'), []);
});

test('noteMix : erreurs, victoires, sortie de la liste à 3 victoires d’affilée', () => {
  neuf();
  avecDate(100, () => noteMix('シ', 'ツ', false));
  noteMix('ツ', 'シ', false);
  assert.deepEqual({ ...S.mix['シ|ツ'], at: 0 }, { n: 2, w: 0, at: 0 });
  avecDate(200, () => noteMix('シ', 'ツ', true));
  assert.deepEqual(S.mix['シ|ツ'], { n: 2, w: 1, at: 200 });
  noteMix('シ', 'ツ', false);
  assert.equal(S.mix['シ|ツ'].w, 0, 'une erreur remet les victoires à zéro');
  assert.equal(S.mix['シ|ツ'].n, 3);
  noteMix('シ', 'ツ', true);
  noteMix('ツ', 'シ', true);
  assert.deepEqual({ ...S.mix['シ|ツ'], at: 0 }, { n: 3, w: 2, at: 0 });
  avecDate(300, () => noteMix('シ', 'ツ', true));
  assert.deepEqual(S.mix['シ|ツ'], { n: 0, w: 0, at: 300 }, 'sortie de la liste, entrée gardée');
});

test('noteMix : une victoire sur une paire jamais confondue n’écrit rien', () => {
  neuf();
  noteMix('ソ', 'ン', true);
  assert.deepEqual(S.mix, {});
  neuf([], { 'ソ|ン': { n: 0, w: 0, at: 5 } });
  noteMix('ソ', 'ン', true);
  assert.deepEqual(S.mix['ソ|ン'], { n: 0, w: 0, at: 5 });
});

test('confusions : n > 0, la plus fréquente puis la plus récente d’abord', () => {
  neuf([], {
    'シ|ツ': { n: 1, w: 0, at: 1 },
    'ぬ|め': { n: 3, w: 0, at: 1 },
    'ソ|ン': { n: 0, w: 0, at: 9 },
    'る|ろ': { n: 1, w: 0, at: 5 },
    'x|y': { n: 9, w: 0, at: 9 },
    あ: { n: 9, w: 0, at: 9 },
  });
  assert.deepEqual(
    confusions().map(p => [p.a, p.b, p.n]),
    [
      ['ぬ', 'め', 3],
      ['る', 'ろ', 1],
      ['シ', 'ツ', 1],
    ],
  );
});

test('duelQueue : vide sans paire, 12 duels à deux options dès qu’une paire existe', () => {
  neuf(['あ', 'か']);
  assert.deepEqual(duelQueue(), []);
  neuf([], { 'ぬ|め': { n: 1, w: 0, at: 1 } });
  const q = duelQueue();
  assert.equal(q.length, 12, 'une confusion suffit, même sur des kana non appris');
  for (const x of q) {
    assert.equal(x.o.length, 2);
    assert.deepEqual([...x.o].sort(), [x.c, x.foe].sort());
    assert.ok(['r2k', 'k2r'].includes(x.type));
    assert.deepEqual([x.c, x.foe].sort(), ['ぬ', 'め']);
  }
});

test('duelQueue : confusions et paires classiques parmi les kana appris, chaque kana demandé', () => {
  neuf(['シ', 'ツ', 'ソ', 'ン', 'カ', 'ト', 'ヘ', 'ロ', 'ヨ', 'ヒ'], { 'ぬ|め': { n: 2, w: 0, at: 1 } });
  const q = duelQueue();
  assert.equal(q.length, 12);
  const keys = new Set(q.map(x => pairKey(x.c, x.foe)));
  assert.deepEqual([...keys].sort(), ['ぬ|め', 'シ|ツ', 'ソ|ン'].sort());
  for (const c of ['ぬ', 'め', 'シ', 'ツ', 'ソ', 'ン'])
    assert.ok(
      q.some(x => x.c === c),
      c,
    );
});

test('duelQueue : une seule paire (シ et ツ appris) → 12 duels, 6 pour chaque kana', () => {
  neuf(['シ', 'ツ', 'あ']);
  const q = duelQueue();
  assert.equal(q.length, 12);
  assert.equal(q.filter(x => x.c === 'シ').length, 6);
  assert.equal(q.filter(x => x.c === 'ツ').length, 6);
});
