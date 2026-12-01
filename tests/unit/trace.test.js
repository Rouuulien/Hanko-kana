import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { golden } from './_outils.js';
import { jugerTraces } from '../helpers/traces.js';
import { ITEMS } from '../../src/data/kana.js';

// Le module charge data/kana-strokes.json avec fetch : on sert le fichier local.
before(() => {
  globalThis.fetch = async url => {
    assert.equal(url, 'data/kana-strokes.json');
    const body = await readFile(new URL('../../data/kana-strokes.json', import.meta.url), 'utf8');
    return { ok: true, json: async () => JSON.parse(body) };
  };
});

// Échantillon (le jeu complet des 834 jugements est vérifié dans le navigateur : ~1 min dans Node).
const ECHANTILLON = ['あ', 'き', 'さ', 'ぬ', 'め', 'は', 'ク', 'シ', 'ツ', 'ソ', 'ン', 'ウ'];

test('reconnaissance : échantillon de tracés de synthèse, jugements identiques à la référence', async () => {
  const { loadKS } = await import('../../src/draw/strokes.js');
  const { judgeDraw } = await import('../../src/draw/recognize.js');
  const res = JSON.parse(JSON.stringify(await jugerTraces({ ITEMS, loadKS, judgeDraw }, 42, ECHANTILLON)));
  const ref = golden('trace').filter(r => ECHANTILLON.includes(r.c));
  assert.equal(res.length, ref.length);
  assert.deepEqual(res, ref);
});

test('modèles SVG : un tracé par trait, numéros de départ, aides selon le niveau', async () => {
  const { loadKS } = await import('../../src/draw/strokes.js');
  const { modelSVG, aidSVG } = await import('../../src/draw/svg.js');
  const KS = await loadKS();
  const m = modelSVG('あ');
  assert.equal(m.match(/<path /g).length, KS['あ'].d.length);
  assert.match(m, /class="model\s+anim"/);
  assert.equal(aidSVG('あ', 0, 0), '');
  assert.match(aidSVG('あ', 1, 0), /<circle[^>]*\/><text[^>]*>1<\/text>/);
  assert.match(aidSVG('あ', 2, 1), /class="nx"/);
  // flèche du sens du tracé avec le numéro : elle part près du départ du trait et s'en éloigne dans le sens du tracé
  for (const c of Object.keys(KS)) {
    const k = KS[c];
    k.d.forEach((_, n) => {
      const svg = aidSVG(c, 1, n),
        pts = svg
          .match(/class="dir" points="([^"]+)"/)[1]
          .split(' ')
          .map(q => q.split(',').map(Number));
      assert.match(svg, /class="dirh"/);
      const [x0, y0] = k.p[n],
        d = q => Math.hypot(q[0] - x0, q[1] - y0);
      assert.ok(d(pts[0]) >= 4.4 && d(pts[0]) < 9, `${c} trait ${n + 1} : la flèche part hors du rond`);
      assert.ok(d(pts.at(-1)) > d(pts[0]), `${c} trait ${n + 1} : la flèche s'éloigne du départ`);
    });
  }
  assert.equal(modelSVG('きゃ'), '', 'pas de modèle pour une combinaison');
});

/* ---------- Jugement sur la forme (01/12/2026) : ordre et sens libres, sosies et signes refusés ---------- */
// Tracés construits à partir des modèles KanjiVG, en pixels d'une zone de 300 px (comme tests/helpers/traces.js).
async function juge() {
  const { loadKS } = await import('../../src/draw/strokes.js');
  const { judgeDraw } = await import('../../src/draw/recognize.js');
  const KS = await loadKS();
  const px = c =>
    KS[c].p.map(s => {
      const o = [];
      for (let i = 0; i < s.length; i += 2) o.push([(s[i] * 300) / 109, (s[i + 1] * 300) / 109]);
      return o;
    });
  return { px, judgeDraw };
}

test('ordre faux : accepté, avec le conseil qui nomme les traits', async () => {
  const { px, judgeDraw } = await juge();
  const st = px('が');
  [st[0], st[1]] = [st[1], st[0]];
  const r = judgeDraw(st, 'が');
  assert.equal(r.ok, true);
  assert.equal(r.order, false);
  assert.match(r.tip, /trace le trait 1 avant le trait 2/);
});

test('ordre et sens faux : accepté, avec les deux conseils', async () => {
  const { px, judgeDraw } = await juge();
  const [a, b] = px('ナ');
  const r = judgeDraw([[...b].reverse(), a], 'ナ');
  assert.equal(r.ok, true);
  assert.equal(r.order, false);
  assert.equal(r.dir, false);
  assert.match(r.tip, /Le trait 2 se trace/);
});

test('mauvais signe : refusé, avec le bon signe', async () => {
  const { px, judgeDraw } = await juge();
  const ba = judgeDraw(px('ぱ'), 'ば');
  assert.equal(ba.ok, false);
  assert.match(ba.tip, /゛/);
  assert.equal(judgeDraw(px('ば'), 'ぱ').ok, false);
  const ga = judgeDraw(px('か'), 'が');
  assert.equal(ga.ok, false);
  assert.match(ga.tip, /Il manque le signe/);
  assert.equal(judgeDraw(px('ガ'), 'カ').ok, false);
});

test('traits liés : un seul trait pour ク, accepté avec remarque', async () => {
  const { px, judgeDraw } = await juge();
  const [a, b] = px('ク');
  const r = judgeDraw([[...[...a].reverse(), ...b]], 'ク');
  assert.equal(r.ok, true);
  assert.equal(r.got, 1);
  assert.match(r.tip, /normalement en 2 traits/);
});

test('trait coupé en deux : accepté', async () => {
  const { px, judgeDraw } = await juge();
  const [s] = px('し'),
    h = Math.floor(s.length / 2);
  assert.equal(judgeDraw([s.slice(0, h + 1), s.slice(h)], 'し').ok, true);
});

test('sosies : refusés', async () => {
  const { px, judgeDraw } = await juge();
  for (const [drawn, asked] of [
    ['れ', 'わ'],
    ['ス', 'ヌ'],
    ['ソ', 'ン'],
    ['シ', 'ツ'],
    ['ほ', 'は'],
    ['き', 'さ'],
  ])
    assert.equal(judgeDraw(px(drawn), asked).ok, false, `${drawn} dessiné pour ${asked}`);
  assert.match(judgeDraw(px('ソ'), 'ン').tip, /ソ/);
});

test('un seul point : refusé sans erreur', async () => {
  const { judgeDraw } = await juge();
  assert.equal(judgeDraw([[[10, 10]]], 'あ').ok, false);
});

test('rapidité : un kana à 5 traits jugé en moins de 250 ms', async () => {
  const { px, judgeDraw } = await juge();
  judgeDraw(px('ぽ'), 'ぽ');
  const t0 = performance.now();
  const r = judgeDraw(px('ぽ'), 'ぽ');
  assert.equal(r.ok, true);
  assert.ok(performance.now() - t0 < 250, `${Math.round(performance.now() - t0)} ms`);
});

/* ---------- Relecture finale : temps borné, messages justes ---------- */
const couper = (s, k) =>
  Array.from({ length: k }, (_, i) =>
    s.slice(Math.floor((i * (s.length - 1)) / k), Math.floor(((i + 1) * (s.length - 1)) / k) + 1),
  );

test('beaucoup de traits (gribouillis, doigt levé) : jugé en moins de 250 ms', async () => {
  const { px, judgeDraw } = await juge();
  const cas = [
    [
      'あ',
      px('あ')
        .flatMap(s => couper(s, 3))
        .concat(couper(px('あ')[0], 2)),
    ], // 11 traits pour 3
    ['ぼ', [...couper(px('ぼ')[0], 2), ...px('ぼ').slice(1)]], // un doigt levé : 7 traits pour 6
    ['ぼ', px('ぼ').flatMap((s, i) => (i < 3 ? couper(s, 2) : [s]))], // 9 traits pour 6
  ];
  for (const [c, st] of cas) {
    judgeDraw(st, c);
    const t0 = performance.now();
    judgeDraw(st, c);
    const ms = performance.now() - t0;
    assert.ok(ms < 250, `${c} en ${st.length} traits : ${Math.round(ms)} ms`);
  }
});

test('mauvais tracé sans rapport : pas de message sur le signe', async () => {
  const { px, judgeDraw } = await juge();
  for (const [drawn, asked] of [
    ['い', 'が'],
    ['あ', 'が'],
    ['な', 'く'],
    ['く', 'へ'],
  ]) {
    const r = judgeDraw(px(drawn), asked);
    assert.equal(r.ok, false);
    assert.doesNotMatch(r.tip, /signe/, `${drawn} dessiné pour ${asked} : ${r.tip}`);
  }
});

test('traits liés : pas de conseil qui nomme un trait du modèle fusionné', async () => {
  const { px, judgeDraw } = await juge();
  const [a, b, c] = px('あ');
  const r = judgeDraw([[...a, ...b], [...c].reverse()], 'あ');
  assert.equal(r.ok, true);
  assert.doesNotMatch(r.tip, /Le trait 2|trace le trait/);
});
