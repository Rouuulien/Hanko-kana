// Identité « Le bassin » (docs/superpowers/specs/2026-12-06-bassin-identite-design.md) : le fond est l'eau de Koï,
// l'en-tête montre la plaque de nuit, et le voile ne passe que sous les textes posés sur l'eau.
import { test, expect } from '../helpers/hanko.js';
import { REAL, ouvrir } from './_commun.js';

// Logo « La plaque de nuit » (docs/logo/guide.md) : la plaque prend l'eau de nuit en clair, la couleur des cartes en sombre.
for (const [scheme, plaque] of [
  ['light', 'rgb(16, 34, 32)'],
  ['dark', 'rgb(23, 45, 42)'],
])
  test(`l’en-tête montre la plaque de nuit, Koï kohaku (${scheme})`, async ({ hanko }) => {
    await hanko.page.emulateMedia({ colorScheme: scheme });
    const page = (await hanko.open({ state: REAL })).page;
    const fill = sel =>
      page
        .locator(`.top ${sel}`)
        .first()
        .evaluate(e => getComputedStyle(e).fill);
    expect(await fill('.logo-d')).toBe(plaque);
    expect(await fill('.logo-l')).toBe('rgb(255, 255, 255)');
    expect(await fill('.logo-k')).toBe('rgb(255, 255, 255)');
    expect(await fill('.logo-t')).toBe('rgb(224, 102, 74)');
    await expect(page.locator('.top .seal')).toHaveCount(0); // le sceau Koï rouge est réservé au tampon de fin de leçon
  });

/** Textes de l'onglet posés sur l'eau nue : aucun ancêtre opaque (alpha > 0,97) ni voilé (alpha ≥ 0,8) avant la colonne. */
const nus = page =>
  page.evaluate(() => {
    // opacité du fond lue par un canvas : comprend aussi les mélanges, rendus en color(srgb …)
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const alpha = e => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'transparent';
      ctx.fillStyle = getComputedStyle(e).backgroundColor;
      ctx.fillRect(0, 0, 1, 1);
      return ctx.getImageData(0, 0, 1, 1).data[3] / 255;
    };
    const out = [];
    const w = document.createTreeWalker(document.querySelector('.tabv .wrap'), NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const e = n.parentElement;
      if (!n.textContent.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      let ok = false;
      for (let a = e; a && !a.classList.contains('wrap'); a = a.parentElement)
        if (alpha(a) >= 0.8) {
          ok = true;
          break;
        }
      if (!ok) out.push(`${e.className || e.tagName} « ${n.textContent.trim().slice(0, 24)} »`);
    }
    return out;
  });

for (const scheme of ['light', 'dark'])
  for (const [nom, state] of [
    ['sauvegarde réelle', REAL],
    ['nouveau joueur', undefined],
  ])
    test(`aucun texte posé sur l’eau nue (${scheme}, ${nom})`, async ({ hanko }) => {
      await hanko.page.emulateMedia({ colorScheme: scheme });
      const page = (await hanko.open({ state })).page;
      const bas = {};
      for (const id of ['home', 'path', 'sheet', 'words', 'train']) {
        if (id !== 'home') await ouvrir(page, id);
        const t = await nus(page);
        if (t.length) bas[id] = t;
      }
      expect(bas).toEqual({});
    });

test('la colonne de contenu n’a plus de fond : Koï se voit entre les cartes', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  for (const id of ['home', 'path', 'words']) {
    if (id !== 'home') await ouvrir(page, id);
    expect(await page.locator('.tabv .wrap').evaluate(e => getComputedStyle(e).backgroundColor)).toBe(
      'rgba(0, 0, 0, 0)',
    );
  }
});
