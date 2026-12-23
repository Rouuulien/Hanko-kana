// Contenu des dialogues (docs/superpowers/specs/2026-12-07-dialogues-design.md) : six scènes du quotidien, leurs
// répliques en kana (un espace entre les mots), leurs exercices et les textes des écrans.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIGNE, SCENE, SCENES, SENS, TD, VOIX_TOI } from '../../src/data/dialogues.js';

const KANA = /^[ぁ-ゖァ-ーー]+( [ぁ-ゖァ-ーー]+)*[。？]?$/;
/** Mots d'une réplique, sans ponctuation. @param {string} j */
const mots = j =>
  j
    .replace(/[。？]/g, '')
    .split(/、| /)
    .filter(Boolean);

test("scènes : les six identifiants attendus, dans l'ordre", () => {
  assert.deepEqual(
    SCENES.map(s => s.id),
    ['d-bonjour', 'd-connaitre', 'd-merci', 'd-konbini', 'd-resto', 'd-prix'],
  );
  for (const s of SCENES) {
    assert.equal(SCENE[s.id], s);
    assert.ok(s.t && s.autre && s.voix && s.icone, s.id);
    assert.match(s.cle, KANA, s.id);
  }
  assert.match(VOIX_TOI, /^j[fm]_[a-z]+$/);
});

test('répliques : identifiants <scène>-NN uniques, 4 à 10 par scène, qui toi ou autre, au moins une de chaque', () => {
  const ids = new Set();
  for (const s of SCENES) {
    assert.ok(s.lignes.length >= 4 && s.lignes.length <= 10, s.id);
    s.lignes.forEach((l, i) => {
      assert.equal(l.id, `${s.id}-${String(i + 1).padStart(2, '0')}`);
      assert.ok(!ids.has(l.id), l.id);
      ids.add(l.id);
      assert.ok(l.qui === 'toi' || l.qui === 'autre', l.id);
      assert.deepEqual({ ...LIGNE[l.id], scene: undefined }, { ...l, scene: undefined });
      assert.equal(LIGNE[l.id].scene, s.id);
    });
    assert.ok(s.lignes.some(l => l.qui === 'toi') && s.lignes.some(l => l.qui === 'autre'), s.id);
  }
});

test('japonais : kana, espaces simples entre les mots, ponctuation 。、？ seulement, pas de kanji ni de romaji', () => {
  for (const l of Object.values(LIGNE)) assert.match(l.j.replace(/、/g, ' '), KANA, l.id);
});

test('français : non vide, majuscule au début, ponctuation finale', () => {
  for (const l of Object.values(LIGNE)) assert.match(l.f, /^[A-ZÀ-Ý«0-9].*[.!?…]$/, l.id);
});

test('exercices : au moins un complete, un sens et un reponse par scène, sur des répliques de la scène', () => {
  for (const s of SCENES) {
    for (const t of ['complete', 'sens', 'reponse'])
      assert.ok(
        s.exos.some(e => e.t === t),
        `${s.id} : ${t}`,
      );
    assert.equal(new Set(s.exos.map(e => e.l)).size, s.exos.length, `${s.id} : une réplique, un exercice`);
    for (const e of s.exos) {
      const i = s.lignes.findIndex(l => l.id === e.l);
      assert.ok(i >= 0, `${s.id} : ${e.l}`);
      const l = s.lignes[i];
      if (e.t === 'complete') assert.ok(mots(l.j).includes(e.mot), `${e.l} : ${e.mot}`);
      if (e.t === 'reponse') {
        assert.equal(l.qui, 'toi', e.l);
        assert.equal(s.lignes[i - 1]?.qui, 'autre', `${e.l} suit une réplique de l'autre`);
        assert.equal(e.pieges.length, 2);
        for (const p of e.pieges) assert.match(p.replace(/、/g, ' '), KANA, e.l);
        assert.equal(new Set([l.j, ...e.pieges]).size, 3, e.l);
      }
    }
  }
});

test('récapitulatif : sais liste 2 à 5 répliques de la scène', () => {
  for (const s of SCENES) {
    assert.ok(s.sais.length >= 2 && s.sais.length <= 5, s.id);
    for (const id of s.sais) assert.equal(LIGNE[id]?.scene, s.id, id);
  }
});

test('notes : chaque phrase clé dit quand l’employer, et aucune autre réplique', () => {
  for (const s of SCENES) {
    assert.deepEqual(Object.keys(s.quand).sort(), [...s.sais].sort(), s.id);
    for (const [id, t] of Object.entries(s.quand)) {
      assert.match(t, /^\S.{15,}[.?]$/u, id);
      assert.ok(t.length <= 110, `${id} : ${t.length} signes`);
      assert.doesNotMatch(t, /[一-龯]/, id);
    }
  }
});

test('situations : une phrase par « Que réponds-tu ? »', () => {
  for (const s of SCENES)
    for (const e of s.exos) if (e.t === 'reponse') assert.match(e.situation, /^[A-ZÀ-Ý].{10,80}\.$/, e.l);
});

test('mauvaises réponses : chacune a un sens en français, pour expliquer une erreur', () => {
  const dites = new Set(Object.values(LIGNE).map(l => l.j));
  for (const s of SCENES)
    for (const e of s.exos)
      if (e.t === 'reponse') for (const p of e.pieges) assert.ok(SENS[p] || dites.has(p), `${e.l} : ${p}`);
  for (const [j, f] of Object.entries(SENS)) assert.match(f, /^[A-ZÀ-Ý].*[.!?]$/, j);
});

test('au konbini : la scène de la conception', () => {
  assert.deepEqual(
    SCENE['d-konbini'].lignes.map(l => l.j),
    [
      'いらっしゃいませ。',
      'ふくろ は いりますか。',
      'いいえ、だいじょうぶ です。',
      'おべんとう、あたためますか。',
      'はい、おねがいします。',
      'ろっぴゃく はちじゅう えん です。',
      'カード で おねがいします。',
      'ありがとう ございました。',
    ],
  );
});

test('textes : TD complet, fin(true) ≠ fin(false)', () => {
  for (const k of [
    'onglet',
    'scenes',
    'mots',
    'lead',
    'ferme',
    'askComplete',
    'askSens',
    'askRep',
    'valider',
    'effacer',
    'sais',
    'rejouer',
    'autres',
    'suivant',
    'questions',
    'nomEtapes',
  ])
    assert.ok(typeof TD[k] === 'string' && TD[k].length > 1, k);
  assert.notEqual(TD.fin(true), TD.fin(false));
  assert.equal(TD.etapes.length, 3);
  assert.ok(TD.faite(1) && TD.faite(3) !== TD.faite(1));
});
