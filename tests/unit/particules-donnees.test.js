// Contenu des particules (docs/superpowers/specs/2026-12-06-particules-design.md) : dix particules, cinq leçons,
// des phrases à trou en hiragana avec deux mauvais choix sûrs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PARTICULES, PLECONS, PHRASES, PHRASE } from '../../src/data/particules.js';

const LISTE = ['は', 'が', 'を', 'も', 'へ', 'に', 'で', 'と', 'の', 'か'];

test('dix particules, dans l’ordre des leçons, avec un rôle et un équivalent', () => {
  assert.deepEqual(
    PARTICULES.map(x => x.p),
    LISTE,
  );
  for (const x of PARTICULES) assert.ok(x.role && x.fr, x.p);
});

test('cinq leçons de deux particules, avec leurs fiches', () => {
  assert.deepEqual(
    PLECONS.map(l => [l.id, l.ps.join('')]),
    [
      ['p-wa-ga', 'はが'],
      ['p-o-mo', 'をも'],
      ['p-e-ni', 'へに'],
      ['p-de-to', 'でと'],
      ['p-no-ka', 'のか'],
    ],
  );
  for (const l of PLECONS) {
    assert.ok(l.t && l.g && l.cards.length >= 4, l.id);
    for (const c of l.cards) {
      assert.ok(c.x, l.id);
      assert.equal(c.ex.length, 2, l.id);
      for (const id of c.ex) {
        assert.ok(PHRASE[id], `${l.id} : exemple ${id} inconnu`);
        assert.ok(l.ps.includes(PHRASE[id].p), `${l.id} : ${id} ne porte pas une particule de la leçon`);
      }
    }
  }
});

test('phrases : au moins huit par particule, identifiants uniques', () => {
  for (const p of LISTE) assert.ok(PHRASES.filter(x => x.p === p).length >= 8, p);
  assert.equal(new Set(PHRASES.map(x => x.id)).size, PHRASES.length);
  assert.equal(Object.keys(PHRASE).length, PHRASES.length);
});

test('chaque phrase : un seul trou, en hiragana, deux mauvais choix sûrs, une traduction et un « pourquoi »', () => {
  for (const x of PHRASES) {
    assert.equal(x.j.split('_').length, 2, `${x.id} : un seul trou`);
    assert.match(x.j, /^[ぁ-ゟー。？_ ]+$/, `${x.id} : hiragana seulement`);
    assert.ok(LISTE.includes(x.p), x.id);
    assert.equal(x.pieges.length, 2, x.id);
    for (const q of x.pieges) {
      assert.ok(LISTE.includes(q), `${x.id} : ${q}`);
      assert.notEqual(q, x.p, x.id);
    }
    assert.notEqual(x.pieges[0], x.pieges[1], x.id);
    assert.ok(x.f && x.why, x.id);
  }
});

test('pièges interdits : へ et に ne se piègent pas l’un l’autre (une destination accepte les deux)', () => {
  for (const x of PHRASES) {
    if (x.p === 'へ') assert.ok(!x.pieges.includes('に'), x.id);
    if (x.p === 'に') assert.ok(!x.pieges.includes('へ'), x.id);
  }
});
