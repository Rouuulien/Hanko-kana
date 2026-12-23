// Rappels de l'appli iPhone (src/core/rappel.js) : une semaine de notifications, calculée d'après les révisions.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { horloge, T0, HOUR, DAY } from './_outils.js';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { heureLue, plan } from '../../src/core/rappel.js';
import { RAPPEL } from '../../src/data/natif.js';

beforeEach(() => {
  horloge(); // jeudi 15 janvier 2026, 10 h à Paris
  replaceState(fresh());
});
afterEach(() => mock.timers.reset());
const jours = p => p.map(n => [n.at.getDate(), n.at.getHours(), n.at.getMinutes()]);

test('plan : un rappel par jour à l’heure choisie, pendant une semaine, puis plus rien', () => {
  const p = plan('19:30');
  assert.deepEqual(
    jours(p),
    [15, 16, 17, 18, 19, 20, 21].map(d => [d, 19, 30]),
  );
  assert.equal(new Set(p.map(n => n.id)).size, 7);
});

test('plan : pas aujourd’hui si l’heure est passée ou si le joueur a déjà joué', () => {
  assert.equal(plan('09:00')[0].at.getDate(), 16, 'il est 10 h');
  S.last = '2026-01-15';
  assert.equal(plan('19:30')[0].at.getDate(), 16, 'déjà joué aujourd’hui');
  S.last = '2026-01-14';
  assert.equal(plan('19:30')[0].at.getDate(), 15);
});

test('plan : le texte compte les kana qui seront à revoir à ce moment-là', () => {
  S.learned = { あ: { box: 1, due: T0 + HOUR }, い: { box: 2, due: T0 + 2 * DAY }, 新: { box: 1, due: T0 } };
  const p = plan('19:30');
  assert.equal(p[0].body, RAPPEL.revoir(1));
  assert.equal(p[1].body, RAPPEL.revoir(1));
  assert.equal(p[2].body, RAPPEL.revoir(2), 'le 17 au soir, les deux ; le kana inconnu de cette version ne compte pas');
  assert.match(RAPPEL.revoir(1), /^1 kana à réviser/);
  S.vocab = { いえ: { box: 1, due: T0 + 2 * HOUR }, みらい: { box: 1, due: T0 } };
  assert.equal(plan('19:30')[0].body, RAPPEL.revoir(1, 1));
  assert.match(RAPPEL.revoir(1, 1), /^1 kana et 1 mot à réviser/);
  S.learned = {};
  assert.match(plan('19:30')[0].body, /^1 mot à réviser/);
});

test('plan : rien à revoir → la prochaine leçon ; nouveau joueur → la première', () => {
  assert.equal(plan('19:30')[0].body, RAPPEL.premiere);
  S.done['h-a'] = true;
  S.learned = { あ: { box: 6, due: T0 + 30 * DAY } };
  assert.equal(plan('19:30')[0].body, RAPPEL.lecon);
});

test('plan : le passage à l’heure d’été garde l’heure affichée', () => {
  horloge(Date.UTC(2026, 2, 27, 9)); // changement d'heure dans la nuit du 28 au 29 mars
  assert.ok(jours(plan('08:15')).every(([, h, m]) => h === 8 && m === 15));
});

test('heureLue : « HH:MM » seulement', () => {
  assert.deepEqual(heureLue('07:05'), [7, 5]);
  for (const v of ['', '7:5', '24:00', '12:60', 'midi', null, undefined, 1930])
    assert.equal(heureLue(v), null, String(v));
  assert.deepEqual(plan(''), []);
});
