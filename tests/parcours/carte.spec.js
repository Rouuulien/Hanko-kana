// Carte d'un kana : un appui long sur une case du Tableau la sort de la case ; elle se retourne et se feuillette.
import { test, expect } from '../helpers/hanko.js';
import { REAL } from './_commun.js';

/** Ouvre le Tableau (か est en boîte 3 dans la vraie sauvegarde : son romaji est caché). */
async function tableau(hanko, state = REAL) {
  const page = (await hanko.open({ state })).page;
  await page.locator('.tabbar [data-act="page"][data-id="sheet"]').click();
  return page;
}
/** Appui long à la souris sur la case d'un kana (600 ms, au-delà des 450 ms du geste). */
async function appuiLong(page, c) {
  const b = await page.locator(`.cell[data-t="${c}"]`).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();
}
/** Termine tout de suite les animations en cours (vol, retournement, voile). */
const finir = page => page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
const carte = page => page.locator('.kc');

test('appui long : la carte sort de la case, deux pages, « Le kana » d’abord', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await expect(page.getByRole('dialog', { name: 'Carte de か' })).toBeVisible();
  await expect(page.locator('.cell[data-t="か"]')).toHaveClass(/\bout\b/);
  await expect(carte(page).locator('.kc-pg')).toHaveCount(2);
  await expect(carte(page).locator('.kc-pager button.on')).toHaveText('Le kana');
  await expect(carte(page).locator('.kc-top b')).toContainText(/niveau 3 sur 6/i);
});

test('relâcher après l’ouverture : ni son ni lecture montrée sur la case', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await expect(carte(page)).toBeVisible();
  await expect(page.locator('.cell small.peek')).toHaveCount(0);
});

test('toucher simple : la lecture comme avant, pas de carte', async ({ hanko }) => {
  const page = await tableau(hanko);
  await page.locator('.cell[data-t="か"]').click();
  await expect(page.locator('.cell[data-t="か"] small')).toBeVisible();
  await page.waitForTimeout(600);
  await expect(carte(page)).toHaveCount(0);
});

test('doigt qui bouge (défilement) : rien ne s’ouvre, aucune carte laissée cachée', async ({ hanko }) => {
  const page = await tableau(hanko);
  const b = await page.locator('.cell[data-t="か"]').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(200);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 30, { steps: 3 });
  await page.waitForTimeout(600);
  await page.mouse.up();
  await expect(carte(page)).toHaveCount(0);
  await expect(page.locator('.veil')).toHaveCount(0);
});

test('glisser la barre du haut : un peu, la carte revient ; assez, elle se ferme', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  const t = await carte(page).locator('.kc-top b').boundingBox();
  await page.mouse.move(t.x + 5, t.y + 5);
  await page.mouse.down();
  await page.mouse.move(t.x + 5, t.y + 45, { steps: 5 });
  await page.mouse.up();
  await finir(page);
  await expect(carte(page)).toBeVisible();
  expect(await carte(page).evaluate(e => e.style.transform)).toBe('');
  await page.mouse.move(t.x + 5, t.y + 5);
  await page.mouse.down();
  await page.mouse.move(t.x + 5, t.y + 160, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
});

test('clic droit ouvre ; Échap ferme et rend le focus à la case', async ({ hanko }) => {
  const page = await tableau(hanko);
  await page.locator('.cell[data-t="か"]').click({ button: 'right' });
  await finir(page);
  await expect(carte(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
  await expect(page.locator('.veil')).toHaveCount(0);
  await expect(page.locator('.cell[data-t="か"]')).not.toHaveClass(/\bout\b/);
  expect(await page.evaluate(() => document.activeElement?.dataset?.t)).toBe('か');
});

test('la croix et un toucher à côté ferment la carte', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await carte(page).getByRole('button', { name: 'Fermer' }).click();
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
  await appuiLong(page, 'き');
  await finir(page);
  await expect(carte(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
});

test('Tableau réaffiché pendant que la carte est ouverte (synchro) : la carte reste, la case reste vide', async ({
  hanko,
}) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await hanko.run(H => H.render());
  await expect(carte(page)).toBeVisible();
  await expect(page.locator('.cell[data-t="か"]')).toHaveClass(/\bout\b/);
  await page.keyboard.press('Escape');
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
  await expect(page.locator('.cell[data-t="か"]')).not.toHaveClass(/\bout\b/);
});

test('appuis rapprochés : jamais deux cartes ni deux voiles', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await hanko.run(H => H.openCard('き'));
  await expect(carte(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await appuiLong(page, 'き');
  await page.waitForTimeout(1200);
  await finir(page);
  expect(await carte(page).count()).toBeLessThanOrEqual(1);
  expect(await page.locator('.veil').count()).toBe(await carte(page).count());
});

test('réduire les animations : la carte apparaît en fondu, sans vol ni retournement', async ({ hanko }) => {
  const page = await tableau(hanko);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await appuiLong(page, 'か');
  const props = await page.evaluate(() =>
    document.getAnimations().flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))),
  );
  expect(props).not.toContain('transform');
  await finir(page);
  await expect(carte(page)).toBeVisible();
});

test('phrase du Tableau : le geste est expliqué', async ({ hanko }) => {
  const page = await tableau(hanko);
  const p = page.locator('.sheet > p.mut');
  await expect(p).toContainText('Le romaji s’efface quand tu le connais bien');
  await expect(p).toContainText('Appuie longuement sur un kana pour ouvrir sa carte.');
});
