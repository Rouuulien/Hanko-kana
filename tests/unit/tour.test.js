// Le tour d'ouverture (src/ui/tour.js) : Koï quitte la plaque du logo, longe les bords, puis reprend sa nage libre.
// Calcul pur, sans DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { N, spineOf, stepSwim } from '../../src/ui/swim.js';
import { DUREE, PAUSE, attente, createTour, relacher, stepTour } from '../../src/ui/tour.js';

const TAILLES = [
  [390, 844],
  [430, 932],
  [320, 480],
  [320, 568],
  [844, 390],
  [768, 1024],
  [1440, 900],
  [2560, 1300],
];
const PAS = 1 / 60;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const tour = (W, H) => createTour({ W, H, x: W / 2, y: H / 2, cote: 128, seed: 7 });
/** Joue le tour en entier, `voir(t, st, tour)` à chaque image. Renvoie la durée. */
function jouer(T, voir = () => {}) {
  for (let i = 1; i < 1000; i++) {
    const suite = stepTour(T, PAS);
    voir(i * PAS, T.st, T);
    if (!suite) return i * PAS;
  }
  throw new Error('tour sans fin');
}

test('Koï part de la plaque : sa place, sa taille et son cap dans le logo', () => {
  const { st } = tour(390, 844);
  // dans le logo (docs/logo/guide.md) : museau à 86 / 256 du milieu, tournée de 32°, de la taille de la plaque
  assert.ok(Math.abs(Math.hypot(st.x - 195, st.y - 422) - 43) < 1, `museau à ${Math.hypot(st.x - 195, st.y - 422)}`);
  assert.ok(Math.abs(st.a - (-58 * Math.PI) / 180) < 1e-9);
  assert.ok(Math.abs(192 * st.k - 92) < 1.5, `longueur ${192 * st.k}`);
  assert.equal(st.ombre, 0); // pas d'ombre au fond sur la plaque
});

test('elle fait le tour de l’écran, sans jamais en sortir, dans le temps prévu', () => {
  for (const [W, H] of TAILLES) {
    const nom = `${W}×${H}`,
      vu = { g: W, d: 0, h: H, b: 0 };
    const t = jouer(tour(W, H), (t, st) => {
      const sp = spineOf(st);
      const v = [...sp.x, ...sp.y, st.a, st.v, st.w, st.k, st.deep];
      assert.ok(v.every(Number.isFinite), `${nom} : valeur invalide à ${t} s`);
      for (let i = 0; i <= 25; i++)
        // le corps, sans la queue souple
        assert.ok(sp.x[i] > 14 && sp.x[i] < W - 14 && sp.y[i] > 14 && sp.y[i] < H - 14, `${nom} : dehors à ${t} s`);
      vu.g = Math.min(vu.g, st.x);
      vu.d = Math.max(vu.d, st.x);
      vu.h = Math.min(vu.h, st.y);
      vu.b = Math.max(vu.b, st.y);
    });
    assert.ok(Math.abs(t - PAUSE - DUREE) < 0.05, `${nom} : ${t} s`);
    const l = Math.min(W, 560),
      h = Math.min(H, 860);
    assert.ok(vu.d - vu.g > 0.6 * l && vu.b - vu.h > 0.5 * h, `${nom} : tour trop court, ${JSON.stringify(vu)}`);
  }
});

test('le trajet est souple : ni saut, ni virage sec, ni course folle', () => {
  for (const [W, H] of TAILLES) {
    const T = tour(W, H);
    let p = [T.st.x, T.st.y, T.st.a];
    jouer(T, (t, st) => {
      const d = Math.hypot(st.x - p[0], st.y - p[1]);
      assert.ok(d < 1150 * PAS, `${W}×${H} : ${Math.round(d / PAS)} px/s à ${t.toFixed(2)} s`);
      assert.ok(Math.abs(wrap(st.a - p[2])) < 0.2, `${W}×${H} : virage sec à ${t.toFixed(2)} s`);
      p = [st.x, st.y, st.a];
    });
  }
});

test('à la fin du tour, elle reprend sa nage libre sans à-coup', () => {
  for (const [W, H] of TAILLES) {
    const T = tour(W, H);
    jouer(T);
    const st = T.st,
      fin = [st.x, st.y],
      v = st.v,
      deep = st.deep;
    assert.ok(Math.abs(st.k - 0.88) < 1e-9 && st.ombre === 1);
    relacher(st, W, H);
    stepSwim(st, PAS, W, H);
    assert.ok(Math.hypot(st.x - fin[0], st.y - fin[1]) < 1.3 * v * PAS + 0.5, `${W}×${H} : saut`);
    assert.ok(Math.abs(st.deep - deep) < 0.05, `${W}×${H} : l’ombre saute de ${st.deep - deep}`);
    for (let i = 0; i < 60 * 30; i++) {
      stepSwim(st, PAS, W, H);
      assert.ok(st.x > 0 && st.x < W && st.y > 0 && st.y < H, `${W}×${H} : sortie ${(i / 60).toFixed(1)} s après`);
    }
  }
});

test('interrompue n’importe quand (leçon ouverte, écran tourné), elle retrouve sa taille et reste dans l’écran', () => {
  for (const [W, H] of [
    [390, 844],
    [844, 390],
  ])
    for (let n = 1; n < 210; n += 6) {
      const T = tour(W, H);
      for (let i = 0; i < n; i++) stepTour(T, PAS);
      relacher(T.st, W, H);
      let k = T.st.k,
        v = T.st.v;
      for (let i = 0; i < 60 * 20; i++) {
        stepSwim(T.st, PAS, W, H);
        assert.ok(T.st.k - k <= PAS + 1e-9 && v - T.st.v < 0.2 * v + 1, `${W}×${H}, arrêt à ${n} : à-coup`);
        k = T.st.k;
        v = T.st.v;
        assert.ok(T.st.x > 0 && T.st.x < W && T.st.y > 0 && T.st.y < H, `${W}×${H}, arrêt à ${n}, image ${i}`);
      }
      assert.equal(T.st.k, 0.88);
      assert.ok([...T.st.chain].every(Number.isFinite) && T.st.chain.length === 2 * (N + 1));
    }
});

test('l’Accueil attend le tour, mais un chargement déjà long est déduit', () => {
  assert.equal(attente(300), 2150);
  assert.equal(attente(1500), 2150);
  assert.equal(attente(2000), 1650);
  assert.equal(attente(6000), 900); // le temps de voir Koï quitter la plaque
});

test('elle laisse quelques ronds dans l’eau, un par un', () => {
  const T = tour(390, 844),
    ronds = [];
  jouer(T, t => T.rond && ronds.push([t, T.rond]));
  assert.ok(ronds.length >= 5 && ronds.length <= 10, `${ronds.length} ronds`);
  for (const [, r] of ronds) assert.ok(r.x > 0 && r.x < 390 && r.y > 0 && r.y < 844 && r.r > 30 && r.r < 90);
});
