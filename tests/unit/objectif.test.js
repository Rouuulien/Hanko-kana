// Objectif du jour (docs/superpowers/specs/2026-12-06-objectif-du-jour-design.md) : temps actif par jour, sceau du
// jour atteint (figé), semaine du lundi au dimanche, élagage des vieux jours.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, replaceState, S } from '../../src/core/state.js';
import { credit, minutes, semaine, GARDE_JOURS } from '../../src/core/objectif.js';

beforeEach(() => replaceState(fresh()));

test('le temps se cumule par jour', () => {
  credit(S, '2026-12-06', 5);
  credit(S, '2026-12-06', 5);
  credit(S, '2026-12-07', 5);
  assert.deepEqual(S.days, { '2026-12-06': 10, '2026-12-07': 5 });
  assert.equal(minutes(S, '2026-12-06'), 0);
  S.days['2026-12-06'] = 359;
  assert.equal(minutes(S, '2026-12-06'), 5);
  assert.equal(minutes(S, '2026-01-01'), 0);
});

test('sceau posé au seuil, annoncé une seule fois, puis figé', () => {
  S.goal = 1;
  assert.equal(credit(S, '2026-12-06', 55), false);
  assert.equal(credit(S, '2026-12-06', 5), true, 'seuil atteint : sceau neuf');
  assert.equal(credit(S, '2026-12-06', 5), false, 'déjà tamponné');
  assert.deepEqual(S.stamps, { '2026-12-06': true });
  S.goal = 20;
  credit(S, '2026-12-06', 5);
  assert.equal(S.stamps['2026-12-06'], true, 'monter l’objectif ne retire pas le sceau');
});

test('sans objectif (jamais choisi ou aucun) : pas de sceau', () => {
  for (const g of [null, 0]) {
    replaceState(fresh());
    S.goal = g;
    assert.equal(credit(S, '2026-12-06', 3600), false);
    assert.deepEqual(S.stamps, {});
  }
});

test('les jours de plus de 60 jours sont élagués, les sceaux restent', () => {
  assert.equal(GARDE_JOURS, 60);
  S.days = { '2026-09-01': 100, '2026-10-08': 50 };
  S.stamps = { '2026-09-01': true };
  credit(S, '2026-12-06', 5);
  assert.deepEqual(S.days, { '2026-10-08': 50, '2026-12-06': 5 });
  assert.deepEqual(S.stamps, { '2026-09-01': true });
});

test('semaine du lundi au dimanche : aujourd’hui, jours à venir, jours tamponnés', () => {
  S.stamps = { '2026-11-30': true, '2026-12-02': true, '2026-12-06': true, '2026-11-29': true };
  const dim = semaine(S, '2026-12-06');
  assert.deepEqual(
    dim.map(d => d.jour),
    ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'],
  );
  assert.deepEqual(dim.map(d => d.lettre).join(''), 'LMMJVSD');
  assert.deepEqual(
    dim.map(d => d.nom),
    ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
  );
  assert.deepEqual(
    dim.map(d => d.sceau),
    [true, false, true, false, false, false, true],
  );
  assert.deepEqual(
    dim.map(d => d.auj),
    [false, false, false, false, false, false, true],
  );
  assert.ok(dim.every(d => !d.futur));
  const mer = semaine(S, '2026-12-02');
  assert.deepEqual(
    mer.map(d => d.futur),
    [false, false, false, true, true, true, true],
  );
  assert.equal(mer[2].auj, true);
});

test('ce qui compte : un écran d’exercice, la page visible et un geste dans les 30 dernières secondes', async () => {
  const { compte, EXERCICE } = await import('../../src/core/objectif.js');
  assert.deepEqual(EXERCICE, ['cards', 'quiz', 'rush', 'brush']);
  const t = 1_000_000;
  assert.equal(compte('quiz', true, t, t - 30_000), true);
  assert.equal(compte('quiz', true, t, t - 30_001), false, 'plus de 30 s sans geste');
  assert.equal(compte('quiz', false, t, t), false, 'page cachée');
  for (const v of ['home', 'set', 'res', 'rushres', 'brushres']) assert.equal(compte(v, true, t, t), false, v);
  for (const v of ['cards', 'rush', 'brush']) assert.equal(compte(v, true, t, t), true, v);
});
