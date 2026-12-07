// Dialogues (docs/superpowers/specs/2026-12-07-dialogues-design.md) : onglet, scènes, exercices, révisions.
import { test, expect } from '../helpers/hanko.js';
import { REAL } from './_commun.js';

test('son de secours : une réplique sans fichier est dite par la voix de l’appareil, sans « @ »', async ({ hanko }) => {
  await hanko.page.addInitScript(() => {
    window.__dit = [];
    const SS = Object.getPrototypeOf(speechSynthesis);
    SS.getVoices = () => [{ lang: 'ja-JP', name: 'Test' }];
    SS.speak = u => window.__dit.push(u.text);
    SS.cancel = () => {};
    window.SpeechSynthesisUtterance = function (text) {
      this.text = text;
    };
  });
  await hanko.page.route('**/audio/**', r => r.fulfill({ status: 404, body: '' }));
  const page = (await hanko.open({ state: REAL })).page;
  await hanko.run(H => H.say('@d-konbini-02'));
  await expect.poll(() => page.evaluate(() => window.__dit)).toEqual(['ふくろはいりますか。']);
});

const H1 = ['h-a', 'h-ka', 'h-sa', 'h-ta', 'h-na', 'h-ha', 'h-ma', 'h-ya', 'h-ra', 'h-wa'];
/** Vraie sauvegarde, unité h1 faite ou non, scènes déjà faites ; ouvre l'onglet Dialogues. */
async function dialogues(hanko, { h1 = true, scenes = {}, dial = {} } = {}) {
  const done = Object.fromEntries(Object.entries(REAL.done).filter(([k]) => !H1.includes(k)));
  if (h1) for (const id of H1) done[id] = true;
  const page = (await hanko.open({ state: { ...REAL, done, scenes, dial } })).page;
  await page.locator('.tabbar [data-act="page"][data-id="words"]').click();
  return page;
}

test('onglet Dialogues : faces Scènes (par défaut) et Mots ; Mots montre la liste de mots inchangée', async ({
  hanko,
}) => {
  const page = await dialogues(hanko);
  await expect(page.locator('.tabbar [data-id="words"]')).toContainText('Dialogues');
  await expect(page.locator('.top h1.tabt')).toHaveText('Dialogues');
  const faces = page.locator('.words .seg [data-act="wface"]');
  await expect(faces).toHaveText(['Scènes', 'Mots']);
  await expect(page.locator('.words .seg [aria-pressed="true"]')).toHaveText('Scènes');
  await expect(page.locator('.scs .sc')).toHaveCount(6);
  await expect(page.locator('.scs .sc').first()).toContainText('Bonjour !');
  await expect(page.locator('.wgrid')).toHaveCount(0);
  await faces.nth(1).click();
  await expect(page.locator('.words .seg [aria-pressed="true"]')).toHaveText('Mots');
  await expect(page.locator('.wgrid .wd').first()).toBeVisible();
  await expect(page.locator('.scs')).toHaveCount(0);
});

test('scènes fermées avant la fin de « Hiragana · les bases », ouvertes ensuite', async ({ hanko }) => {
  const page = await dialogues(hanko, { h1: false });
  await expect(page.locator('.words')).toContainText('Termine « Hiragana · les bases » dans le Parcours');
  await expect(page.locator('.scs .sc:disabled')).toHaveCount(6);
  await page.locator('.scs .sc').first().click({ force: true });
  expect(await hanko.run(H => H.view)).toBe('home');
  await hanko.run((H, ids) => {
    for (const id of ids) H.S.done[id] = true;
    H.render();
  }, H1);
  await expect(page.locator('.scs .sc:enabled')).toHaveCount(6);
  await expect(page.locator('.words')).not.toContainText('Termine « Hiragana');
});

test('une scène faite porte le sceau et « Faite n fois »', async ({ hanko }) => {
  const page = await dialogues(hanko, { scenes: { 'd-konbini': { n: 2, at: 1 }, 'd-bonjour': { n: 1, at: 1 } } });
  await expect(page.locator('.sc[data-id="d-konbini"] .fait')).toHaveText('Faite 2 fois');
  await expect(page.locator('.sc[data-id="d-konbini"] .fait svg')).toHaveCount(1);
  await expect(page.locator('.sc[data-id="d-bonjour"] .fait')).toHaveText('Faite');
  await expect(page.locator('.sc[data-id="d-prix"] .fait')).toHaveCount(0);
});

test('toucher une carte lance la scène (vue quiz, kind scene)', async ({ hanko }) => {
  const page = await dialogues(hanko);
  await page.locator('.sc[data-id="d-konbini"]').click();
  expect(await hanko.run(H => [H.view, H.ses.kind, H.ses.id, H.ses.queue.length])).toEqual([
    'quiz',
    'scene',
    'd-konbini',
    8,
  ]);
});
