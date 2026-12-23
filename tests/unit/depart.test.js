// Point de départ (src/core/depart.js) : qui voit l'écran, les questions de vérification, le bilan par ligne et ce
// qu'il change dans la progression (rien n'est jamais retiré ni abaissé).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { hasard } from './_outils.js';
import { ITEMS, LES, UN, unitItems } from '../../src/data/kana.js';
import { S, fresh, readSave, replaceState } from '../../src/core/state.js';
import { merge } from '../../src/core/merge.js';
import { IV } from '../../src/core/srs.js';
import { nextLesson } from '../../src/core/progress.js';
import { bilan, nouveau, prochaine, questions, valider } from '../../src/core/depart.js';

const T = Date.UTC(2026, 11, 23);
beforeEach(() => replaceState(fresh()));

test('nouveau : aucune progression et aucun choix fait', () => {
  assert.equal(nouveau(), true);
  for (const v of [
    { depart: 'zero' },
    { learned: { あ: { box: 1, due: 0 } } },
    { done: { 'h-a': true } },
    { xp: 2 },
    { unlock: true },
  ]) {
    replaceState({ ...fresh(), ...v });
    assert.equal(nouveau(), false, JSON.stringify(v));
  }
});

test('questions : deux kana différents par ligne, un à lire et un à reconnaître', () => {
  for (const [us, n] of /** @type {[string[], number][]} */ ([
    [['h1'], 20],
    [['h1', 'k1'], 40],
    [['h2', 'h3'], 18],
  ])) {
    const q = questions(us, hasard(4));
    assert.equal(q.length, n, us.join());
    for (const l of us.flatMap(u => UN[u].lessons)) {
      const x = q.filter(y => y.l === l.id);
      assert.deepEqual(x.map(y => y.type).sort(), ['k2r', 'r2k'], l.id);
      assert.notEqual(x[0].c, x[1].c);
      assert.ok(x.every(y => l.items.includes(y.c)));
    }
  }
});

test('questions : jamais を ni ヲ, dits « o » mais écrits « wo » en romaji', () => {
  for (let i = 1; i <= 40; i++) assert.ok(questions(['h1', 'k1'], hasard(i)).every(q => q.c !== 'を' && q.c !== 'ヲ'));
});

test('bilan : une ligne est connue si aucune de ses questions n’est ratée', () => {
  const b = bilan(['h1'], new Set(['h-ra', 'h-wa']));
  assert.equal(b.length, 10);
  assert.deepEqual(
    b.filter(x => !x.ok).map(x => x.t),
    ['Ligne R', 'W et N'],
  );
  assert.equal(b[0].g, 'あ');
});

test('valider : leçons faites, kana au niveau 3, révisions étalées sur trois jours', () => {
  valider(['h-a', 'h-ka'], T, hasard(1));
  assert.deepEqual(S.done, { 'h-a': true, 'h-ka': true });
  const L = Object.values(S.learned);
  assert.equal(L.length, 10);
  assert.ok(L.every(x => x.box === 3 && x.due > T && x.due <= T + IV[3]));
  assert.equal(new Set(L.map(x => x.due)).size, 10);
  assert.equal(nextLesson()?.id, 'h-sa');
});

test('valider : ne retire et n’abaisse rien', () => {
  S.learned = { あ: { box: 5, due: T + 9 }, い: { box: 1, due: T - 9, lapse: 3 } };
  S.done = { 'h-ma': true };
  valider(['h-a'], T, hasard(1));
  assert.deepEqual(S.learned['あ'], { box: 5, due: T + 9 });
  assert.deepEqual(S.learned['い'], { box: 1, due: T - 9, lapse: 3 });
  assert.equal(S.learned['う'].box, 3);
  assert.deepEqual(S.done, { 'h-ma': true, 'h-a': true });
});

test('prochaine : la première leçon ni faite ni validée, comme nextLesson après validation', () => {
  assert.equal(prochaine([])?.id, 'h-a');
  const ok = UN.h1.lessons.map(l => l.id).filter(id => id !== 'h-ra');
  assert.equal(prochaine(ok)?.id, 'h-ra');
  valider(ok, T, hasard(1));
  assert.equal(nextLesson()?.id, 'h-ra');
  valider(['h-ra'], T, hasard(1));
  assert.equal(nextLesson()?.id, prochaine([])?.id);
  assert.equal(nextLesson()?.id, 'h-ga');
});

test('sauvegarde : depart est lu, réparé et fusionné', () => {
  assert.equal(fresh().depart, '');
  assert.equal(readSave({ learned: {}, depart: 4 })?.depart, undefined);
  assert.equal(readSave({ learned: {}, depart: 'h' })?.depart, 'h');
  const vide = { ...fresh(), at: 20 },
    fait = { ...fresh(), depart: 'h', at: 10 };
  assert.equal(merge(vide, fait).depart, 'h');
  assert.equal(merge(fait, vide).depart, 'h');
});

test('un kana validé puis raté ailleurs : l’échec l’emporte à la fusion', () => {
  valider(['h-a'], T, hasard(1));
  const ici = structuredClone(S),
    la = { ...fresh(), learned: { あ: { box: 1, due: T + 5e3 + IV[1], lapse: T + 5e3 } }, at: T + 5e3 };
  assert.equal(merge(ici, la).learned['あ'].box, 1);
  assert.equal(unitItems(UN.h1).length, 46);
  assert.ok(ITEMS['あ'] && LES['h-a']);
});
