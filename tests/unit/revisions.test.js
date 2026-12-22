import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { horloge, fixture, T0, HOUR, DAY } from './_outils.js';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { IV, appris, grade, dueList, nextDue } from '../../src/core/srs.js';
import { ld, streak, noteJour, unlocked, nextLesson, allDone, testOpen } from '../../src/core/progress.js';
import { LES, UNITS } from '../../src/data/kana.js';

beforeEach(() => {
  horloge();
  replaceState(fresh());
});
afterEach(() => mock.timers.reset());

test('boîtes de Leitner : à l’échéance, +1 si juste (plafond 6) ; retour en 1 si faux', () => {
  assert.deepEqual(IV, [0, 4 * HOUR, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY]);
  S.learned.あ = { box: 1, due: T0 };
  const boxes = [true, true, true, true, true, true, false].map(ok => {
    horloge(S.learned.あ.due); // on attend que le kana soit à revoir
    grade('あ', ok);
    return S.learned.あ.box;
  });
  assert.deepEqual(boxes, [2, 3, 4, 5, 6, 6, 1]);
  assert.equal(S.learned.あ.due, Date.now() + 4 * HOUR);
  grade('い', true);
  assert.equal(S.learned.い, undefined);
});

test('une réussite avant l’échéance ne change rien : ni boîte, ni date', () => {
  S.learned.あ = { box: 3, due: T0 + 1 };
  grade('あ', true);
  assert.deepEqual(S.learned.あ, { box: 3, due: T0 + 1 });
});

test('un échec compte toujours, même avant l’échéance, et sa date est gardée', () => {
  S.learned.あ = { box: 4, due: T0 + 3 * DAY };
  grade('あ', false);
  assert.deepEqual(S.learned.あ, { box: 1, due: T0 + 4 * HOUR, lapse: T0 });
});

test('vraie sauvegarde : kana dus dans le temps, du plus urgent au moins urgent', () => {
  replaceState({ ...fresh(), ...fixture('vraie-sauvegarde') });
  for (const [h, n] of [
    [0, 0],
    [3, 4],
    [18, 12],
    [52, 15],
  ]) {
    horloge(T0 + h * HOUR);
    const d = dueList();
    assert.equal(d.length, n, `${h} h`);
    assert.deepEqual(
      d,
      [...d].sort((a, b) => S.learned[a].due - S.learned[b].due),
    );
  }
  horloge(T0);
  assert.equal(nextDue(), 'Prochaine révision dans 1 h.');
});

test('série de jours et date locale (fuseau Europe/Paris)', () => {
  assert.equal(ld(), '2026-01-15');
  assert.equal(ld(-1), '2026-01-14');
  Object.assign(S, { last: '2026-01-14', streak: 4 });
  assert.equal(streak(), 4);
  S.last = '2026-01-13';
  assert.equal(streak(), 0);
});

test('déblocage du parcours', () => {
  assert.equal(nextLesson().id, 'h-a');
  assert.equal(unlocked(LES['h-ka']), false);
  for (const l of UNITS[0].lessons) S.done[l.id] = true;
  assert.equal(unlocked(LES['k-a']), true);
  assert.equal(testOpen(UNITS[0]), true);
  for (const id of Object.keys(LES)) S.done[id] = true;
  assert.equal(allDone(), true);
  assert.equal(nextLesson(), null);
});

test('série : jouée chaque jour elle avance, un jour manqué la relance à 1', () => {
  Object.assign(S, { streak: 4, last: '2026-01-14' }); // T0 : le 15 janvier
  noteJour();
  assert.deepEqual([S.streak, S.last, streak()], [5, '2026-01-15', 5]);
  noteJour();
  assert.equal(S.streak, 5, 'une seule fois par jour');
  Object.assign(S, { streak: 4, last: '2026-01-13' });
  noteJour();
  assert.deepEqual([S.streak, S.last], [1, '2026-01-15']);
});

test('série : au retour d’un voyage vers l’ouest, la date de l’appareil recule d’un jour et la série tient', () => {
  Object.assign(S, { streak: 9, last: '2026-01-16' }); // joué au Japon le 16, atterri le 15
  assert.equal(streak(), 9, 'toujours affichée');
  noteJour();
  assert.deepEqual([S.streak, S.last], [9, '2026-01-16'], 'le jour déjà compté le reste');
  horloge(T0 + 2 * DAY);
  noteJour();
  assert.deepEqual([S.streak, S.last], [10, '2026-01-17'], 'et elle continue ensuite');
});

test('série : une date loin dans le futur (horloge déréglée) ne bloque pas la série', () => {
  Object.assign(S, { streak: 9, last: '2027-06-01' });
  assert.equal(streak(), 0);
  noteJour();
  assert.deepEqual([S.streak, S.last], [1, '2026-01-15']);
});

test('un kana appris dans une version plus récente du jeu est ignoré ici, sans planter ni être effacé', () => {
  S.learned = { あ: { box: 2, due: T0 - 1 }, 新: { box: 2, due: T0 - 5 } };
  assert.deepEqual(dueList(), ['あ']);
  assert.deepEqual(appris(), ['あ']);
  assert.ok(S.learned.新, 'il reste dans la sauvegarde');
});
