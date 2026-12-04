// Sons : à chaque kana et à chaque mot son fichier audio (src/core/sound.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../../src/data/kana.js';
import { WORD, WORDS } from '../../src/data/words.js';
import { soundKey, soundPath, spokenText, soundList } from '../../src/core/sound.js';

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
