// Dialogues (docs/superpowers/specs/2026-12-07-dialogues-design.md et 2026-12-23-dialogues-trois-temps-design.md) :
// onglet, scènes en trois étapes (Découvre, Retiens, Réponds), exercices, révisions.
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

test('onglet Dialogues : faces Scènes (par défaut) et Mots ; Mots montre les thèmes', async ({ hanko }) => {
  const page = await dialogues(hanko);
  await expect(page.locator('.tabbar [data-id="words"]')).toContainText('Dialogues');
  await expect(page.locator('.top h1.tabt')).toHaveText('Dialogues');
  const faces = page.locator('.words .seg [data-act="wface"]');
  await expect(faces).toHaveText(['Scènes', 'Mots']);
  await expect(page.locator('.words .seg [aria-pressed="true"]')).toHaveText('Scènes');
  await expect(page.locator('.scs .sc')).toHaveCount(6);
  await expect(page.locator('.scs .sc').first()).toContainText('Bonjour !');
  await expect(page.locator('.scs .th')).toHaveCount(0);
  await faces.nth(1).click();
  await expect(page.locator('.words .seg [aria-pressed="true"]')).toHaveText('Mots');
  await expect(page.locator('.scs .th').first()).toBeVisible();
  await expect(page.locator('.scs [data-act="scene"]')).toHaveCount(0);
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
  expect(await hanko.run(H => [H.view, H.ses.kind, H.ses.id, H.ses.i, H.ses.queue.length])).toEqual([
    'quiz',
    'scene',
    'd-konbini',
    0,
    16,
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
    return { ...Q, bon: H.dialogues.bonneD(Q) };
  });
  if (Q.type === 'dline' || Q.type === 'dkey') {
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

/** Ouvre une scène à l'étape voulue (0 Découvre, 1 Retiens, 2 Réponds). */
async function scene(hanko, id, etape = 0, options) {
  const page = await dialogues(hanko, options);
  await page.locator(`.sc[data-id="${id}"]`).click();
  if (etape) await page.locator(`.etapes [data-n="${etape}"]`).click();
  return page;
}
const type = hanko => hanko.run(H => H.ses.queue[H.ses.i].type);
/** Va à la première question d'un type, en répondant juste aux précédentes. */
async function jusqua(hanko, t) {
  while ((await type(hanko)) !== t) await etape(hanko);
}

test('scène jouée en entier : Découvre, Retiens, Réponds, puis le récapitulatif ; aucun kana noté', async ({
  hanko,
}) => {
  await espion(hanko);
  const page = await dialogues(hanko);
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  const appris = await hanko.run(H => JSON.stringify(H.S.learned));
  await page.locator('.sc[data-id="d-konbini"]').click();

  // Découvre : aucune question, les répliques s'ajoutent, traduites et dites
  await expect(page.locator('.etapes [aria-current="step"]')).toHaveText('1. Découvre');
  await expect(page.locator('.bl')).toHaveCount(1);
  await expect(page.locator('.bl .tr > span')).toHaveText(['irasshaimase', 'Bienvenue.']);
  await expect.poll(() => joue(page)).toContain(fichier('d-konbini-01'));
  for (let n = 1; n < 8; n++) {
    await etape(hanko);
    await expect(page.locator('.bl')).toHaveCount(n + 1);
    await expect(page.locator('.bl.now .tr')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-act="dsuite"]')).toBeInViewport({ ratio: 1 });
  }
  await expect(page.locator('.opt, .tile')).toHaveCount(0);
  await expect(page.locator('.bl.toi .qui').first()).toHaveText('Toi');
  await etape(hanko);

  // Retiens : une carte par phrase clé, avec le moment où la dire
  await expect(page.locator('.etapes [aria-current="step"]')).toHaveText('2. Retiens');
  const carte = page.locator('.card.phrase');
  await expect(carte).toContainText('いいえ、だいじょうぶ です。');
  await expect(carte).toContainText('Non, ça ira.');
  await expect(carte).toContainText('Pour refuser poliment');
  await expect.poll(async () => (await joue(page)).filter(u => u === fichier('d-konbini-03')).length).toBe(2);
  await expect(page.locator('[data-act="dsuite"]')).toHaveText('Suivant');
  await etape(hanko);
  await etape(hanko);
  await expect(page.locator('.dots .on')).toHaveCount(3);
  await expect(page.locator('[data-act="dsuite"]')).toHaveText('Passer aux questions');
  await etape(hanko);

  // Réponds : du plus simple au plus difficile
  await expect(page.locator('.etapes [aria-current="step"]')).toHaveText('3. Réponds');
  const types = [];
  while ((await hanko.run(H => H.view)) === 'quiz') types.push((await etape(hanko)).type);
  expect(types).toEqual(['dsens', 'drep', 'drep', 'dfill', 'dprix']);

  await expect(page.locator('.gres h1')).toHaveText('Scène terminée');
  await expect(page.locator('.dsais h2')).toHaveText('Tu sais dire');
  await expect(page.locator('.dsais .dsl')).toHaveCount(3);
  await expect(page.locator('.gres')).toContainText('100 %');
  await expect(page.locator('.gres')).toContainText('Sans faute, bravo !');
  expect(await hanko.run(H => H.S.scenes['d-konbini'].n)).toBe(1);
  expect(await hanko.run(H => JSON.stringify(H.S.learned))).toBe(appris);
  await page.locator('[data-act="dautres"]').click();
  expect(await hanko.run(H => [H.view, H.tab])).toEqual(['home', 'words']);
  await expect(page.locator('.sc[data-id="d-konbini"] .fait')).toHaveText('Faite');
  expect(erreurs).toEqual([]);
});

test('étapes : on passe de l’une à l’autre ; revenir à Réponds remet le score à zéro ; Rejouer y retourne', async ({
  hanko,
}) => {
  const page = await scene(hanko, 'd-konbini', 2);
  expect(await type(hanko)).toBe('dsens');
  await etape(hanko, new Set(['dsens']));
  expect(await hanko.run(H => [H.ses.n, H.ses.miss.size])).toEqual([1, 1]);
  await page.locator('.etapes [data-n="1"]').click();
  await expect(page.locator('.card.phrase')).toBeVisible();
  await page.locator('.etapes [data-n="2"]').click();
  expect(await hanko.run(H => [H.ses.n, H.ses.ok, H.ses.miss.size])).toEqual([0, 0, 0]);
  while ((await hanko.run(H => H.view)) === 'quiz') await etape(hanko);
  await expect(page.locator('.gres')).toContainText('100 %');
  await page.locator('[data-act="scene"]').click();
  await expect(page.locator('.etapes [aria-current="step"]')).toHaveText('3. Réponds');
});

test('Que veut dire : le romaji, jamais le français avant la réponse ; l’erreur dit à quoi correspond le sens choisi', async ({
  hanko,
}) => {
  const page = await scene(hanko, 'd-konbini', 2);
  await expect(page.locator('.bl')).toHaveCount(1);
  await expect(page.locator('.bl .tr')).toHaveText('kaado de onegaishimasu');
  await expect(page.locator('.chat')).not.toContainText('Par carte');
  await hanko.run(H => {
    H.ses.queue[H.ses.i].o = ['680 yens.', 'Par carte, s’il vous plaît.', 'Bienvenue.'];
    H.render();
  });
  await page.locator('.opt[data-i="0"]').click();
  await expect(page.locator('.fb')).toContainText('« 680 yens » se dit ろっぴゃく はちじゅう えん です.');
  await expect(page.locator('.fb')).toContainText('veut dire « Par carte, s’il vous plaît »');
  await expect(page.locator('.bl .tr')).toContainText('Par carte');
});

test('Que réponds-tu ? : la situation, ce que l’autre vient de dire, et l’erreur expliquée ; S.dial noté, pas de reprise', async ({
  hanko,
}) => {
  await espion(hanko);
  const page = await scene(hanko, 'd-konbini', 2);
  await jusqua(hanko, 'drep');
  await expect(page.locator('.ask2')).toHaveText('Que réponds-tu ?');
  await expect(page.locator('.situ')).toHaveText('Tu n’as pas besoin de sac.');
  await expect(page.locator('.bl')).toHaveCount(1);
  await expect(page.locator('.bl.autre .tr')).toContainText('Il vous faut un sac');
  await expect.poll(() => joue(page)).toContain(fichier('d-konbini-02'));
  await expect(page.locator('.opt small')).toHaveCount(3);
  const Q = await hanko.run(H => H.ses.queue[H.ses.i]);
  await page.locator(`.opt[data-i="${Q.o.indexOf('いらっしゃいませ。')}"]`).click();
  const fb = page.locator('.fb');
  await expect(fb).toHaveClass(/\bbad\b/);
  await expect(fb).toContainText('いらっしゃいませ veut dire « Bienvenue ».');
  await expect(fb).toContainText('Ici, on dit いいえ、だいじょうぶ です : « Non, ça ira ».');
  await expect(page.locator('.bl.toi')).toContainText('いいえ、だいじょうぶ です。');
  await expect.poll(() => joue(page)).toContain(fichier('d-konbini-03'));
  expect(await hanko.run(H => H.S.dial['d-konbini-03'].n)).toBe(1);
  expect(await hanko.run(H => H.ses.queue.length)).toBe(16);
});

test('Complète : le français aide, pas le romaji ; tuiles dans l’ordre, Effacer retire la dernière', async ({
  hanko,
}) => {
  const page = await scene(hanko, 'd-konbini', 2);
  await jusqua(hanko, 'dfill');
  await expect(page.locator('.ask2')).toHaveText('Complète ce que tu entends');
  await expect(page.locator('.bl.now .j')).toContainText('は いりますか。');
  await expect(page.locator('.bl.now .j')).not.toContainText('ふくろ');
  await expect(page.locator('.bl.now .tr')).toHaveText(/^Il vous faut un sac/);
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

test('œil : traductions visibles au départ ; fermé, romaji et français disparaissent pour se tester', async ({
  hanko,
}) => {
  const page = await scene(hanko, 'd-konbini');
  const oeil = page.locator('.oeil');
  await expect(oeil).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.bb .tr')).toHaveCount(1);
  await oeil.click();
  await expect(oeil).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.bb .tr')).toHaveCount(0);
  await page.locator('.etapes [data-n="2"]').click();
  await jusqua(hanko, 'drep');
  await expect(page.locator('.bb .tr, .opt small')).toHaveCount(0);
  await expect(page.locator('.situ')).toBeVisible();
});

test('quitter au milieu : pas d’entrée dans S.scenes, S.dial gardé', async ({ hanko }) => {
  const page = await scene(hanko, 'd-konbini', 2);
  await etape(hanko, new Set(['dsens']));
  await page.locator('[data-act="quit"]').click();
  expect(await hanko.run(H => H.view)).toBe('home');
  expect(await hanko.run(H => [H.S.scenes['d-konbini'], H.S.dial['d-konbini-07'].n])).toEqual([undefined, 1]);
});

test('texte à 200 % : rien ne dépasse des bulles, des cartes ni des boutons', async ({ hanko }) => {
  await hanko.page.setViewportSize({ width: 390, height: 844 });
  const page = await scene(hanko, 'd-konbini');
  await page.addStyleTag({ content: 'html { font-size: 32px; }' });
  const depasse = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.bb .tx, .bb, .card.phrase, .opt, .etapes, .dq .btn')]
        .filter(e => e.scrollWidth > e.clientWidth + 1)
        .map(e => `${e.className} : ${e.textContent.trim().slice(0, 30)}`),
    );
  while ((await hanko.run(H => H.view)) === 'quiz') {
    expect(await depasse()).toEqual([]);
    await etape(hanko);
  }
});

test('la ponctuation ne passe jamais seule à la ligne, à toutes les largeurs d’iPhone', async ({ hanko }) => {
  test.slow();
  const page = await scene(hanko, 'd-konbini');
  const seules = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.bl .j, .card.phrase .j, .opt [lang="ja"], .dsl .j')]
        .filter(e => {
          if (!/[。？]$/.test(e.textContent)) return false;
          // position de chaque caractère : le dernier est sur la même ligne que l'avant-dernier
          const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT),
            bas = [];
          for (let n = w.nextNode(); n; n = w.nextNode())
            for (let i = 0; i < n.data.length; i++) {
              const r = document.createRange();
              r.setStart(n, i);
              r.setEnd(n, i + 1);
              bas.push(r.getBoundingClientRect().bottom);
            }
          return Math.abs(bas[bas.length - 1] - bas[bas.length - 2]) > 4;
        })
        .map(e => e.textContent),
    );
  for (const width of [320, 375, 390, 402, 430]) {
    await page.setViewportSize({ width, height: 800 });
    for (const id of ['d-bonjour', 'd-connaitre', 'd-merci', 'd-konbini', 'd-resto', 'd-prix'])
      for (const n of [7, 8, 9, 13]) {
        await hanko.run(
          (H, [id, n]) => {
            H.ses.queue = H.dialogues.sceneQueue(id);
            H.ses.id = id;
            H.ses.i = Math.min(n, H.ses.queue.length - 1);
            H.render();
          },
          [id, n],
        );
        expect(await seules(), `${id}, ${width} px, position ${n}`).toEqual([]);
      }
  }
});

test('clavier : Entrée passe à la réplique suivante, puis à la phrase clé suivante', async ({ hanko }) => {
  const page = await scene(hanko, 'd-konbini');
  for (let n = 0; n < 9; n++) await page.keyboard.press('Enter');
  expect(await hanko.run(H => H.ses.i)).toBe(9);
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
const D_TYPES = ['dfill', 'dsens', 'drep', 'dprix'];

test('révisions : deux questions de dialogue en fin de séance après une scène faite, la réplique ratée d’abord', async ({
  hanko,
}) => {
  await revisions(hanko, { scenes: { 'd-konbini': { n: 1, at: 1 } }, dial: { 'd-konbini-05': { n: 2, at: 1 } } });
  const q = await hanko.run(H => H.ses.queue);
  const d = q.filter(x => D_TYPES.includes(x.type) || x.type === 'dline');
  expect(d.every(x => ['dfill', 'drep', 'dprix'].includes(x.type))).toBe(true);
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
  await expect(page.locator('.situ')).toHaveText('Tu veux manger ton repas chaud.');
  await expect(page.locator('.scap')).toHaveText('Au konbini');
  await expect(page.locator('.etapes')).toHaveCount(0);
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
