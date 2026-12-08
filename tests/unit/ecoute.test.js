// Logique de l'écoute (src/core/ecoute.js) : piège à l'oreille, confusions S.earMix, files des Duels à l'oreille,
// questions « Quel mot entends-tu ? » des leçons et des révisions.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasard } from './_outils.js';
import { ITEMS } from '../../src/data/kana.js';
import { ENREGISTRES, MOT_E, PAIRES, SONS } from '../../src/data/ecoute.js';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { K2H } from '../../src/util.js';
import { pairKey } from '../../src/core/duels.js';
import {
  memeLecture,
  sosiesSon,
  earOpts,
  earHint,
  noteEar,
  earConfusions,
  earPairs,
  earDuelQueue,
  adversaires,
  wearQueue,
  wearRevue,
} from '../../src/core/ecoute.js';

beforeEach(() => replaceState(fresh()));
const apprends = (/** @type {string[]} */ cs) => cs.forEach(c => (S.learned[c] = { box: 1, due: 0 }));

test('memeLecture : お/を, じ/ぢ, ず/づ, ヲ/オ oui ; す/つ, は/わ non', () => {
  for (const [a, b] of ['おを', 'じぢ', 'ずづ', 'ヲオ']) assert.ok(memeLecture(a, b), a + b);
  for (const [a, b] of ['すつ', 'はわ', 'しち']) assert.ok(!memeLecture(a, b), a + b);
});

test('sosiesSon : groupes de SONS, aussi en katakana', () => {
  assert.deepEqual(sosiesSon('す'), ['つ']);
  assert.deepEqual(sosiesSon('し').sort(), ['ち', 'ひ'].sort());
  assert.deepEqual(sosiesSon('ス'), ['ツ']);
  assert.deepEqual(sosiesSon('か'), []);
});

test('sosiesSon : le r battu (ら/だ, れ/で, ろ/ど) et le h soufflé (は/あ, へ/え, ほ/お, ほ/を), aussi en katakana', () => {
  assert.deepEqual(sosiesSon('れ'), ['で']);
  assert.deepEqual(sosiesSon('ド'), ['ロ']);
  assert.deepEqual(sosiesSon('あ'), ['は']);
  assert.deepEqual(sosiesSon('エ'), ['ヘ']);
  assert.deepEqual(sosiesSon('ほ').sort(), ['お', 'ふ', 'を'].sort());
});

test('ENREGISTRES : exactement les sons enregistrés par une personne (audio/sources.json)', () => {
  const src = JSON.parse(readFileSync(new URL('../../audio/sources.json', import.meta.url), 'utf8'));
  for (const c of Object.keys(ITEMS)) {
    const h = K2H(c);
    assert.equal(ENREGISTRES.has(h), src[h]?.src === 'lingualibre', h);
  }
});

test('adversaires : chaque kana en a au moins un, de la même écriture, d’une autre lecture et de la même voix', () => {
  const src = JSON.parse(readFileSync(new URL('../../audio/sources.json', import.meta.url), 'utf8'));
  const voix = (/** @type {string} */ c) => [src[K2H(c)].src, src[K2H(c)].author, src[K2H(c)].voice].join(' · ');
  for (const c of Object.keys(ITEMS)) {
    const xs = adversaires(c);
    assert.ok(xs.length > 0, `${c} sans adversaire`);
    for (const x of xs) {
      assert.equal(ITEMS[x].s, ITEMS[c].s, `${c}/${x}`);
      assert.ok(!memeLecture(c, x), `${c}/${x}`);
      assert.equal(voix(x), voix(c), `${c}/${x}`);
    }
  }
});

test('adversaires : piège, gorge qui vibre, voyelle voisine, consonne voisine ; ちゃ et フォ en dernier recours', () => {
  const a = (/** @type {string} */ c, /** @type {string[]} */ xs) =>
    xs.forEach(x => assert.ok(adversaires(c).includes(x), `${c} → ${x} (a : ${adversaires(c).join(' ')})`));
  a('か', ['が']);
  a('が', ['か']);
  a('ば', ['は', 'ぱ']);
  a('ふ', ['ほ', 'ぶ']);
  a('ティ', ['ディ']);
  a('う', ['お', 'を']);
  a('い', ['え']);
  a('な', ['ま']);
  a('や', ['わ']);
  a('ん', ['む']);
  a('しゅ', ['ちゅ', 'しょ', 'じゅ']);
  a('を', ['ほ', 'う']);
  a('ちゃ', ['ち']);
  a('フォ', ['ファ']);
  assert.ok(!adversaires('ぱ').includes('は'));
  assert.ok(!adversaires('か').includes('こ'));
  assert.ok(!adversaires('しゃ').includes('ちゃ'), 'deux voix différentes');
});

/** Le son du kana est un enregistrement (pas la synthèse). @param {string} c */
const enregistre = c => ENREGISTRES.has(K2H(c));

test("earPairs : tous les kana appris, chaque kana enregistré est dans une paire ; les pièges d'abord", () => {
  apprends(Object.keys(ITEMS));
  const ps = earPairs();
  const vus = new Set(ps.flat());
  assert.deepEqual(
    Object.keys(ITEMS).filter(c => enregistre(c) && !vus.has(c)),
    [],
  );
  const n = SONS.length * 2;
  assert.ok(ps.slice(0, n).every(([x, y]) => SONS.some(g => g.k.includes(K2H(x)) && g.k.includes(K2H(y)))));
});

test('earPairs : jamais un kana sans enregistrement (combinaisons de synthèse : きゃ, りょ…) ; ちゃ, enregistré, reste', () => {
  apprends(Object.keys(ITEMS));
  const kana = earPairs()
    .flat()
    .filter(c => ITEMS[c]);
  assert.deepEqual(
    kana.filter(c => !enregistre(c)),
    [],
  );
  assert.ok(kana.includes('ちゃ') && kana.includes('チャ'));
});

test('earDuelQueue : tous les kana appris, au moins trois paires pièges par séance', () => {
  apprends(Object.keys(ITEMS));
  for (let s = 1; s <= 10; s++) {
    const q = earDuelQueue(12, hasard(s));
    const paires = new Set(q.map(x => pairKey(x.c, x.foe)));
    const pieges = [...paires].filter(k => {
      const [x, y] = k.split('|');
      return SONS.some(g => g.k.includes(K2H(x)) && g.k.includes(K2H(y)));
    });
    assert.ok(pieges.length >= 3, `séance ${s} : ${[...paires].join(' ')}`);
  }
});

test('earOpts : 4 kana de la même écriture, jamais deux de même lecture', () => {
  const rnd = hasard(7);
  for (const c of Object.keys(ITEMS).filter(c => c.length === 1))
    for (let i = 0; i < 20; i++) {
      const o = earOpts(c, () => false, rnd);
      assert.equal(o.length, 4, c);
      assert.ok(o.includes(c), c);
      assert.equal(new Set(o).size, 4, c);
      for (const x of o) assert.equal(ITEMS[x].s, ITEMS[c].s, `${c} : ${x}`);
      for (let a = 0; a < 4; a++)
        for (let b = a + 1; b < 4; b++) assert.ok(!memeLecture(o[a], o[b]), `${c} : ${o[a]} et ${o[b]}`);
    }
});

test('earOpts : お et を ne sont jamais proposés ensemble, même connus', () => {
  apprends(['お', 'を']);
  const rnd = hasard(3);
  for (let i = 0; i < 200; i++) {
    const o = earOpts('お', x => !!S.learned[x], rnd);
    assert.ok(!o.includes('を'));
  }
});

test("earOpts : le sosie à l'oreille est proposé, un connu d'abord", () => {
  const rnd = hasard(1);
  for (let i = 0; i < 30; i++) {
    assert.ok(earOpts('す', x => x === 'つ', rnd).includes('つ'));
    assert.ok(earOpts('し', x => x === 'ひ', rnd).includes('ひ'));
    assert.ok(earOpts('ス', () => false, rnd).includes('ツ'));
  }
});

test("earHint : l'aide du groupe pour des kana (en katakana pour des katakana), la sorte pour des mots", () => {
  const h = SONS.find(g => g.k.includes('す')).hint;
  assert.equal(earHint('す', 'つ'), h);
  assert.equal(earHint('つ', 'す'), h);
  assert.ok(earHint('ス', 'ツ').includes('ツ'));
  assert.ok(!earHint('ス', 'ツ').includes('つ'));
  assert.ok(earHint('おと', 'おっと').includes('っ'));
  assert.equal(earHint('か', 'ね'), '');
});

test("earHint : une aide pour chaque sorte d'adversaire, dans l'écriture des kana", () => {
  const h = (/** @type {string} */ a, /** @type {string} */ b) => earHint(a, b);
  assert.ok(h('か', 'が').includes('gorge') && h('か', 'が').includes('が'));
  assert.equal(h('が', 'か'), h('か', 'が'));
  assert.ok(h('カ', 'ガ').includes('ガ') && !h('カ', 'ガ').includes('が'));
  assert.ok(h('ぱ', 'ば').includes('gorge'));
  assert.ok(h('は', 'ば').includes('lèvres'));
  assert.ok(h('う', 'お').includes('arrondit'));
  assert.ok(h('い', 'え').includes('sourire'));
  assert.ok(h('な', 'ま').includes('lèvres se ferment'));
  assert.ok(h('や', 'わ').includes('ouate'));
  assert.ok(h('ん', 'む').includes('nez'));
  assert.ok(h('しゅ', 'ちゅ').includes('tchèque'));
  assert.ok(h('ちゃ', 'ち').includes('« a »') && h('ちゃ', 'ち').includes('« i »'));
  for (const c of Object.keys(ITEMS)) for (const x of adversaires(c)) assert.ok(h(c, x).length > 10, `${c}/${x}`);
});

test('noteEar : une erreur dans earMix, rien dans mix ; trois victoires la font sortir', () => {
  noteEar('す', 'つ', false);
  assert.deepEqual(Object.keys(S.mix), []);
  assert.equal(S.earMix[pairKey('す', 'つ')].n, 1);
  assert.deepEqual(earConfusions(), [{ a: 'す', b: 'つ', n: 1 }]);
  for (let i = 0; i < 3; i++) noteEar('つ', 'す', true);
  assert.equal(S.earMix[pairKey('す', 'つ')].n, 0);
  assert.deepEqual(earConfusions(), []);
});

test('earConfusions : kana avec kana, mots avec mots, la plus fréquente d’abord ; clé abîmée ou kana sans enregistrement ignorés', () => {
  noteEar('おと', 'おっと', false);
  noteEar('す', 'つ', false);
  noteEar('す', 'つ', false);
  S.earMix['す|おと'] = { n: 4, w: 0, at: 1 };
  S.earMix['x'] = { n: 4, w: 0, at: 1 };
  S.earMix['きゃ|きゅ'] = { n: 9, w: 0, at: 1 }; // combinaisons de synthèse : plus dans les Duels à l'oreille
  assert.deepEqual(
    earConfusions().map(p => [p.a, p.b, p.n]),
    [
      ['す', 'つ', 2],
      ['おっと', 'おと', 1],
    ],
  );
});

test('earPairs : kana seulement si les deux sont appris ; mots seulement leçon faite ; yoon avec h-long', () => {
  assert.deepEqual(earPairs(), []);
  apprends(['す']);
  assert.deepEqual(earPairs(), []);
  apprends(['つ', 'ス', 'ツ']);
  assert.deepEqual(
    earPairs()
      .map(p => p.join(''))
      .sort(),
    ['すつ', 'スツ'],
  );
  S.done['h-sokuon'] = true;
  const mots = earPairs().filter(([a]) => MOT_E[a]);
  assert.equal(mots.length, PAIRES.filter(p => p.l === 'h-sokuon').length);
  assert.ok(mots.every(([a]) => MOT_E[a].p.sorte === 'tsu'));
  S.done['h-long'] = true;
  assert.ok(earPairs().some(([a]) => a === 'じゅう'));
});

test('earDuelQueue : 12 questions, confusions d’abord, deux choix (la bonne et la paire), type ear ou wear ; vide sans paire', () => {
  assert.deepEqual(earDuelQueue(12, hasard(1)), []);
  apprends(['す', 'つ', 'し', 'ち', 'ひ', 'ら', 'だ', 'ふ', 'ほ']);
  for (const l of ['h-sokuon', 'h-long', 'k-bar']) S.done[l] = true;
  noteEar('ふくろ', 'ふくろう', false);
  for (let s = 1; s <= 10; s++) {
    const q = earDuelQueue(12, hasard(s));
    assert.equal(q.length, 12);
    assert.ok(q.some(x => x.c === 'ふくろ' && x.foe === 'ふくろう'));
    assert.ok(q.some(x => x.c === 'ふくろう' && x.foe === 'ふくろ'));
    for (const x of q) {
      assert.deepEqual([...x.o].sort(), [x.c, x.foe].sort());
      assert.equal(x.type, ITEMS[x.c] ? 'ear' : 'wear');
    }
  }
});

test('earDuelQueue : une seule paire, reprise dans les deux sens', () => {
  apprends(['す', 'つ']);
  const q = earDuelQueue(12, hasard(2));
  assert.equal(q.length, 12);
  assert.equal(q.filter(x => x.c === 'す').length, 6);
  assert.ok(q.every(x => x.type === 'ear'));
});

test("wearQueue('h-sokuon') : 3 questions wear sur des paires tsu ; wearQueue('h-long') sans yoon", () => {
  const q = wearQueue('h-sokuon', 3, hasard(4));
  assert.equal(q.length, 3);
  assert.equal(new Set(q.map(x => MOT_E[x.c].p)).size, 3, 'trois paires différentes');
  for (const x of q) {
    assert.equal(x.type, 'wear');
    assert.equal(MOT_E[x.c].p.sorte, 'tsu');
    assert.deepEqual([...x.o].sort(), [...MOT_E[x.c].p.k].sort());
    assert.equal(
      x.foe,
      MOT_E[x.c].p.k.find(j => j !== x.c),
    );
  }
  for (let s = 1; s <= 20; s++) assert.ok(wearQueue('h-long', 3, hasard(s)).every(x => MOT_E[x.c].p.sorte === 'long'));
  assert.equal(wearQueue('k-bar', 3, hasard(5)).length, 3);
  assert.deepEqual(wearQueue('h-part', 3, hasard(5)), []);
});

test('wearRevue : vide sans leçon faite ; 2 questions, une paire confondue d’abord', () => {
  assert.deepEqual(wearRevue(2, hasard(1)), []);
  S.done['h-long'] = true;
  noteEar('ふくろ', 'ふくろう', false);
  for (let s = 1; s <= 10; s++) {
    const q = wearRevue(2, hasard(s));
    assert.equal(q.length, 2);
    assert.equal(MOT_E[q[0].c].p.k[0], 'ふくろ');
    assert.notEqual(MOT_E[q[0].c].p, MOT_E[q[1].c].p);
    for (const x of q) assert.equal(MOT_E[x.c].p.l, 'h-long');
  }
});
