// Lecture des mots : particules (lecture fournie), jetons de frappe, réponses tapées, pièges des questions à choix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORD, WORDS } from '../../src/data/words.js';
import { typingTokens, wordTokens } from '../../src/core/romaji.js';
import { readingChoices, readingOk } from '../../src/core/wordquiz.js';

test('lectures : particules, petit っ', () => {
  assert.equal(WORD['こんにちは'].r, 'konnichiwa');
  assert.equal(WORD['こんばんは'].r, 'konbanwa');
  assert.equal(WORD['わたしは'].r, 'watashi wa');
  assert.equal(WORD['えきへいく'].r, 'eki e iku');
  assert.equal(WORD['きって'].r, 'kitte');
  assert.equal(WORD['きっぷ'].r, 'kippu');
  assert.equal(WORDS.length, new Set(WORDS.map(w => w.j)).size, 'aucun mot en double');
});

test('jetons de frappe alignés sur la lecture : は lu « wa », へ lu « e », sans variante', () => {
  assert.deepEqual(wordTokens(WORD['こんにちは']).at(-1), { c: 'は', r: 'wa', al: [] });
  assert.ok(wordTokens(WORD['えきへいく']).some(t => t.c === 'へ' && t.r === 'e' && t.al.length === 0));
  for (const j of ['すし', 'きって', 'コーヒー', 'ほんをよむ'])
    assert.deepEqual(wordTokens(WORD[j]), typingTokens(j), j);
});

test('réponse tapée : espaces, majuscules et variantes acceptés, lecture littérale refusée', () => {
  const ok = (j, v) => assert.equal(readingOk(WORD[j], v), true, `${j} : « ${v} » accepté`);
  const ko = (j, v) => assert.equal(readingOk(WORD[j], v), false, `${j} : « ${v} » refusé`);
  ok('こんにちは', 'konnichiwa');
  ok('こんにちは', 'Konnichiwa');
  ok('わたしは', 'watashiwa');
  ok('わたしは', 'watashi wa');
  ok('きって', 'kitte');
  ok('すし', 'susi');
  ko('こんにちは', 'konnichiha');
  ko('わたしは', 'watashi ha');
  ko('きって', 'kite');
  ko('きって', '');
});

test('choix de lectures : 4 lectures distinctes, la bonne et les pièges attendus', () => {
  const sans = s => s.replace(/\s/g, '');
  for (const [j, piege] of [
    ['きっぷ', 'kipu'],
    ['こんにちは', 'konnichiha'],
    ['ビール', 'biru'],
    ['わたしは', 'watashi ha'],
  ]) {
    const o = readingChoices(WORD[j], WORDS);
    assert.equal(o.length, 4, j);
    assert.equal(new Set(o.map(sans)).size, 4, `${j} : lectures distinctes`);
    assert.equal(o.filter(x => x === WORD[j].r).length, 1, `${j} : la bonne lecture une fois`);
    assert.ok(o.map(sans).includes(sans(piege)), `${j} : piège « ${piege} »`);
  }
});
