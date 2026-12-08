// Sons : à chaque kana et à chaque mot son fichier audio (src/core/sound.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ITEMS } from '../../src/data/kana.js';
import { WORD, WORDS } from '../../src/data/words.js';
import {
  soundKey,
  soundPath,
  spokenText,
  soundList,
  earKey,
  earText,
  dialKey,
  sayText,
  parAppareil,
} from '../../src/core/sound.js';
import { ENREGISTRES, MOT_E, PAIRES } from '../../src/data/ecoute.js';
import { K2H } from '../../src/util.js';
import { LIGNE, SCENE, VOIX_TOI } from '../../src/data/dialogues.js';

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

test('parAppareil : un kana sans enregistrement (きゃ, キャ, ファ, ヴ…), dit par la voix de l’appareil ; pas les autres sons', () => {
  for (const c of ['きゃ', 'キャ', 'りょ', 'ぴゅ', 'ジョ', 'ファ', 'ティ', 'ヴ']) assert.equal(parAppareil(c), true, c);
  for (const t of [
    'か',
    'カ',
    'ちゃ',
    'チャ',
    'が',
    'こんにちは',
    earKey(PAIRES[0].k[0]),
    dialKey(Object.keys(LIGNE)[0]),
    'xyz',
    undefined,
  ])
    assert.equal(parAppareil(t), false, String(t));
  for (const c of Object.keys(ITEMS)) assert.equal(parAppareil(c), !ENREGISTRES.has(K2H(c)), c);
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

// Dialogues (docs/superpowers/specs/2026-12-07-dialogues-design.md) : un son par réplique, clé « @id », dit par la voix
// de la personne qui parle (toi : VOIX_TOI ; l'autre : la voix de la scène).
test('dialogues : clé « @id », inconnue → null', () => {
  assert.equal(dialKey('d-konbini-01'), '@d-konbini-01');
  assert.equal(soundKey('@d-konbini-01'), '@d-konbini-01');
  assert.equal(soundKey('@inconnu'), null);
});

test('sayText : texte dit par la voix de l’appareil, sans préfixe ni espaces', () => {
  assert.equal(sayText('@d-konbini-02'), 'ふくろはいりますか。');
  assert.equal(sayText('~きって'), 'きって');
  assert.equal(sayText('す'), 'す');
});

test('dialogues : une entrée par réplique, la voix de la personne qui parle, un fichier pour chacune', () => {
  const L = soundList().filter(x => x.kind === 'dialogue');
  assert.equal(L.length, Object.keys(LIGNE).length);
  for (const x of L) {
    const l = LIGNE[x.key.slice(1)];
    assert.ok(l, x.key);
    assert.equal(x.voice, l.qui === 'toi' ? VOIX_TOI : SCENE[l.scene].voix, x.key);
    assert.equal(x.text, l.j.replace(/ /g, ''), x.key);
    assert.ok(existsSync(new URL('../../' + soundPath(x.key), import.meta.url)), x.key);
    assert.equal(SRC_AUDIO[x.key]?.voice, x.voice, x.key);
  }
  const k = L.find(x => x.key === '@d-prix-03');
  assert.equal(k?.spoken, 'これわ？', 'particule は lue わ, même avant ？');
});

test('voix-dialogues.json : une version avec kanji pour chaque réplique, rien de plus', () => {
  const V = JSON.parse(readFileSync(new URL('../../scripts/audio/voix-dialogues.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(V).sort(), Object.keys(LIGNE).sort());
});
