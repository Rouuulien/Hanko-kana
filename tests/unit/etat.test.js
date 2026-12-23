import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fauxStockage, fixture, T0 } from './_outils.js';
import {
  KEY,
  ILLISIBLE,
  fresh,
  S,
  replaceState,
  readSave,
  loadLocal,
  saveLocal,
  stockage,
} from '../../src/core/state.js';

beforeEach(() => replaceState(fresh()));

test('clé de stockage et valeurs par défaut figées', () => {
  assert.equal(KEY, 'hanko-kana-v1');
  assert.deepEqual(Object.keys(fresh()), [
    'learned',
    'done',
    'tests',
    'xp',
    'streak',
    'last',
    'today',
    'todayXp',
    'unlock',
    'ear',
    'tab',
    'page',
    'rsc',
    'rct',
    'rdu',
    'rfmt',
    'best',
    'snd',
    'draw',
    'bsc',
    'bn',
    'bl',
    'mix',
    'romaji',
    'memo',
    'goal',
    'days',
    'stamps',
    'part',
    'earMix',
    'scenes',
    'dial',
    'depart',
    'vocab',
  ]);
  assert.equal(fresh().goal, null, 'objectif du jour jamais choisi');
  assert.deepEqual([fresh().days, fresh().stamps], [{}, {}]);
  assert.notEqual(fresh().learned, fresh().learned, 'chaque état neuf a ses propres objets');
});

test('replaceState remplace le contenu sans changer d’objet', () => {
  const ref = S;
  replaceState({ ...fresh(), xp: 7, futur: 1 });
  assert.equal(S, ref);
  assert.equal(S.xp, 7);
  replaceState(fresh());
  assert.equal(S.futur, undefined, 'les anciens champs disparaissent');
});

test('chargement : vraie sauvegarde et anciens formats, sans perte', () => {
  for (const [nom, ajout] of [
    ['vraie-sauvegarde', {}],
    ['ancien-format-1', { draw: true, bsc: 'h', bn: 10, bl: 2 }],
    ['ancien-format-2', { bl: 2 }],
  ]) {
    const f = fixture(nom);
    fauxStockage({ [KEY]: JSON.stringify(f) });
    replaceState(fresh());
    loadLocal();
    assert.deepEqual({ ...S }, { ...fresh(), ...f, ...ajout }, nom);
  }
});

test('chargement : sauvegarde absente ou illisible → état neuf', () => {
  for (const raw of [undefined, '{"learned":', '{"xp":50}', 'null', '42', '{"learned":"x"}']) {
    fauxStockage(raw === undefined ? {} : { [KEY]: raw });
    replaceState({ ...fresh(), xp: 99 });
    replaceState(fresh());
    loadLocal();
    assert.deepEqual({ ...S }, fresh(), String(raw));
  }
});

test('chargement sans localStorage (navigation privée stricte) : pas d’exception', () => {
  delete globalThis.localStorage;
  assert.doesNotThrow(() => {
    loadLocal();
    saveLocal();
  });
});

test('saveLocal écrit l’état courant', () => {
  const m = fauxStockage();
  replaceState({ ...fresh(), xp: 3, at: T0 });
  saveLocal();
  assert.deepEqual(JSON.parse(m.get(KEY)), { ...fresh(), xp: 3, at: T0 });
});

test('readSave : refuse ce qui n’est pas une sauvegarde, répare les champs objets sans rien perdre', () => {
  for (const v of [null, undefined, 42, 'x', [], {}, { xp: 5 }, { learned: 'x' }])
    assert.equal(readSave(v), null, JSON.stringify(v));
  assert.deepEqual(readSave({ learned: null, xp: 7, futur: 1 }), { learned: {}, xp: 7, futur: 1 });
  assert.deepEqual(readSave({ learned: [], done: null, tests: [3], best: 'x', xp: 1 }), {
    learned: {},
    done: {},
    tests: {},
    best: {},
    xp: 1,
  });
  assert.deepEqual(readSave({ learned: {}, mix: null }), { learned: {}, mix: {} });
  assert.deepEqual(readSave({ learned: {}, mix: [] }), { learned: {}, mix: {} });
  assert.deepEqual(readSave({ learned: {}, days: null, stamps: [] }), { learned: {}, days: {}, stamps: {} });
  assert.deepEqual(readSave({ learned: {}, part: null }), { learned: {}, part: {} });
  assert.deepEqual(readSave({ learned: {}, earMix: null }), { learned: {}, earMix: {} });
  assert.deepEqual(readSave({ learned: {}, scenes: null, dial: [] }), { learned: {}, scenes: {}, dial: {} });
  assert.deepEqual(readSave({ learned: {}, vocab: null }), { learned: {}, vocab: {} });
  assert.deepEqual(
    readSave({ learned: {}, vocab: { いえ: { box: '9', due: 'x' }, うえ: 3, あお: { box: 2, due: 5, lapse: 1 } } }),
    { learned: {}, vocab: { いえ: { box: 6, due: 0 }, あお: { box: 2, due: 5, lapse: 1 } } },
  );
  const ok = { learned: { あ: { box: 2, due: 1 } }, done: { 'h-a': true }, tests: { h1: 80 }, best: {}, xp: 9 };
  assert.deepEqual(readSave(ok), ok, 'une sauvegarde saine est rendue telle quelle');
  assert.notEqual(readSave(ok), ok, 'sans modifier l’objet reçu');
  assert.ok(!('done' in readSave({ learned: {} })), 'un champ absent reste absent (valeur par défaut au chargement)');
});

test('chargement d’une sauvegarde abîmée : réparée, le reste de la progression est gardé', () => {
  fauxStockage({ [KEY]: JSON.stringify({ learned: null, done: { 'h-a': true }, xp: 120 }) });
  replaceState(fresh());
  loadLocal();
  assert.deepEqual(S.learned, {});
  assert.deepEqual(S.done, { 'h-a': true });
  assert.equal(S.xp, 120);
});

test('chargement d’une sauvegarde illisible : le texte d’origine est mis de côté avant d’être remplacé', () => {
  for (const raw of ['{"learned":{"あ":{"box":3', '{"xp":50}', '{"learned":"x"}']) {
    const m = fauxStockage({ [KEY]: raw });
    replaceState(fresh());
    loadLocal();
    saveLocal(); // première réponse du joueur : la clé du jeu est réécrite
    assert.equal(m.get(ILLISIBLE), raw, 'copie gardée');
  }
  const m = fauxStockage({ [KEY]: JSON.stringify(fresh()) });
  loadLocal();
  assert.equal(m.has(ILLISIBLE), false, 'rien à mettre de côté pour une sauvegarde saine');
  const n = fauxStockage();
  loadLocal();
  assert.equal(n.has(ILLISIBLE), false, 'ni pour un nouveau joueur');
});

test('saveLocal : un stockage plein ou refusé est signalé, puis oublié quand l’écriture repasse', () => {
  fauxStockage();
  saveLocal();
  assert.equal(stockage.ok, true);
  globalThis.localStorage.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  saveLocal();
  assert.equal(stockage.ok, false);
  fauxStockage();
  saveLocal();
  assert.equal(stockage.ok, true);
});

test('readSave : un nombre remplacé par du texte (code de secours piégé) n’entre jamais dans l’état', () => {
  const mal = '<img src=x onerror=alert(1)>';
  const r = readSave({
    learned: { あ: { box: mal, due: 5 }, い: { box: 3, due: mal }, う: null, え: { box: 9, due: 7, lapse: mal } },
    tests: { h1: mal, h2: 80 },
    best: { 'deck-h-kana': { ms: 1000, n: mal, acc: 90 }, 'time-h-kana-60': { kpm: 20, acc: 95 } },
    mix: { 'シ|ツ': { n: mal, w: 0, at: 1 }, 'ソ|ン': { n: 2, w: 1, at: 3 } },
    scenes: { 'd-bonjour': { n: mal, at: 1 } },
    streak: mal,
    xp: mal,
    todayXp: mal,
    goal: mal,
    rdu: mal,
    bn: mal,
    bl: mal,
    at: mal,
  });
  assert.doesNotMatch(JSON.stringify(r), /onerror/);
  assert.deepEqual(Object.keys(r.learned), ['い', 'え'], 'un kana sans niveau lisible est retiré');
  assert.equal(r.learned.い.box, 3, 'niveau gardé, à revoir maintenant');
  assert.ok(Number.isFinite(r.learned.い.due));
  assert.deepEqual(r.learned.え, { box: 6, due: 7 }, 'niveau ramené entre 1 et 6');
  assert.deepEqual(r.tests, { h2: 80 });
  assert.deepEqual(r.best, { 'time-h-kana-60': { kpm: 20, acc: 95 } });
  assert.deepEqual(r.mix, { 'ソ|ン': { n: 2, w: 1, at: 3 } });
  assert.ok(!('streak' in r) && !('goal' in r) && !('at' in r), 'réglage illisible : valeur par défaut au chargement');
  assert.equal(readSave({ learned: {}, goal: null }).goal, null, '« jamais choisi » reste tel quel');
});

test('readSave : textes et réglages d’un autre type retirés, champs d’une version plus récente gardés', () => {
  const r = readSave({ learned: {}, last: 12, tab: ['h'], snd: 'non', unlock: true, futur: { a: '<b>' } });
  assert.deepEqual(r, { learned: {}, unlock: true, futur: { a: '<b>' } });
});
