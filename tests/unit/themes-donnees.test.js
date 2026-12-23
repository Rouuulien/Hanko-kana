// Contenu des thèmes de mots (docs/superpowers/specs/2026-12-23-mots-avec-sens-design.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fauxStockage } from './_outils.js';
fauxStockage();
const { WORD, WORDS } = await import('../../src/data/words.js');
const { THEMES, THEME, NOTES_MOTS, TM } = await import('../../src/data/themes.js');
const { ICONES_THEMES } = await import('../../src/ui/themes-icones.js');

test('chaque mot est dans un thème et un seul, chaque mot d’un thème existe', () => {
  const tous = THEMES.flatMap(t => t.m);
  assert.deepEqual(
    tous.filter((j, i) => tous.indexOf(j) !== i),
    [],
    'mots en double',
  );
  assert.deepEqual(
    WORDS.map(w => w.j).filter(j => !tous.includes(j)),
    [],
    'mots sans thème',
  );
  assert.deepEqual(
    tous.filter(j => !WORD[j]),
    [],
    'mots inconnus',
  );
});

test('21 thèmes de 5 mots au moins, identifiants et titres uniques, une icône chacun', () => {
  assert.equal(THEMES.length, 21);
  assert.equal(new Set(THEMES.map(t => t.id)).size, 21);
  assert.equal(new Set(THEMES.map(t => t.t)).size, 21);
  for (const t of THEMES) {
    assert.ok(t.m.length >= 5, t.t);
    assert.equal(THEME[t.id], t);
    assert.match(ICONES_THEMES[t.id] || '', /^<svg class="ic"[^>]*aria-hidden="true">.+<\/svg>$/, t.t);
  }
});

test('deux mots ne se lisent jamais pareil : à l’oreille, une seule réponse est juste', () => {
  const r = WORDS.map(w => w.r);
  assert.deepEqual(
    r.filter((x, i) => r.indexOf(x) !== i),
    [],
  );
});

test('compter : de 1 à 10 dans l’ordre d’abord, sens en chiffres ; une note par nombre piégeux', () => {
  const m = THEME.compter.m,
    f = m.map(j => WORD[j].f.replace(/\s/g, ''));
  assert.deepEqual(f.slice(0, 10), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
  for (const x of f) assert.match(x, /^\d+(\(objets\))?$/);
  assert.equal(m.length, 20);
  for (const [j, t] of Object.entries(NOTES_MOTS)) {
    assert.ok(m.includes(j), j);
    assert.match(t, /\.$/, j);
    assert.ok(t.length <= 70, `${j} : ${t.length} signes`);
  }
});

test('textes : singulier et pluriel', () => {
  assert.equal(TM.nouveaux(5), '5 nouveaux mots');
  assert.equal(TM.nouveaux(1), '1 nouveau mot');
  assert.equal(TM.fin(5), '5 mots de plus');
  assert.equal(TM.fin(1), '1 mot de plus');
  assert.equal(TM.avancee(0, 12), '12 mots');
  assert.equal(TM.avancee(1, 12), '1 mot sur 12');
  assert.equal(TM.avancee(6, 12), '6 mots sur 12');
  assert.equal(TM.aRevoir(8, 0), 'kana à réviser');
  assert.equal(TM.aRevoir(0, 1), 'mot à réviser');
  assert.equal(TM.aRevoir(0, 4), 'mots à réviser');
  assert.equal(TM.aRevoir(8, 4), 'à réviser');
  assert.equal(TM.detail(8, 1), '8 kana et 1 mot');
  assert.equal(TM.detail(8, 4), '8 kana et 4 mots');
});
