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
    assert.equal(o.filter(x => x === sans(WORD[j].r)).length, 1, `${j} : la bonne lecture une fois`);
    assert.ok(o.includes(sans(piege)), `${j} : piège « ${piege} »`);
  }
});

test('choix de lectures : aucun piège n’est une lecture acceptée, aucun espace ne trahit la bonne', () => {
  let n = 0;
  const rnd = () => (n = (n * 9301 + 49297) % 233280) / 233280;
  for (const w of WORDS)
    for (let k = 0; k < 5; k++) {
      const o = readingChoices(w, WORDS, rnd);
      assert.equal(o.filter(x => readingOk(w, x)).length, 1, `${w.j} : ${o.join(' / ')}`);
      assert.ok(
        o.every(x => !/\s/.test(x)),
        `${w.j} : ${o.join(' / ')}`,
      );
    }
});
