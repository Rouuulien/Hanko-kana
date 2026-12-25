// L'ouverture (src/ui/ouverture.js) : à la première ouverture de la journée, Koï quitte la plaque du logo et fait le tour
// de l'écran avant que l'Accueil apparaisse ; le reste de la journée, l'appli s'ouvre directement.
import { test, expect, T0, DAY } from '../helpers/hanko.js';
import { fauxNatif } from '../helpers/faux-natif.js';
import { REAL } from './_commun.js';

const opacite = (page, sel) => page.locator(sel).evaluate(e => +getComputedStyle(e).opacity);
const milieuKoi = page =>
  page.locator('.pond-k').evaluate(e => {
    const r = e.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  });
/** Retient l'arrivée du code : l'écran reste tel qu'il est avant que le jeu tourne. Renvoie de quoi le laisser passer. */
async function retenir(page) {
  let laisser;
  const feu = new Promise(ok => (laisser = ok));
  await page.route('**/src/main.js', async r => {
    await feu;
    await r.continue();
  });
  return laisser;
}

test('première ouverture de la journée : la plaque, le tour de Koï, puis l’Accueil', async ({ hanko }) => {
  await hanko.page.setViewportSize({ width: 390, height: 844 });
  const page = (await hanko.open({ state: REAL, ouverture: true })).page;
  const plaque = page.locator('#plaque');
  await expect(plaque).toBeVisible();
  expect(await opacite(page, '#app')).toBe(0);
  const b = await plaque.boundingBox();
  expect([b.width, b.height, Math.round(b.x + 64), Math.round(b.y + 64)]).toEqual([128, 128, 195, 422]);
  // Koï passe en haut, à gauche, puis en bas, pendant que l'Accueil attend
  const vu = [];
  await expect
    .poll(
      async () => {
        vu.push(await milieuKoi(page));
        return vu.some(p => p[1] < 200) && vu.some(p => p[0] < 100) && vu.some(p => p[1] > 640);
      },
      { intervals: [40], timeout: 6000 },
    )
    .toBe(true);
  await expect.poll(() => opacite(page, '#app')).toBe(1);
  await expect(page.locator('#plaque, .ronds, .passer')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/premiere|eveil/);
  await expect(page.locator('.hero')).toBeVisible();
  // la même Koï nage toujours
  const p = await milieuKoi(page);
  await expect.poll(async () => (await milieuKoi(page)).join() !== p.join()).toBe(true);
  // rien de tout cela n'entre dans la sauvegarde
  expect(Object.keys(await hanko.stored()).filter(k => /ouv|plaque/.test(k))).toEqual([]);
});

test('le reste de la journée, l’appli s’ouvre directement ; le lendemain, Koï refait son tour', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL, ouverture: true })).page;
  await expect(page.locator('html')).toHaveClass(/premiere/);
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  expect(await page.locator('html').getAttribute('class')).toBeFalsy();
  expect(await opacite(page, '#app')).toBe(1);
  await expect(page.locator('#plaque, .passer')).toHaveCount(0);
  await page.clock.setFixedTime(T0 + DAY);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/premiere/);
});

test('un appui montre l’Accueil tout de suite, sans toucher le bouton qui est dessous', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL, ouverture: true })).page;
  const b = await page.locator('.hero [data-act="lesson"]').boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.locator('html')).not.toHaveClass(/premiere/);
  await expect.poll(() => opacite(page, '#app'), { intervals: [40], timeout: 500 }).toBe(1);
  expect(await hanko.run(H => H.view)).toBe('home');
  await page.locator('.hero [data-act="lesson"]').click(); // le suivant compte
  expect(await hanko.run(H => H.view)).toBe('cards');
});

test('au clavier ou au lecteur d’écran, le premier geste compte et découvre l’écran', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL, ouverture: true })).page;
  await page.locator('.hero [data-act="lesson"]').focus();
  await page.keyboard.press('Enter');
  expect(await hanko.run(H => H.view)).toBe('cards');
  await expect(page.locator('html')).not.toHaveClass(/premiere/);
  await expect.poll(() => opacite(page, '#app'), { intervals: [40], timeout: 500 }).toBe(1);
  // la leçon ouverte, Koï se retire ; au retour, elle flâne à sa taille, sans finir son tour
  await page.locator('[data-act="quit"]').click();
  await page.waitForTimeout(300);
  const a = await milieuKoi(page);
  await page.waitForTimeout(500);
  const c = await milieuKoi(page);
  expect(Math.hypot(c[0] - a[0], c[1] - a[1])).toBeLessThan(120);
});

test('« Réduire les animations » : pas d’ouverture animée', async ({ hanko }) => {
  await hanko.page.emulateMedia({ reducedMotion: 'reduce' });
  const page = (await hanko.open({ state: REAL, ouverture: true })).page;
  expect(await page.locator('html').getAttribute('class')).toBeFalsy();
  expect(await opacite(page, '#app')).toBe(1);
  await expect(page.locator('#plaque')).toHaveCount(0);
});

test('lien reçu par e-mail : l’écran demandé arrive tout de suite', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL, ouverture: true, path: '/?hook#type=recovery' })).page;
  await expect(page.locator('html')).not.toHaveClass(/premiere/);
  expect(await opacite(page, '#app')).toBe(1);
});

test('stockage refusé : pas d’ouverture animée à chaque fois', async ({ hanko }) => {
  await hanko.page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('refusé', 'QuotaExceededError');
    };
  });
  await hanko.page.goto('/?hook');
  await hanko.page.waitForFunction(() => !!globalThis.__hanko);
  await expect(hanko.page.locator('html')).not.toHaveClass(/premiere/);
  expect(await opacite(hanko.page, '#app')).toBe(1);
});

test('tout nouveau joueur : le tour, puis « Par où commencer ? », où Koï se retire', async ({ hanko }) => {
  const page = (await hanko.open({ neuf: true, ouverture: true })).page;
  await expect.poll(() => opacite(page, '.pond')).toBe(1);
  await expect(page.locator('html')).not.toHaveClass(/premiere/, { timeout: 4000 });
  await expect(page.locator('body')).toHaveClass(/pond-off/);
  await expect.poll(() => opacite(page, '#app')).toBe(1);
  await page.locator('[data-act="depart"]').first().click();
});

test('réseau lent : la plaque s’affiche avant le code, tout de suite à la première ouverture, sinon après un moment', async ({
  hanko,
}) => {
  const { page } = hanko;
  let laisser = await retenir(page);
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('#plaque')).toBeVisible();
  await expect.poll(() => opacite(page, '#plaque'), { timeout: 500 }).toBe(1);
  laisser();
  await expect(page.locator('.dep, .hero').first()).toBeVisible();
  await page.unroute('**/src/main.js');
  laisser = await retenir(page);
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('#plaque').waitFor({ state: 'attached' });
  expect(await opacite(page, '#plaque')).toBeLessThan(0.2);
  await expect.poll(() => opacite(page, '#plaque'), { timeout: 3000 }).toBe(1);
  laisser();
  await expect(page.locator('#plaque')).toHaveCount(0);
});

test('appli iPhone : la plaque prend tout de suite le relais de l’écran de lancement, à chaque ouverture', async ({
  hanko,
}) => {
  const { page } = hanko;
  await page.addInitScript(fauxNatif, {});
  await page.addInitScript(() => localStorage.setItem('hanko-kana-ouverture', new Date().toDateString()));
  const laisser = await retenir(page);
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('#plaque').waitFor({ state: 'attached' });
  expect(await opacite(page, '#plaque')).toBe(1);
  await expect(page.locator('html')).not.toHaveClass(/premiere/);
  laisser();
  await expect(page.locator('#plaque')).toHaveCount(0);
});
