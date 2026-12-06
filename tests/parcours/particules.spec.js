// Particules (docs/superpowers/specs/2026-12-06-particules-design.md) : l'unité « Les particules » du Parcours
// (fiches, phrases à trou, lectures de は) et le mode « Particules » d'Entraîner.
import { test, expect } from '../helpers/hanko.js';
import { ouvrir } from './_commun.js';

test.use({ viewport: { width: 390, height: 844 } });

/** Index du bon choix de la question affichée (phrase à trou ou lecture de は). */
const bonIndex = hanko =>
  hanko.run(H => {
    const Q = H.ses.queue[H.ses.i];
    const bon = Q.type === 'part' ? H.PHRASE[Q.c].p : H.LECTURE[Q.c].r;
    return Q.o.indexOf(bon);
  });
/** Répond juste (ou faux) à la question affichée, puis continue. */
async function repond(hanko, juste = true) {
  const i = await bonIndex(hanko);
  const choisi = juste ? i : (i + 1) % 3;
  await hanko.page.locator('.opts .opt').nth(choisi).click();
  await hanko.page.locator('[data-act="next"]').click();
}

test('l’unité « Les particules » suit « Hiragana · lire des mots » ; les katakana ne sont pas bloqués', async ({
  hanko,
}) => {
  await hanko.open();
  const r = await hanko.run(H => {
    const ids = H.UNITS.map(u => u.id);
    const L = H.LES['p-wa-ga'];
    const avant = H.unlocked(L);
    H.S.done['h-long'] = true;
    return {
      ids,
      avant,
      apres: H.unlocked(L),
      titre: H.UNITS[ids.indexOf('hp')].t,
      leçons: H.UNITS[ids.indexOf('hp')].lessons.map(l => l.id),
    };
  });
  expect(r.ids.indexOf('hp')).toBe(r.ids.indexOf('h4') + 1);
  expect(r.titre).toBe('Les particules');
  expect(r.leçons).toEqual(['p-wa-ga', 'p-o-mo', 'p-e-ni', 'p-de-to', 'p-no-ka']);
  expect([r.avant, r.apres]).toEqual([false, true]);
  // katakana : la première leçon s'ouvre toujours quand la première unité des hiragana est faite
  const k = await hanko.run(H => {
    for (const l of H.UNITS[0].lessons) H.S.done[l.id] = true;
    return H.unlocked(H.UNITS.find(u => u.id === 'k1').lessons[0]);
  });
  expect(k).toBe(true);
});

test('fiches de « は et が » : la particule en grand, deux exemples écoutables avec leur traduction', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: { learned: {}, unlock: true, goal: 0 } })).page;
  await ouvrir(page, 'path');
  await page.locator('[data-act="lesson"][data-id="p-wa-ga"]').click();
  await expect(page.locator('.card.notion .pk')).toHaveText('は');
  const ex = page.locator('.nexs .nex');
  await expect(ex).toHaveCount(2);
  await expect(ex.first()).toHaveAttribute('data-act', 'say');
  await expect(ex.first().locator('.pt')).toHaveText('は');
  await expect(ex.first().locator('.f')).toHaveText('Je suis étudiant.');
});

test('quiz de la leçon : phrases à trou avec traduction, correction expliquée, lectures de は, leçon faite', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: { learned: {}, unlock: true, goal: 0 } })).page;
  await ouvrir(page, 'path');
  await page.locator('[data-act="lesson"][data-id="p-wa-ga"]').click();
  await page.locator('.skip [data-act="go"]').click();
  const q = await hanko.run(H => H.ses.queue.map(x => x.type));
  expect(q.filter(t => t === 'part')).toHaveLength(8);
  expect(q.filter(t => t === 'pread')).toHaveLength(3);
  // première question : phrase à trou
  await expect(page.locator('.ask')).toHaveText('Choisis la particule');
  await expect(page.locator('.psent .trou')).toHaveCount(1);
  await expect(page.locator('.ptr')).not.toBeEmpty();
  await expect(page.locator('.opts .opt')).toHaveCount(3);
  // une erreur : la bonne particule, le « pourquoi », la question revient avec les mêmes choix
  const avant = await hanko.run(H => ({ c: H.ses.queue[0].c, o: [...H.ses.queue[0].o] }));
  const i = await bonIndex(hanko);
  await page
    .locator('.opts .opt')
    .nth((i + 1) % 3)
    .click();
  await expect(page.locator('.fb.bad')).toBeVisible();
  const why = await hanko.run((H, c) => H.PHRASE[c].why, avant.c);
  await expect(page.locator('.fb .note')).toContainText(why);
  await expect(page.locator('.opts .opt').nth(i)).toHaveClass(/\bok\b/);
  const fin = await hanko.run(H => H.ses.queue[H.ses.queue.length - 1]);
  expect([fin.c, fin.o, fin.retry]).toEqual([avant.c, avant.o, true]);
  await page.locator('[data-act="next"]').click();
  // jusqu'à la première lecture de は
  while ((await hanko.run(H => H.ses.queue[H.ses.i].type)) !== 'pread') await repond(hanko);
  await expect(page.locator('.ask')).toHaveText('Comment se lit le は souligné ?');
  await expect(page.locator('.psent u')).toHaveText('は');
  await expect(page.locator('.opts .opt')).toHaveText(['1ha', '2wa']);
  // la suite, juste, jusqu'au bout
  while (await hanko.run(H => H.view === 'quiz')) await repond(hanko);
  await expect(page.locator('h1')).toHaveText('Leçon terminée');
  expect(await hanko.run(H => H.S.done['p-wa-ga'])).toBe(true);
});

/** Ouvre le mode Particules de l'onglet Entraîner. */
async function modeParticules(page) {
  await ouvrir(page, 'train');
  await page.locator('[data-act="page"][data-id="part"]').first().click();
}

test('Entraîner, Particules : désactivé sans leçon de particules faite, avec la phrase qui explique', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: { learned: {}, goal: 0 } })).page;
  await modeParticules(page);
  await expect(page.locator('.seg [data-id="part"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-act="pstart"]')).toBeDisabled();
  await expect(page.locator('.rset')).toContainText(
    'Termine la première leçon de l’unité Les particules pour t’entraîner.',
  );
});

test('Entraîner, Particules : douze questions sur は et が, une erreur pèse sur la phrase, les ratées aux résultats', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: { learned: {}, done: { 'p-wa-ga': true }, goal: 0 } })).page;
  await modeParticules(page);
  await expect(page.locator('.rset')).toContainText('は, が');
  await page.locator('[data-act="pstart"]').click();
  const q = await hanko.run(H =>
    H.ses.queue.map(x => ({ type: x.type, p: x.type === 'part' ? H.PHRASE[x.c].p : null, n: x.o.length })),
  );
  expect(q).toHaveLength(12);
  expect(q.some(x => x.type === 'pread')).toBe(true);
  for (const x of q.filter(x => x.type === 'part')) {
    expect(['は', 'が']).toContain(x.p);
    expect(x.n).toBe(3);
  }
  // jusqu'à la première phrase à trou, ratée exprès
  while ((await hanko.run(H => H.ses.queue[H.ses.i].type)) !== 'part') await repond(hanko);
  await expect(page.locator('.ptr')).not.toBeEmpty();
  const c = await hanko.run(H => H.ses.queue[H.ses.i].c);
  await repond(hanko, false);
  expect(await hanko.run((H, c) => H.S.part[c].n, c)).toBe(1);
  // la suite, juste, jusqu'aux résultats : la phrase ratée est à retravailler, à écouter
  while (await hanko.run(H => H.view === 'quiz')) await repond(hanko);
  await expect(page.locator('h1')).toHaveText('Entraînement terminé');
  const plein = await hanko.run((H, c) => H.PHRASE[c].j.replace('_', H.PHRASE[c].p), c);
  await expect(page.locator('.gmiss .mk.mkp')).toHaveCount(1);
  await expect(page.locator('.gmiss .mk.mkp span')).toHaveText(plein);
  await expect(page.locator('.gmiss .mk.mkp')).toHaveAttribute('data-act', 'say');
  await expect(page.locator('.gacts [data-act="pstart"]')).toHaveText('Rejouer');
  // la reprise juste après la correction ne compte pas : la phrase garde son poids et reviendra plus souvent
  expect(await hanko.run((H, c) => H.S.part[c].n, c)).toBe(1);
});
