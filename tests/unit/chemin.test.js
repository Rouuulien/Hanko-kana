// Se repérer (src/core/chemin.js) : les quatre étapes de « Ta progression », la place d'une leçon dans son unité, et ce
// que dit la fin d'une leçon.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES } from '../../src/data/dialogues.js';
import { CH } from '../../src/data/chemin.js';
import { LES, UN, UNITS } from '../../src/data/kana.js';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { chemin, finLecon, place, sceneSuivante } from '../../src/core/chemin.js';

beforeEach(() => replaceState(fresh()));
const fait = (...us) => us.flatMap(u => UN[u].lessons).forEach(l => (S.done[l.id] = true));
const etats = () => chemin().map(e => `${e.id} ${e.fait}/${e.total} ${e.etat}`);

test('quatre étapes ; au départ, seule la première est en cours', () => {
  assert.deepEqual(etats(), ['base 0/10 cur', 'scenes 0/6 avenir', 'phrases 0/17 avenir', 'kata 0/25 avenir']);
});

test('chaque leçon du parcours compte dans une étape, une seule fois', () => {
  const total = chemin()
    .filter(e => e.id !== 'scenes')
    .reduce((n, e) => n + e.total, 0);
  assert.equal(total, UNITS.flatMap(u => u.lessons).length);
});

test('étape finie, étape en cours, étape commencée à côté', () => {
  fait('h1');
  S.scenes['d-bonjour'] = { n: 2, at: 1 };
  S.done['k-a'] = true;
  assert.deepEqual(etats(), ['base 10/10 ok', 'scenes 1/6 commencee', 'phrases 0/17 cur', 'kata 1/25 commencee']);
});

test('parcours fini : les scènes qui restent sont l’étape en cours, puis tout est fini', () => {
  fait(...UNITS.map(u => u.id));
  assert.deepEqual(etats(), ['base 10/10 ok', 'scenes 0/6 cur', 'phrases 17/17 ok', 'kata 25/25 ok']);
  for (const s of SCENES) S.scenes[s.id] = { n: 1, at: 1 };
  assert.ok(chemin().every(e => e.etat === 'ok'));
});

test('une scène inconnue de cette version, ou jamais jouée jusqu’au bout, ne compte pas', () => {
  S.scenes['d-gare'] = { n: 3, at: 1 };
  S.scenes['d-merci'] = { n: 0, at: 1 };
  assert.equal(chemin()[1].fait, 0);
});

test('place d’une leçon dans son unité', () => {
  assert.deepEqual(place(LES['h-ha']), { n: 6, total: 10 });
  assert.deepEqual(place(LES['k-a']), { n: 1, total: 10 });
});

test('scène suivante : la première pas encore jouée, puis aucune', () => {
  assert.equal(sceneSuivante()?.id, 'd-bonjour');
  S.scenes['d-bonjour'] = { n: 1, at: 1 };
  assert.equal(sceneSuivante()?.id, SCENES[1].id);
  for (const s of SCENES) S.scenes[s.id] = { n: 1, at: 1 };
  assert.equal(sceneSuivante(), null);
});

/** Ce que l'écran de fin utilise, en court. */
const fin = (id, neuf = true) => {
  const f = finLecon(id, neuf);
  return [f.id, `${f.fait}/${f.total}`, f.reste, f.finie, f.scene && f.scene.id, f.autre];
};

test('fin d’une leçon : ce qui reste dans son étape', () => {
  UN.h1.lessons.slice(0, 6).forEach(l => (S.done[l.id] = true));
  assert.deepEqual(fin('h-ha'), ['base', '6/10', 4, false, null, null]);
  fait('h1', 'h2');
  assert.deepEqual(fin('h-ga'), ['phrases', '5/17', 12, false, null, null]);
});

test('fin d’une étape : les dialogues après les bases, l’autre écriture après, une seule fois', () => {
  fait('h1');
  assert.deepEqual(fin('h-wa'), ['base', '10/10', 0, true, 'd-bonjour', null]);
  assert.deepEqual(fin('h-wa', false), ['base', '10/10', 0, false, null, null], 'leçon refaite');
  fait('h2', 'h3', 'h4', 'hp', 'k1');
  assert.deepEqual(fin(UN.hp.lessons[4].id), ['phrases', '17/17', 0, true, null, { s: 'k', n: 15 }]);
});

test('katakana finis avant les hiragana, puis parcours fini : la scène suivante, ou rien', () => {
  fait('h1', 'h2', 'k1', 'k2', 'k3', 'k4');
  assert.deepEqual(fin('k-bar'), ['kata', '25/25', 0, true, null, { s: 'h', n: 12 }]);
  fait('h3', 'h4', 'hp');
  assert.deepEqual(fin('k-bar'), ['kata', '25/25', 0, true, 'd-bonjour', null]);
  for (const s of SCENES) S.scenes[s.id] = { n: 1, at: 1 };
  assert.deepEqual(fin('k-bar'), ['kata', '25/25', 0, true, null, null]);
});

test('textes : singulier, et pas de « avant les dialogues » quand ils sont déjà ouverts', () => {
  assert.equal(CH.encore('base', 4, false), 'Encore 4 leçons avant les dialogues');
  assert.equal(CH.encore('base', 1, false), 'Encore 1 leçon avant les dialogues');
  assert.equal(CH.encore('base', 4, true), 'Encore 4 leçons avant de finir les hiragana de base');
  assert.equal(CH.encore('phrases', 12, true), 'Encore 12 leçons avant de finir les hiragana');
  assert.equal(CH.encore('kata', 1, true), 'Encore 1 leçon avant de finir les katakana');
});

test('compte d’une étape : ce qu’elle contient tant qu’elle est à venir, puis où on en est', () => {
  assert.equal(CH.compte({ id: 'scenes', fait: 0, total: 6, etat: 'avenir' }), '6 scènes');
  assert.equal(CH.compte({ id: 'kata', fait: 0, total: 25, etat: 'avenir' }), '25 leçons');
  assert.equal(CH.compte({ id: 'base', fait: 0, total: 10, etat: 'cur' }), '0 / 10');
  assert.equal(CH.compte({ id: 'kata', fait: 3, total: 25, etat: 'commencee' }), '3 / 25');
});

test('fin de la première étape : les dialogues s’ouvrent, sauf s’ils ont déjà été joués', () => {
  assert.equal(
    CH.ouverts(6, 6, 'Bonjour !'),
    '<b>Les dialogues sont ouverts.</b> 6 scènes du quotidien t’attendent. La première : « Bonjour ! ».',
  );
  assert.equal(CH.ouverts(2, 6, 'Au restaurant'), 'Il te reste 2 scènes à jouer. La prochaine : « Au restaurant ».');
});

test('après une étape : la suite est l’écriture de la prochaine leçon', () => {
  assert.match(CH.suite('k', 25), /^<b>La suite : les katakana\.<\/b>.*Encore 25 leçons\.$/);
  assert.match(CH.suite('h', 1), /^<b>La suite : les hiragana\.<\/b> Encore 1 leçon pour lire/);
});
