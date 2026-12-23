// Modes de jeu : Rafale (clavier) et Pinceau (dessin au doigt).
import { test, expect, T0 } from '../helpers/hanko.js';
import { dessiner } from '../helpers/joueur.js';
import { REAL, ouvrir, ouvrirTheme } from './_commun.js';

test('Rafale, paquet complet : 15 kana tapés au clavier, nouveau record', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  await expect(page.locator('#rh')).toHaveText('Le chrono démarre à ta première lettre.');
  for (let i = 0; i < 15; i++) {
    if (i === 14) await page.clock.setFixedTime(T0 + 20000); // 20 s pour le paquet
    const r = await hanko.run(H => H.rs.q[H.rs.u].t[H.rs.k].r);
    await page.keyboard.type(r);
  }
  await expect(page.locator('.big-n')).toHaveText('00:20');
  expect((await hanko.stored()).best['deck-h-kana']).toEqual({ ms: 20000, n: 15, acc: 100 });
});

test('Rafale : une faute est comptée, il faut retaper la bonne lecture', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  await page.keyboard.type('x');
  await expect(page.locator('#cf')).toHaveClass(/bad/);
  await expect(page.locator('#rh')).toHaveText('Tape la bonne lecture pour continuer.');
  expect(await hanko.run(H => ({ err: H.rs.err, u: H.rs.u }))).toEqual({ err: 1, u: 0 });
  await page.keyboard.type(await hanko.run(H => H.rs.q[0].t[0].r));
  expect(await hanko.run(H => H.rs.u)).toBe(1);
});

test('Rafale : « Passer » compte une faute et passe à la carte suivante, sans retaper', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  const premier = await hanko.run(H => H.rs.q[0].t[0].c);
  await page.locator('[data-k="skip"]').click();
  expect(await hanko.run(H => ({ err: H.rs.err, u: H.rs.u, k: H.rs.k }))).toEqual({ err: 1, u: 1, k: 0 });
  await expect(page.locator('#cf')).not.toHaveClass(/bad/);
  // après une faute de frappe aussi : la faute n'est comptée qu'une fois
  await page.keyboard.type('x');
  await page.keyboard.press('ArrowRight');
  expect(await hanko.run(H => ({ err: H.rs.err, u: H.rs.u }))).toEqual({ err: 2, u: 2 });
  // la dernière carte passée termine le paquet ; les kana passés sont à retravailler
  await hanko.run(H => {
    H.rs.u = H.rs.q.length - 1;
    H.rs.k = 0;
  });
  await page.locator('[data-k="skip"]').click();
  await expect(page.locator('.gmiss')).toContainText(premier);
});

test('Pinceau : « zu » précise la ligne (ず ligne Z, づ ligne D), les autres kana non', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'brush');
  await page.locator('[data-act="bstart"]').click();
  for (const [c, cue] of [
    ['づ', 'ligne D'],
    ['ず', 'ligne Z'],
  ]) {
    await hanko.run((H, c) => {
      H.bs.q[H.bs.u] = c;
      H.render();
    }, c);
    await expect(page.locator('.bprompt')).toContainText(cue);
  }
  await hanko.run(H => {
    H.bs.q[H.bs.u] = 'か';
    H.render();
  });
  await expect(page.locator('.bprompt')).not.toContainText('ligne');
});

// Corrigé : l'option « Tous » vaut 0, et le code lisait `S.bn || 10`, si bien qu'elle lançait 10 kana.
// La vraie sauvegarde est précisément réglée sur « Tous » (bn = 0) : 15 kana appris, 15 kana dessinés.
test('Pinceau, réglage « Tous » : tous les kana appris (15), un tracé faux refusé, record à part', async ({
  hanko,
}) => {
  test.setTimeout(120000);
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'brush');
  await expect(page.locator('.rset .lead')).toContainText('15 kana');
  await expect(page.locator('.rbest')).toHaveText('Pas encore de record pour ces réglages.');
  await page.locator('[data-act="bstart"]').click();
  expect(await hanko.run(H => H.bs.q.length)).toBe(15);
  let wrong = null;
  for (let i = 0; i < 15; i++) {
    const c = await hanko.run(H => H.bs.q[H.bs.u]);
    const multi = await hanko.run((H, c) => H.KS[c].p.length > 1, c);
    const rev = !wrong && multi;
    if (rev) wrong = c;
    if (i === 14) await page.clock.setFixedTime(T0 + 90000);
    await dessiner(hanko, '#bp', c, { faux: rev });
    await page.locator('[data-act="bcheck"]').click();
    await expect(page.locator('.bfb')).toHaveClass(rev ? /bad/ : /ok/);
    await page.locator('#bnb').click();
  }
  await expect(page.locator('.big-n')).toHaveText('14/15');
  await expect(page.locator('.mrow .mk')).toHaveCount(1);
  const best = (await hanko.stored()).best;
  // Record « Tous » sous sa propre clé ; les records « 10 kana » (obtenus avec 10 kana) restent intacts.
  expect(best['brush-h-0-L2']).toEqual({ ms: 90000, n: 15, acc: 93 });
  expect(best['brush-h-10-L2']).toEqual(REAL.best['brush-h-10-L2']);
  expect(best['brush-h-10-L1']).toEqual(REAL.best['brush-h-10-L1']);
});

test('Pinceau, réglage « 10 » : 10 kana, et l’ancien record « 10 kana » s’affiche toujours', async ({ hanko }) => {
  const page = (await hanko.open({ state: { ...REAL, bn: 10 } })).page;
  await ouvrir(page, 'brush');
  await expect(page.locator('.rset .lead')).toContainText('10 kana');
  await expect(page.locator('.rbest')).toContainText('pour 10 kana, 80 %');
  await page.locator('[data-act="bstart"]').click();
  expect(await hanko.run(H => H.bs.q.length)).toBe(10);
});

test('Pinceau : une ancienne sauvegarde sans réglage du nombre de kana lance 10 kana', async ({ hanko }) => {
  const old = { ...REAL };
  delete old.bn;
  const page = (await hanko.open({ state: old })).page;
  await ouvrir(page, 'brush');
  await page.locator('[data-act="bstart"]').click();
  expect(await hanko.run(H => H.bs.q.length)).toBe(10);
});

test('Rafale, mots avec petit っ : on tape la consonne doublée (さっき → sakki), sans erreur ni plantage', async ({
  hanko,
}) => {
  const errors = [];
  hanko.page.on('pageerror', e => errors.push(e.message));
  const page = (await hanko.open({ state: { ...REAL, rct: 'words' } })).page;
  // Aucun mot de la liste n'a de petit っ : on en ajoute deux, lisibles avec les kana de la vraie sauvegarde.
  await hanko.run(H => {
    for (const [j, f] of [
      ['さっき', 'tout à l’heure'],
      ['いっこ', 'un objet'],
    ])
      H.WORDS.push({ j, f, t: H.toks(j), r: H.romaji(j), s: 'h' });
  });
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  const deck = await hanko.run(H => H.rs.q.map(u => u.j));
  expect(deck).toEqual(expect.arrayContaining(['さっき', 'いっこ']));
  for (let i = 0; i < 200 && (await hanko.run(H => H.view)) === 'rush'; i++) {
    await page.keyboard.type(await hanko.run(H => H.rs.q[H.rs.u].t[H.rs.k].r));
  }
  await expect(page.locator('.rfigs .fig1 b').nth(2)).toHaveText('0'); // aucune erreur
  expect(errors).toEqual([]);
});

test('Rafale en mots, particule : こんにちは se tape « konnichiwa », « ha » est une faute ; Mots affiche « konnichiwa »', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: REAL })).page;
  await hanko.run(H => {
    for (const l of H.SL.h) for (const c of l.items) H.S.learned[c] ||= { box: 2, due: Date.now() + 864e5 };
    Object.assign(H.S, { rct: 'words', rsc: 'h', rfmt: 'deck' });
    H.saveLocal();
  });
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  await ouvrirTheme(page, 'saluer');
  await expect(page.locator('.wd', { hasText: 'こんにちは' }).locator('.r')).toHaveText('konnichiwa');
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  const place = async () =>
    hanko.run(H => {
      H.rs.u = H.rs.q.findIndex(x => x.j === 'こんにちは');
      H.rs.k = 0;
    });
  await place();
  await page.keyboard.type('konnichiwa');
  expect(await hanko.run(H => ({ err: H.rs.err, k: H.rs.k, j: H.rs.q[H.rs.u - 1].j }))).toEqual({
    err: 0,
    k: 0,
    j: 'こんにちは',
  });
  await place();
  await page.keyboard.type('konnichiha');
  expect(await hanko.run(H => H.rs.err)).toBe(1);
});

/** L'appli passe en arrière-plan (appel, autre appli) pendant `ms`, puis revient. */
async function absence(page, de, ms) {
  const etat = v =>
    page.evaluate(v => {
      Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
  await etat('hidden');
  await page.clock.setFixedTime(de + ms);
  await etat('visible');
}

test('Rafale : le chrono s’arrête quand l’appli passe en arrière-plan', async ({ hanko }) => {
  const page = (await hanko.open({ state: { ...REAL, best: {} } })).page;
  await ouvrir(page, 'rush');
  await page.locator('[data-act="rstart"]').click();
  for (let i = 0; i < 15; i++) {
    if (i === 5) await absence(page, T0, 600000); // dix minutes d'appel
    if (i === 14) await page.clock.setFixedTime(T0 + 600000 + 20000);
    const r = await hanko.run(H => H.rs.q[H.rs.u].t[H.rs.k].r);
    await page.keyboard.type(r);
  }
  await expect(page.locator('.big-n')).toHaveText('00:20');
});

test('Pinceau : le chrono s’arrête quand l’appli passe en arrière-plan', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await ouvrir(page, 'brush');
  await page.locator('[data-act="bstart"]').click();
  await page.locator('[data-act="bskip"]').click(); // le chrono démarre
  await absence(page, T0, 600000);
  await page.clock.setFixedTime(T0 + 600000 + 7000);
  await expect(page.locator('#bt')).toHaveText('00:07');
});
