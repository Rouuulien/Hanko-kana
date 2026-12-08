// Revue de design, lot 3 (docs/superpowers/specs/2026-12-06-revue-lot3-design.md) : titre d'onglet dans l'en-tête,
// boutons de lancement au-dessus des onglets, aides repliées, points de niveau sur le Tableau.
import { test, expect } from '../helpers/hanko.js';
import { REAL, ouvrir } from './_commun.js';

test.use({ viewport: { width: 390, height: 664 } }); // hauteur visible dans Safari sur iPhone 13

test('« Hanko » sur l’Accueil seulement, le titre de l’onglet dans l’en-tête', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await expect(page.locator('.top .brand')).toContainText('Hanko');
  for (const [id, titre] of [
    ['path', 'Parcours'],
    ['sheet', 'Tableau'],
    ['words', 'Dialogues'],
    ['train', 'Entraîner'],
  ]) {
    await ouvrir(page, id);
    await expect(page.locator('.top h1.tabt'), id).toHaveText(titre);
    await expect(page.locator('.top .brand'), id).toHaveCount(0);
    await expect(page.locator('.tabv .tabt'), id).toHaveCount(0);
    await expect(page.locator('h1'), id).toHaveCount(1);
  }
  await ouvrir(page, 'home');
  await expect(page.locator('.top .brand')).toContainText('Hanko');
});

const boite = loc =>
  loc.evaluate(e => {
    const r = e.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, width: r.width };
  });
const MODES = [
  ['rush', 'rstart'],
  ['brush', 'bstart'],
  ['duel', 'dstart'],
  ['part', 'pstart'],
];
async function mode(page, id) {
  await ouvrir(page, 'train');
  await page.locator(`[data-act="page"][data-id="${id}"]`).first().click();
}

for (const [id, act] of MODES)
  test(`${id} : le bouton de lancement est à l’écran au-dessus des onglets, sans cacher la dernière option`, async ({
    hanko,
  }) => {
    const page = (await hanko.open({ state: REAL })).page;
    await mode(page, id);
    const btn = page.locator(`[data-act="${act}"]`);
    let b = await boite(btn);
    const onglets = await boite(page.locator('.tabbar'));
    expect(b.width).toBe(390 - 32); // toute la largeur, 16 px de marge
    expect(b.top).toBeGreaterThanOrEqual(0);
    expect(b.bottom).toBeLessThanOrEqual(onglets.top);
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
    b = await boite(btn);
    const dernier = await boite(page.locator('.tabv button:not(.launch)').last());
    expect(dernier.bottom).toBeLessThanOrEqual(b.top);
  });

test('sur grand écran, le bouton de lancement reste centré et ne dépasse pas 560 px', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.setViewportSize({ width: 1200, height: 800 });
  await mode(page, 'rush');
  const b = await boite(page.locator('[data-act="rstart"]'));
  expect(b.width).toBe(560);
  expect(Math.abs(b.left + b.width / 2 - 600)).toBeLessThanOrEqual(2);
});

test('fiche de leçon : Suivant est à l’écran sans défilement', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.locator('.hero [data-act="lesson"]').click();
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish())); // entrée de l'écran : 12 px, 0,2 s
  const b = await boite(page.locator('.cnav .btn.ac'));
  expect(b.top).toBeGreaterThanOrEqual(0);
  expect(b.bottom).toBeLessThanOrEqual(664);
});

test('Tableau : une phrase d’aide, le reste sous « Comment ça marche ? », qui reste ouvert', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'sheet');
  const aide = page.locator('.sheet details.aide');
  await expect(aide).not.toHaveAttribute('open');
  await expect(aide.locator('summary')).toHaveText('Comment ça marche ?');
  const phrase = page.locator('.sheet > p.mut').first();
  await expect(phrase).toContainText('mieux tu maîtrises le kana');
  await expect(phrase).not.toContainText('romaji');
  await aide.locator('summary').click();
  await expect(aide).toHaveAttribute('open');
  await page.locator('.tabs [data-id="k"]').click(); // réaffichage complet du Tableau
  await expect(page.locator('.sheet details.aide')).toHaveAttribute('open');
});

test('Mots : les voyelles longues sous « Lire les voyelles longues »', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'words');
  await page.locator('[data-act="wface"][data-v="mots"]').click(); // onglet Dialogues, face Mots
  const aide = page.locator('.words details.aide');
  await expect(aide).not.toHaveAttribute('open');
  await expect(aide.locator('summary')).toHaveText('Lire les voyelles longues');
  await expect(aide.locator('.wlong')).toHaveCount(1);
});

test('Tableau : six points sous un kana appris, autant de pleins que son niveau', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'sheet');
  const ka = page.locator('.cell[data-t="か"] .lv');
  await expect(ka).toHaveAttribute('aria-hidden', 'true');
  await expect(ka.locator('b')).toHaveCount(6);
  await expect(ka.locator('b.on')).toHaveCount(3);
  await expect(page.locator('.cell[data-t="ん"] .lv')).toHaveCount(0);
});
