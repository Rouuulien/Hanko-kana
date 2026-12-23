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
  await hanko.open({ state: { learned: {}, depart: 'zero', goal: 10 } });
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

/* ---------- la carte de l'Accueil et les Réglages ---------- */
const carte = page => page.locator('.goal');

test('sauvegarde neuve : invitation, puis 10 min choisies', async ({ hanko }) => {
  const page = (await hanko.open()).page;
  await expect(carte(page)).toContainText('Un objectif pour chaque jour ?');
  await expect(carte(page).locator('.goal-c button')).toHaveText(['5 min', '10 min', '15 min', '20 min', 'Autre']);
  await carte(page).getByRole('button', { name: '10 min' }).click();
  expect(await hanko.run(H => H.S.goal)).toBe(10);
  await expect(carte(page)).toContainText('Objectif du jour');
  await expect(carte(page)).toContainText('0 min sur 10');
});

test('« Pas d’objectif » : la carte disparaît', async ({ hanko }) => {
  const page = (await hanko.open()).page;
  await carte(page).getByRole('button', { name: 'Pas d’objectif' }).click();
  expect(await hanko.run(H => H.S.goal)).toBe(0);
  await expect(carte(page)).toHaveCount(0);
});

test('Réglages : choix marqué, Aucun, Autre avec un nombre de minutes', async ({ hanko }) => {
  const page = (await hanko.open({ state: { learned: {}, depart: 'zero', goal: 10 } })).page;
  await page.locator('[data-act="settings"]').first().click();
  const sec = page.locator('.scard', { has: page.getByRole('heading', { name: 'Objectif du jour' }) });
  await expect(sec.getByRole('button', { name: '10 min' })).toHaveAttribute('aria-pressed', 'true');
  await sec.getByRole('button', { name: 'Aucun' }).click();
  expect(await hanko.run(H => H.S.goal)).toBe(0);
  await sec.getByRole('button', { name: 'Autre' }).click();
  await sec.getByLabel('Minutes par jour').fill('25');
  await sec.getByLabel('Minutes par jour').press('Enter');
  expect(await hanko.run(H => H.S.goal)).toBe(25);
  await expect(sec.getByRole('button', { name: 'Autre' })).toHaveAttribute('aria-pressed', 'true');
});

test('en cours, puis atteint : anneau, sceau et semaine', async ({ hanko }) => {
  const page = (await hanko.open({ state: { learned: {}, depart: 'zero', goal: 10 } })).page;
  await hanko.run(H => {
    H.S.days[H.ld()] = 360;
    H.render();
  });
  await expect(carte(page)).toContainText('6 min sur 10');
  await expect(carte(page).locator('.goal-ring')).toBeVisible();
  await hanko.run(H => {
    H.S.days[H.ld()] = 720;
    H.S.stamps[H.ld()] = true;
    H.S.stamps[H.ld(-3)] = true; // lundi 12 janvier (T0 : jeudi 15)
    H.render();
  });
  await expect(carte(page)).toContainText('Objectif atteint');
  await expect(carte(page)).toContainText('12 min aujourd’hui');
  await expect(carte(page).locator('.goal-stamp .seal')).toBeVisible();
  const jours = carte(page).locator('.goal-w .d');
  await expect(jours).toHaveCount(7);
  await expect(jours.nth(0)).toHaveClass(/\bok\b/);
  await expect(jours.nth(0)).toHaveAttribute('aria-label', 'lundi, objectif atteint');
  await expect(jours.nth(1)).toHaveAttribute('aria-label', 'mardi');
  await expect(jours.nth(3)).toHaveClass(/\bauj\b/);
  await expect(jours.nth(4)).toHaveClass(/\bfut\b/);
});

test('objectif atteint pendant un exercice : le sceau est pressé au retour à l’Accueil, une fois', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: { learned: {}, depart: 'zero', goal: 1 } })).page;
  await hanko.run(H => H.actif.stop());
  await page.locator('.hero [data-act="lesson"]').click();
  await geste(page);
  await pas(hanko, T0, 13, () => true); // 65 s
  await page.locator('.qtop .x').click();
  await expect(carte(page).locator('.goal-stamp.neuf')).toBeVisible();
  await hanko.run(H => H.render());
  await expect(carte(page).locator('.goal-stamp.neuf')).toHaveCount(0);
});

test('« Ta progression » : plus d’XP, trois chiffres', async ({ hanko }) => {
  const page = (await hanko.open({ state: { learned: {}, goal: 10, xp: 500 } })).page;
  await expect(page.locator('.figs .fig1')).toHaveCount(3);
  await expect(page.locator('.figs')).not.toContainText('XP');
});
