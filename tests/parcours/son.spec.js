// Le son : fichiers audio joués par Web Audio, voix de l'appareil en secours.
import { test, expect } from '../helpers/hanko.js';
import { REAL, ouvrir } from './_commun.js';
import { forcer, ouvrirQuiz, repondre, repondreSansContinuer } from '../helpers/joueur.js';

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
    // sur le prototype : WebKit ignore une méthode posée directement sur speechSynthesis
    const SS = Object.getPrototypeOf(speechSynthesis);
    SS.getVoices = () => (v ? [{ lang: 'ja-JP', name: 'Test' }] : []);
    SS.speak = u => window.__dit.push(u.text);
    SS.cancel = () => {};
    // WebKit de Playwright (Linux) n'a pas de moteur de voix : une phrase factice suffit à suivre ce qui est dit.
    window.SpeechSynthesisUtterance = function (text) {
      this.text = text;
    };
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

test('combinaison ou son étranger : la voix de l’appareil, pas le fichier de synthèse ; un kana enregistré garde son fichier', async ({
  hanko,
}) => {
  const { page, erreurs, joue, dit } = await ecoute(hanko, { voix: true });
  await ouvrir(page, 'sheet');
  await page.locator('.cell[data-t="きゃ"]').click();
  await expect.poll(dit).toEqual(['きゃ']);
  await page.locator('.cell[data-t="あ"]').click();
  await expect.poll(joue).toEqual(['audio/3042.mp3']);
  await page.locator('.sheet [data-act="tab"][data-id="k"]').click();
  await page.locator('.cell[data-t="ファ"]').click();
  await expect.poll(dit).toEqual(['きゃ', 'ファ']);
  expect(await joue()).toEqual(['audio/3042.mp3']);
  expect(erreurs).toEqual([]);
});

test('combinaison sans voix japonaise sur l’appareil : son fichier en secours', async ({ hanko }) => {
  const { page, erreurs, joue, dit } = await ecoute(hanko);
  await ouvrir(page, 'sheet');
  await page.locator('.cell[data-t="きゃ"]').click();
  await expect.poll(joue).toEqual(['audio/304d-3083.mp3']);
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

test('sans voix japonaise : Écouter et questions « à l’oreille » quand même ; réglage actif', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko);
  await forcer(hanko, 'k2r');
  await repondreSansContinuer(hanko, true);
  await expect(page.locator('.prompt [data-act="say"]')).toBeVisible();
  await page.locator('#nb').click();
  await forcer(hanko, 'ear');
  await expect(page.locator('.ear')).toBeVisible();
  await hanko.run(H => {
    H.S.ear = true;
  });
  await page.goto('/?hook');
  await page.locator('header [data-act="settings"]').click();
  const tg = page.locator('label.tg', { hasText: 'Exercices d’écoute' });
  await expect(tg).toContainText('Voix enregistrées, aussi hors ligne');
  await expect(tg.locator('input')).toBeEnabled();
});

test('exercices d’écoute coupés : aucune question « à l’oreille », Écouter toujours là', async ({ hanko }) => {
  const page = (await hanko.open({ state: { ...REAL, ear: false } })).page;
  await page.locator('.hero [data-act="lesson"]').click();
  await expect(page.locator('.card [data-act="say"]')).toBeVisible();
  await page.locator('[data-act="go"]').first().click();
  expect(await hanko.run(H => H.ses.queue.filter(q => q.type === 'ear').length)).toBe(0);
  for (let i = 0; i < 40 && (await hanko.run(H => H.view)) === 'quiz'; i++) {
    expect(await hanko.run(H => H.ses.queue[H.ses.i].type)).not.toBe('ear');
    await repondre(hanko);
  }
});

test('Réglages : carte Sources (voix et tracés)', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.locator('header [data-act="settings"]').click();
  const c = page.locator('.scard', { has: page.locator('h2', { hasText: 'Sources' }) });
  for (const t of ['Fukujinzuke', 'Lingua Libre', 'Kokoro', 'KanjiVG', 'CC BY-SA 4.0'])
    await expect(c).toContainText(t);
});

test('iPhone : un contexte audio « interrupted » (appel, arrière-plan) est relancé au toucher', async ({ hanko }) => {
  await hanko.page.addInitScript(() => {
    window.__resume = 0;
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'interrupted' });
    const r = AudioContext.prototype.resume;
    AudioContext.prototype.resume = function () {
      window.__resume++;
      return r.call(this);
    };
  });
  const { page } = await ecoute(hanko);
  await ouvrir(page, 'sheet');
  await page.locator('.cell[data-t="あ"]').click();
  await page.locator('.cell[data-t="い"]').click();
  expect(await page.evaluate(() => window.__resume)).toBe(2);
});

test('iPhone : les voix passent même interrupteur silencieux (session audio « playback »)', async ({ hanko }) => {
  await hanko.page.addInitScript(() => {
    Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } });
  });
  const { page, joue } = await ecoute(hanko);
  await ouvrir(page, 'sheet');
  await page.locator('.cell[data-t="あ"]').click();
  await expect.poll(joue).toEqual(['audio/3042.mp3']);
  expect(await page.evaluate(() => navigator.audioSession.type)).toBe('playback');
});

test('iPhone : une combinaison dite par la voix de l’appareil demande aussi la session audio « playback »', async ({
  hanko,
}) => {
  await hanko.page.addInitScript(() => {
    Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } });
  });
  const { page, dit } = await ecoute(hanko, { voix: true });
  await ouvrir(page, 'sheet');
  await page.locator('.cell[data-t="きゃ"]').click();
  await expect.poll(dit).toEqual(['きゃ']);
  expect(await page.evaluate(() => navigator.audioSession.type)).toBe('playback');
});

test('iPhone : les petits sons du jeu reprennent aussi après un appel (contexte « interrupted »)', async ({
  hanko,
}) => {
  await hanko.page.addInitScript(() => {
    window.__relances = 0;
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'interrupted' });
    AudioContext.prototype.resume = async function () {
      window.__relances++;
    };
  });
  const page = (await hanko.open({ state: { ...REAL, ear: false } })).page;
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  await page.keyboard.press('ArrowRight'); // « Passer » : son d'erreur du jeu
  expect(await page.evaluate(() => window.__relances)).toBeGreaterThan(0);
});
