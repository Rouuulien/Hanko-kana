// Leçons de notions (petit っ, particules, voyelles longues, trait ー) : Parcours, fiches, quiz de mots.
import { test, expect } from '../helpers/hanko.js';
import { REAL, ouvrir } from './_commun.js';

/** Vraie sauvegarde avec toutes les leçons jusqu'à `jusqua` (exclue) faites, dans l'ordre du Parcours. */
async function avant(hanko, jusqua) {
  const page = (await hanko.open({ state: REAL })).page;
  await hanko.run((H, id) => {
    const all = H.UNITS.flatMap(u => u.lessons),
      n = all.findIndex(l => l.id === id);
    H.S.done = Object.fromEntries(all.slice(0, n).map(l => [l.id, true]));
    for (const l of all.slice(0, n)) for (const c of l.items) H.S.learned[c] ||= { box: 2, due: Date.now() + 864e5 };
    H.saveLocal();
  }, jusqua);
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  return page;
}

test('Parcours : unité « lire des mots » sans tampon, leçon du jour avec son glyphe', async ({ hanko }) => {
  const page = await avant(hanko, 'h-sokuon');
  await expect(page.locator('.hero h1')).toHaveText('Le petit っ');
  await expect(page.locator('.hero')).toContainText('っ');
  await ouvrir(page, 'path');
  const u = page.locator('.unit', { has: page.locator('h3', { hasText: 'Hiragana · lire des mots' }) });
  await expect(u.locator('.stp .sk')).toHaveText(['っ', 'は', 'う']);
  await expect(u.locator('[data-act="test"]')).toHaveCount(0);
  const k4 = page.locator('.unit', { has: page.locator('h3', { hasText: 'Katakana · sons étrangers' }) });
  await expect(k4.locator('.stp .sk').last()).toHaveText('試');
  await expect(k4.locator('[data-id="k-bar"] .sk')).toHaveText('ー');
});
