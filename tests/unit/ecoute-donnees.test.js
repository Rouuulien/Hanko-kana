// Contenu de l'écoute (docs/superpowers/specs/2026-12-07-ecoute-design.md) : kana qui sonnent proche, paires de mots
// qui ne diffèrent qu'à l'oreille (petit っ, voyelles longues, petit ゃ ゅ ょ, trait ー), fiche « À l'oreille ».
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { ITEMS, LES } from '../../src/data/kana.js';
import { CARTE, MOT_E, PAIRES, SONS, SORTE, TE } from '../../src/data/ecoute.js';

const LECONS = ['h-sokuon', 'h-long', 'k-bar'];
const PETITS = new Set([...'ゃゅょぁぃぅぇぉャュョァィゥェォ']);
const mores = (/** @type {string} */ j) => [...j].filter(c => !PETITS.has(c)).length;
const lectures = (/** @type {string} */ c) => [ITEMS[c].r, ...ITEMS[c].al];

test('groupes de kana : deux hiragana, lectures différentes, aide non vide', () => {
  assert.ok(SONS.length >= 4);
  for (const { k, hint } of SONS) {
    assert.equal(k.length, 2);
    const [a, b] = k;
    assert.ok(ITEMS[a] && ITEMS[b], `${a} ou ${b} inconnu`);
    assert.equal(ITEMS[a].s, 'h');
    assert.equal(ITEMS[b].s, 'h');
    assert.notEqual(ITEMS[a].r, ITEMS[b].r);
    for (const r of lectures(a)) assert.ok(!lectures(b).includes(r), `${a}/${b} partagent « ${r} »`);
    assert.ok(hint.length > 10, `aide trop courte pour ${a}/${b}`);
  }
});

test("groupes de kana : les deux sons d'un groupe sont d'une même voix (sinon la voix trahit la réponse)", () => {
  const src = JSON.parse(readFileSync(new URL('../../audio/sources.json', import.meta.url), 'utf8'));
  const voix = (/** @type {string} */ c) => src[c] && [src[c].src, src[c].author, src[c].voice].join(' · ');
  for (const {
    k: [a, b],
  } of SONS) {
    assert.ok(voix(a) && voix(b), `${a} ou ${b} sans son`);
    assert.equal(voix(a), voix(b), `${a}/${b}`);
  }
});

test('paires : deux mots différents, en kana seulement, sens en français, leçon existante', () => {
  for (const p of PAIRES) {
    assert.equal(p.k.length, 2);
    assert.notEqual(p.k[0], p.k[1]);
    for (const j of p.k) assert.match(j, /^[぀-ヿ]+$/, j);
    assert.equal(p.f.length, 2);
    for (const f of p.f) assert.ok(f.length > 0);
    assert.ok(LECONS.includes(p.l), p.l);
    assert.ok(LES[p.l], `leçon ${p.l} absente`);
    assert.ok(SORTE[p.sorte], `sorte ${p.sorte} sans texte`);
    assert.equal(p.sorte === 'bar', p.l === 'k-bar');
  }
});

test('paires : le mot long a plus de mores que le court', () => {
  for (const { k } of PAIRES) assert.ok(mores(k[1]) > mores(k[0]), `${k[0]} / ${k[1]}`);
});

test("paires : un mot n'apparaît que dans une paire", () => {
  const vus = new Set();
  for (const p of PAIRES)
    for (const j of p.k) {
      assert.ok(!vus.has(j), `${j} dans deux paires`);
      vus.add(j);
      assert.equal(MOT_E[j].j, j);
      assert.equal(MOT_E[j].p, p);
    }
  assert.equal(Object.keys(MOT_E).length, vus.size);
});

test('paires : au moins 3 paires par leçon hors petit ゃ ゅ ょ (questions du Parcours)', () => {
  for (const l of LECONS) {
    const n = PAIRES.filter(p => p.l === l && p.sorte !== 'yoon').length;
    assert.ok(n >= 3, `${l} : ${n} paires`);
  }
});

test("fiche « À l'oreille » : sa paire existe et appartient à la leçon", () => {
  assert.deepEqual(Object.keys(CARTE).sort(), [...LECONS].sort());
  for (const l of LECONS) {
    const { x, k } = CARTE[l];
    assert.ok(x.length > 20);
    const p = MOT_E[k[0]]?.p;
    assert.ok(p, `${k[0]} sans paire`);
    assert.deepEqual(p.k, k);
    assert.equal(p.l, l);
  }
});

test('textes des écrans', () => {
  for (const c of [
    'oeil',
    'oreille',
    'leadOreille',
    'askMot',
    'askDuel',
    'diff',
    'sansSon',
    'sansReglage',
    'sansPaire',
  ])
    assert.ok(typeof TE[c] === 'string' && TE[c].length > 0, c);
  assert.ok(TE.entendu('ねこ', 'chat').includes('ねこ'));
  assert.ok(TE.entendu('ねこ', 'chat').includes('chat'));
  assert.ok(TE.confondu('つ').includes('つ'));
  assert.ok(TE.finDuel(true));
  assert.ok(TE.finDuel(false));
  assert.notEqual(TE.finDuel(true), TE.finDuel(false));
});
