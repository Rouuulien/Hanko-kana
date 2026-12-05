// Phrases pour retenir les kana (carte du Tableau) : une par kana de base, les autres dérivées par gabarit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MNEMO, suggestion } from '../../src/data/mnemo.js';
import { ITEMS, UNITS, unitItems } from '../../src/data/kana.js';

const J = c => `<span lang="ja">${c}</span>`;
const base = ['h1', 'k1'].flatMap(id => unitItems(UNITS.find(u => u.id === id)));
const texte = h => h.replace(/<[^>]+>/g, '');

test('une phrase pour chacun des 92 kana de base, et seulement eux', () => {
  assert.equal(base.length, 92);
  assert.deepEqual(Object.keys(MNEMO).sort(), [...base].sort());
});

test('phrases courtes, terminées', () => {
  for (const [c, h] of Object.entries(MNEMO)) {
    const t = texte(h);
    assert.ok(t.length >= 20 && t.length <= 160, `${c} : ${t.length} caractères`);
    assert.match(t, /[.!?»]$/, `${c} : « ${t} »`);
  }
});

test('une suggestion pour chacun des 224 kana', () => {
  for (const c of Object.keys(ITEMS)) {
    const s = suggestion(c);
    assert.ok(s.length > 0 && s.every(l => texte(l).trim().length > 0), c);
  }
});

test('son voisé : deux petits traits, puis la phrase du kana de base', () => {
  const s = suggestion('が');
  assert.equal(s[0], `C’est ${J('か')} avec deux petits traits : « ka » devient « ga ».`);
  assert.ok(s[1].startsWith(`Pour ${J('か')} : `));
  assert.ok(s[1].endsWith(MNEMO['か']));
  assert.ok(suggestion('ぱ')[0].includes('avec un petit rond : « ha » devient « pa ».'));
  assert.ok(suggestion('ヴ')[0].includes('« u » devient « vu ».'));
});

test('combinaison et son étranger : kana + petit kana', () => {
  assert.equal(suggestion('きゃ')[0], `${J('き')} (ki) + petit ${J('ゃ')} (ya) → « kya ».`);
  const fa = suggestion('ファ')[0];
  assert.ok(fa.includes('(fu) + petit') && fa.endsWith('→ « fa ».'), fa);
});
