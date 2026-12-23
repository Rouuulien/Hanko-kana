// Point de départ (docs/superpowers/specs/2026-12-23-entrainer-depart-design.md) : première ouverture, vérification de
// ce qui est déjà su, bilan, et reprise depuis les Réglages.
import { test, expect, T0 } from '../helpers/hanko.js';
import { REAL } from './_commun.js';

/** Répond à toute la vérification ; les lignes de `rates` sont ratées (« Je ne sais pas » ou mauvais choix). */
async function verifie(hanko, rates = []) {
  const page = hanko.page;
  await page.clock.resume(); // la question suivante arrive seule, après une courte pause
  while ((await hanko.run(H => H.view)) === 'quiz') {
    const i = await hanko.run(H => H.ses.i);
    const Q = await hanko.run(H => H.ses.queue[H.ses.i]);
    if (!rates.includes(Q.l)) await page.locator(`.opt[data-i="${Q.o.indexOf(Q.c)}"]`).click();
    else if (Q.type === 'k2r') await page.locator('.nspa button').click();
    else await page.locator(`.opt[data-i="${Q.o.findIndex(x => x !== Q.c)}"]`).click();
    await expect.poll(() => hanko.run(H => (H.ses ? H.ses.i : -1)), { intervals: [50] }).not.toBe(i);
  }
}

test('première ouverture : trois choix ; « Je débute » ouvre la première leçon et ne redemande plus', async ({
  hanko,
}) => {
  const page = (await hanko.open({ neuf: true })).page;
  await expect(page.locator('h1')).toHaveText('Par où commencer ?');
  await expect(page.locator('.dep-c button b')).toHaveText([
    'Je débute',
    'Je connais les hiragana',
    'Je connais aussi les katakana',
  ]);
  await expect(page.locator('.tabbar')).toHaveCount(0);
  await page.locator('[data-act="depart"][data-v="zero"]').click();
  expect(await hanko.run(H => [H.view, H.ses.id])).toEqual(['cards', 'h-a']);
  await page.locator('[data-act="quit"]').click();
  await expect(page.locator('.hero h1')).toHaveText('Voyelles');
  await page.reload();
  await expect(page.locator('.hero h1')).toHaveText('Voyelles');
});

test('« Je connais les hiragana » : 20 questions qui s’enchaînent, huit lignes validées, la leçon qui manque s’ouvre', async ({
  hanko,
}) => {
  const page = (await hanko.open({ neuf: true })).page;
  await page.locator('[data-act="depart"][data-v="h"]').click();
  expect(await hanko.run(H => [H.ses.kind, H.ses.queue.length])).toEqual(['depart', 20]);
  await verifie(hanko, ['h-ra', 'h-wa']);
  await expect(page.locator('h1')).toHaveText('Tu connais déjà 8 lignes sur 10');
  await expect(page.locator('.dep-g > div')).toHaveCount(10);
  await expect(page.locator('.dep-g > .ok')).toHaveCount(8);
  await expect(page.locator('.dep-g [aria-label="Ligne R, à apprendre"]')).toHaveCount(1);
  expect(await hanko.run(H => Object.keys(H.S.learned).length)).toBe(0); // rien n'est validé avant l'accord du joueur
  await expect(page.locator('[data-act="depplus"]')).toHaveCount(0);
  await page.locator('[data-act="depok"]').click();
  expect(await hanko.run(H => [H.view, H.ses.id])).toEqual(['cards', 'h-ra']);
  const S = await hanko.stored();
  expect(Object.keys(S.done)).toHaveLength(8);
  expect(Object.keys(S.learned)).toHaveLength(38);
  expect(S).toMatchObject({ depart: 'h', xp: 0, mix: {} });
  // ses révisions sont étalées : aucune tout de suite
  await page.locator('[data-act="quit"]').click();
  await expect(page.locator('.rev-n')).toHaveText('0');
});

test('tout est connu : on propose de vérifier la suite, qui ouvre ensuite les katakana', async ({ hanko }) => {
  test.slow();
  const page = (await hanko.open({ neuf: true })).page;
  await page.locator('[data-act="depart"][data-v="h"]').click();
  await verifie(hanko);
  await expect(page.locator('h1')).toHaveText('Tu connais tout ça !');
  await expect(page.locator('[data-act="depok"]')).toHaveText('Commencer · Ligne G');
  await expect(page.locator('[data-act="depplus"]')).toContainText('(18 questions)');
  await page.locator('[data-act="depplus"]').click();
  expect(await hanko.run(H => [H.ses.queue.length, Object.keys(H.S.learned).length])).toEqual([18, 46]);
  await verifie(hanko, ['h-ga']);
  await page.locator('[data-act="depok"]').click();
  expect(await hanko.run(H => H.ses.id)).toBe('h-ga');
  expect(Object.keys((await hanko.stored()).done)).toHaveLength(18);
});

test('« Je connais aussi les katakana » : 40 questions, un bilan par écriture', async ({ hanko }) => {
  const page = (await hanko.open({ neuf: true })).page;
  await page.locator('[data-act="depart"][data-v="hk"]').click();
  expect(await hanko.run(H => H.ses.queue.length)).toBe(40);
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 1;
    H.render();
  });
  await page.clock.resume();
  await page.locator('.nspa button').click();
  await expect(page.locator('.dep .sub')).toHaveText(['Hiragana', 'Katakana']);
  await expect(page.locator('.dep-g > div')).toHaveCount(20);
});

test('« Tout reprendre depuis le début » : rien n’est validé', async ({ hanko }) => {
  const page = (await hanko.open({ neuf: true })).page;
  await page.locator('[data-act="depart"][data-v="h"]').click();
  await verifie(hanko, ['h-wa']);
  await page.locator('[data-act="depzero"]').click();
  await expect(page.locator('.hero h1')).toHaveText('Voyelles');
  expect(await hanko.stored()).toMatchObject({ learned: {}, done: {}, depart: 'zero' });
});

test('quitter la vérification : retour au choix, rien de changé ; la question suivante n’arrive pas ailleurs', async ({
  hanko,
}) => {
  const page = (await hanko.open({ neuf: true })).page;
  await page.locator('[data-act="depart"][data-v="h"]').click();
  await page.clock.resume();
  await page.locator('.opt').first().click();
  await page.locator('[data-act="quit"]').click();
  await expect(page.locator('h1')).toHaveText('Par où commencer ?');
  await page.waitForTimeout(900);
  await expect(page.locator('h1')).toHaveText('Par où commencer ?');
});

test('déjà une progression ailleurs : les Réglages, puis l’import remplace l’écran de départ', async ({ hanko }) => {
  const page = (await hanko.open({ neuf: true })).page;
  await page.locator('.dep-r button').click();
  await expect(page.locator('.set h1')).toHaveText('Réglages');
  await page.locator('#impt').fill(JSON.stringify(REAL));
  await page.locator('#imp button').click();
  await page.locator('.set [data-act="home"]').first().click();
  await expect(page.locator('.hero')).toBeVisible();
  await expect(page.locator('.dep')).toHaveCount(0);
});

test('Réglages, « Vérifier ce que je connais » : ajoute sans rien retirer ; « Ne rien changer » n’ajoute rien', async ({
  hanko,
}) => {
  test.slow(); // deux vérifications complètes
  const avant = { あ: { box: 5, due: T0 + 9e8 }, い: { box: 1, due: T0 - 1, lapse: 5 } };
  const page = (await hanko.open({ state: { learned: avant, done: { 'h-a': true }, xp: 40, streak: 2 } })).page;
  const lance = async () => {
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="refaire"]').click();
    await expect(page.locator('.dep-c button')).toHaveCount(2); // « Je débute » n'a plus de sens ici
    await page.locator('[data-act="depart"][data-v="h"]').click();
    await verifie(hanko, ['h-wa']);
  };
  await lance();
  await expect(page.locator('[data-act="depzero"]')).toHaveText('Ne rien changer');
  await page.locator('[data-act="depzero"]').click();
  expect(await hanko.run(H => Object.keys(H.S.learned).length)).toBe(2);
  await lance();
  await page.locator('[data-act="depok"]').click();
  const S = await hanko.stored();
  expect(S.learned['あ']).toEqual(avant['あ']);
  expect(S.learned['い']).toEqual(avant['い']);
  expect(Object.keys(S.done)).toHaveLength(9);
  expect(S.xp).toBe(40);
});

test('clavier : les touches 1 à 4 répondent ; Entrée ne saute pas de question', async ({ hanko }) => {
  const page = (await hanko.open({ neuf: true })).page;
  await page.locator('[data-act="depart"][data-v="h"]').click();
  await page.clock.resume();
  await page.keyboard.press('2');
  await page.keyboard.press('Enter'); // la suite arrive seule
  await page.waitForTimeout(1000);
  expect(await hanko.run(H => H.ses.i)).toBe(1);
});
