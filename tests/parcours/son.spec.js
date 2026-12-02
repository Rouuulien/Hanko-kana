// Le son : fichiers audio joués par Web Audio, voix de l'appareil en secours.
import { test, expect } from '../helpers/hanko.js';
import { REAL, ouvrir } from './_commun.js';

/** Note ce qui est joué (`__joue` : fichiers) et dit (`__dit` : voix de l'appareil), sans haut-parleur.
 *  `voix` : l'appareil a une voix japonaise. */
async function ecoute(hanko, { voix = false } = {}) {
  await hanko.page.addInitScript(v => {
    window.__joue = [];
    window.__dit = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__joue.push(this.__url);
      return start.apply(this, a);
    };
    speechSynthesis.getVoices = () => (v ? [{ lang: 'ja-JP', name: 'Test' }] : []);
    speechSynthesis.speak = u => window.__dit.push(u.text);
  }, voix);
  const page = (await hanko.open({ state: REAL })).page;
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  return {
    page,
    erreurs,
    joue: () => page.evaluate(() => window.__joue),
    dit: () => page.evaluate(() => window.__dit),
  };
}

test('Tableau : toucher un katakana joue le fichier de son hiragana, sans voix d’appareil', async ({ hanko }) => {
  const { page, erreurs, joue, dit } = await ecoute(hanko);
  await ouvrir(page, 'sheet');
  await page.locator('.sheet [data-act="tab"][data-id="k"]').click();
  await page.locator('.cell[data-t="ア"]').click();
  await expect.poll(joue).toEqual(['audio/3042.mp3']);
  expect(await dit()).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('fichier introuvable : la voix de l’appareil prend le relais', async ({ hanko }) => {
  await hanko.page.route('**/audio/**', r => r.fulfill({ status: 404, body: '' }));
  const { page, erreurs, joue, dit } = await ecoute(hanko, { voix: true });
  await ouvrir(page, 'sheet');
  await page.locator('.cell[data-t="あ"]').click();
  await expect.poll(dit).toEqual(['あ']);
  expect(await joue()).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('appuis rapides : seul le dernier son joue', async ({ hanko }) => {
  const { page, joue } = await ecoute(hanko);
  await ouvrir(page, 'sheet');
  await page.evaluate(() => {
    document.querySelector('.cell[data-t="あ"]').click();
    document.querySelector('.cell[data-t="い"]').click();
  });
  await expect.poll(joue).toEqual(['audio/3044.mp3']);
  await page.waitForTimeout(300);
  expect(await joue()).toEqual(['audio/3044.mp3']);
});

test('say sans texte : rien, aucune erreur', async ({ hanko }) => {
  const { erreurs, joue, dit } = await ecoute(hanko, { voix: true });
  await hanko.run(H => H.say(undefined));
  await hanko.page.waitForTimeout(200);
  expect(await joue()).toEqual([]);
  expect(await dit()).toEqual([]);
  expect(erreurs).toEqual([]);
});
