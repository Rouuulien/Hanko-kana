import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasard, fixture, T0, HOUR, DAY } from './_outils.js';
import { merge } from '../../src/core/merge.js';
import { fresh } from '../../src/core/state.js';
import { IV } from '../../src/core/srs.js';
import { ITEMS, LES, UNITS } from '../../src/data/kana.js';

const trie = o =>
  JSON.stringify(o, (k, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v,
  );

test('nouvel appareil : la vraie sauvegarde en ligne est récupérée telle quelle', () => {
  const real = fixture('vraie-sauvegarde');
  assert.equal(trie(merge(fresh(), real)), trie({ ...fresh(), ...real }));
});

test('meilleure boîte, union des leçons, meilleurs scores, XP maximale', () => {
  const a = { learned: { あ: { box: 2, due: 1 } }, done: { 'h-a': true }, tests: { h1: 70 }, xp: 10, at: T0 };
  const b = {
    learned: { あ: { box: 4, due: 2 }, い: { box: 1, due: 3 } },
    done: { 'h-ka': true },
    tests: { h1: 85 },
    xp: 30,
    at: T0 - HOUR,
  };
  const r = merge(a, b);
  assert.deepEqual(r.learned, { あ: { box: 4, due: 2 }, い: { box: 1, due: 3 } });
  assert.deepEqual(r.done, { 'h-a': true, 'h-ka': true });
  assert.deepEqual(r.tests, { h1: 85 });
  assert.equal(r.xp, 30);
  assert.equal(r.at, T0);
});

test('propriétés sur 2 000 paires aléatoires : rien n’est perdu, l’ordre des arguments est indifférent', () => {
  const R = hasard(7),
    ks = Object.keys(ITEMS),
    lids = Object.keys(LES),
    uids = UNITS.map(u => u.id);
  const rnd = () => {
    const s = { learned: {}, done: {}, tests: {}, xp: Math.floor(R() * 500), at: Math.floor(R() * 1e6) };
    for (const c of ks) if (R() < 0.2) s.learned[c] = { box: 1 + Math.floor(R() * 6), due: Math.floor(R() * 1e6) };
    for (const l of lids) if (R() < 0.3) s.done[l] = true;
    for (const u of uids) if (R() < 0.4) s.tests[u] = Math.floor(R() * 101);
    return s;
  };
  for (let i = 0; i < 2000; i++) {
    const a = rnd(),
      b = rnd();
    if (a.at === b.at) b.at++;
    const r = merge(a, b);
    for (const c of new Set([...Object.keys(a.learned), ...Object.keys(b.learned)]))
      assert.equal(r.learned[c].box, Math.max(a.learned[c]?.box || 0, b.learned[c]?.box || 0));
    for (const l of new Set([...Object.keys(a.done), ...Object.keys(b.done)])) assert.equal(r.done[l], true);
    for (const u of new Set([...Object.keys(a.tests), ...Object.keys(b.tests)]))
      assert.equal(r.tests[u], Math.max(a.tests[u] ?? -1, b.tests[u] ?? -1));
    assert.equal(r.xp, Math.max(a.xp, b.xp));
    assert.equal(trie(r), trie(merge(b, a)));
  }
});

test('à boîte égale, la version la plus récente l’emporte, dans les deux sens', () => {
  const a = { learned: { あ: { box: 3, due: 10 } }, at: T0 - HOUR },
    b = { learned: { あ: { box: 3, due: 20 } }, at: T0 };
  assert.deepEqual(merge(a, b).learned.あ, { box: 3, due: 20 });
  assert.deepEqual(merge(b, a).learned.あ, { box: 3, due: 20 });
});

/** Un kana en boîte `box`, révisé pour la dernière fois à `vu` ; `echec` : date de son dernier échec. */
const kana = (box, vu, echec) => ({ box, due: vu + IV[box], ...(echec !== undefined && { lapse: echec }) });
const derniereRevision = e => e.due - IV[e.box];
/** Le kana あ après fusion, dans les deux sens (les deux résultats doivent être identiques). */
const fusion = (a, b) => {
  const r = merge(a, b).learned.あ;
  assert.deepEqual(merge(b, a).learned.あ, r, 'ordre des arguments indifférent');
  return r;
};

test('un échec subi hors ligne n’est pas effacé par la version en ligne, qui ne le connaît pas', () => {
  const echec = { learned: { あ: kana(1, T0, T0) }, at: T0 };
  // la version en ligne a même été enregistrée après (réglage changé ailleurs) sans que あ y soit revu
  for (const at of [T0 - DAY, T0 + HOUR])
    assert.deepEqual(fusion(echec, { learned: { あ: kana(3, T0 - DAY) }, at }), kana(1, T0, T0));
});

test('une leçon refaite sur un appareil neuf ne fait pas retomber les niveaux en ligne', () => {
  const enLigne = { learned: { あ: kana(5, T0 - 2 * DAY, T0 - 30 * DAY) }, at: T0 - 2 * DAY },
    neuf = { learned: { あ: kana(1, T0) }, at: T0 }; // créé par la leçon : ce n’est pas un échec
  assert.deepEqual(fusion(enLigne, neuf), enLigne.learned.あ);
});

test('un échec suivi d’une réussite plus tard sur un autre appareil : la meilleure boîte l’emporte', () => {
  const echec = { learned: { あ: kana(1, T0 - 2 * DAY, T0 - 2 * DAY) }, at: T0 - 2 * DAY },
    apres = { learned: { あ: kana(4, T0 - DAY) }, at: T0 - DAY };
  assert.deepEqual(fusion(echec, apres), kana(4, T0 - DAY, T0 - 2 * DAY), 'la date de l’échec reste connue');
});

test('un échec reste connu après plusieurs fusions : une version plus ancienne ne l’efface pas', () => {
  const echec = { learned: { あ: kana(1, T0 - 2 * DAY, T0 - 2 * DAY) }, at: T0 - 2 * DAY },
    apres = { learned: { あ: kana(2, T0 - DAY) }, at: T0 - DAY },
    vieux = { learned: { あ: kana(5, T0 - 3 * DAY) }, at: T0 - 3 * DAY }; // dernière révision avant l’échec
  assert.equal(fusion(merge(echec, apres), vieux).box, 2);
});

test('propriétés avec des échecs datés : l’échec inconnu de l’autre version l’emporte, sinon la meilleure boîte', () => {
  const R = hasard(11);
  const auHasard = () => {
    const box = 1 + Math.floor(R() * 6),
      vu = 1000 + Math.floor(R() * 1000);
    return kana(box, vu, R() < 0.5 ? vu - Math.floor(R() * 800) : undefined);
  };
  let parEchec = 0;
  for (let i = 0; i < 2000; i++) {
    const x = auHasard(),
      y = auHasard();
    const r = fusion({ learned: { あ: x }, at: 2 * i }, { learned: { あ: y }, at: 2 * i + 1 });
    const gagnant = x.lapse > derniereRevision(y) ? x : y.lapse > derniereRevision(x) ? y : null;
    if (gagnant) {
      parEchec++;
      assert.deepEqual([r.box, r.due], [gagnant.box, gagnant.due]);
    } else assert.equal(r.box, Math.max(x.box, y.box));
    assert.equal(r.lapse, x.lapse || y.lapse ? Math.max(x.lapse || 0, y.lapse || 0) : undefined);
    if (r.lapse) assert.ok(r.lapse <= derniereRevision(r), 'un échec ne suit jamais la dernière révision');
  }
  assert.ok(parEchec > 200, 'le cas de l’échec est bien couvert');
});
