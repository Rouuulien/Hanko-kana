import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adviceKo, adviceOk, baseOf, dirWords, markOf } from '../../src/draw/advice.js';
import { NOTE_S } from '../../src/data/notes.js';

const tplDir = () => [0, 1];
const ok = o => adviceOk({ need: 2, got: 2, order: true, firstMove: null, rev: [], tplDir, ...o });
const ko = o => adviceKo({ need: 2, got: 2, fam: false, ...o });

test('sens d’un trait en mots', () => {
  assert.equal(dirWords(0, 1), 'de haut en bas');
  assert.equal(dirWords(0, -1), 'de bas en haut');
  assert.equal(dirWords(1, 0), 'de gauche à droite');
  assert.equal(dirWords(-1, 0), 'de droite à gauche');
  assert.equal(dirWords(1, -1), 'en montant vers la droite');
  assert.equal(dirWords(-1, 1), 'en descendant vers la gauche');
  assert.equal(dirWords(1, 1), 'en descendant vers la droite');
  assert.equal(dirWords(-1, -1), 'en montant vers la gauche');
});

test('signes diacritiques', () => {
  assert.equal(markOf('が'), 'dakuten');
  assert.equal(markOf('ぱ'), 'handakuten');
  assert.equal(markOf('パ'), 'handakuten');
  assert.equal(markOf('か'), null);
  assert.equal(baseOf('ぱ'), 'は');
  assert.equal(baseOf('ガ'), 'カ');
  assert.equal(baseOf('あ'), 'あ');
});

test('tracé juste : aucun conseil', () => {
  assert.equal(ok({ c: 'あ', need: 3, got: 3 }), '');
});

test('ordre des traits : nomme les traits et dit pourquoi', () => {
  const t = ok({ c: 'か', need: 3, got: 3, order: false, firstMove: [0, 1] });
  assert.match(t, /trace le trait 1 avant le trait 2/);
  assert.match(t, /proportions/);
});

test('sens : nomme le trait, son sens, et ce qui distingue ン de ソ', () => {
  const t = ok({ c: 'ン', rev: [1], tplDir: () => [1, -0.7] });
  assert.match(t, /Le trait 2 se trace en montant vers la droite/);
  assert.match(t, /distingue <span lang="ja">ン<\/span> de <span lang="ja">ソ<\/span>/);
});

test('sens ordinaire : explication générale', () => {
  const t = ok({ c: 'し', need: 1, got: 1, rev: [0] });
  assert.match(t, /Le trait 1 se trace de haut en bas/);
  assert.match(t, /départ appuyé/);
});

test('traits liés : nombre de traits normal', () => {
  assert.match(ok({ c: 'ク', need: 2, got: 1 }), /normalement en 2 traits \(tu en as fait 1\)/);
});

test('mauvais signe : ゛ au lieu de ゜', () => {
  const t = ko({ c: 'ば', like: 'ぱ', fam: true, need: 5, got: 4 });
  assert.match(t, /Pour <span lang="ja">ば<\/span> \(ba\), le signe en haut à droite est ゛/);
  assert.match(t, /ressemble à <span lang="ja">ぱ<\/span> \(pa\)/);
});

test('signe manquant, signe en trop', () => {
  assert.match(
    ko({ c: 'が', like: 'か', fam: true }),
    /Il manque le signe ゛.*sans lui, c’est <span lang="ja">か<\/span> \(ka\)/,
  );
  assert.match(ko({ c: 'ぱ', like: 'は', fam: true }), /Il manque le signe ゜/);
  assert.match(
    ko({ c: 'か', like: 'が', fam: true }),
    /Pas de signe en haut à droite : avec, ce serait <span lang="ja">が<\/span> \(ga\)/,
  );
});

test('sosie : nom du sosie puis astuce de confusion', () => {
  const t = ko({ c: 'ン', like: 'ソ' });
  assert.match(t, /ressemble plutôt à <span lang="ja">ソ<\/span> \(so\)/);
  assert.ok(t.includes(NOTE_S['ン']));
  // une astuce qui ne parle pas du sosie n'est pas ajoutée
  assert.ok(!ko({ c: 'は', like: 'ほ', need: 3, got: 3 }).includes(NOTE_S['は']));
});

test('forme qui ne correspond pas', () => {
  assert.equal(ko({ c: 'あ', like: 'あ', need: 3, got: 3 }), 'La forme ne correspond pas encore.');
  assert.match(ko({ c: 'あ', like: 'あ', need: 3, got: 2 }), /^Ce kana se trace en 3 traits \(tu en as fait 2\)\.$/);
});
