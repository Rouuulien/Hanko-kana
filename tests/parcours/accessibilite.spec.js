// Accessibilité : règles WCAG 2.2 AA d'axe sur chaque écran, retour lu par VoiceOver, repère de lecture après un
// changement d'écran, petits écrans (320 px : iPhone SE en affichage agrandi).
import { createRequire } from 'node:module';
import { test, expect } from '../helpers/hanko.js';
import { finirQuiz } from '../helpers/joueur.js';
import { REAL, ouvrir } from './_commun.js';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
/** Règles non respectées sur l'écran affiché, « règle : premier élément ». */
async function fautes(page) {
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
  // les animations d'entrée sont finies : une opacité en cours fausserait les contrastes
  await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))));
  return page.evaluate(async () => {
    const r = await window.axe.run(document, {
      resultTypes: ['violations'],
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    });
    return r.violations.map(v => `${v.id} : ${v.nodes[0].target}`);
  });
}
const TOUT = { ...REAL, unlock: true };

test('aucune faute d’accessibilité sur les écrans du jeu', async ({ hanko }) => {
  await hanko.page.emulateMedia({ reducedMotion: 'reduce' });
  await hanko.page.setViewportSize({ width: 390, height: 844 });
  const page = (await hanko.open({ state: TOUT })).page;
  const vu = {};
  const note = async nom => (vu[nom] = await fautes(page));
  await note('accueil');
  for (const t of ['path', 'sheet', 'words', 'mots', 'rush', 'brush']) {
    await ouvrir(page, t);
    await note(t);
  }
  await ouvrir(page, 'duel');
  await note('duel');
  await page.locator('header [data-act="settings"]').click();
  await note('réglages');
  await page.locator('[data-act="refaire"]').click();
  await note('point de départ');
  await page.locator('[data-act="depart"][data-v="h"]').click();
  await note('vérification');
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 1;
    H.render();
  });
  await page.locator('.nspa button').click();
  await expect(page.locator('.dep-g')).toBeVisible();
  await note('bilan');
  await page.locator('[data-act="depzero"]').click();
  await page.locator('header [data-act="settings"]').click();
  await page.locator('.set [data-act="home"]').click();
  await ouvrir(page, 'home');
  await page.locator('.hero [data-act="lesson"]').click();
  await note('fiche');
  await page.locator('[data-act="go"]').first().click();
  await note('quiz');
  await page.locator('.opt').first().click();
  await note('réponse');
  await page.locator('[data-act="quit"]').click();
  await ouvrir(page, 'words');
  await page.locator('[data-act="wface"][data-v="scenes"]').click();
  await page.locator('[data-act="scene"]').first().click();
  await note('scène, Découvre');
  await page.locator('.etapes [data-n="1"]').click();
  await note('scène, Retiens');
  await page.locator('.etapes [data-n="2"]').click();
  await note('scène, Réponds');
  await page.locator('.opt').first().click();
  await note('scène, réponse');
  await page.locator('[data-act="quit"]').click();
  await page.locator('[data-act="scene"][data-id="d-prix"]').click();
  await page.locator('.etapes [data-n="2"]').click();
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 1;
    H.render();
  });
  await expect(page.locator('.opt.px')).toHaveCount(4);
  await note('prix entendu');
  await page.locator('.opt').first().click();
  await note('prix, réponse');
  await page.locator('[data-act="quit"]').click();
  await page.locator('[data-act="wface"][data-v="mots"]').click();
  await page.locator('.th:enabled').first().click();
  await note('thème de mots');
  await page.locator('.words > .btn').click();
  await note('mot, fiche');
  await hanko.run(H => {
    H.ses.ci = H.ses.items.length - 1;
    H.render();
  });
  await page.locator('[data-act="go"]').click();
  await note('mot, question');
  await page.locator('.opt').first().click();
  await note('mot, réponse');
  for (const type of ['vson', 'vmot']) {
    await hanko.run((H, t) => {
      Object.assign(H.ses, { ans: null });
      H.ses.queue[H.ses.i].type = t;
      H.render();
    }, type);
    await note(`mot, ${type}`);
  }
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 1;
    H.render();
  });
  await page.locator('.opt').first().click();
  await hanko.run(H => {
    H.ses.queue.length = H.ses.i + 1; // une erreur ne revient pas : fin de la séance
  });
  await page.locator('#nb').click();
  await expect(page.locator('h1')).toContainText('de plus');
  await note('mots, fin');
  await page.locator('.gacts .gh').click();
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  await note('rafale');
  await page.locator('[data-act="rquit"]').click();
  await ouvrir(page, 'brush');
  await page.locator('[data-act="bstart"]').click();
  await note('pinceau');
  expect(Object.fromEntries(Object.entries(vu).filter(([, f]) => f.length))).toEqual({});
});

test('aucune faute sur la fin d’une leçon et la fin d’une étape', async ({ hanko }) => {
  await hanko.page.emulateMedia({ reducedMotion: 'reduce' });
  const page = (await hanko.open({ state: { ...REAL, draw: false, ear: false } })).page;
  for (const reste of [1, 0]) {
    // il manque une leçon de plus que `reste` à « Hiragana · les bases »
    await hanko.run((H, reste) => {
      const l = H.UNITS[0].lessons;
      H.S.done = Object.fromEntries(l.slice(0, l.length - reste - 1).map(x => [x.id, true]));
      H.render();
    }, reste);
    await ouvrir(page, 'home');
    await page.locator('.hero [data-act="lesson"]').click();
    await page.locator('[data-act="go"]').first().click();
    await hanko.run(H => {
      H.ses.i = H.ses.queue.length - 1;
      H.render();
    });
    await finirQuiz(hanko);
    await expect(page.locator('.gpas')).toContainText(reste ? 'Encore 1 leçon avant les dialogues' : '10 / 10');
    expect(await fautes(page), `reste ${reste}`).toEqual([]);
    await page.locator('.gres [data-act="home"]').first().click();
  }
  // les bases finies : la première scène, à l'Accueil et dans le Parcours
  await ouvrir(page, 'home');
  await expect(page.locator('.hero-s')).toBeVisible();
  expect(await fautes(page), 'accueil, scène').toEqual([]);
  await ouvrir(page, 'path');
  await expect(page.locator('.halte.cur')).toBeVisible();
  expect(await fautes(page), 'parcours, scène').toEqual([]);
});

test('après une réponse, le bouton Continuer annonce le résultat', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.locator('.hero [data-act="lesson"]').click();
  await page.locator('[data-act="go"]').first().click();
  const faux = await hanko.run(H => H.ses.queue[0].o.findIndex(c => c !== H.ses.queue[0].c));
  await page.locator(`.opt[data-i="${faux}"]`).click();
  await expect(page.locator('#nb')).toBeFocused();
  await expect(page.locator('#nb')).toHaveAccessibleDescription(/Pas tout à fait\..*Réponse/);
});

test('un nouvel écran est annoncé par son titre ; un simple réaffichage garde le bouton touché', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  const actif = () =>
    page.evaluate(() => {
      const e = document.activeElement;
      return e.dataset.v || e.dataset.id || e.textContent.trim();
    });
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true); // rien au démarrage
  await page.locator('header [data-act="settings"]').click();
  expect(await actif()).toBe('Réglages');
  await page.locator('.set [data-act="home"]').click();
  await ouvrir(page, 'rush');
  await page.locator('[data-k="rsc"][data-v="k"]').click(); // réglage : même écran, réaffiché
  expect(await actif()).toBe('k');
  await ouvrir(page, 'sheet');
  expect(await actif()).toBe('Tableau');
});

test('320 px : le chrono de Rafale et du Pinceau tient en entier', async ({ hanko }) => {
  await hanko.page.setViewportSize({ width: 320, height: 568 });
  const page = (await hanko.open({ state: REAL })).page;
  for (const [mode, go, sel, quitte] of [
    ['rush', 'rstart', '#rt', 'rquit'],
    ['brush', 'bstart', '#bt', 'bquit'],
  ]) {
    await ouvrir(page, mode);
    await page.locator(`[data-act="${go}"]`).click();
    const x = await page.locator(sel).evaluate(e => {
      const r = document.createRange();
      r.selectNodeContents(e);
      return r.getBoundingClientRect().left;
    });
    expect(x).toBeGreaterThanOrEqual(8);
    await page.locator(`[data-act="${quitte}"]`).click();
  }
});

test('au doigt, pas d’anneau de focus sur un bouton que l’appli rend actif ; au clavier, il reste', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'sheet');
  const doigt = () =>
    page.evaluate(() =>
      document.body.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })),
    );
  const anneau = () => page.locator('.kc .x').evaluate(e => getComputedStyle(e).outlineStyle);
  // l'appli rend la croix active après l'ouverture ; Chromium n'affiche l'anneau qu'après une touche du clavier
  await page.keyboard.press('Shift');
  await doigt();
  await hanko.run(H => H.openCard('あ'));
  await expect(page.locator('.kc .x')).toBeFocused();
  expect(await anneau()).toBe('none');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('.kc .x')).toBeFocused();
  expect(await anneau()).toBe('solid');
});
