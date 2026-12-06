// Objectif du jour (docs/superpowers/specs/2026-12-06-objectif-du-jour-design.md) : temps actif compté sur les
// écrans d'exercice, page visible, geste dans les 30 dernières secondes. L'horloge est menée à la main : la minuterie
// est arrêtée, chaque pas de 5 s est joué après avoir avancé l'heure figée de la page.
import { test, expect, T0 } from '../helpers/hanko.js';

const geste = page => page.locator('body').dispatchEvent('pointerdown');
/** Joue `n` pas de 5 s à partir de `t0` ; `gestes(i)` dit si le joueur touche l'écran avant le pas i. */
async function pas(hanko, t0, n, gestes = () => false) {
  for (let i = 1; i <= n; i++) {
    await hanko.page.clock.setFixedTime(t0 + i * 5000);
    if (gestes(i)) await geste(hanko.page);
    await hanko.run(H => H.actif.pas());
  }
  return t0 + n * 5000;
}
const aujourdhui = hanko => hanko.run(H => H.S.days[H.ld()] || 0);

async function ouvre(hanko) {
  await hanko.open({ state: { ...JSON.parse('{}'), learned: {}, goal: 10 } });
  await hanko.run(H => H.actif.stop()); // pas de minuterie réelle pendant le test
}

test('le temps passé dans une leçon, avec des gestes, compte', async ({ hanko }) => {
  await ouvre(hanko);
  await hanko.page.locator('.hero [data-act="lesson"]').click();
  await geste(hanko.page);
  await pas(hanko, T0, 72, i => i % 4 === 0); // 6 min, un geste toutes les 20 s
  const s = await aujourdhui(hanko);
  expect(s).toBeGreaterThanOrEqual(330);
  expect(s).toBeLessThanOrEqual(360);
});

test('sans geste, rien ne compte au-delà de 30 s', async ({ hanko }) => {
  await ouvre(hanko);
  await hanko.page.locator('.hero [data-act="lesson"]').click();
  await geste(hanko.page);
  await pas(hanko, T0, 60); // 5 min sans toucher l'écran
  expect(await aujourdhui(hanko)).toBeLessThanOrEqual(35);
});

test('page cachée : rien ne compte', async ({ hanko }) => {
  await ouvre(hanko);
  await hanko.page.locator('.hero [data-act="lesson"]').click();
  await hanko.page.evaluate(() => Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' }));
  await pas(hanko, T0, 36, () => true);
  expect(await aujourdhui(hanko)).toBe(0);
});

test('l’Accueil et les onglets ne comptent pas', async ({ hanko }) => {
  await ouvre(hanko);
  await pas(hanko, T0, 36, () => true);
  expect(await aujourdhui(hanko)).toBe(0);
});

test('le temps compté est enregistré en quittant l’exercice', async ({ hanko }) => {
  await ouvre(hanko);
  await hanko.page.locator('.hero [data-act="lesson"]').click();
  await geste(hanko.page);
  const t = await pas(hanko, T0, 6, () => true); // 30 s
  await hanko.page.locator('.qtop [data-act="home"], .qtop .x').first().click();
  await pas(hanko, t, 1);
  const enregistre = await hanko.stored();
  expect(Object.values(enregistre.days || {})[0]).toBeGreaterThanOrEqual(30);
});
