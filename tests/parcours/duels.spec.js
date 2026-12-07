// Duels : pièges (sosies) dans les quiz habituels, confusions retenues, mode Duels de l'onglet Entraîner.
import { test, expect } from '../helpers/hanko.js';
import { finirQuiz, ouvrirQuiz, repondreSansContinuer } from '../helpers/joueur.js';
import { REAL } from './_commun.js';

/** Pose la question courante du quiz et l'affiche. */
const poser = (hanko, Q) =>
  hanko.run((H, Q) => {
    H.ses.queue[H.ses.i] = Q;
    H.render();
  }, Q);

test('un piège apparaît pour シ : un sosie parmi les quatre options', async ({ hanko }) => {
  await ouvrirQuiz(hanko);
  const tirages = await hanko.run(H => Array.from({ length: 20 }, () => H.opts('シ')));
  const sosies = await hanko.run(H => H.duels.lookalikes('シ'));
  for (const o of tirages) {
    expect(o).toHaveLength(4);
    expect(o).toContain('シ');
    expect(o.some(c => sosies.includes(c))).toBe(true);
  }
});

test('une erreur sur un sosie connu est notée et annoncée', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko); // leçon de la ligne T : ち est dans la session, さ est appris
  await poser(hanko, { c: 'さ', type: 'r2k', o: ['さ', 'ち', 'か', 'す'] });
  await page.locator('.opt[data-i="1"]').click();
  await expect(page.locator('.fb .note')).toContainText('Tu l’as confondu avec ち : ils iront dans tes duels.');
  expect(await hanko.run(H => H.S.mix['さ|ち'].n)).toBe(1);
});

test('un sosie jamais vu choisi au hasard n’est pas noté', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko); // り : ni appris, ni dans la leçon
  await poser(hanko, { c: 'い', type: 'k2r', o: ['い', 'り', 'か', 'す'] });
  await page.locator('.opt[data-i="1"]').click();
  await expect(page.locator('.fb')).toHaveClass(/\bbad\b/);
  await expect(page.locator('.fb .note')).not.toContainText('duels');
  expect(await hanko.run(H => H.S.mix)).toEqual({});
});

test('une erreur sans rapport n’est pas notée', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko);
  await poser(hanko, { c: 'シ', type: 'k2r', o: ['シ', 'ツ', 'ミ', 'ノ'] });
  await page.locator('.opt[data-i="2"]').click();
  await expect(page.locator('.fb')).toHaveClass(/\bbad\b/);
  await expect(page.locator('.fb .note')).not.toContainText('duels');
  expect(await hanko.run(H => H.S.mix)).toEqual({});
});

test('écoute : une erreur sur un sosie n’est pas notée', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko);
  await poser(hanko, { c: 'シ', type: 'ear', o: ['シ', 'ツ', 'ミ', 'ノ'] });
  await page.locator('.opt[data-i="1"]').click();
  await expect(page.locator('.fb')).toHaveClass(/\bbad\b/);
  expect(await hanko.run(H => H.S.mix)).toEqual({});
});

test('écoute d’un kana : un sosie à l’oreille, jamais お avec を', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko);
  await hanko.run(H => ['す', 'つ', 'お', 'を'].forEach(c => (H.S.learned[c] = { box: 2, due: 0 })));
  expect(await hanko.run(H => H.ecoute.sosiesSon('す'))).toEqual(['つ']);
  await poser(hanko, { c: 'す', type: 'ear' });
  await expect(page.locator('.opt')).toHaveCount(4);
  await expect(page.locator('.opt', { hasText: 'つ' })).toHaveCount(1);
  const tirages = await hanko.run(H => Array.from({ length: 20 }, () => H.opts('お', 'ear')));
  for (const o of tirages) {
    expect(o).toHaveLength(4);
    expect(o).toContain('お');
    expect(o).not.toContain('を');
  }
});

test('écoute d’un kana : choisir le sosie à l’oreille le range dans earMix, pas dans mix', async ({ hanko }) => {
  const page = await ouvrirQuiz(hanko);
  await hanko.run(H => ['す', 'つ'].forEach(c => (H.S.learned[c] = { box: 2, due: 0 })));
  await poser(hanko, { c: 'す', type: 'ear', o: ['す', 'つ', 'か', 'ほ'] });
  await page.locator('.opt[data-i="1"]').click();
  await expect(page.locator('.fb .note')).toContainText(
    'Tu l’as confondu à l’oreille avec つ : ils iront dans tes duels à l’oreille.',
  );
  expect(await hanko.run(H => H.S.earMix['す|つ'].n)).toBe(1);
  expect(await hanko.run(H => H.S.mix)).toEqual({});
});

/** Ouvre Entraîner → Duels. */
async function ouvrirDuels(hanko, state) {
  const page = (await hanko.open({ state })).page;
  await page.locator('.tabbar [data-act="page"][data-id="train"]').click();
  await page.locator('[data-act="page"][data-id="duel"]').click();
  return page;
}
const AVEC_CONFUSION = { ...REAL, mix: { 'シ|ツ': { n: 2, w: 0, at: 1 } } };

test('Entraîner → Duels : 12 duels à deux options, révisions intactes, Rejouer', async ({ hanko }) => {
  const page = await ouvrirDuels(hanko, AVEC_CONFUSION);
  await expect(page.locator('.seg [aria-pressed="true"]')).toHaveText('Duels');
  const set = page.locator('.dset');
  await expect(set).toContainText('Tes confusions d’abord');
  await expect(set).toContainText('2 erreurs');
  await expect(set).toContainText('12 duels, environ 1 min');
  const avant = await hanko.run(H => ({ learned: JSON.stringify(H.S.learned), xp: H.S.xp }));
  await page.locator('[data-act="dstart"]').click();
  expect(await hanko.run(H => [H.view, H.ses.kind, H.ses.queue.length])).toEqual(['quiz', 'duel', 12]);
  await expect(page.locator('.opt')).toHaveCount(2);
  const type = await hanko.run(H => H.ses.queue[H.ses.i].type);
  await expect(page.locator('.qcap')).toHaveText(
    type === 'r2k' ? 'Duel · lequel se lit ainsi ?' : 'Duel · comment se lit-il ?',
  );
  await finirQuiz(hanko);
  expect(await hanko.run(H => H.view)).toBe('res');
  expect(await hanko.run(H => ({ learned: JSON.stringify(H.S.learned), xp: H.S.xp }))).toEqual({
    learned: avant.learned,
    xp: avant.xp + 24,
  });
  await page.locator('[data-act="dstart"]', { hasText: 'Rejouer' }).click();
  expect(await hanko.run(H => [H.view, H.ses.kind])).toEqual(['quiz', 'duel']);
});

test('erreur en duel : les deux lectures, l’aide, la même paire reprise', async ({ hanko }) => {
  const page = await ouvrirDuels(hanko, AVEC_CONFUSION);
  await page.locator('[data-act="dstart"]').click();
  const Q = await hanko.run(H => H.ses.queue[H.ses.i]);
  const k = await hanko.run((H, Q) => H.duels.pairKey(Q.c, Q.foe), Q);
  const n = await hanko.run((H, k) => (H.S.mix[k] ? H.S.mix[k].n : 0), k);
  await repondreSansContinuer(hanko, false);
  const note = page.locator('.fb .note');
  const r = await hanko.run((H, Q) => [H.ITEMS[Q.c].r, H.ITEMS[Q.foe].r], Q);
  for (const x of r) await expect(note).toContainText(x);
  const aide = await hanko.run((H, Q) => H.duels.pairHint(Q.c, Q.foe).replace(/<[^>]+>/g, ''), Q);
  expect(aide.length).toBeGreaterThan(10);
  await expect(note).toContainText(aide);
  expect(await hanko.run((H, k) => H.S.mix[k].n, k)).toBe(n + 1);
  const der = await hanko.run(H => H.ses.queue.at(-1));
  expect(der).toMatchObject({ c: Q.c, foe: Q.foe, retry: true });
  expect([...der.o].sort()).toEqual([Q.c, Q.foe].sort());
});

test('clavier en duel : les touches 3 et 4 ne répondent pas', async ({ hanko }) => {
  const page = await ouvrirDuels(hanko, AVEC_CONFUSION);
  await page.locator('[data-act="dstart"]').click();
  const avant = await hanko.run(H => JSON.stringify(H.S.mix));
  await page.keyboard.press('3');
  await page.keyboard.press('4');
  expect(await hanko.run(H => [H.ses.ans, H.ses.queue.length, JSON.stringify(H.S.mix)])).toEqual([null, 12, avant]);
  await page.keyboard.press('1');
  await expect(page.locator('.fb')).toBeVisible();
});

test('sans paire disponible : bouton désactivé et un exemple', async ({ hanko }) => {
  const page = await ouvrirDuels(hanko, { learned: {} });
  await expect(page.locator('[data-act="dstart"]')).toBeDisabled();
  await expect(page.locator('.dset')).toContainText('Apprends d’abord des kana qui se ressemblent');
});
