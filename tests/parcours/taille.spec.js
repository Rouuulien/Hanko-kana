// Taille du texte (docs/superpowers/specs/2026-12-06-revue-lot2-taille-design.md) : sur iPhone, html prend la taille
// choisie dans Réglages → Taille du texte (-apple-system-body) ; ici, on la simule par la taille de police de html.
import { test, expect } from '../helpers/hanko.js';
import { REAL, ouvrir, ouvrirTheme } from './_commun.js';

test.use({ viewport: { width: 390, height: 844 } });

/** Ouvre Hanko avec la taille de texte choisie (en px pour html ; 16 = taille normale). */
async function aTaille(hanko, px) {
  const page = (await hanko.open({ state: REAL })).page;
  await page.addStyleTag({ content: `html { font-size: ${px}px; }` });
  return page;
}
const taille = (page, sel) =>
  page
    .locator(`${sel}:visible`)
    .first()
    .evaluate(e => getComputedStyle(e).fontSize);

test('le texte suit la taille choisie, plafonnée à 200 % ; onglets et en-tête ne bougent pas', async ({ hanko }) => {
  let page = await aTaille(hanko, 24);
  expect(await taille(page, 'body')).toBe('24px');
  // les chiffres de l'Accueil grandissent avec leurs libellés (19 et 18 px à la taille normale)
  expect(await taille(page, '.figs .fig1 b')).toBe('28.5px');
  expect(await taille(page, '.rev-n')).toBe('27px');
  expect(await taille(page, '.tabbar button')).toBe('12px');
  expect(await taille(page, '.brand')).toBe('20px');
  expect(await taille(page, '.top .streak')).toBe('14px'); // en-tête : fixe, comme la marque et les onglets
  expect(await taille(page, '.hero h1')).toBe('36px'); // un titre du contenu grandit
  await ouvrir(page, 'path');
  expect(await taille(page, '.top .tabt')).toBe('24px'); // le titre de l'onglet est dans l'en-tête : fixe
  page = await aTaille(hanko, 48);
  expect(await taille(page, 'body')).toBe('32px');
  expect(await taille(page, '.tabbar button')).toBe('12px');
  expect(await taille(page, '.brand')).toBe('20px');
  expect(await taille(page, '.top .streak')).toBe('14px'); // en-tête : fixe, comme la marque et les onglets
  await ouvrir(page, 'train');
  expect(await taille(page, '.top .tabt')).toBe('24px');
});

test('à 200 %, rien ne déborde et aucune page ne défile de côté', async ({ hanko }) => {
  const page = await aTaille(hanko, 32);
  const debords = () =>
    page.evaluate(() => {
      const out = [];
      if (document.scrollingElement.scrollWidth > innerWidth + 1)
        out.push(`page ${document.scrollingElement.scrollWidth}>${innerWidth}`);
      for (const e of document.querySelectorAll('body *')) {
        if (!e.checkVisibility() || e.closest('svg') || !e.clientWidth) continue;
        if (!/visible/.test(getComputedStyle(e).overflowX)) continue;
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        if (e.scrollWidth > e.clientWidth + 2)
          out.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} « ${e.textContent.trim().slice(0, 16)} »`);
      }
      return out;
    });
  const vus = { accueil: await debords() };
  for (const id of ['path', 'sheet', 'words', 'train']) {
    await ouvrir(page, id);
    vus[id] = await debords();
  }
  await ouvrirTheme(page, 'saluer');
  vus.theme = await debords();
  await page.locator('.words > .btn').click();
  vus.mot = await debords();
  await page.locator('[data-act="quit"]').click();
  for (const [k, v] of Object.entries(vus)) expect(v, k).toEqual([]);
});

test('chiffres de « Ta progression » sur deux rangées : chaque rangée commence au même bord', async ({ hanko }) => {
  for (const px of [16, 32]) {
    const page = await aTaille(hanko, px);
    const bords = await page.evaluate(() => {
      const rangs = {};
      for (const b of document.querySelectorAll('.figs .fig1 b')) {
        const r = b.getBoundingClientRect();
        const y = Math.round(r.top);
        rangs[y] = Math.min(rangs[y] ?? Infinity, Math.round(r.left));
      }
      const g = document.querySelector('.progress');
      const debut = g.getBoundingClientRect().left + parseFloat(getComputedStyle(g).paddingLeft);
      return { debut: Math.round(debut), rangs: Object.values(rangs) };
    });
    expect(bords.rangs.length, `${px} px : rangées`).toBe(px === 16 ? 1 : 2);
    for (const x of bords.rangs) expect(x, `${px} px`).toBe(bords.debut);
  }
});
