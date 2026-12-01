// Katakana étendus (unité k4 « sons étrangers ») : ファ, ティ, ウィ, シェ, ヴ…
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, LES, SL, TOTAL, UNITS, lineCue } from '../../src/data/kana.js';
import { canDraw } from '../../src/draw/strokes.js';

const ETENDUS = {
  'k-fa': [
    ['ファ', 'fa'],
    ['フィ', 'fi'],
    ['フェ', 'fe'],
    ['フォ', 'fo'],
  ],
  'k-ti': [
    ['ティ', 'ti'],
    ['ディ', 'di'],
  ],
  'k-wi': [
    ['ウィ', 'wi'],
    ['ウェ', 'we'],
  ],
  'k-she': [
    ['シェ', 'she'],
    ['ジェ', 'je'],
    ['チェ', 'che'],
  ],
  'k-va': [
    ['ヴァ', 'va'],
    ['ヴィ', 'vi'],
    ['ヴ', 'vu'],
    ['ヴェ', 've'],
    ['ヴォ', 'vo'],
  ],
};

test('16 katakana étendus, en katakana, avec leur lecture', () => {
  for (const [id, ks] of Object.entries(ETENDUS)) {
    assert.deepEqual(
      LES[id].items,
      ks.map(k => k[0]),
      id,
    );
    for (const [c, r] of ks) {
      assert.equal(ITEMS[c].r, r, c);
      assert.equal(ITEMS[c].s, 'k', c);
      assert.equal(lineCue(c), '', `${c} : aucune autre lecture identique`);
    }
  }
  assert.equal(TOTAL, 224);
  assert.equal(ITEMS['ウォ'], undefined, 'ウォ se lirait comme ヲ');
});

test('unité k4 après k3, leçons à la suite des katakana', () => {
  assert.deepEqual(UNITS.map(u => u.id).slice(-2), ['k3', 'k4']);
  const ids = SL.k.map(l => l.id);
  assert.deepEqual(ids.slice(ids.indexOf('k-fa'), ids.indexOf('k-va') + 1), Object.keys(ETENDUS));
  assert.equal(UNITS.find(u => u.id === 'k4').t, 'Katakana · sons étrangers');
});

test('combinaisons : pas de tracé, sauf ヴ (un seul caractère)', () => {
  for (const c of ['ファ', 'ティ', 'シェ', 'ヴァ']) assert.equal(canDraw(c), false, c);
});
