// Mots appris avec leur sens (docs/superpowers/specs/2026-12-23-mots-avec-sens-design.md).
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { fauxStockage, horloge, hasard, T0, HOUR, DAY } from './_outils.js';
fauxStockage();
const { S, fresh, replaceState } = await import('../../src/core/state.js');
const { nextDue } = await import('../../src/core/srs.js');
const V = await import('../../src/core/vocab.js');
const { WORD, WORDS } = await import('../../src/data/words.js');
const { THEMES, THEME } = await import('../../src/data/themes.js');
const { UN, unitItems } = await import('../../src/data/kana.js');
const { parAppareil, soundKey } = await import('../../src/core/sound.js');

/** Tous les kana de ces unités appris. */
const apprendre = (...us) => {
  for (const u of us) for (const c of unitItems(UN[u])) S.learned[c] = { box: 1, due: T0 + DAY };
};
beforeEach(() => {
  horloge();
  replaceState(fresh());
});
afterEach(() => mock.timers.reset());

test('à apprendre : les mots lisibles du thème, dans son ordre, sans ceux déjà appris', () => {
  assert.deepEqual(V.aApprendre('payer'), []);
  apprendre('h1');
  assert.deepEqual(V.aApprendre('payer'), ['いくら', 'えん', 'おかね', 'ふくろ', 'みせ', 'これ', 'それ']);
  V.apprend(['いくら', 'これ']);
  assert.deepEqual(V.aApprendre('payer'), ['えん', 'おかね', 'ふくろ', 'みせ', 'それ']);
});

test('apprendre : niveau 1, à revoir dans 4 h ; un mot déjà appris garde son niveau', () => {
  S.vocab.えん = { box: 4, due: T0 + 9 * DAY };
  V.apprend(['いくら', 'えん']);
  assert.deepEqual(S.vocab, { いくら: { box: 1, due: T0 + 4 * HOUR }, えん: { box: 4, due: T0 + 9 * DAY } });
});

test('proposition : cinq mots du premier thème qui en a au moins trois', () => {
  assert.equal(V.proposition(), null);
  apprendre('h1');
  assert.deepEqual(V.proposition(), {
    id: 'saluer',
    mots: V.aApprendre('saluer').slice(0, 5),
  });
  V.apprend(V.aApprendre('saluer').slice(0, 5)); // il n'en reste qu'un : on passe au thème suivant
  assert.equal(V.proposition().id, 'table');
});

test('proposition : s’il ne reste que des thèmes avec un ou deux mots, le premier d’entre eux', () => {
  apprendre('h1');
  for (const t of THEMES) V.apprend(V.aApprendre(t.id).slice(t.id === 'corps' ? 2 : 0));
  assert.equal(V.proposition().id, 'corps');
  assert.equal(V.proposition().mots.length, 2);
  V.apprend(V.aApprendre('corps'));
  assert.equal(V.proposition(), null);
});

test('ce qui ouvre un thème : la première unité qui rend un de ses mots lisible', () => {
  assert.equal(V.ouvertPar('saluer'), 'h1');
  assert.equal(V.ouvertPar('boissons'), 'h2'); // みず
  for (const t of THEMES) assert.ok(UN[V.ouvertPar(t.id)], t.t);
});

test('sens proches : jamais deux réponses acceptables', () => {
  const f = j => WORD[j].f;
  assert.equal(V.memeSens(f('ミルク'), f('ぎゅうにゅう')), true);
  assert.equal(V.memeSens(f('コーヒー'), f('カフェ')), true);
  assert.equal(V.memeSens(f('おはよう'), f('こんにちは')), true);
  assert.equal(V.memeSens(f('わたし'), f('わたしは')), true);
  assert.equal(V.memeSens(f('ちず'), f('カード')), false);
  assert.equal(V.memeSens(f('これ'), f('それ')), false);
  assert.equal(V.memeSens(f('さん'), f('みっつ')), true, '3 et 3 (objets)');
  assert.equal(V.memeSens(f('せん'), f('いち')), false);
});

test('choix : quatre mots dont le bon, aucun de sens proche, du même thème d’abord', () => {
  const rnd = hasard(3);
  apprendre('h1');
  for (const w of WORDS)
    for (let k = 0; k < 6; k++) {
      const o = V.choixMot(w.j, new Set(), rnd);
      assert.equal(o.length, 4, w.j);
      assert.equal(new Set(o).size, 4, w.j);
      assert.ok(o.includes(w.j));
      const autres = o.filter(j => j !== w.j);
      for (const j of autres) assert.ok(!V.memeSens(WORD[j].f, w.f), `${w.j} / ${j}`);
      for (const [a, b] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ])
        assert.ok(!V.memeSens(WORD[autres[a]].f, WORD[autres[b]].f), `${w.j} : ${autres}`);
    }
  const o = V.choixMot('ふくろ', new Set(['いくら', 'えん', 'おかね', 'ふくろ', 'みせ']), rnd);
  for (const j of o) assert.ok(['いくら', 'えん', 'おかね', 'ふくろ', 'みせ'].includes(j), j);
  assert.ok(V.choixMot('こえ', new Set(), rnd).every(j => THEME.corps.m.includes(j)));
});

test('choix : la place de la bonne réponse change', () => {
  const rnd = hasard(5),
    vus = new Set();
  for (let k = 0; k < 40; k++) vus.add(V.choixMot('ふくろ', new Set(), rnd).indexOf('ふくろ'));
  assert.deepEqual([...vus].sort(), [0, 1, 2, 3]);
});

test('séance : chaque mot lu, puis chaque mot entendu ; sans son possible, à partir du français', () => {
  const js = ['いくら', 'えん', 'おかね'];
  const q = V.seance(js, true, hasard(1));
  assert.deepEqual(
    q.map(x => x.type),
    ['vsens', 'vsens', 'vsens', 'vson', 'vson', 'vson'],
  );
  for (const d of [0, 3])
    assert.deepEqual(
      q
        .slice(d, d + 3)
        .map(x => x.c)
        .sort(),
      [...js].sort(),
    );
  assert.ok(q.every(x => x.o.length === 4 && x.o.includes(x.c)));
  assert.deepEqual([...new Set(V.seance(js, false, hasard(1)).map(x => x.type))], ['vsens', 'vmot']);
});

test('un mot que la synthèse dit mal n’est jamais une question à l’oreille', () => {
  const q = V.seance(['こんにゃく', 'さかな'], true, hasard(1));
  assert.deepEqual(
    q.filter(x => x.c === 'こんにゃく').map(x => x.type),
    ['vsens', 'vmot'],
  );
  assert.deepEqual(
    q.filter(x => x.c === 'さかな').map(x => x.type),
    ['vsens', 'vson'],
  );
  S.vocab = { こんにゃく: { box: 2, due: 0 }, さかな: { box: 2, due: 0 } };
  assert.equal(V.revision('こんにゃく', true, hasard(1)).type, 'vmot');
  assert.equal(V.revision('さかな', true, hasard(1)).type, 'vson');
  assert.equal(V.revision('さかな', false, hasard(1)).type, 'vmot');
  assert.equal(parAppareil('こんにゃく'), true, 'l’appareil le dit à la place, s’il a une voix japonaise');
  assert.equal(parAppareil('さかな'), false);
});

test('question de révision : lire au niveau 1, écouter au niveau 2, puis les trois', () => {
  const rnd = hasard(2);
  assert.equal(V.typeMot(1, true, rnd), 'vsens');
  assert.equal(V.typeMot(2, true, rnd), 'vson');
  assert.equal(V.typeMot(2, false, rnd), 'vmot');
  const t = new Set();
  for (let k = 0; k < 60; k++) t.add(V.typeMot(4, true, rnd));
  assert.deepEqual([...t].sort(), ['vmot', 'vsens', 'vson']);
  for (let k = 0; k < 60; k++) assert.notEqual(V.typeMot(5, false, rnd), 'vson');
});

test('noter un mot : mêmes règles que les kana, sans toucher au kana qui s’écrit pareil', () => {
  S.learned.き = { box: 5, due: T0 - HOUR };
  S.vocab.き = { box: 2, due: T0 };
  V.noterMot('き', true);
  assert.deepEqual(S.vocab.き, { box: 3, due: T0 + 3 * DAY });
  V.noterMot('き', true); // en avance : rien ne change
  assert.equal(S.vocab.き.box, 3);
  V.noterMot('き', false);
  assert.deepEqual(S.vocab.き, { box: 1, due: T0 + 4 * HOUR, lapse: T0 });
  assert.deepEqual(S.learned.き, { box: 5, due: T0 - HOUR });
  V.noterMot('いえ', true); // jamais appris : rien
  assert.equal(S.vocab.いえ, undefined);
});

test('à réviser : kana et mots ensemble, du plus en retard au moins en retard', () => {
  S.learned.あ = { box: 1, due: T0 - 2 * HOUR };
  S.learned.い = { box: 1, due: T0 + HOUR };
  S.vocab.いえ = { box: 1, due: T0 - 3 * HOUR };
  S.vocab.うえ = { box: 1, due: T0 - HOUR };
  S.vocab.あお = { box: 1, due: T0 + HOUR };
  assert.deepEqual(V.aReviser(), [
    { c: 'いえ', mot: true },
    { c: 'あ', mot: false },
    { c: 'うえ', mot: true },
  ]);
  assert.deepEqual(V.motsDus(), ['いえ', 'うえ']);
});

test('un mot venu d’une version plus récente est gardé, sans être proposé', () => {
  S.vocab.みらい = { box: 1, due: T0 - HOUR };
  S.vocab.constructor = { box: 1, due: T0 - HOUR };
  assert.deepEqual(V.connus(), []);
  assert.deepEqual(V.motsDus(), []);
  assert.ok(S.vocab.みらい);
});

test('prochaine révision : la plus proche, mots compris', () => {
  S.learned.あ = { box: 1, due: T0 + 9 * HOUR };
  S.vocab.いえ = { box: 1, due: T0 + 3 * HOUR };
  assert.equal(nextDue(), 'Prochaine révision dans 3 h.');
});

test('phrase d’exemple : une réplique ou une phrase de Hanko où le mot est entier, avec son son', () => {
  const x = V.exemple('いくら');
  assert.deepEqual(x, {
    j: 'すみません、これ は いくら ですか。',
    f: 'Pardon, c’est combien ?',
    son: '@d-prix-01',
    titre: 'Combien ça coûte ?',
  });
  assert.equal(V.exemple('はい')?.j.startsWith('はい'), true);
  assert.equal(V.exemple('ぴょんぴょん'), null);
  assert.equal(V.exemple('に'), null, 'に : la particule n’est pas le nombre 2');
  let n = 0;
  for (const w of WORDS) {
    const e = V.exemple(w.j);
    if (!e) continue;
    n++;
    assert.ok(e.j.split(/[ 、。？]+/).includes(w.j), `${w.j} : ${e.j}`);
    assert.ok(e.f && soundKey(e.son) === e.son, `${w.j} : son ${e.son}`);
  }
  assert.ok(n >= 40, `${n} mots avec une phrase`);
});
