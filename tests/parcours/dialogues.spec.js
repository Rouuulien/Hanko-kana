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

/* ---------- jouer une scène ---------- */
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
const joue = page => page.evaluate(() => window.__joue);
/** Fichier du son d'une réplique. */
const fichier = id => 'audio/' + [...('@' + id)].map(c => c.codePointAt(0).toString(16)).join('-') + '.mp3';

/** Répond à la question courante de la scène (juste, ou faux si son type est dans `faux`), puis continue. */
async function etape(hanko, faux = new Set()) {
  const page = hanko.page;
  const Q = await hanko.run(H => {
    const Q = H.ses.queue[H.ses.i];
    return { ...Q, bon: Q.type === 'dline' ? '' : H.dialogues.bonneD(Q) };
  });
  if (Q.type === 'dline') {
    await page.locator('[data-act="dsuite"]').click();
    return Q;
  }
  if (Q.type === 'dfill') {
    const mot = faux.has('dfill')
      ? Q.o.filter(x => !Q.bon.includes(x)).slice(0, 1)
      : await hanko.run((H, m) => H.dialogues.decoupe(m), Q.bon);
    for (const k of mot) await page.locator('.tile:enabled', { hasText: k }).first().click();
    await page.locator('[data-act="tval"]').click();
  } else {
    const i = faux.has(Q.type) ? Q.o.findIndex(x => x !== Q.bon) : Q.o.indexOf(Q.bon);
    await page.locator(`.opt[data-i="${i}"]`).click();
  }
  await expect(page.locator('.fb')).toBeVisible();
  await page.locator('#nb').click();
  return Q;
}

test('scène Au konbini jouée sans faute : bulles, sons, récapitulatif, S.scenes ; aucun kana noté', async ({
  hanko,
}) => {
  await espion(hanko);
  const page = await dialogues(hanko);
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  const appris = await hanko.run(H => JSON.stringify(H.S.learned));
  await page.locator('.sc[data-id="d-konbini"]').click();
  await expect(page.locator('.scap')).toHaveText('Au konbini');
  await expect(page.locator('.bl.autre .j')).toHaveText(['いらっしゃいませ。']);
  await expect.poll(() => joue(page)).toContain(fichier('d-konbini-01'));
  for (let n = 0; n < 4; n++) await etape(hanko);
  await expect(page.locator('.bl.toi').first()).toContainText('いいえ、だいじょうぶ です。');
  await expect(page.locator('.bl.toi .qui').first()).toHaveText('Toi');
  while ((await hanko.run(H => H.view)) === 'quiz') await etape(hanko);
  expect(await hanko.run(H => H.view)).toBe('res');
  await expect(page.locator('.gres h1')).toHaveText('Scène terminée');
  await expect(page.locator('.dsais h2')).toHaveText('Tu sais dire');
  await expect(page.locator('.dsais .dsl')).toHaveCount(3);
  await expect(page.locator('.dsais .dsl').first()).toContainText('Non, ça ira.');
  await expect(page.locator('.gres')).toContainText('Sans faute, bravo !');
  expect(await hanko.run(H => H.S.scenes['d-konbini'].n)).toBe(1);
  expect(await hanko.run(H => JSON.stringify(H.S.learned))).toBe(appris);
  const sons = await joue(page);
  for (const id of ['d-konbini-01', 'd-konbini-04', 'd-konbini-08']) expect(sons).toContain(fichier(id));
  await page.locator('[data-act="dautres"]').click();
  expect(await hanko.run(H => [H.view, H.tab])).toEqual(['home', 'words']);
  await expect(page.locator('.sc[data-id="d-konbini"] .fait')).toHaveText('Faite');
  expect(erreurs).toEqual([]);
});

test('Complète : les tuiles dans l’ordre, Effacer retire la dernière, Valider juste', async ({ hanko }) => {
  const page = await dialogues(hanko);
  await page.locator('.sc[data-id="d-konbini"]').click();
  await page.locator('[data-act="dsuite"]').click();
  expect(await hanko.run(H => H.ses.queue[H.ses.i].type)).toBe('dfill');
  await expect(page.locator('.ask2')).toHaveText('Complète ce que tu entends');
  await expect(page.locator('.bl.now .j')).toContainText('は いりますか。');
  await expect(page.locator('.bl.now .j')).not.toContainText('ふくろ');
  await expect(page.locator('[data-act="tval"]')).toBeDisabled();
  await page.locator('.tile', { hasText: 'ふ' }).first().click();
  const piege = await hanko.run(H => H.ses.queue[H.ses.i].o.find(x => !'ふくろ'.includes(x)));
  await page.locator('.tile', { hasText: piege }).first().click();
  await expect(page.locator('.slot')).toHaveText('ふ' + piege);
  await page.locator('[data-act="teff"]').click();
  await expect(page.locator('.slot')).toHaveText('ふ');
  await page.locator('.tile:enabled', { hasText: 'く' }).first().click();
  await page.locator('.tile:enabled', { hasText: 'ろ' }).first().click();
  await page.locator('[data-act="tval"]').click();
  await expect(page.locator('.fb')).toHaveClass(/\bok\b/);
  await expect(page.locator('.bl.now .j')).toContainText('ふくろ は いりますか。');
});

test('erreur sur Que réponds-tu ? : la bonne réplique s’affiche et est relue, S.dial noté, pas de reprise', async ({
  hanko,
}) => {
  await espion(hanko);
  const page = await dialogues(hanko);
  await page.locator('.sc[data-id="d-konbini"]').click();
  await etape(hanko);
  await etape(hanko);
  expect(await hanko.run(H => H.ses.queue[H.ses.i].type)).toBe('drep');
  await expect(page.locator('.ask2')).toHaveText('Que réponds-tu ?');
  await expect(page.locator('.bl.toi')).toHaveCount(0);
  const Q = await hanko.run(H => H.ses.queue[H.ses.i]);
  const avant = (await joue(page)).filter(u => u === fichier('d-konbini-03')).length;
  await page.locator(`.opt[data-i="${Q.o.findIndex(x => x !== 'いいえ、だいじょうぶ です。')}"]`).click();
  const fb = page.locator('.fb');
  await expect(fb).toHaveClass(/\bbad\b/);
  await expect(fb).toContainText('いいえ、だいじょうぶ です。');
  await expect(fb).toContainText('Non, ça ira.');
  await expect.poll(async () => (await joue(page)).filter(u => u === fichier('d-konbini-03')).length).toBe(avant + 1);
  expect(await hanko.run(H => H.S.dial['d-konbini-03'].n)).toBe(1);
  expect(await hanko.run(H => H.ses.queue.length)).toBe(8);
});

test('œil : traductions cachées au départ ; affichées, jamais sur une réplique d’exercice avant la réponse', async ({
  hanko,
}) => {
  const page = await dialogues(hanko);
  await page.locator('.sc[data-id="d-konbini"]').click();
  await expect(page.locator('.oeil')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.bb .tr')).toHaveCount(0);
  await page.locator('.oeil').click();
  await expect(page.locator('.oeil')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.bl').first().locator('.tr')).toHaveText('irasshaimase · Bienvenue.');
  await page.locator('[data-act="dsuite"]').click(); // Complète : la réplique à trou n'a pas de traduction
  await expect(page.locator('.bl.now .tr')).toHaveCount(0);
  await expect(page.locator('.bl').first().locator('.tr')).toBeVisible();
  for (let n = 0; n < 5; n++) await etape(hanko);
  expect(await hanko.run(H => H.ses.queue[H.ses.i].type)).toBe('dsens');
  await expect(page.locator('.bl.now .tr')).toHaveCount(0);
  await expect(page.locator('.opts1 .opt')).toHaveCount(3);
});

test('quitter au milieu : pas d’entrée dans S.scenes, S.dial gardé', async ({ hanko }) => {
  const page = await dialogues(hanko);
  await page.locator('.sc[data-id="d-konbini"]').click();
  await etape(hanko);
  await etape(hanko, new Set(['dfill']));
  await page.locator('[data-act="quit"]').click();
  expect(await hanko.run(H => H.view)).toBe('home');
  expect(await hanko.run(H => [H.S.scenes['d-konbini'], H.S.dial['d-konbini-02'].n])).toEqual([undefined, 1]);
});

test('le temps passé dans une scène compte pour l’objectif du jour', async ({ hanko }) => {
  const page = await dialogues(hanko);
  await hanko.run(H => H.actif.stop());
  await page.locator('.sc[data-id="d-konbini"]').click();
  for (let i = 1; i <= 12; i++) {
    await page.clock.setFixedTime(Date.now() + i * 5000);
    await page.locator('body').dispatchEvent('pointerdown');
    await hanko.run(H => H.actif.pas());
  }
  expect(await hanko.run(H => H.S.days[H.ld()] || 0)).toBeGreaterThanOrEqual(55);
});

/* ---------- révisions ---------- */
/** Vraie sauvegarde, kana tous à réviser, scènes faites et répliques ratées ; lance les révisions du jour. */
async function revisions(hanko, { scenes = {}, dial = {} } = {}) {
  const learned = Object.fromEntries(Object.entries(REAL.learned).map(([c, L]) => [c, { ...L, due: 0 }]));
  const page = (await hanko.open({ state: { ...REAL, learned, scenes, dial } })).page;
  await page.locator('[data-act="review"]').first().click();
  return page;
}
const D_TYPES = ['dfill', 'dsens', 'drep'];

test('révisions : deux questions de dialogue en fin de séance après une scène faite, la réplique ratée d’abord', async ({
  hanko,
}) => {
  await revisions(hanko, { scenes: { 'd-konbini': { n: 1, at: 1 } }, dial: { 'd-konbini-05': { n: 2, at: 1 } } });
  const q = await hanko.run(H => H.ses.queue);
  const d = q.filter(x => ['dfill', 'dsens', 'drep', 'dline'].includes(x.type));
  expect(d.map(x => x.type).every(t => t === 'dfill' || t === 'drep')).toBe(true);
  expect(d.length).toBe(2);
  expect(q.slice(-2)).toEqual(d);
  expect(d[0].c).toBe('d-konbini-05');
});

test('révisions sans scène faite : aucune question de dialogue', async ({ hanko }) => {
  await revisions(hanko);
  const q = await hanko.run(H => H.ses.queue);
  expect(q.some(x => D_TYPES.includes(x.type) || x.type === 'dline')).toBe(false);
});

test('révisions : Que réponds-tu ? montre ce que l’autre vient de dire ; ratée, elle va dans « À retravailler » ; aucun kana noté', async ({
  hanko,
}) => {
  const page = await revisions(hanko, { scenes: { 'd-konbini': { n: 1, at: 1 } } });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  const appris = await hanko.run(H => JSON.stringify(H.S.learned));
  await hanko.run(H => {
    H.ses.queue = [
      { c: 'd-konbini-05', type: 'drep', o: ['いらっしゃいませ。', 'はい、おねがいします。', 'はじめまして。'] },
    ];
    H.ses.i = 0;
    H.render();
  });
  await expect(page.locator('.bl.autre .j')).toHaveText(['おべんとう、あたためますか。']);
  await expect(page.locator('.ask2')).toHaveText('Que réponds-tu ?');
  await page.locator('.opt[data-i="0"]').click();
  await expect(page.locator('.fb')).toHaveClass(/\bbad\b/);
  await page.locator('#nb').click();
  expect(await hanko.run(H => H.view)).toBe('res');
  const mk = page.locator('.mk[data-t="@d-konbini-05"]');
  await expect(mk).toContainText('はい、おねがいします。');
  await expect(mk).toContainText('Oui, s’il vous plaît.');
  expect(await hanko.run(H => JSON.stringify(H.S.learned))).toBe(appris);
  expect(await hanko.run(H => H.S.dial['d-konbini-05'].n)).toBe(1);
  expect(erreurs).toEqual([]);
});
