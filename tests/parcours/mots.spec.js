// Mots avec leur sens (docs/superpowers/specs/2026-12-23-mots-avec-sens-design.md) : thèmes, séance de cinq mots,
// révisions mêlées aux kana, Accueil.
import { test, expect, T0, HOUR, DAY } from '../helpers/hanko.js';
import { finirQuiz, repondre, repondreSansContinuer } from '../helpers/joueur.js';
import { UN, unitItems } from '../../src/data/kana.js';
import { ouvrir, ouvrirTheme } from './_commun.js';

/** Les hiragana de base appris, rien à réviser ; `vocab` : mots déjà appris. */
const H1 = (vocab = {}, learned = {}) => ({
  learned: {
    ...Object.fromEntries(unitItems(UN.h1).map(c => [c, { box: 2, due: T0 + 9 * DAY }])),
    ...learned,
  },
  done: Object.fromEntries(UN.h1.lessons.map(l => [l.id, true])),
  vocab,
  xp: 500,
  goal: 0,
});
const PAYER = ['いくら', 'えん', 'おかね', 'ふくろ', 'みせ'];
const erreursDe = page => {
  const e = [];
  page.on('pageerror', x => e.push(x.message));
  return e;
};

test('face Mots : la prochaine séance, 21 thèmes, ceux qu’on ne sait pas encore lire disent ce qui les ouvre', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: H1({ はい: { box: 1, due: T0 + DAY } }) })).page;
  await ouvrir(page, 'mots');
  await expect(page.locator('.words .hero .kick')).toHaveText('5 nouveaux mots · environ 2 min');
  await expect(page.locator('.words .hero h2')).toHaveText('Saluer');
  await expect(page.locator('.vm span')).toHaveCount(5);
  await expect(page.locator('.mt span')).toHaveText('1 mot connu sur 242');
  await expect(page.locator('.th')).toHaveCount(21);
  await expect(page.locator('.th[data-id="saluer"]')).toContainText('1 mot sur 12');
  await expect(page.locator('.th[data-id="payer"]')).toContainText('11 mots');
  await expect(page.locator('.th[data-id="boissons"]')).toBeDisabled();
  await expect(page.locator('.th[data-id="boissons"]')).toContainText('S’ouvre avec les sons voisés');
});

test('un thème : ses mots et leur niveau, lisibles d’abord ; retour à la liste, là où on l’avait laissée', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: H1({ えん: { box: 3, due: T0 + DAY } }) })).page;
  await ouvrir(page, 'mots');
  await page.locator('.th[data-id="payer"]').scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(0);
  await page.locator('.th[data-id="payer"]').click();
  await expect(page.locator('.th-h h2')).toHaveText('Payer');
  await expect(page.locator('.th-h h2')).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('.words .seg')).toHaveCount(0);
  await expect(page.locator('.words .lead')).toHaveText('1 mot connu. 4 autres s’ouvriront quand tu sauras les lire.');
  await expect(page.locator('.wd')).toHaveCount(11);
  await expect(page.locator('.wd.locked')).toHaveCount(4);
  await expect(page.locator('.wd').nth(6)).not.toHaveClass(/locked/);
  await expect(page.locator('.wd[data-t="えん"] .lv .on')).toHaveCount(3);
  await expect(page.locator('.wd[data-t="えん"]')).toHaveAttribute('aria-label', 'えん, en, yen, niveau 3 sur 6');
  await expect(page.locator('.wd[data-t="いくら"]')).toHaveAttribute('aria-label', /pas encore appris$/);
  await expect(page.locator('.words > .btn')).toHaveText('Apprendre les 5 suivants');
  await page.locator('[data-act="themes"]').click();
  await expect(page.locator('.th[data-id="payer"]')).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  // toucher l'onglet déjà ouvert referme aussi le thème
  await page.locator('.th[data-id="payer"]').click();
  await page.locator('.tabbar [data-id="words"]').click();
  await expect(page.locator('.th')).toHaveCount(21);
});

test('une séance : cinq fiches, dix questions, une erreur revient ; les mots entrent dans les révisions', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: H1() })).page;
  const erreurs = erreursDe(page);
  const avant = await hanko.run(H => H.S.learned);
  await ouvrirTheme(page, 'payer');
  await page.locator('.words > .btn').click();
  await expect(page.locator('.qcap')).toHaveText('Payer');
  await expect(page.locator('.card .pkm')).toHaveText('いくら');
  await expect(page.locator('.card > .r')).toHaveText('ikura');
  await expect(page.locator('.card > .f')).toHaveText('combien ?');
  await expect(page.locator('.mex')).toContainText('Dans « Combien ça coûte ? »');
  await expect(page.locator('.mex .j')).toHaveText('すみません、これ は いくら ですか。');
  await expect(page.locator('.mex .j b')).toHaveText('いくら');
  await expect(page.locator('.mex .r')).toContainText('ikura desuka'); // だ, が… pas encore appris : le romaji aide
  await expect(page.locator('.mex')).toHaveAttribute('data-t', '@d-prix-01');
  for (let i = 0; i < 4; i++) await page.locator('[data-act="cnext"]').click();
  await expect(page.locator('.card .pkm')).toHaveText('みせ');
  await page.locator('[data-act="go"]').click();

  await expect(page.locator('.ask')).toHaveText('Que veut dire ce mot ?');
  const Q = await hanko.run(H => H.ses.queue[0]);
  const faux = Q.o.find(j => j !== Q.c);
  await page.locator(`.opt[data-i="${Q.o.indexOf(faux)}"]`).click();
  const f = await hanko.run((H, js) => js.map(j => H.WORDS.find(w => w.j === j).f), [Q.c, faux]);
  await expect(page.locator('.note')).toContainText(`veut dire « ${f[0]} »`);
  await expect(page.locator('.note')).toContainText(`se dit ${faux}`);
  await page.locator('#nb').click();
  const types = await finirQuiz(hanko);
  expect(types).toEqual([...Array(4).fill('vsens'), ...Array(5).fill('vson'), 'vsens']);

  await expect(page.locator('h1')).toHaveText('5 mots de plus');
  await expect(page.locator('.dsl .j')).toHaveText(PAYER);
  const S = await hanko.stored();
  expect(S.vocab).toEqual(Object.fromEntries(PAYER.map(j => [j, { box: 1, due: T0 + 4 * HOUR }])));
  expect(S.learned).toEqual(avant);
  expect(S.xp).toBe(500 + 9 * 2 + 5);
  // il ne reste que deux mots lisibles dans ce thème : la suite est un thème plus fourni
  await page.locator('.gacts .ac').click();
  await expect(page.locator('.qcap')).toHaveText('Saluer');
  await page.locator('[data-act="quit"]').click();
  await expect(page.locator('.th-h h2')).toHaveText('Payer');
  await expect(page.locator('.words > .btn')).toHaveText('Apprendre les 2 suivants');
  expect(erreurs).toEqual([]);
});

test('quitter une séance en route : rien n’est appris', async ({ hanko }) => {
  const page = (await hanko.open({ state: H1() })).page;
  await ouvrirTheme(page, 'payer');
  await page.locator('.words > .btn').click();
  for (let i = 0; i < 4; i++) await page.locator('[data-act="cnext"]').click();
  await page.locator('[data-act="go"]').click();
  await repondre(hanko);
  await page.locator('[data-act="quit"]').click();
  expect(await hanko.run(H => H.S.vocab)).toEqual({});
});

test('à l’oreille : le mot n’est pas écrit avant la réponse ; ensuite, il est montré avec sa lecture', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: H1() })).page;
  await ouvrirTheme(page, 'payer');
  await page.locator('.words > .btn').click();
  for (let i = 0; i < 4; i++) await page.locator('[data-act="cnext"]').click();
  await page.locator('[data-act="go"]').click();
  for (let i = 0; i < 5; i++) await repondre(hanko);
  await expect(page.locator('.ask')).toHaveText('Que veut dire ce que tu entends ?');
  const { c } = await hanko.run(H => H.ses.queue[H.ses.i]);
  await expect(page.locator('.qz')).not.toContainText(c);
  await expect(page.locator('.ear')).toHaveAttribute('data-t', c);
  await page.keyboard.press(String((await hanko.run(H => H.ses.queue[H.ses.i].o.indexOf(H.ses.queue[H.ses.i].c))) + 1));
  await expect(page.locator('.note [lang="ja"]')).toHaveText(c);
  await page.keyboard.press('Enter');
  expect(await hanko.run(H => H.ses.i)).toBe(6);
});

test('écoute coupée dans les Réglages : la séance part du français', async ({ hanko }) => {
  const page = (await hanko.open({ state: { ...H1(), ear: false } })).page;
  await ouvrirTheme(page, 'payer');
  await page.locator('.words > .btn').click();
  for (let i = 0; i < 4; i++) await page.locator('[data-act="cnext"]').click();
  await page.locator('[data-act="go"]').click();
  for (let i = 0; i < 5; i++) await repondre(hanko);
  await expect(page.locator('.ask')).toHaveText('Comment ça se dit ?');
  await repondreSansContinuer(hanko, false);
  await expect(page.locator('.note')).toContainText(/^«\s.+\s» se dit .+ veut dire «\s.+\s»\.$/);
});

test('révisions : kana et mots ensemble ; き raté comme mot ne touche pas au kana き', async ({ hanko }) => {
  const du = { box: 2, due: T0 - HOUR };
  const page = (
    await hanko.open({
      state: H1({ き: du, いえ: { box: 1, due: T0 - HOUR }, みせ: { box: 4, due: T0 + DAY } }, { き: du, あ: du }),
    })
  ).page;
  const erreurs = erreursDe(page);
  await expect(page.locator('.rev-n')).toHaveText('4');
  await expect(page.locator('.rev .rev-t b')).toHaveText('à réviser');
  await expect(page.locator('.rev .rev-t span')).toHaveText('2 kana et 2 mots');
  await page.locator('[data-act="review"]').click();
  // le mot き d'abord, puis le kana き
  await hanko.run(H => {
    const q = H.ses.queue,
      mot = q.findIndex(x => x.c === 'き' && x.type.startsWith('v'));
    q.unshift(...q.splice(mot, 1));
    const kana = q.findIndex(x => x.c === 'き' && !x.type.startsWith('v'));
    Object.assign(q[kana], { type: 'k2r', o: undefined });
    q.splice(1, 0, ...q.splice(kana, 1));
    H.render();
  });
  expect(await repondre(hanko, { juste: false })).toMatch(/^v/);
  await finirQuiz(hanko);
  const S = await hanko.stored();
  expect(S.vocab.き).toEqual({ box: 1, due: T0 + 4 * HOUR, lapse: T0 });
  expect(S.vocab.いえ).toEqual({ box: 2, due: T0 + DAY });
  expect(S.vocab.みせ).toEqual({ box: 4, due: T0 + DAY });
  expect(S.learned.き).toEqual({ box: 3, due: T0 + 3 * DAY });
  await expect(page.locator('.mrow .mk')).toHaveText('きarbre');
  await expect(page.locator('.gres .lead')).toContainText('Revois-les, ils reviendront bientôt');
  expect(erreurs).toEqual([]);
});

test('Accueil : les nouveaux mots, sauf si plus de 20 révisions attendent ou si trop peu de mots sont lisibles', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: H1() })).page;
  await expect(page.locator('.nv')).toContainText('nouveaux mots');
  await expect(page.locator('.nv')).toContainText('Saluer');
  await page.locator('.nv [data-act="mots"]').click();
  await expect(page.locator('.qcap')).toHaveText('Saluer');
  await page.locator('[data-act="quit"]').click();
  await expect(page.locator('.hero')).toBeVisible();
  await hanko.run(H => {
    for (const c of Object.keys(H.S.learned).slice(0, 21)) H.S.learned[c].due = 0;
    H.render();
  });
  await expect(page.locator('.nv')).toHaveCount(0);
  await hanko.run(H => {
    H.S.learned = Object.fromEntries(['あ', 'い', 'う', 'え', 'お'].map(c => [c, { box: 1, due: Date.now() + 1e6 }]));
    H.render();
  });
  await expect(page.locator('.nv')).toHaveCount(0);
});

test('rien à apprendre : la face Mots dit pourquoi', async ({ hanko }) => {
  const page = (await hanko.open()).page;
  await ouvrir(page, 'mots');
  await expect(page.locator('.words .lead')).toContainText('Après les voyelles, tu liras déjà あい');
  await expect(page.locator('.th:enabled')).toHaveCount(0);
  await hanko.run(H => {
    H.S.learned = { あ: { box: 1, due: 0 }, い: { box: 1, due: 0 } };
    H.S.vocab = { あい: { box: 1, due: 0 } };
    H.render();
  });
  await expect(page.locator('.words .lead')).toContainText('Tu connais tous les mots que tu sais lire');
  await hanko.run(H => {
    H.S.vocab = Object.fromEntries(H.WORDS.map(w => [w.j, { box: 6, due: 9e15 }]));
    H.render();
  });
  await expect(page.locator('.words .lead')).toContainText('Tu connais tous les mots, bravo');
  await expect(page.locator('.th .fait')).toHaveCount(21);
});

test('chaque mot tient sur une ligne dans sa carte et dans sa question, à 320 px', async ({ hanko }) => {
  await hanko.page.setViewportSize({ width: 320, height: 568 });
  const page = (await hanko.open({ state: H1() })).page;
  await ouvrirTheme(page, 'payer');
  await page.locator('.words > .btn').click();
  const deborde = await hanko.run(H => {
    const trop = [];
    for (const w of H.WORDS) {
      H.ses.items = [w.j];
      H.render();
      for (const e of document.querySelectorAll('.card .pkm, .card .mex, .card > .f')) {
        const r = e.getBoundingClientRect(),
          c = document.querySelector('.card').getBoundingClientRect();
        if (e.scrollWidth > e.clientWidth + 1 || r.left < c.left || r.right > c.right)
          trop.push(`${w.j} ${e.className}`);
      }
      if (document.documentElement.scrollWidth > innerWidth) trop.push(`${w.j} page`);
    }
    return trop;
  });
  expect(deborde).toEqual([]);
});
