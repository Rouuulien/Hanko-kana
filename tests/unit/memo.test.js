// Phrase personnelle pour retenir un kana (carte du Tableau) : enregistrement, effacement, fusion entre appareils.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { T0, HOUR } from './_outils.js';
import { MEMO_MAX, memoOf, setMemo } from '../../src/core/memo.js';
import { merge } from '../../src/core/merge.js';
import { S, fresh, readSave, replaceState } from '../../src/core/state.js';

beforeEach(() => replaceState(fresh()));

test('enregistrer : espaces retirés, date posée', () => {
  assert.equal(setMemo('さ', '  Une scie  '), 'Une scie');
  assert.equal(memoOf('さ'), 'Une scie');
  assert.equal(typeof S.memo.さ.at, 'number');
});

test('phrase trop longue : coupée à 200 caractères', () => {
  assert.equal(MEMO_MAX, 200);
  setMemo('さ', 'x'.repeat(250));
  assert.equal(memoOf('さ').length, 200);
});

test('effacer : l’entrée reste, vide et datée (l’effacement gagne aussi ailleurs)', () => {
  setMemo('さ', 'Une scie');
  assert.equal(setMemo('さ', '   '), '');
  assert.equal(S.memo.さ.t, '');
  assert.equal(typeof S.memo.さ.at, 'number');
  assert.equal(memoOf('さ'), '');
});

test('entrée abîmée ou absente : pas de phrase', () => {
  assert.equal(memoOf('し'), '');
  S.memo.さ = /** @type {any} */ ('x');
  assert.equal(memoOf('さ'), '');
  S.memo.さ = /** @type {any} */ ({ t: 3, at: 1 });
  assert.equal(memoOf('さ'), '');
});

test('fusion : union, la phrase la plus récente l’emporte, quel que soit l’appareil le plus récent', () => {
  for (const [atA, atB] of [
    [T0, T0 - HOUR],
    [T0 - HOUR, T0],
  ]) {
    const a = { learned: {}, memo: { さ: { t: 'A', at: 1 } }, at: atA };
    const b = { learned: {}, memo: { さ: { t: 'B', at: 2 }, し: { t: 'C', at: 1 } }, at: atB };
    assert.deepEqual(merge(a, b).memo, { さ: { t: 'B', at: 2 }, し: { t: 'C', at: 1 } });
    assert.deepEqual(merge(b, a).memo, { さ: { t: 'B', at: 2 }, し: { t: 'C', at: 1 } });
  }
});

test('fusion : un effacement plus récent gagne sur une phrase plus ancienne', () => {
  const a = { learned: {}, memo: { さ: { t: '', at: 5 } }, at: T0 - HOUR };
  const b = { learned: {}, memo: { さ: { t: 'A', at: 4 } }, at: T0 };
  assert.deepEqual(merge(a, b).memo, { さ: { t: '', at: 5 } });
});

test('fusion : entrées abîmées ignorées, vieil appareil sans memo ne fait rien perdre', () => {
  const a = { learned: {}, memo: { さ: null, し: 'x', す: { t: 1, at: 9 }, せ: { t: 'ok', at: 2 } }, at: T0 };
  const b = { learned: {}, at: T0 + HOUR };
  assert.deepEqual(merge(/** @type {any} */ (a), b).memo, { せ: { t: 'ok', at: 2 } });
  assert.deepEqual(merge(b, /** @type {any} */ (a)).memo, { せ: { t: 'ok', at: 2 } });
});

test('sauvegarde lue ailleurs : memo invalide réparé en {}', () => {
  assert.deepEqual(readSave({ learned: {}, memo: null })?.memo, {});
  assert.deepEqual(readSave({ learned: {}, memo: [] })?.memo, {});
  assert.deepEqual(readSave({ learned: {}, memo: { さ: { t: 'A', at: 1 } } })?.memo, { さ: { t: 'A', at: 1 } });
});
