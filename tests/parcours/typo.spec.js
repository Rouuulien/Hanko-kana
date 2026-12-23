// Typographie (docs/superpowers/specs/2026-12-06-bassin-identite-design.md) : Inter sur l'échelle de la planche,
// Noto Sans JP pour le japonais courant, Klee One pour les kana à apprendre.
import { test, expect } from '../helpers/hanko.js';
import { GRANDS } from '../helpers/typo.js';
import { REAL, ouvrir, ouvrirTheme } from './_commun.js';

test.use({ viewport: { width: 390, height: 844 } });

/** Style calculé du premier élément visible. */
const style = (page, sel) =>
  page
    .locator(`${sel}:visible`)
    .first()
    .evaluate(e => {
      const c = getComputedStyle(e);
      return { size: c.fontSize, lh: c.lineHeight, weight: c.fontWeight, family: c.fontFamily, ls: c.letterSpacing };
    });

/** Textes visibles dont la taille n'est pas sur l'échelle (12, 14, 16, 18, 24 px), hors grands affichages et marque. */
const horsEchelle = page =>
  page.evaluate(grands => {
    const ok = new Set(['12px', '14px', '16px', '18px', '24px']);
    const out = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const e = n.parentElement;
      if (!n.textContent.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      if (e.closest(['svg', '.brand', ...grands].join(', '))) continue;
      const fs = getComputedStyle(e).fontSize;
      if (!ok.has(fs))
        out.add(
          `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${fs} « ${n.textContent.trim().slice(0, 20)} »`,
        );
    }
    return [...out];
  }, GRANDS);

/** Termine tout de suite les animations en cours. */
const finir = page => page.evaluate(() => document.getAnimations().forEach(a => a.finish()));

test('jetons calculés : marque, texte, onglets, boutons, titres, mot japonais et kana', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  const brand = await style(page, '.brand');
  expect([brand.size, brand.weight]).toEqual(['20px', '600']);
  expect(brand.family).toMatch(/^"?Inter/);
  const body = await style(page, 'body');
  expect([body.size, body.lh]).toEqual(['16px', '24px']);
  const onglet = await style(page, '.tabbar button');
  expect([onglet.size, onglet.lh]).toEqual(['12px', '16px']);
  const btn = await style(page, '#app .btn');
  expect([btn.size, btn.lh, btn.weight]).toEqual(['14px', '20px', '500']);

  await ouvrir(page, 'path');
  const titre = await style(page, '.tabt');
  expect([titre.size, titre.lh, titre.weight]).toEqual(['24px', '32px', '600']);
  expect(Math.abs(parseFloat(titre.ls) + 0.5)).toBeLessThan(0.05);
  expect(titre.family).toMatch(/^"?Inter/);

  await ouvrirTheme(page, 'table');
  const mot = await style(page, '.wd .j');
  expect([mot.size, mot.lh, mot.weight]).toEqual(['24px', '32px', '400']);
  expect(mot.family).toMatch(/^"?Noto Sans JP/);

  await ouvrir(page, 'sheet');
  expect((await style(page, '.cell span')).family).toMatch(/^"?Klee One/);
});

test('aucun texte hors échelle, onglet par onglet', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  const vus = {};
  vus.accueil = await horsEchelle(page);
  for (const id of ['path', 'sheet', 'words', 'train', 'brush', 'duel']) {
    if (id === 'brush' || id === 'duel') await page.locator(`[data-act="page"][data-id="${id}"]`).first().click();
    else await ouvrir(page, id);
    vus[id] = await horsEchelle(page);
  }
  await page.locator('[data-act="settings"]').first().click();
  vus.reglages = await horsEchelle(page);
  for (const [k, v] of Object.entries(vus)) expect(v, k).toEqual([]);
});

test('aucun texte hors échelle : fiche et question d’une leçon', async ({ hanko }) => {
  const page = (await hanko.open()).page;
  await page.locator('.hero [data-act="lesson"]').click();
  await finir(page);
  expect(await horsEchelle(page), 'fiche').toEqual([]);
  // un kana cité dans une phrase française : Noto Sans JP, ni Klee One ni police système
  expect((await style(page, '.lead.card-m [lang="ja"]')).family).toMatch(/^"?Noto Sans JP/);
  await page.locator('[data-act="go"]').first().click();
  await finir(page);
  expect(await horsEchelle(page), 'question').toEqual([]);
});

test('aucun texte hors échelle : les deux pages de la carte d’un kana', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'sheet');
  const c = page.locator('.cell[data-t="か"]');
  await c.scrollIntoViewIfNeeded();
  const b = await c.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();
  await finir(page);
  await expect(page.getByRole('dialog', { name: 'Carte de か' })).toBeVisible();
  expect(await horsEchelle(page), 'Le kana').toEqual([]);
  await page.locator('.kc-pager [data-p="1"]').click();
  await finir(page);
  expect(await horsEchelle(page), 'Mémo').toEqual([]);
});

test('à 320 px, onglets, chiffres, étapes et cases du Tableau ne débordent pas', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.setViewportSize({ width: 320, height: 640 });
  const debords = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.tabbar button, .sl, .cell small, .figs .fig1')]
        .filter(e => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1)
        .map(e => `${e.className} « ${e.textContent.trim().slice(0, 16)} » ${e.scrollWidth}>${e.clientWidth}`),
    );
  const vus = { accueil: await debords() };
  await ouvrir(page, 'path');
  vus.parcours = await debords();
  await ouvrir(page, 'sheet');
  vus.tableau = await debords();
  for (const [k, v] of Object.entries(vus)) expect(v, k).toEqual([]);
});

test('à 375 px (iPhone SE et mini), les chiffres de « Ta progression » tiennent dans leur colonne', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.setViewportSize({ width: 375, height: 667 });
  const debords = await page.evaluate(() =>
    [...document.querySelectorAll('.figs .fig1')]
      .filter(e => e.scrollWidth > e.clientWidth)
      .map(e => `« ${e.querySelector('b').textContent} » ${e.scrollWidth}>${e.clientWidth}`),
  );
  expect(debords).toEqual([]);
});
