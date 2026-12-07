// Sons : à chaque kana et à chaque mot son fichier audio (src/core/sound.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ITEMS } from '../../src/data/kana.js';
import { WORD, WORDS } from '../../src/data/words.js';
import { soundKey, soundPath, spokenText, soundList, earKey, earText } from '../../src/core/sound.js';
import { MOT_E, PAIRES } from '../../src/data/ecoute.js';

test('soundKey : kana en hiragana, mots tels quels, inconnu → null', () => {
  assert.equal(soundKey('ア'), 'あ');
  assert.equal(soundKey('キャ'), 'きゃ');
  assert.equal(soundKey('ファ'), 'ふぁ');
  assert.equal(soundKey('ヴ'), 'ゔ');
  assert.equal(soundKey('コーヒー'), 'コーヒー');
  assert.equal(soundKey('こんにちは'), 'こんにちは');
  assert.equal(soundKey('xyz'), null);
  assert.equal(soundKey(undefined), null);
});

test('soundPath : points de code', () => {
  assert.equal(soundPath('あ'), 'audio/3042.mp3');
  assert.equal(soundPath('キャ'), 'audio/304d-3083.mp3');
  assert.equal(soundPath(undefined), null);
});

test('spokenText : particules dites comme elles se lisent', () => {
  for (const [j, s] of [
    ['こんにちは', 'こんにちわ'],
    ['えきへいく', 'えきえいく'],
    ['ほんをよむ', 'ほんおよむ'],
    ['みずをください', 'みずおください'],
    ['はな', 'はな'],
  ])
    assert.equal(spokenText(WORD[j]), s, j);
});

test('soundList : une entrée par clé, tous les kana et tous les mots', () => {
  const L = soundList(),
    keys = new Set(L.map(x => x.key));
  assert.equal(keys.size, L.length);
  for (const c in ITEMS) assert.ok(keys.has(soundKey(c)), c);
  for (const w of WORDS) assert.ok(keys.has(w.j), w.j);
  assert.equal(L.filter(x => x.kind === 'base').length, 71);
  assert.equal(L.find(x => x.key === 'ゔ').kind, 'kana');
  assert.equal(L.find(x => x.key === 'ふぁ').file, '3075-3041.mp3');
  assert.equal('audio/' + L.find(x => x.key === 'あ').file, soundPath('ア'));
  assert.equal(L.find(x => x.key === 'こんにちは').spoken, 'こんにちわ');
  assert.equal(L.find(x => x.key === 'コーヒー').text, 'コーヒー');
});

test('sons décodés gardés en mémoire : au plus N, le moins récemment demandé part en premier', async () => {
  const { remember } = await import('../../src/util.js');
  const m = new Map();
  let faits = 0;
  const get = k => remember(m, k, () => ++faits + ':' + k, 3);
  assert.equal(get('a'), '1:a');
  get('b');
  get('c');
  assert.equal(get('a'), '1:a', 'déjà là : pas refait');
  get('d'); // b, le moins récemment demandé, part
  assert.deepEqual([...m.keys()], ['c', 'a', 'd']);
  assert.equal(get('b'), '5:b');
  assert.equal(m.size, 3);
});

test('phrases de particules : un son par phrase, clé sans espaces, texte dit avec は, へ, を lus わ, え, お', async () => {
  const { soundList, soundKey, soundPath, phraseKey } = await import('../../src/core/sound.js');
  const { PHRASE, PHRASES } = await import('../../src/data/particules.js');
  const ph = PHRASE['e-01'];
  assert.equal(phraseKey(ph), 'えきへいきます。');
  assert.equal(soundKey('えきへいきます。'), 'えきへいきます。');
  assert.match(soundPath('えきへいきます。'), /^audio\/[0-9a-f-]+\.mp3$/);
  const phr = soundList().filter(x => x.kind === 'phrase');
  // une même phrase pleine peut servir deux fois (trou à deux places) : un seul son
  assert.equal(phr.length, new Set(PHRASES.map(phraseKey)).size);
  assert.ok(phr.length >= 90);
  assert.equal(phr.find(x => x.key === 'えきへいきます。').spoken, 'えきえいきます。');
});

test('phrases de particules : chaque son a sa version pour la voix (kanji pour les bonnes coupures), sans espaces', () => {
  const VOIX = JSON.parse(readFileSync(new URL('../../scripts/audio/voix-particules.json', import.meta.url), 'utf8'));
  const cles = soundList()
    .filter(x => x.kind === 'phrase')
    .map(x => x.key);
  assert.deepEqual(Object.keys(VOIX).sort(), [...cles].sort());
  for (const [k, v] of Object.entries(VOIX)) {
    assert.ok(v && !/[\s_]/.test(v), k);
    assert.equal(v.at(-1), k.at(-1), `${k} : même ponctuation finale`);
  }
});

// Écoute (docs/superpowers/specs/2026-12-07-ecoute-design.md) : les mots des paires ont leurs propres sons, d'une même
// personne pour les deux mots d'une paire (une différence de voix trahirait la réponse).
const SRC_AUDIO = JSON.parse(readFileSync(new URL('../../audio/sources.json', import.meta.url), 'utf8'));

test("chaque mot de paire a un son d'écoute à lui", () => {
  for (const j in MOT_E) {
    assert.equal(earKey(j), '~' + j);
    assert.equal(soundKey(earKey(j)), '~' + j);
    const p = soundPath(earKey(j));
    assert.ok(p && existsSync(new URL('../../' + p, import.meta.url)), j);
    assert.notEqual(p, soundPath(j), j);
  }
  assert.equal(soundKey('~xyz'), null);
  const L = soundList().filter(x => x.kind === 'ecoute');
  assert.equal(L.length, Object.keys(MOT_E).length);
  for (const x of L) assert.deepEqual([x.spoken, x.text], [earText(x.key), earText(x.key)]);
});

test("les deux sons d'une paire : enregistrés par la même personne", () => {
  for (const { k } of PAIRES) {
    const [a, b] = k.map(j => SRC_AUDIO[earKey(j)]);
    assert.ok(a && b, k.join('/'));
    assert.deepEqual([a.src, b.src], ['lingualibre', 'lingualibre'], k.join('/'));
    assert.equal(a.author, b.author, k.join('/'));
  }
});

test('earText enlève le préfixe', () => {
  assert.equal(earText('~きって'), 'きって');
  assert.equal(earText('す'), 'す');
});

test('titres-ecoute.json : un titre d’enregistrement pour chaque mot de paire, rien de plus', () => {
  const V = JSON.parse(readFileSync(new URL('../../scripts/audio/titres-ecoute.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(V).sort(), Object.keys(MOT_E).sort());
  for (const [j, v] of Object.entries(V)) assert.ok(typeof v === 'string' && v && !/\s/.test(v), j);
});
