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
    ['words', 'Mots'],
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
