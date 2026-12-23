// Onglet Entraîner (docs/superpowers/specs/2026-12-23-entrainer-depart-design.md) : un appui lance un mode avec ses
// derniers réglages, les réglages sont dans la même carte, un mode est conseillé selon les erreurs.
import { test, expect } from '../helpers/hanko.js';
import { REAL, lancer, ouvrir } from './_commun.js';

const vue = hanko => hanko.run(H => H.view);
const ligne = (page, id) => page.locator(`.ent-go[data-id="${id}"]`);

test('un appui lance le mode, avec les derniers réglages rappelés sous son nom', async ({ hanko }) => {
  const page = (await hanko.open({ state: { ...REAL, rfmt: 'time', rdu: 30, rsc: 'h', rct: 'kana', bl: 3 } })).page;
  await ouvrir(page, 'train');
  await expect(ligne(page, 'rush')).toContainText(/Lire vite · \d+ hiragana, 30 s/);
  await expect(ligne(page, 'brush')).toContainText(/Écrire au doigt · \d+ kana, libre/);
  await expect(ligne(page, 'duel')).toContainText('à l’œil');
  await expect(page.locator('.ent-p')).toHaveCount(0);
  await ligne(page, 'rush').click();
  expect(await vue(hanko)).toBe('rush');
  await expect(page.locator('.rz-tag')).toContainText('Contre la montre · 30 s');
  await page.locator('[data-act="rquit"]').click();
  await lancer(page, 'brush');
  expect(await vue(hanko)).toBe('brush');
  await page.locator('[data-act="bquit"]').click();
  await lancer(page, 'duel');
  expect(await hanko.run(H => [H.view, H.ses.kind])).toEqual(['quiz', 'duel']);
});

test('réglages : dans la carte, un seul mode à la fois, gardés ; « Durée » règle le format et le temps', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'train');
  const regler = id => page.locator(`.ent-s[data-id="${id}"]`);
  await expect(regler('rush')).toHaveAttribute('aria-expanded', 'false');
  await regler('rush').click();
  await expect(regler('rush')).toHaveAttribute('aria-expanded', 'true');
  await expect(regler('rush')).toBeFocused();
  const duree = page.locator('[data-k="rduree"]');
  await expect(duree).toHaveText(['Tout le paquet', '30 s', '1 min', '2 min']);
  await expect(page.locator('[data-k="rduree"][aria-pressed="true"]')).toHaveText('Tout le paquet');
  await page.locator('[data-k="rduree"][data-v="120"]').click();
  expect(await hanko.stored()).toMatchObject({ rfmt: 'time', rdu: 120 });
  await expect(ligne(page, 'rush')).toContainText('2 min');
  await page.locator('[data-k="rduree"][data-v="deck"]').click();
  expect(await hanko.stored()).toMatchObject({ rfmt: 'deck', rdu: 120 });
  await regler('duel').click();
  await expect(page.locator('.ent-p')).toHaveCount(1);
  await expect(page.locator('.ent-p .dset')).toBeVisible();
  await regler('duel').click();
  await expect(page.locator('.ent-p')).toHaveCount(0);
});

test('réglages sans rien à jouer : l’appui les ouvre au lieu de lancer', async ({ hanko }) => {
  const hira = Object.fromEntries(Object.entries(REAL.learned).filter(([c]) => c < 'ァ'));
  const page = (await hanko.open({ state: { ...REAL, learned: hira, rsc: 'k' } })).page;
  await ouvrir(page, 'train');
  await expect(ligne(page, 'rush')).toContainText('Rien à jouer avec ces réglages');
  await ligne(page, 'rush').click();
  expect(await vue(hanko)).toBe('home');
  await expect(page.locator('.ent-p')).toContainText('Il faut au moins 5 kana appris dans cette sélection');
  await page.locator('[data-k="rsc"][data-v="h"]').click();
  await ligne(page, 'rush').click();
  expect(await vue(hanko)).toBe('rush');
});

test('mode conseillé : ce que le joueur confond, et « Jouer » lance la bonne face', async ({ hanko }) => {
  const page = (await hanko.open({ state: { ...REAL, mix: { 'シ|ツ': { n: 2, w: 0, at: 1 } } } })).page;
  await ouvrir(page, 'train');
  const c = page.locator('.hero');
  await expect(c.locator('.kick')).toHaveText('Conseillé aujourd’hui');
  await expect(c.locator('h2')).toHaveText('Duels');
  await expect(c).toContainText('Tu confonds souvent シ et ツ.');
  await c.locator('[data-act="jouer"]').click();
  expect(await hanko.run(H => [H.ses.kind, H.ses.face])).toEqual(['duel', 'oeil']);
  await page.locator('[data-act="quit"]').click();
  await hanko.run(H => {
    H.S.learned['す'] = H.S.learned['つ'] = { box: 2, due: Date.now() + 864e5 };
    H.S.earMix = { 'す|つ': { n: 4, w: 0, at: 1 } };
    H.render();
  });
  await expect(c).toContainText('À l’oreille, tu confonds souvent す et つ.');
  await c.locator('[data-act="jouer"]').click();
  expect(await hanko.run(H => [H.ses.kind, H.ses.face])).toEqual(['duel', 'oreille']);
});

test('débutant : tout est fermé, chaque mode dit ce qui l’ouvre, rien n’est conseillé', async ({ hanko }) => {
  const page = (await hanko.open()).page;
  await ouvrir(page, 'train');
  await expect(page.locator('.hero')).toHaveCount(0);
  await expect(page.locator('.ent-v')).toHaveText('Termine ta première leçon pour ouvrir les entraînements.');
  await expect(page.locator('.ent-go:disabled')).toHaveCount(4);
  await expect(page.locator('.ent-go', { hasText: 'S’ouvre avec' })).toHaveCount(4);
});

test('texte à 200 % et écran de 320 px : rien ne dépasse', async ({ hanko }) => {
  for (const [w, px] of [
    [320, 16],
    [390, 32],
  ]) {
    await hanko.page.setViewportSize({ width: w, height: 700 });
    const page = (await hanko.open({ state: { ...REAL, mix: { 'シ|ツ': { n: 2, w: 0, at: 1 } } } })).page;
    await page.addStyleTag({ content: `html { font-size: ${px}px; }` });
    for (const id of ['rush', 'brush', 'duel']) {
      await ouvrir(page, id);
      const trop = await page.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        ...[...document.querySelectorAll('.ent, .ent-n, .ent-p .btn, .chips button, .hero')]
          .filter(e => e.scrollWidth > e.clientWidth + 1)
          .map(e => e.textContent.trim().slice(0, 40)),
      ]);
      expect(trop, `${w} px, ${px} px, ${id}`).toEqual([0]);
    }
  }
});
