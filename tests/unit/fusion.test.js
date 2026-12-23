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

/* ---------- série de jours : les jours joués sur les deux appareils sont réunis ---------- */
/** Série affichée après fusion : `streak` jours de suite finissant le `last`. */
const serie = (a, b) => {
  const r = merge(a, b),
    r2 = merge(b, a);
  assert.deepEqual([r2.streak, r2.last], [r.streak, r.last], 'ordre des arguments indifférent');
  return [r.streak, r.last];
};

test('série : un appareil en retard qui enregistre après coup ne la fait pas reculer', () => {
  const iphone = { learned: {}, streak: 6, last: '2026-01-15', at: T0 };
  // réglage changé sur l'ordinateur, qui n'a pas reçu les dernières parties
  assert.deepEqual(serie(iphone, { learned: {}, streak: 2, last: '2026-01-12', at: T0 + HOUR }), [6, '2026-01-15']);
  // partie jouée le même jour sur l'ordinateur pas à jour (il repart de 1)
  assert.deepEqual(serie(iphone, { learned: {}, streak: 1, last: '2026-01-15', at: T0 + HOUR }), [6, '2026-01-15']);
});

test('série : des jours qui se suivent sur deux appareils s’ajoutent', () => {
  const lundiSamedi = { learned: {}, streak: 6, last: '2026-01-10', at: T0 - DAY },
    dimanche = { learned: {}, streak: 1, last: '2026-01-11', at: T0 };
  assert.deepEqual(serie(lundiSamedi, dimanche), [7, '2026-01-11']);
  // à cheval : du 5 au 10 d'un côté, du 8 au 12 de l'autre
  assert.deepEqual(
    serie({ learned: {}, streak: 6, last: '2026-01-10' }, { learned: {}, streak: 5, last: '2026-01-12', at: 1 }),
    [8, '2026-01-12'],
  );
  // passage de mois : du 29 au 31 janvier, puis le 1er février
  assert.deepEqual(
    serie({ learned: {}, streak: 3, last: '2026-01-31' }, { learned: {}, streak: 1, last: '2026-02-01', at: 1 }),
    [4, '2026-02-01'],
  );
});

test('série : un jour sans jouer entre les deux coupe la série, la plus récente reste', () => {
  const avant = { learned: {}, streak: 9, last: '2026-01-10', at: T0 },
    apres = { learned: {}, streak: 2, last: '2026-01-15', at: T0 - DAY };
  assert.deepEqual(serie(avant, apres), [2, '2026-01-15']);
});

test('série : appareil qui n’a jamais joué, ou valeurs abîmées → l’autre série telle quelle', () => {
  const joue = { learned: {}, streak: 4, last: '2026-01-15', at: T0 - DAY };
  for (const vide of [
    { learned: {}, at: T0 },
    { learned: {}, streak: 0, last: '', at: T0 },
    { learned: {}, streak: 'x', last: 'pas une date', at: T0 },
  ])
    assert.deepEqual(serie(joue, vide), [4, '2026-01-15'], JSON.stringify(vide));
});

test('échec envoyé en ligne (appli mise en arrière-plan) puis « J’avais juste » : la réussite plus récente l’emporte', () => {
  const echec = { box: 1, due: T0 + 4 * HOUR, lapse: T0 },
    corrige = { box: 3, due: T0 + 1000 + IV[3] }; // copie d'avant l'échec reprise, notée juste une seconde plus tard
  for (const [a, b] of [
    [
      { learned: { あ: echec }, at: T0 },
      { learned: { あ: corrige }, at: T0 + 1000 },
    ],
    [
      { learned: { あ: corrige }, at: T0 + 1000 },
      { learned: { あ: echec }, at: T0 },
    ],
  ]) {
    const r = merge(a, b).learned.あ;
    assert.equal(r.box, 3);
    assert.equal(r.due, corrige.due);
  }
});

test('confusions (mix) : union, l’entrée la plus récente l’emporte, une paire sortie ne revient pas', () => {
  const a = { learned: {}, mix: { 'シ|ツ': { n: 0, w: 0, at: T0 }, 'ぬ|め': { n: 2, w: 0, at: T0 } }, at: T0 };
  const b = {
    learned: {},
    mix: { 'シ|ツ': { n: 3, w: 1, at: T0 - HOUR }, 'ソ|ン': { n: 1, w: 0, at: T0 - DAY } },
    at: T0 + HOUR,
  };
  assert.deepEqual(merge(a, b).mix, {
    'シ|ツ': { n: 0, w: 0, at: T0 },
    'ぬ|め': { n: 2, w: 0, at: T0 },
    'ソ|ン': { n: 1, w: 0, at: T0 - DAY },
  });
});

test('confusions à l’oreille (earMix) : union, l’entrée la plus récente l’emporte, entrée abîmée ignorée', () => {
  const a = { learned: {}, earMix: { 'す|つ': { n: 0, w: 0, at: T0 }, 'ねこ|ねっこ': { n: 2, w: 0, at: T0 } }, at: T0 };
  const b = {
    learned: {},
    earMix: { 'す|つ': { n: 3, w: 1, at: T0 - HOUR }, 'ビル|ビール': { n: 1, w: 0, at: T0 - DAY }, 'x|y': null },
    at: T0 + HOUR,
  };
  assert.deepEqual(merge(a, b).earMix, {
    'す|つ': { n: 0, w: 0, at: T0 },
    'ねこ|ねっこ': { n: 2, w: 0, at: T0 },
    'ビル|ビール': { n: 1, w: 0, at: T0 - DAY },
  });
  assert.deepEqual(merge({ learned: {}, at: T0 }, { learned: {}, at: T0 + HOUR }).earMix, {});
});

test('dialogues : scènes faites au plus grand n et à l’at le plus récent ; répliques ratées à l’entrée la plus récente', () => {
  const a = {
    learned: {},
    scenes: { 'd-konbini': { n: 3, at: T0 - DAY }, 'd-prix': { n: 1, at: T0 } },
    dial: { 'd-konbini-05': { n: 2, at: T0 }, 'd-prix-05': { n: 1, at: T0 - DAY } },
    at: T0,
  };
  const b = {
    learned: {},
    scenes: { 'd-konbini': { n: 1, at: T0 }, 'd-resto': { n: 1, at: T0 - HOUR }, x: null },
    dial: { 'd-konbini-05': { n: 0, at: T0 - HOUR }, 'd-prix-05': { n: 0, at: T0 }, y: null },
    at: T0 + HOUR,
  };
  const m = merge(a, b);
  assert.deepEqual(m.scenes, {
    'd-konbini': { n: 3, at: T0 },
    'd-prix': { n: 1, at: T0 },
    'd-resto': { n: 1, at: T0 - HOUR },
  });
  assert.deepEqual(m.dial, { 'd-konbini-05': { n: 2, at: T0 }, 'd-prix-05': { n: 0, at: T0 } });
  const vieux = merge({ learned: {}, at: T0 }, a);
  assert.deepEqual([vieux.scenes, vieux.dial], [a.scenes, a.dial]);
  assert.deepEqual(merge({ learned: {}, at: T0 }, { learned: {}, at: T0 + HOUR }).scenes, {});
});

test('confusions : vieil appareil sans mix, entrée abîmée ignorée', () => {
  const a = { learned: {}, mix: { 'シ|ツ': { n: 1, w: 0, at: T0 }, 'ぬ|め': null }, at: T0 };
  assert.deepEqual(merge(a, { learned: {}, at: T0 + HOUR }).mix, { 'シ|ツ': { n: 1, w: 0, at: T0 } });
  assert.deepEqual(merge({ learned: {}, mix: { 'ソ|ン': { n: 1, w: 0 } } }, a).mix['ソ|ン'], { n: 1, w: 0 });
});

test('objectif du jour : temps par jour au maximum (jamais la somme), sceaux réunis, objectif de la version récente', () => {
  const a = {
    learned: {},
    goal: 10,
    days: { '2026-12-05': 600, '2026-12-06': 120 },
    stamps: { '2026-12-05': true },
    at: T0,
  };
  const b = {
    learned: {},
    goal: 0,
    days: { '2026-12-06': 300, '2026-12-04': 90 },
    stamps: { '2026-12-04': true },
    at: T0 + HOUR,
  };
  for (const r of [merge(a, b), merge(b, a)]) {
    assert.deepEqual(r.days, { '2026-12-04': 90, '2026-12-05': 600, '2026-12-06': 300 });
    assert.deepEqual(r.stamps, { '2026-12-04': true, '2026-12-05': true });
    assert.equal(r.goal, 0, 'réglage : la version la plus récente, « pas d’objectif » compris');
  }
});

test('objectif du jour : vieil appareil sans ces champs, valeurs abîmées ignorées', () => {
  const vieux = { learned: {}, xp: 5, at: T0 + HOUR };
  const neuf = {
    learned: {},
    goal: 15,
    days: { '2026-12-06': 200, x: 'abc' },
    stamps: { '2026-12-06': true, y: 1 },
    at: T0,
  };
  const r = merge(vieux, neuf);
  assert.deepEqual(r.days, { '2026-12-06': 200 });
  assert.deepEqual(r.stamps, { '2026-12-06': true });
  assert.equal(r.goal, 15, 'le vieil appareil n’a pas d’objectif : celui de l’autre reste');
});

test('objectif du jour : « jamais choisi » (null) sur l’appareil récent n’efface pas l’objectif choisi ailleurs', () => {
  const ailleurs = { learned: {}, goal: 10, at: T0 };
  const neuf = { learned: {}, goal: null, at: T0 + HOUR }; // appareil neuf qui a joué avant de se connecter
  assert.equal(merge(ailleurs, neuf).goal, 10);
  assert.equal(merge(neuf, ailleurs).goal, 10);
});

test('particules (part) : union, l’entrée la plus récente l’emporte par phrase, dans les deux sens', () => {
  const a = { learned: {}, part: { 'ni-03': { n: 3, at: T0 }, 'o-01': { n: 1, at: T0 } }, at: T0 };
  const b = { learned: {}, part: { 'ni-03': { n: 0, at: T0 + HOUR }, 'ka-02': { n: 2, at: T0 } }, at: T0 - HOUR };
  for (const r of [merge(a, b), merge(b, a)])
    assert.deepEqual(r.part, {
      'ni-03': { n: 0, at: T0 + HOUR },
      'o-01': { n: 1, at: T0 },
      'ka-02': { n: 2, at: T0 },
    });
  assert.deepEqual(merge({ learned: {}, part: { x: null } }, { learned: {} }).part, {}, 'entrée abîmée ignorée');
});

test('mots appris : réunis et arbitrés comme les kana, sans se mélanger à eux', () => {
  const a = {
    learned: { き: { box: 6, due: T0 + DAY } },
    vocab: { き: kana(2, T0), いえ: kana(4, T0 - 2 * DAY), うえ: kana(1, T0) },
    at: T0,
  };
  const b = { learned: {}, vocab: { き: kana(3, T0 - DAY), いえ: kana(1, T0 - HOUR, T0 - HOUR) }, at: T0 - HOUR };
  for (const r of [merge(a, b), merge(b, a)]) {
    assert.deepEqual(r.vocab.き, kana(3, T0 - DAY));
    assert.equal(r.vocab.いえ.box, 1, 'échec que l’autre appareil ne connaît pas');
    assert.deepEqual(r.vocab.うえ, kana(1, T0));
    assert.deepEqual(r.learned, { き: { box: 6, due: T0 + DAY } });
  }
  assert.deepEqual(merge({ learned: {}, at: 2 }, a).vocab, a.vocab, 'une version d’avant les mots n’efface rien');
});
