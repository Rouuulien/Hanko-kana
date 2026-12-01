// Leçons de notions : petit っ, particules, voyelles longues, trait ー.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LES, SL, UNITS } from '../../src/data/kana.js';
import { NOTIONS } from '../../src/data/notions.js';
import { WORD } from '../../src/data/words.js';
import { romaji } from '../../src/core/romaji.js';

const IDS = ['h-sokuon', 'h-part', 'h-long', 'k-bar'];

test('unité h4 après h3, k-bar en fin de k4', () => {
  const ids = UNITS.map(u => u.id);
  assert.equal(ids[ids.indexOf('h3') + 1], 'h4');
  const h4 = UNITS.find(u => u.id === 'h4');
  assert.equal(h4.t, 'Hiragana · lire des mots');
  assert.deepEqual(
    h4.lessons.map(l => l.id),
    ['h-sokuon', 'h-part', 'h-long'],
  );
  assert.equal(UNITS.find(u => u.id === 'k4').lessons.at(-1).id, 'k-bar');
  for (const [id, g] of [
    ['h-sokuon', 'っ'],
    ['h-part', 'は'],
    ['h-long', 'う'],
    ['k-bar', 'ー'],
  ]) {
    assert.deepEqual(LES[id].items, [], id);
    assert.equal(LES[id].notion, true, id);
    assert.equal(LES[id].g, g, id);
  }
});

test('chaque notion : au moins 2 fiches et 8 mots connus, exemples connus', () => {
  for (const id of IDS) {
    const n = NOTIONS[id];
    assert.ok(n.cards.length >= 2, id);
    assert.ok(n.words.length >= 8 && n.words.length <= 12, id);
    for (const j of [...n.words, ...n.cards.flatMap(c => c.ex)]) assert.ok(WORD[j], `${id} : ${j}`);
  }
});

test('les mots d’une notion n’utilisent que des kana enseignés avant elle', () => {
  for (const id of IDS) {
    const L = LES[id],
      before = SL[L.s].slice(0, L.idx).flatMap(l => l.items);
    const known = new Set([...before, ...(L.s === 'k' ? SL.h.flatMap(l => l.items) : [])]);
    for (const j of NOTIONS[id].words)
      for (const c of WORD[j].t) assert.ok(known.has(c), `${id} : ${j} utilise ${c}, pas encore enseigné`);
  }
});

test('chaque notion interroge sur ce qu’elle enseigne', () => {
  const has = {
    'h-sokuon': j => j.includes('っ'),
    'h-part': j => WORD[j].r !== romaji(j) || j.includes('を'),
    'h-long': j => /(aa|ii|uu|ee|oo|ou|ei)/.test(WORD[j].r),
    'k-bar': j => j.includes('ー'),
  };
  for (const id of IDS) for (const j of NOTIONS[id].words) assert.ok(has[id](j), `${id} : ${j}`);
});

test('vraie sauvegarde ayant fini h1 à k3 : rien de perdu, la suite est h-sokuon', async () => {
  const { fixture } = await import('./_outils.js');
  const { replaceState, S } = await import('../../src/core/state.js');
  const { nextLesson, allDone, unlocked, testOpen } = await import('../../src/core/progress.js');
  const real = fixture('vraie-sauvegarde');
  const done = Object.fromEntries(
    UNITS.filter(u => !['h4', 'k4'].includes(u.id)).flatMap(u => u.lessons.map(l => [l.id, true])),
  );
  replaceState({ ...real, done });
  const avant = JSON.stringify({ tests: S.tests, learned: S.learned });
  assert.equal(nextLesson().id, 'h-sokuon');
  assert.equal(allDone(), false);
  assert.equal(unlocked(LES['k-fa']), true, 'k4 suit k3');
  assert.equal(unlocked(LES['h-part']), false, 'h-part après h-sokuon');
  for (const id of ['h1', 'h2', 'h3', 'k1', 'k2', 'k3']) assert.equal(testOpen(UNITS.find(u => u.id === id)), true, id);
  assert.equal(JSON.stringify({ tests: S.tests, learned: S.learned }), avant);
});
