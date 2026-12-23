// Duels : pièges (sosies) dans les quiz habituels, confusions retenues, mode Duels de l'onglet Entraîner.
import { test, expect, T0 } from '../helpers/hanko.js';
import { finirQuiz, ouvrirQuiz, repondreSansContinuer } from '../helpers/joueur.js';
import { REAL, ouvrir } from './_commun.js';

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

/** Ouvre Entraîner → réglages des Duels. */
async function ouvrirDuels(hanko, state) {
  const page = (await hanko.open({ state })).page;
  await ouvrir(page, 'duel');
  return page;
}
const AVEC_CONFUSION = { ...REAL, mix: { 'シ|ツ': { n: 2, w: 0, at: 1 } } };

test('Entraîner → Duels : 12 duels à deux options, révisions intactes, Rejouer', async ({ hanko }) => {
  const page = await ouvrirDuels(hanko, AVEC_CONFUSION);
  await expect(page.locator('.ent-s[data-id="duel"]')).toHaveAttribute('aria-expanded', 'true');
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

test('sans paire disponible : mode désactivé, avec ce qui l’ouvre', async ({ hanko }) => {
  const page = (await hanko.open()).page;
  await ouvrir(page, 'train');
  await expect(page.locator('.ent-go[data-id="duel"]')).toBeDisabled();
  await expect(page.locator('.ent-go[data-id="duel"]')).toContainText('S’ouvre avec deux kana qui se ressemblent');
  await expect(page.locator('.ent-s')).toHaveCount(0);
});

/* ---------- Duels à l'oreille (docs/superpowers/specs/2026-12-07-ecoute-design.md) ---------- */
const appris = cs => Object.fromEntries(cs.map(c => [c, { box: 2, due: T0 + 30 * 864e5 }]));
const OREILLE = {
  ...REAL,
  learned: { ...REAL.learned, ...appris(['つ']) },
  earMix: { 'す|つ': { n: 2, w: 0, at: 1 } },
};
/** Note les fichiers joués (`__joue`), sans haut-parleur. */
const espion = hanko =>
  hanko.page.addInitScript(() => {
    window.__joue = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__joue.push(this.__url);
      return start.apply(this, a);
    };
  });

test('Duels : deux faces, « À l’œil » par défaut, inchangée', async ({ hanko }) => {
  const page = await ouvrirDuels(hanko, AVEC_CONFUSION);
  await expect(page.locator('.dset .seg [data-act="dface"]')).toHaveText(['À l’œil', 'À l’oreille']);
  await expect(page.locator('.dset .seg [aria-pressed="true"]')).toHaveText('À l’œil');
  await expect(page.locator('.dset')).toContainText('Deux kana qui se ressemblent');
  await page.locator('[data-act="dstart"]').click();
  expect(await hanko.run(H => [H.ses.face, [...new Set(H.ses.queue.map(q => q.type))].sort()])).toEqual([
    'oeil',
    ['k2r', 'r2k'],
  ]);
});

test('Duels à l’oreille : confusions d’abord, 12 duels à deux choix, son lu, erreur notée, Rejouer reste à l’oreille', async ({
  hanko,
}) => {
  await espion(hanko);
  const page = await ouvrirDuels(hanko, OREILLE);
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.locator('[data-act="dface"][data-v="oreille"]').click();
  const set = page.locator('.dset');
  await expect(set.locator('.seg [aria-pressed="true"]')).toHaveText('À l’oreille');
  await expect(set).toContainText('Un son, deux écritures : touche ce que tu entends.');
  await expect(set).toContainText('Tes confusions d’abord');
  await expect(set).toContainText('2 erreurs');
  await expect(set).toContainText('12 duels, environ 1 min');
  const mix = await hanko.run(H => JSON.stringify(H.S.mix));
  await page.locator('[data-act="dstart"]').click();
  const q = await hanko.run(H => ({ face: H.ses.face, kind: H.ses.kind, queue: H.ses.queue }));
  expect([q.face, q.kind, q.queue.length]).toEqual(['oreille', 'duel', 12]);
  expect(q.queue.every(x => x.type === 'ear' && x.o.length === 2)).toBe(true);
  expect(q.queue.some(x => x.c === 'す' && x.foe === 'つ')).toBe(true);
  expect(q.queue.some(x => x.c === 'つ' && x.foe === 'す')).toBe(true);
  expect(new Set(q.queue.map(x => [x.c, x.foe].sort().join('/'))).size).toBeGreaterThan(1); // d'autres kana que す/つ
  await expect(page.locator('.ask')).toHaveText('Duel · qu’entends-tu ?');
  await expect(page.locator('.opt')).toHaveCount(2);
  await expect.poll(() => page.evaluate(() => window.__joue.length)).toBeGreaterThan(0);
  // erreur sur la paire confondue : l'aide à l'oreille, « Écoute la différence »
  const i = q.queue.findIndex(x => [x.c, x.foe].sort().join('') === 'すつ'),
    Q = q.queue[i];
  await hanko.run((H, i) => {
    H.ses.i = i;
    H.render();
  }, i);
  await page.locator(`.opt[data-i="${Q.o.indexOf(Q.foe)}"]`).click();
  const fb = page.locator('.fb');
  await expect(fb).toContainText('Écoute la différence');
  await expect(fb.locator('.ecoute')).toHaveCount(2);
  await expect(fb).toContainText('tsar');
  expect(await hanko.run(H => H.S.earMix['す|つ'].n)).toBe(3);
  expect(await hanko.run(H => JSON.stringify(H.S.mix))).toBe(mix);
  await page.locator('#nb').click();
  await finirQuiz(hanko);
  await expect(page.locator('.gres')).toContainText('Ces paires reviendront dans tes prochains duels à l’oreille.');
  await page.locator('[data-act="dstart"]', { hasText: 'Rejouer' }).click();
  expect(await hanko.run(H => [H.view, H.ses.face])).toEqual(['quiz', 'oreille']);
  expect(erreurs).toEqual([]);
});

test('Duels à l’oreille : désactivé sans paire, fermé quand l’écoute est coupée ; Lancer ne lance rien', async ({
  hanko,
}) => {
  // une paire à l'œil (ぬ/め), aucune à l'oreille
  const page = await ouvrirDuels(hanko, { ...REAL, learned: appris(['ぬ', 'め']) });
  await page.locator('[data-act="dface"][data-v="oreille"]').click();
  await expect(page.locator('.dset')).toContainText('Apprends d’abord des kana qui sonnent proche');
  await expect(page.locator('[data-act="dstart"]')).toBeDisabled();
  // une paire disponible, mais Réglages → Exercices d'écoute coupé
  await hanko.run(H => {
    for (const c of ['す', 'つ']) H.S.learned[c] = { box: 2, due: Date.now() + 864e5 };
    H.S.ear = false;
    H.render();
  });
  await expect(page.locator('.dset')).toContainText('Active les exercices d’écoute dans Réglages');
  await expect(page.locator('[data-act="dstart"]')).toBeDisabled();
  await page.locator('[data-act="dstart"]').click({ force: true });
  await page.locator('.ent-go[data-id="duel"]').click(); // rien à lancer sur cette face : ses réglages restent ouverts
  expect(await hanko.run(H => H.view)).toBe('home');
  await expect(page.locator('.dset')).toBeVisible();
});

test('Duels à l’oreille : une paire sort des confusions après trois victoires d’affilée', async ({ hanko }) => {
  const page = await ouvrirDuels(hanko, { ...OREILLE, earMix: { 'す|つ': { n: 1, w: 0, at: 1 } } });
  await page.locator('[data-act="dface"][data-v="oreille"]').click();
  await page.locator('[data-act="dstart"]').click();
  await finirQuiz(hanko); // la paire confondue passe deux fois dans la séance (す, puis つ)
  expect(await hanko.run(H => H.S.earMix['す|つ'])).toMatchObject({ n: 1, w: 2 });
  await page.locator('[data-act="dstart"]', { hasText: 'Rejouer' }).click();
  await finirQuiz(hanko);
  expect(await hanko.run(H => H.S.earMix['す|つ'])).toMatchObject({ n: 0, w: 0 });
});
