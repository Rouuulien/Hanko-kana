// Parcours d'un joueur : première leçon, révisions, test d'unité.
import { test, expect, T0, HOUR } from '../helpers/hanko.js';
import { finirQuiz, repondreSansContinuer } from '../helpers/joueur.js';
import { REAL, ouvrir } from './_commun.js';

test('premier lancement → première leçon → résultat → progression conservée au rechargement', async ({ hanko }) => {
  const errors = [];
  hanko.page.on('pageerror', e => errors.push(e.message));
  const page = (await hanko.open()).page;
  await expect(page.locator('.hero h1')).toHaveText('Voyelles');
  await page.locator('.hero [data-act="lesson"]').click();

  // Fiches de découverte : 5 voyelles, avec l'ordre des traits animé.
  for (const c of ['あ', 'い', 'う', 'え', 'お']) {
    await expect(page.locator('.card .pk')).toHaveText(c);
    await expect(page.locator('#tm svg.model')).toBeVisible();
    await page.locator('.cnav [data-act]').last().click();
  }
  const types = await finirQuiz(hanko);
  expect(types).toEqual(expect.arrayContaining(['k2r', 'r2k', 'type', 'draw']));
  await expect(page.locator('h1')).toHaveText('Leçon terminée');
  await expect(page.locator('.gacts [data-act="home"]')).toHaveText('Retour'); // ramène sur l'onglet d'origine (ici Accueil)

  const st = await hanko.stored();
  expect(st.done).toEqual({ 'h-a': true });
  expect(st.learned).toEqual(
    Object.fromEntries(['あ', 'い', 'う', 'え', 'お'].map(c => [c, { box: 1, due: T0 + 4 * HOUR }])),
  );
  expect(st).toMatchObject({ streak: 1, last: '2026-01-15', today: '2026-01-15', at: T0 });
  expect(st.xp).toBe(st.todayXp);
  expect(st.xp).toBeGreaterThan(10);

  await page.reload();
  await expect(page.locator('.hero h1')).toHaveText('Ligne K');
  await expect(page.locator('.figs .fig1 b').first()).toHaveText('5 / 224');
  expect(errors).toEqual([]);
});

test('révision des kana échus : une erreur renvoie le kana en boîte 1, les autres montent', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL, now: T0 + 3 * HOUR })).page;
  await expect(page.locator('.rev-n')).toHaveText('4');
  await page.locator('[data-act="review"]').click();
  const first = await hanko.run(H => H.ses.queue[0].c);
  await finirQuiz(hanko, { erreurs: 1 });
  await expect(page.locator('h1')).toHaveText('Révision terminée');
  await expect(page.locator('.mrow .mk')).toHaveCount(1);

  const { learned } = await hanko.stored();
  for (const c of ['お', 'こ', 'け', 'し']) {
    if (c === first) expect(learned[c]).toEqual({ box: 1, due: T0 + 7 * HOUR, lapse: T0 + 3 * HOUR });
    else expect(learned[c]).toEqual({ box: 3, due: T0 + 3 * HOUR + 3 * 864e5 });
  }
  await page.locator('.gacts [data-act="home"]').click();
  await expect(page.locator('.rev-n')).toHaveText('0');
});

/* Tracé refusé : « J’avais juste » reste possible, l'échec n'est donc noté qu'en continuant ou en quittant. */
async function dessinRefuse(hanko) {
  const page = (await hanko.open({ state: REAL, now: T0 + 3 * HOUR })).page;
  await page.locator('[data-act="review"]').click();
  await hanko.run(H => {
    // お (3 traits, à revoir) en premier, à dessiner
    const q = H.ses.queue,
      i = q.findIndex(x => x.c === 'お');
    [q[0], q[i]] = [q[i], q[0]];
    q[0].type = 'draw';
    H.render();
  });
  await repondreSansContinuer(hanko, false); // traits dans le désordre : refusé
  return page;
}
const o = async hanko => (await hanko.stored()).learned.お;
const ECHEC = { box: 1, due: T0 + 7 * HOUR, lapse: T0 + 3 * HOUR };

test('tracé refusé puis « J’avais juste » : compté réussi, aucun échec enregistré', async ({ hanko }) => {
  const page = await dessinRefuse(hanko);
  expect(await o(hanko), 'rien n’est noté tant qu’on peut contester').toEqual(REAL.learned.お);
  await page.locator('[data-act="qself"]').click();
  await page.locator('#nb').click();
  expect(await o(hanko)).toEqual({ box: 3, due: T0 + 3 * HOUR + 3 * 864e5 });
});

test('tracé refusé puis Continuer : l’échec est enregistré', async ({ hanko }) => {
  const page = await dessinRefuse(hanko);
  await page.locator('#nb').click();
  expect(await o(hanko)).toEqual(ECHEC);
});

test('quitter sur un tracé refusé : l’échec est enregistré', async ({ hanko }) => {
  const page = await dessinRefuse(hanko);
  await page.locator('[data-act="quit"]').click();
  expect(await o(hanko)).toEqual(ECHEC);
});

/* Appli mise en arrière-plan : sur iPhone, elle est souvent fermée ensuite sans autre signal. */
const cacher = (page, etat) =>
  page.evaluate(v => {
    Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, etat);

test('appli mise en arrière-plan sur un tracé refusé : l’échec est enregistré', async ({ hanko }) => {
  const page = await dessinRefuse(hanko);
  await cacher(page, 'hidden');
  expect(await o(hanko)).toEqual(ECHEC);
});

test('appli mise en arrière-plan puis reprise, « J’avais juste » : compté réussi, l’échec est retiré', async ({
  hanko,
}) => {
  const page = await dessinRefuse(hanko);
  await cacher(page, 'hidden');
  await cacher(page, 'visible');
  await page.locator('[data-act="qself"]').click();
  await page.locator('#nb').click();
  expect(await o(hanko)).toEqual({ box: 3, due: T0 + 3 * HOUR + 3 * 864e5 });
});

/** Ouvre la fiche de la leçon `id` (les leçons d'avant sont marquées faites), sur son kana n° i. */
async function fiche(hanko, id, i = 0) {
  const page = hanko.page;
  await hanko.run((H, id) => {
    const all = [...H.SL.h, ...H.SL.k],
      n = all.findIndex(l => l.id === id);
    H.S.done = Object.fromEntries(all.slice(0, n).map(l => [l.id, true]));
    H.saveLocal();
  }, id);
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  await page.locator('.hero [data-act="lesson"]').click();
  for (let k = 0; k < i; k++) await page.locator('[data-act="cnext"]').click();
  return page.locator('.qz');
}

test('fiches : le h se prononce, う et ー allongent la voyelle', async ({ hanko }) => {
  await hanko.open({ state: REAL });
  await expect(await fiche(hanko, 'h-ha')).toContainText('Le h se prononce');
  await expect(await fiche(hanko, 'k-ha', 1)).toContainText('Le h se prononce'); // ヒ
  await hanko.page.locator('[data-act="cnext"]').click(); // フ : « fu », il a sa propre astuce
  await expect(hanko.page.locator('.qz')).not.toContainText('Le h se prononce');
  await expect(await fiche(hanko, 'h-a', 2)).toContainText('こう se dit');
  await expect(await fiche(hanko, 'k-a')).toContainText('コーヒー se dit');
  await expect(await fiche(hanko, 'h-a')).not.toContainText('allonge');
});

test('onglet Mots : les voyelles longues sont expliquées', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.locator('.tabbar [data-act="page"][data-id="words"]').click();
  await page.locator('[data-act="wface"][data-v="mots"]').click();
  await expect(page.locator('.wlong')).toContainText('ぎんこう (ginkou) se dit « ginkō »');
});

test('test d’unité réussi : tampon obtenu et score enregistré', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await hanko.run(H => {
    const u = H.UNITS[0];
    for (const l of u.lessons) {
      H.S.done[l.id] = true;
      for (const c of l.items) H.S.learned[c] ||= { box: 2, due: Date.now() + 864e5 };
    }
    H.saveLocal();
  });
  await page.reload();
  await ouvrir(page, 'path');
  await page.locator('[data-act="test"][data-id="h1"]').click();
  await finirQuiz(hanko);
  await expect(page.locator('h1')).toHaveText('Tampon obtenu !');
  expect((await hanko.stored()).tests).toEqual({ h1: 100 });
});
