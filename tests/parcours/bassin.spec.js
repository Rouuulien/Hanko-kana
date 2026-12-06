// Identité « Le bassin » (docs/superpowers/specs/2026-12-06-bassin-identite-design.md) : le fond est l'eau de Koï,
// le sceau montre Koï en blanc sur le rouge.
import { test, expect } from '../helpers/hanko.js';
import { REAL } from './_commun.js';

for (const scheme of ['light', 'dark'])
  test(`le sceau de l’en-tête montre Koï en blanc sur le rouge (${scheme})`, async ({ hanko }) => {
    await hanko.page.emulateMedia({ colorScheme: scheme });
    const page = (await hanko.open({ state: REAL })).page;
    const fill = sel =>
      page
        .locator(`.top ${sel}`)
        .first()
        .evaluate(e => getComputedStyle(e).fill);
    expect(await fill('.seal-k')).toBe('rgb(255, 255, 255)');
    expect(await fill('.seal-c')).toBe('rgb(196, 65, 43)');
  });
