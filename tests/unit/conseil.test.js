// Entraînement conseillé (src/core/conseil.js) : la confusion la plus fréquente, puis les phrases ratées, puis un mode
// jamais essayé, puis un mode différent chaque jour.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { conseil } from '../../src/core/conseil.js';

const TOUS = /** @type {const} */ (['rush', 'brush', 'duel', 'part']);
beforeEach(() => replaceState(fresh()));

test('rien de jouable : pas de conseil', () => {
  assert.equal(conseil([], true, 0), null);
});

test('la confusion la plus fréquente, à l’œil ou à l’oreille', () => {
  S.mix = { 'き|さ': { n: 2, w: 0, at: 1 }, 'シ|ツ': { n: 1, w: 0, at: 2 } };
  assert.deepEqual(conseil([...TOUS], true, 0), {
    mode: 'duel',
    face: 'oeil',
    raison: 'sosies',
    a: 'き',
    b: 'さ',
    n: 2,
  });
  S.earMix = { 'す|つ': { n: 3, w: 0, at: 1 } };
  assert.deepEqual(conseil([...TOUS], true, 0), {
    mode: 'duel',
    face: 'oreille',
    raison: 'sons',
    a: 'す',
    b: 'つ',
    n: 3,
  });
  assert.equal(conseil([...TOUS], false, 0)?.face, 'oeil', 'écoute coupée : à l’œil');
  assert.notEqual(conseil(['rush'], true, 0)?.mode, 'duel', 'duels pas encore ouverts');
});

test('une confusion guérie ne compte plus ; les phrases ratées ensuite', () => {
  S.mix = { 'き|さ': { n: 0, w: 0, at: 1 } };
  S.part = { a: { n: 1, at: 1 }, b: { n: 2, at: 1 }, c: { n: 0, at: 1 } };
  assert.deepEqual(conseil([...TOUS], true, 0), { mode: 'part', raison: 'phrases', n: 2 });
});

test('un mode jamais essayé (sans record), Pinceau d’abord', () => {
  assert.deepEqual(conseil([...TOUS], true, 0), { mode: 'brush', raison: 'essai' });
  S.best = { 'brush-h-10-L2': { ms: 1, n: 10, acc: 90 } };
  assert.deepEqual(conseil([...TOUS], true, 0), { mode: 'rush', raison: 'essai' });
});

test('sinon, un mode différent chaque jour, parmi ceux qui sont ouverts', () => {
  S.best = { 'brush-h-10-L2': { ms: 1, n: 10, acc: 90 }, 'deck-h-kana': { ms: 1, n: 10, acc: 90 } };
  const suite = [0, 1, 2, 3, 4].map(j => conseil([...TOUS], true, j));
  assert.deepEqual(
    suite.map(c => c?.mode),
    ['rush', 'brush', 'duel', 'part', 'rush'],
  );
  assert.ok(suite.every(c => c?.raison === 'tour'));
  assert.equal(suite[2]?.face, 'oeil');
  assert.deepEqual(
    [0, 1, 2].map(j => conseil(['rush', 'duel'], true, j)?.mode),
    ['rush', 'duel', 'rush'],
  );
});
