// Se repérer (src/core/chemin.js) : les quatre étapes de « Ta progression », la place d'une leçon dans son unité, les
// scènes posées entre les unités, et ce que dit la fin d'une leçon.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES } from '../../src/data/dialogues.js';
import { CH, HALTES } from '../../src/data/chemin.js';
import { ITEMS, LES, UN, UNITS } from '../../src/data/kana.js';
import { toks } from '../../src/core/romaji.js';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { chemin, finLecon, place, sceneApres, sceneDuTour, sceneSuivante, suiteScene } from '../../src/core/chemin.js';

beforeEach(() => replaceState(fresh()));
const fait = (...us) => us.flatMap(u => UN[u].lessons).forEach(l => (S.done[l.id] = true));
const etats = () => chemin().map(e => `${e.id} ${e.fait}/${e.total} ${e.etat}`);

test('quatre étapes ; au départ, seule la première est en cours', () => {
  assert.deepEqual(etats(), ['base 0/10 cur', 'phrases 0/17 avenir', 'scenes 0/6 avenir', 'kata 0/25 avenir']);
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
  assert.deepEqual(etats(), ['base 10/10 ok', 'phrases 0/17 cur', 'scenes 1/6 commencee', 'kata 1/25 commencee']);
});

test('parcours fini : les scènes qui restent sont l’étape en cours, puis tout est fini', () => {
  fait(...UNITS.map(u => u.id));
  assert.deepEqual(etats(), ['base 10/10 ok', 'phrases 17/17 ok', 'scenes 0/6 cur', 'kata 25/25 ok']);
  for (const s of SCENES) S.scenes[s.id] = { n: 1, at: 1 };
  assert.ok(chemin().every(e => e.etat === 'ok'));
});

test('une scène inconnue de cette version, ou jamais jouée jusqu’au bout, ne compte pas', () => {
  S.scenes['d-gare'] = { n: 3, at: 1 };
  S.scenes['d-merci'] = { n: 0, at: 1 };
  assert.equal(chemin().find(e => e.id === 'scenes')?.fait, 0);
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

/** Joue des scènes jusqu'au bout. */
const jouer = (...ids) => ids.forEach(id => (S.scenes[id] = { n: 1, at: 1 }));
const tour = () => sceneDuTour()?.id ?? null;

test('une scène après chacune des six premières unités, dans l’ordre des Dialogues', () => {
  assert.deepEqual(
    UNITS.flatMap(u => sceneApres(u)?.id ?? []),
    SCENES.map(s => s.id),
  );
  assert.deepEqual(
    UNITS.slice(0, 6).map(u => HALTES[u.id]),
    SCENES.map(s => s.id),
  );
  assert.equal(sceneApres(UN.k2), null);
});

test('à une scène posée dans le parcours, on sait déjà lire presque tous ses kana', () => {
  const vus = new Set();
  for (const u of UNITS) {
    u.lessons.forEach(l => l.items.forEach(c => vus.add(c)));
    const s = sceneApres(u);
    if (!s) continue;
    const ks = s.lignes.flatMap(l => toks(l.j.replace(/[ 、。？]/g, ''))).filter(c => ITEMS[c]);
    const part = ks.filter(c => vus.has(c)).length / ks.length;
    assert.ok(part > 0.88, `${s.id} : ${Math.round(part * 100)} %`);
  }
});

test('le tour d’une scène : son unité finie, l’unité d’après pas commencée', () => {
  assert.equal(tour(), null, 'au départ');
  UN.h1.lessons.slice(0, 9).forEach(l => (S.done[l.id] = true));
  assert.equal(tour(), null, 'il reste une leçon');
  fait('h1');
  assert.equal(tour(), 'd-bonjour');
  jouer('d-bonjour');
  assert.equal(tour(), null, 'jouée');
  fait('h2');
  assert.equal(tour(), 'd-connaitre');
});

test('scène sautée : dès la leçon suivante, elle n’est plus proposée, ni les autres laissées derrière', () => {
  fait('h1');
  S.done['h-ga'] = true;
  assert.equal(tour(), null);
  fait('h2', 'h3', 'h4', 'hp');
  assert.equal(tour(), 'd-resto', 'seulement celle qui est devant la prochaine leçon');
  S.done['k-a'] = true;
  assert.equal(tour(), null);
  fait('k1', 'k2');
  assert.equal(tour(), null, 'pas de scène après les sons voisés en katakana');
});

test('katakana commencés avant les hiragana : la scène reste devant la prochaine leçon', () => {
  fait('h1', 'k1');
  assert.equal(tour(), 'd-bonjour');
  jouer('d-bonjour');
  assert.equal(tour(), null);
});

test('parcours fini : les scènes qui restent, dans l’ordre', () => {
  fait(...UNITS.map(u => u.id));
  jouer('d-bonjour', 'd-merci');
  assert.equal(tour(), 'd-connaitre');
  jouer(...SCENES.map(s => s.id));
  assert.equal(tour(), null);
});

test('après une scène à sa place dans le parcours : la leçon suivante ; ailleurs, rien', () => {
  fait('h1');
  assert.equal(suiteScene('d-bonjour')?.id, 'h-ga');
  assert.equal(suiteScene('d-konbini'), null, 'jouée en avance depuis les Dialogues');
  jouer('d-bonjour');
  assert.equal(suiteScene('d-bonjour')?.id, 'h-ga', 'rejouée tout de suite');
  S.done['h-ga'] = true;
  assert.equal(suiteScene('d-bonjour'), null, 'rejouée plus tard');
  fait(...UNITS.map(u => u.id));
  assert.equal(suiteScene('d-prix'), null, 'parcours fini');
});

/** Ce que l'écran de fin utilise, en court. */
const fin = (id, neuf = true) => {
  const f = finLecon(id, neuf);
  return [f.id, `${f.fait}/${f.total}`, f.reste, f.finie, f.scene && f.scene.id, f.autre];
};

test('fin d’une leçon : ce qui reste dans son étape', () => {
  UN.h1.lessons.slice(0, 6).forEach(l => (S.done[l.id] = true));
  assert.deepEqual(fin('h-ha'), ['base', '6/10', 4, false, null, null]);
  fait('h1');
  S.done['h-ga'] = true;
  assert.deepEqual(fin('h-ga'), ['phrases', '1/17', 16, false, null, null]);
});

test('fin d’une unité : la scène posée après elle, une seule fois', () => {
  fait('h1', 'h2');
  assert.deepEqual(fin('h-pa'), ['phrases', '5/17', 12, false, 'd-connaitre', null]);
  assert.equal(fin('h-pa', false)[4], null, 'leçon refaite');
  jouer('d-connaitre');
  assert.equal(fin('h-pa')[4], null, 'scène déjà jouée');
});

test('une leçon d’une unité en cours ne ramène pas à une scène laissée derrière', () => {
  fait('h1');
  S.done['k-a'] = true;
  assert.equal(fin('k-a')[4], null);
});

test('fin d’une étape : les dialogues après les bases, l’autre écriture après, une seule fois', () => {
  fait('h1');
  assert.deepEqual(fin('h-wa'), ['base', '10/10', 0, true, 'd-bonjour', null]);
  assert.deepEqual(fin('h-wa', false), ['base', '10/10', 0, false, null, null], 'leçon refaite');
  fait('h2', 'h3', 'h4', 'hp', 'k1');
  assert.deepEqual(fin(UN.hp.lessons[4].id), ['phrases', '17/17', 0, true, 'd-prix', { s: 'k', n: 15 }]);
});

test('katakana finis avant les hiragana, puis parcours fini : la scène suivante, ou rien', () => {
  fait('h1', 'h2', 'k1', 'k2', 'k3', 'k4');
  assert.deepEqual(fin('k-bar'), ['kata', '25/25', 0, true, 'd-connaitre', { s: 'h', n: 12 }]);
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

test('fin d’une unité : la scène, puis ce qui vient après elle', () => {
  assert.equal(
    CH.scene('Au konbini'),
    '<b>La suite : une scène.</b> « Au konbini », pour te servir de ce que tu sais lire.',
  );
  assert.equal(CH.scene('Au restaurant', 'k'), '<b>La suite : une scène.</b> « Au restaurant », puis les katakana.');
  assert.equal(
    CH.scene('Faire connaissance', 'h'),
    '<b>La suite : une scène.</b> « Faire connaissance », puis les hiragana.',
  );
  assert.equal(CH.rang(2, 6), 'Scène 2 sur 6');
});
