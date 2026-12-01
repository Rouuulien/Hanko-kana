import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, lineCue } from '../../src/data/kana.js';

test('« ji » et « zu » : la consigne précise la ligne, car deux kana se lisent pareil', () => {
  assert.equal(lineCue('じ'), 'ligne Z');
  assert.equal(lineCue('ぢ'), 'ligne D');
  assert.equal(lineCue('ず'), 'ligne Z');
  assert.equal(lineCue('づ'), 'ligne D');
  assert.equal(lineCue('ジ'), 'ligne Z');
  assert.equal(lineCue('ヂ'), 'ligne D');
  assert.equal(lineCue('ズ'), 'ligne Z');
  assert.equal(lineCue('ヅ'), 'ligne D');
});

test('les autres kana n’ont pas de précision', () => {
  const avec = Object.keys(ITEMS).filter(c => lineCue(c));
  assert.deepEqual(avec.sort(), ['じ', 'ず', 'ぢ', 'づ', 'ジ', 'ズ', 'ヂ', 'ヅ'].sort());
});
