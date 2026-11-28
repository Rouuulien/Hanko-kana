// Nage de Koï (src/ui/swim.js) : simulation pure, sans DOM. Koï flâne, change d'allure, se courbe dans les virages
// et fait demi-tour avant les bords. Tout dépend de la graine : les mêmes tests donnent toujours le même trajet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { B, N, SEG, createSwim, stepSwim, spineOf, restSwim } from '../../src/ui/swim.js';

const TAILLES = [
  [390, 844],
  [844, 390],
  [1440, 900],
  [320, 568],
  [768, 1024],
];
const PAS = 1 / 60;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Milieu du corps : articulation centrale de la colonne. */
const milieu = st => [st.chain[N], st.chain[N + 1]];
const dedans = (x, y, W, H, m = 0) => x >= m * W && x <= (1 - m) * W && y >= m * H && y <= (1 - m) * H;

test('Koï ne sort jamais de la fenêtre', () => {
  for (const [W, H] of TAILLES)
    for (let seed = 1; seed <= 6; seed++) {
      const st = createSwim({ W, H, seed });
      for (let i = 0; i < 60 * 600; i++) {
        stepSwim(st, PAS, W, H);
        if (!dedans(st.x, st.y, W, H))
          assert.fail(`${W}×${H}, graine ${seed}, ${(i / 60).toFixed(1)} s : museau en ${st.x}, ${st.y}`);
        const [mx, my] = milieu(st);
        if (!dedans(mx, my, W, H, 0.03))
          assert.fail(`${W}×${H}, graine ${seed}, ${(i / 60).toFixed(1)} s : milieu du corps en ${mx}, ${my}`);
      }
    }
});

test('le corps garde sa longueur', () => {
  const st = createSwim({ W: 390, H: 844, seed: 3 });
  for (let i = 0; i < 60 * 120; i++) stepSwim(st, PAS, 390, 844);
  const L = SEG * st.k;
  const sp = spineOf(st);
  for (let j = 0; j < N; j++) {
    const base = Math.hypot(st.chain[2 * j + 2] - st.chain[2 * j], st.chain[2 * j + 3] - st.chain[2 * j + 1]);
    const rendu = Math.hypot(sp.x[j + 1] - sp.x[j], sp.y[j + 1] - sp.y[j]);
    assert.ok(Math.abs(base - L) < 1e-6, `segment ${j} de la colonne de base : ${base} au lieu de ${L}`);
    assert.ok(Math.abs(rendu - L) < 1e-6, `segment ${j} de la colonne rendue : ${rendu} au lieu de ${L}`);
  }
});

test('aucune valeur invalide, même avec des pas irréguliers', () => {
  const st = createSwim({ W: 390, H: 844, seed: 9 });
  let r = 12345;
  const alea = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 20000; i++) stepSwim(st, 0.001 + 0.049 * alea(), 390, 844);
  const sp = spineOf(st);
  const valeurs = [...st.chain, ...sp.x, ...sp.y, ...sp.nx, ...sp.ny, st.x, st.y, st.a, st.v, st.w, st.deep];
  assert.deepEqual(
    valeurs.filter(v => !Number.isFinite(v)),
    [],
  );
});

test('elle change d’allure', () => {
  const st = createSwim({ W: 390, H: 844, seed: 2 });
  const vues = new Set();
  let vmax = 0;
  for (let i = 0; i < 60 * 600; i++) {
    stepSwim(st, PAS, 390, 844);
    vues.add(st.mode);
    vmax = Math.max(vmax, st.v);
  }
  assert.deepEqual([...vues].sort(), ['burst', 'cruise', 'glide', 'hover', 'lazy']);
  assert.ok(vmax <= 0.6 * B * st.k, `vitesse maximale ${vmax}`);
});

test('la tête reste raide', () => {
  const st = createSwim({ W: 390, H: 844, seed: 5 });
  // direction de chaque segment, de l'articulation j + 1 vers l'articulation j (vers l'avant)
  const dir = j => Math.atan2(st.chain[2 * j + 1] - st.chain[2 * j + 3], st.chain[2 * j] - st.chain[2 * j + 2]);
  for (let i = 0; i < 60 * 300; i++) {
    stepSwim(st, PAS, 390, 844);
    const angles = [wrap(dir(0) - st.a), ...[0, 1, 2, 3].map(j => wrap(dir(j + 1) - dir(j)))];
    const pire = Math.max(...angles.map(Math.abs));
    if (pire > 0.025 + 1e-9) assert.fail(`${(i / 60).toFixed(1)} s : la tête plie de ${pire} rad`);
  }
});

test('revient dans une fenêtre rétrécie', () => {
  const st = createSwim({ W: 1440, H: 900, seed: 4 });
  for (let i = 0; i < 60 * 60; i++) stepSwim(st, PAS, 1440, 900);
  // rotation de l'écran ou fenêtre réduite : Koï est remise à l'échelle de la nouvelle fenêtre dès le premier pas
  stepSwim(st, PAS, 390, 844);
  assert.ok(dedans(st.x, st.y, 390, 844), `museau en ${st.x}, ${st.y} après le redimensionnement`);
  for (let i = 0; i < 60 * 300; i++) {
    stepSwim(st, PAS, 390, 844);
    if (!dedans(st.x, st.y, 390, 844)) assert.fail(`${(i / 60).toFixed(1)} s : museau en ${st.x}, ${st.y}`);
  }
});

test('pose immobile : dans la fenêtre, toujours la même', () => {
  for (const [W, H] of TAILLES) {
    const st = restSwim(W, H);
    assert.ok(dedans(st.x, st.y, W, H), `${W}×${H} : museau en ${st.x}, ${st.y}`);
    const [mx, my] = milieu(st);
    assert.ok(dedans(mx, my, W, H, 0.03), `${W}×${H} : milieu du corps en ${mx}, ${my}`);
    const sp = spineOf(st);
    assert.ok([...sp.x, ...sp.y].every(Number.isFinite));
    assert.deepEqual([...restSwim(W, H).chain], [...st.chain]);
  }
});
