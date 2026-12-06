// Logique des particules (src/core/particules.js) : particules vues, choix, files de questions, poids, lecture de は.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, replaceState, S } from '../../src/core/state.js';
import { PHRASE, PLECONS } from '../../src/data/particules.js';
import {
  LECTURE,
  LECTURES,
  choix,
  entQueue,
  notePart,
  parlee,
  partQueue,
  pleine,
  vues,
} from '../../src/core/particules.js';
import { hasard } from './_outils.js';

beforeEach(() => replaceState(fresh()));

test('particules vues : celles des leçons faites, dans l’ordre', () => {
  assert.deepEqual(vues(S), []);
  S.done['p-e-ni'] = true;
  S.done['p-wa-ga'] = true;
  assert.deepEqual(vues(S), ['は', 'が', 'へ', 'に']);
});

test('choix : la bonne particule et ses deux mauvais choix, mélangés', () => {
  const ph = PHRASE['ga-03'];
  const o = choix(ph, hasard(1));
  assert.equal(o.length, 3);
  assert.deepEqual([...o].sort(), ['が', 'は', 'を'].sort());
});

test('phrase pleine et phrase dite : は, へ et を lus わ, え et お quand ce sont des particules', () => {
  assert.equal(pleine(PHRASE['e-01']), 'えき へ いきます。');
  assert.equal(parlee(PHRASE['e-01']), 'えきえいきます。');
  assert.equal(pleine(PHRASE['ga-01']), 'わたし は ねこ が すき です。');
  assert.equal(parlee(PHRASE['ga-01']), 'わたしわねこがすきです。', 'le は déjà écrit est lu « wa » aussi');
  assert.equal(parlee(PHRASE['o-03']), 'すしおたべます。');
});

test('lectures de は : des « ha » dans des mots, des « wa » dans des phrases, le は toujours à l’indice donné', () => {
  const ha = LECTURES.filter(l => l.r === 'ha'),
    wa = LECTURES.filter(l => l.r === 'wa');
  assert.ok(ha.length >= 4 && wa.length >= 4, `${ha.length} ha, ${wa.length} wa`);
  for (const l of LECTURES) {
    assert.equal(l.j[l.i], 'は', l.id);
    assert.ok(l.f, l.id);
  }
  assert.equal(new Set(LECTURES.map(l => l.id)).size, LECTURES.length);
});

test('file d’une leçon : huit phrases à trou sur ses particules, hors exemples des fiches ; lectures en leçon 1', () => {
  const q1 = partQueue('p-wa-ga', hasard(2));
  const trous = q1.filter(q => q.type === 'part');
  assert.equal(trous.length, 8);
  const ex = new Set(PLECONS[0].cards.flatMap(c => c.ex));
  for (const q of trous) {
    assert.ok(['は', 'が'].includes(PHRASE[q.c].p), q.c);
    assert.ok(!ex.has(q.c), `${q.c} est un exemple des fiches`);
    assert.equal(q.o.length, 3);
  }
  const lect = q1.filter(q => q.type === 'pread');
  assert.equal(lect.length, 3);
  for (const q of lect) assert.deepEqual(q.o, ['ha', 'wa']);
  assert.equal(partQueue('p-o-mo', hasard(2)).filter(q => q.type === 'pread').length, 0);
});

test('Entraîner : rien sans leçon faite ; sinon n questions sur les particules vues, avec des lectures de は', () => {
  assert.deepEqual(entQueue(S, 12, hasard(3)), []);
  S.done['p-wa-ga'] = true;
  const q = entQueue(S, 12, hasard(3));
  assert.equal(q.length, 12);
  for (const x of q.filter(x => x.type === 'part')) assert.ok(['は', 'が'].includes(PHRASE[x.c].p), x.c);
  assert.ok(
    q.some(x => x.type === 'pread'),
    'des lectures de は',
  );
  assert.equal(new Set(q.map(x => x.c)).size, q.length, 'pas deux fois la même question');
});

test('Entraîner : une phrase souvent ratée sort plus souvent', () => {
  S.done['p-o-mo'] = true;
  S.part['o-05'] = { n: 6, at: 1 };
  let avec = 0;
  for (let s = 1; s <= 200; s++) if (entQueue(S, 4, hasard(s)).some(x => x.c === 'o-05')) avec++;
  // sans poids : 4 sur 20 phrases, environ 20 % des tirages ; avec un poids de 7, bien plus
  assert.ok(avec > 90, `o-05 tirée ${avec} fois sur 200`);
});

test('poids d’une phrase : monte sur une erreur, descend sur une réussite, jamais sous zéro', () => {
  notePart(S, 'ni-03', false);
  notePart(S, 'ni-03', false);
  assert.equal(S.part['ni-03'].n, 2);
  assert.ok(S.part['ni-03'].at > 0);
  notePart(S, 'ni-03', true);
  assert.equal(S.part['ni-03'].n, 1);
  notePart(S, 'ni-03', true);
  notePart(S, 'ni-03', true);
  assert.equal(S.part['ni-03'].n, 0);
});

test('une même phrase ne sort pas deux fois dans une file, en phrase à trou et en lecture de は', () => {
  S.done['p-wa-ga'] = true;
  const texte = q => (q.type === 'part' ? pleine(PHRASE[q.c]) : LECTURE[q.c].j);
  for (let s = 1; s <= 300; s++) {
    for (const q of [entQueue(S, 12, hasard(s)), partQueue('p-wa-ga', hasard(s))]) {
      const t = q.map(texte);
      assert.equal(new Set(t).size, t.length, `tirage ${s} : ${t.join(' / ')}`);
    }
  }
});

test('lectures « ha » : aussi un は au milieu d’un mot dans une phrase (ごはん, はたらいて…), avec le son de la phrase', () => {
  const dansPhrase = LECTURES.filter(l => l.r === 'ha' && l.src);
  assert.ok(dansPhrase.length >= 3, `${dansPhrase.length}`);
  for (const l of dansPhrase) {
    assert.equal(l.j, pleine(PHRASE[l.src]));
    assert.notEqual(l.j.slice(l.i - 1, l.i + 2), ' は ', `${l.id} : le は souligné n’est pas la particule`);
  }
  assert.ok(!LECTURES.some(l => l.j === 'はっぱ'), 'はっぱ : son de synthèse douteux');
});
