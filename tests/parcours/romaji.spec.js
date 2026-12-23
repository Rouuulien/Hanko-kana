// Romaji qui s'efface : caché pour les kana bien sus (niveau 3 et plus) dans le Tableau, les Mots et les mots cités.
import { test, expect } from '../helpers/hanko.js';
import { THEME_DE } from '../../src/data/themes.js';
import { REAL } from './_commun.js';
import { ouvrirQuiz } from '../helpers/joueur.js';

const ETAT = { ...REAL, learned: { ...REAL.learned } };
for (const [c, box] of Object.entries({ あ: 3, い: 3, か: 3, き: 2 })) ETAT.learned[c] = { ...REAL.learned[c], box };

async function onglet(hanko, id, state = ETAT) {
  const page = (await hanko.open({ state })).page;
  await page.locator(`.tabbar [data-act="page"][data-id="${id}"]`).click();
  if (id === 'words') await page.locator('[data-act="wface"][data-v="mots"]').click(); // onglet Dialogues, face Mots
  return page;
}

test('Tableau : romaji caché pour か, visible pour き', async ({ hanko }) => {
  const page = await onglet(hanko, 'sheet');
  const ka = page.locator('.cell[data-t="か"]');
  await expect(ka.locator('small')).toHaveClass(/\brh\b/);
  await expect(ka.locator('small')).toBeHidden();
  await expect(ka).toHaveAttribute('aria-label', 'ka, niveau 3 sur 6'); // lecteur d'écran : lecture et niveau
  await expect(page.locator('.cell[data-t="き"] small')).toBeVisible();
  await expect(page.locator('.sheet details.aide')).toContainText('Le romaji s’efface quand tu le connais bien');
});

test('Tableau : un kana jamais vu se lit « pas encore appris »', async ({ hanko }) => {
  const page = await onglet(hanko, 'sheet');
  await expect(page.locator('.cell[data-t="ん"]')).toHaveAttribute('aria-label', /^n, pas encore appris$/);
});

test('toucher : la lecture apparaît 2 s après le dernier toucher, puis se cache', async ({ hanko }) => {
  const page = await onglet(hanko, 'sheet');
  const ka = page.locator('.cell[data-t="か"]');
  await ka.click();
  await expect(ka.locator('small')).toBeVisible();
  await page.waitForTimeout(1000);
  await ka.click();
  await page.waitForTimeout(1500);
  await expect(ka.locator('small')).toBeVisible();
  await expect(ka.locator('small')).toBeHidden({ timeout: 3000 });
});

test('Mots : あい sans romaji, traduction visible ; un mot avec き garde son romaji', async ({ hanko }) => {
  const page = await onglet(hanko, 'words');
  await page.locator('[data-act="theme"][data-id="quotidien"]').click();
  const ai = page.locator('.wd[data-t="あい"]');
  await expect(ai.locator('.r')).toBeHidden();
  await expect(ai.locator('.f')).toBeVisible();
  await expect(ai).toHaveAttribute('aria-label', 'あい, ai, amour, pas encore appris'); // lecteur d'écran : la lecture reste
  const avecKi = await hanko.run(H => H.WORDS.find(w => w.t.includes('き') && H.canRead(w)).j);
  await page.locator('[data-act="themes"]').click();
  await page.locator(`[data-act="theme"][data-id="${THEME_DE[avecKi].id}"]`).click();
  await expect(page.locator(`.wd[data-t="${avecKi}"] .r`)).toBeVisible();
});

test('réglage « Toujours afficher le romaji » : tout est visible', async ({ hanko }) => {
  const page = (await hanko.open({ state: ETAT })).page;
  await page.locator('header [data-act="settings"]').click();
  const tg = page.locator('label.tg', { hasText: 'Toujours afficher le romaji' });
  await expect(tg).toContainText('Sinon, il s’efface des kana que tu connais bien (Tableau, Mots).');
  await expect(tg.locator('input')).not.toBeChecked();
  await tg.locator('input').check();
  expect(await hanko.run(H => H.S.romaji)).toBe(true);
  await page.locator('.set [data-act="home"]').click();
  await page.locator('.tabbar [data-act="page"][data-id="sheet"]').click();
  await expect(page.locator('.cell[data-t="か"] small')).toBeVisible();
  await expect(page.locator('.rh')).toHaveCount(0);
});

test('mot cité bien su : seulement la traduction', async ({ hanko }) => {
  await hanko.open({ state: ETAT });
  const h = await hanko.run(H => H.wordHTML(H.WORDS.find(w => w.j === 'あい')));
  expect(h).toContain('(« amour »)');
  expect(h).not.toContain('ai,');
  const k = await hanko.run(H => H.wordHTML(H.WORDS.find(w => w.t.includes('き') && H.canRead(w))));
  expect(k).toMatch(/\([a-z]+, « /);
});

test('quiz inchangé : la question r2k sur か affiche toujours « ka »', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko);
  await hanko.run(H => {
    H.S.learned['か'].box = 4;
    H.ses.queue[H.ses.i] = { c: 'か', type: 'r2k' };
    H.render();
  });
  await expect(page.locator('.prompt .pr')).toHaveText('ka');
});

test('correction d’une erreur : le mot cité garde son romaji', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko);
  await hanko.run(H => {
    for (const L of Object.values(H.S.learned)) L.box = 4; // tous les kana appris sont bien sus
    H.ses.queue[H.ses.i] = { c: 'か', type: 'k2r', o: ['か', 'さ', 'す', 'そ'] };
    H.render();
  });
  await page.locator('.opt[data-i="1"]').click();
  await expect(page.locator('.fb .note')).toContainText('Retiens-le avec');
  await expect(page.locator('.fb .note')).toHaveText(/Retiens-le avec \S+ \([a-z]+, «\s/);
});
