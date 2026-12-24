// Se repérer dans sa progression : le Parcours s'ouvre sur la leçon en cours, l'Accueil dit où on en est, la fin d'une
// leçon dit ce qui vient (docs/superpowers/specs/2026-12-24-se-reperer-design.md).
import { test, expect, T0 } from '../helpers/hanko.js';
import { etape, finirQuiz } from '../helpers/joueur.js';
import { SCENES } from '../../src/data/dialogues.js';
import { UNITS } from '../../src/data/kana.js';
import { ouvrir } from './_commun.js';

test.use({ viewport: { width: 390, height: 844 } });

const LECONS = UNITS.flatMap(u => u.lessons);
/** Sauvegarde après les `n` premières leçons ; ni dessin ni écoute, pour des quiz rapides. */
const apres = (n, plus = {}) => ({
  depart: 'zero',
  draw: false,
  ear: false,
  done: Object.fromEntries(LECONS.slice(0, n).map(l => [l.id, true])),
  learned: Object.fromEntries(LECONS.slice(0, n).flatMap(l => l.items.map(c => [c, { box: 3, due: T0 + 9e8 }]))),
  ...plus,
});
/** Scènes jouées une fois. */
const jouees = (...ids) => ({ scenes: Object.fromEntries(ids.map(id => [id, { n: 1, at: T0 }])) });
const y = page => page.evaluate(() => Math.round(window.scrollY));
/** Clic direct, sans le défilement automatique de Playwright. */
const toucher = (page, s) => page.evaluate(s => document.querySelector(s).click(), s);
/** Haut de la leçon en cours, en part de la hauteur de l'écran. */
const hauteur = page =>
  page.evaluate(() => document.querySelector('.stp.cur').getBoundingClientRect().top / window.innerHeight);

test('le Parcours s’ouvre sur la leçon en cours, l’en-tête de son unité collé sous celui de l’appli', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: apres(30) })).page;
  await ouvrir(page, 'path');
  expect(await y(page)).toBeGreaterThan(2000);
  const h = await hauteur(page);
  expect(h).toBeGreaterThan(0.35);
  expect(h).toBeLessThan(0.55);
  const [haut, tete, titre] = await page.evaluate(() => {
    const u = document.querySelector('.stp.cur').closest('.unit').querySelector('.uhead');
    return [
      document.querySelector('.top').getBoundingClientRect().bottom,
      u.getBoundingClientRect().top,
      u.querySelector('h3').textContent,
    ];
  });
  expect(titre).toBe('Katakana · les bases');
  await expect(page.locator('.par .go')).toHaveText('Commencer');
  expect(tete - haut).toBeGreaterThanOrEqual(6);
  expect(tete - haut).toBeLessThanOrEqual(10);
  // les kana qui défilent ne se voient jamais entre les deux en-têtes (une fois l'onglet arrivé : il fond en 0,2 s)
  await expect(page.locator('.tabv')).toHaveCSS('opacity', '1');
  const bande = async dy => {
    await page.evaluate(dy => window.scrollBy(0, dy), dy);
    const png = await page.screenshot({ clip: { x: 60, y: Math.ceil(haut) + 1, width: 270, height: 5 } });
    return png.toString('base64');
  };
  const vues = new Set();
  for (let i = 0; i < 6; i++) vues.add(await bande(-19));
  expect(vues.size).toBe(1);
});

test('Parcours : la position est retrouvée ; toucher l’onglet ouvert ramène à la leçon en cours', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(30) })).page;
  await ouvrir(page, 'path');
  await page.evaluate(() => document.fonts.ready);
  await toucher(page, '.tabbar [data-id="path"]');
  const la = await y(page);
  await page.evaluate(() => window.scrollTo(0, 300));
  await toucher(page, '.tabbar [data-id="home"]');
  await toucher(page, '.tabbar [data-id="path"]');
  await expect.poll(() => y(page)).toBe(300);
  await toucher(page, '.tabbar [data-id="path"]');
  await expect.poll(() => y(page)).toBe(la);
});

test('Parcours : après une leçon finie, il se rouvre sur la suivante', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(30) })).page;
  await ouvrir(page, 'path');
  await page.evaluate(() => window.scrollTo(0, 300));
  await hanko.run((H, id) => (H.S.done[id] = true), LECONS[30].id);
  await ouvrir(page, 'home');
  await toucher(page, '.tabbar [data-id="path"]');
  await expect(page.locator('.stp.cur')).toHaveAttribute('data-id', LECONS[31].id);
  await expect.poll(() => hauteur(page)).toBeGreaterThan(0.35);
  expect(await hauteur(page)).toBeLessThan(0.55);
});

for (const [quand, n, scenes] of [
  ['tout au début', 0, []],
  ['fini, scènes comprises', LECONS.length, SCENES.map(s => s.id)],
])
  test(`Parcours ${quand} : il s’ouvre en haut`, async ({ hanko }) => {
    const page = (await hanko.open({ state: apres(n, jouees(...scenes)) })).page;
    await ouvrir(page, 'path');
    await expect(page.locator('.stp.cur')).toHaveCount(n ? 0 : 1);
    expect(await y(page)).toBe(0);
  });

test('première leçon d’une unité : la bulle « Commencer » n’est pas rognée par l’en-tête', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(0) })).page;
  await ouvrir(page, 'path');
  const [tete, bulle] = await page.evaluate(() => [
    document.querySelector('.uhead').getBoundingClientRect().bottom,
    document.querySelector('.par .go').getBoundingClientRect().top,
  ]);
  expect(bulle).toBeGreaterThan(tete);
});

test('téléphone couché : l’en-tête d’unité ne reste pas collé', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(30) })).page;
  await page.setViewportSize({ width: 844, height: 390 });
  await ouvrir(page, 'path');
  expect(
    await page
      .locator('.uhead')
      .first()
      .evaluate(e => getComputedStyle(e).position),
  ).toBe('static');
});

test('Accueil : la carte dit l’unité et la place de la leçon', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(5) })).page;
  await expect(page.locator('.hero .kick')).toHaveText(['Hiragana · les bases', 'Leçon 6 sur 10']);
});

test('Accueil : quatre étapes, sceau des étapes finies', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(30, { scenes: { 'd-bonjour': { n: 1, at: T0 } } }) })).page;
  const pas = page.locator('.pas li');
  await expect(page.locator('.pas h2')).toHaveText('Ta progression');
  await expect(pas.locator('b')).toHaveText([
    'Lire les hiragana de base',
    'Lire des phrases en hiragana',
    'Jouer des scènes au Japon',
    'Lire les katakana des menus',
  ]);
  await expect(pas.locator('.pas-n')).toHaveText(['10 / 10', '17 / 17', '1 / 6', '3 / 25']);
  await expect(page.locator('.pas .seal')).toHaveCount(2);
  await expect(pas.nth(3)).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.pas [aria-current]')).toHaveCount(1);
  await expect(pas.nth(0)).toContainText('Terminée'); // dit aux lecteurs d'écran, le sceau est décoratif
});

test('étapes : à 320 px et 200 %, le compte reste aligné sous le nom de l’étape', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(5) })).page;
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: 'html { font-size: 32px; }' });
  const ecarts = await page.evaluate(() =>
    [...document.querySelectorAll('.pas li')].map(l => {
      const [b, n] = [l.querySelector('b'), l.querySelector('.pas-n')].map(e => e.getBoundingClientRect());
      return n.top >= b.bottom - 1 ? Math.round(n.left - b.left) : 0;
    }),
  );
  expect(ecarts).toEqual([0, 0, 0, 0]);
});

test('fin d’une leçon : ce qui reste avant la suite', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(5) })).page;
  await finirLecon(hanko, LECONS[5].id);
  await expect(page.locator('h1')).toHaveText('Leçon terminée');
  await expect(page.locator('.gpas')).toContainText('Encore 4 leçons avant les dialogues');
  await expect(page.locator('.gpas')).toContainText('6 / 10');
  expect(await page.locator('.gpas .ubar i').evaluate(e => e.style.width)).toBe('60%');
  await expect(page.locator('.gres .rfigs .fig1')).toHaveCount(3);
});

test('fin d’une étape : ce qu’on sait lire, les dialogues ouverts et la première scène', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(9) })).page;
  await finirLecon(hanko, LECONS[9].id);
  await expect(page.locator('.gres .kick')).toHaveText('Étape terminée');
  await expect(page.locator('h1')).toHaveText('Tu sais lire les hiragana de base');
  await expect(page.locator('.gpas')).toContainText('10 / 10');
  await expect(page.locator('.gres .lead')).toContainText('Les dialogues sont ouverts.');
  await expect(page.locator('.gacts .btn')).toHaveText(['Jouer la première scène', 'Leçon suivante']);
  await expect(page.locator('.gres .btn.ac')).toHaveCount(1);
  await page.locator('.gacts .btn.ac').click();
  expect(await hanko.run(H => [H.view, H.ses.kind, H.ses.id])).toEqual(['quiz', 'scene', 'd-bonjour']);

  // refaite plus tard, la même leçon ne referme pas une étape déjà finie
  await page.locator('[data-act="quit"]').click();
  await finirLecon(hanko, LECONS[9].id);
  await expect(page.locator('h1')).toHaveText('Leçon terminée');
  await expect(page.locator('.gres .kick, .gpas')).toHaveCount(0);
});

test('fin des hiragana : une scène, puis les katakana', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(26) })).page;
  await finirLecon(hanko, LECONS[26].id);
  await expect(page.locator('h1')).toHaveText('Tu sais lire des phrases en hiragana');
  await expect(page.locator('.gres .lead')).toHaveText(/Au restaurant.*, puis les katakana\.$/);
  await expect(page.locator('.gacts .btn')).toHaveText(['Jouer la scène', 'Leçon suivante']);
});

test('fin des hiragana, scène déjà jouée : la suite, ce sont les katakana', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(26, jouees('d-resto')) })).page;
  await finirLecon(hanko, LECONS[26].id);
  await expect(page.locator('.gres .lead')).toContainText('La suite : les katakana.');
  await expect(page.locator('.gres .lead')).toContainText('Encore 25 leçons');
  await expect(page.locator('.gacts .btn')).toHaveText(['Leçon suivante', 'Retour']);
});

test('fin du parcours : bravo, et la scène suivante', async ({ hanko }) => {
  const tout = apres(LECONS.length, { scenes: { 'd-bonjour': { n: 1, at: T0 } } });
  delete tout.done['k-wa']; // il ne manque qu'une ligne de katakana
  const page = (await hanko.open({ state: tout })).page;
  await finirLecon(hanko, 'k-wa');
  await expect(page.locator('h1')).toHaveText('Tu sais lire les katakana des menus');
  await expect(page.locator('.gres .lead')).toContainText('Tu as vu tous les kana, bravo !');
  await expect(page.locator('.gacts .btn')).toHaveText(['Jouer la scène suivante', 'Retour']);
  await page.locator('.gacts [data-act="home"]').click();
  await ouvrir(page, 'home');
  await expect(page.locator('.hero h1')).toHaveText('La suite : les dialogues');
});

/* Un seul chemin : les scènes de dialogue posées dans le Parcours (2026-12-24-un-seul-chemin-design.md) */

test('Parcours : une scène après chacune des six premières unités, hors du compte des unités', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(30, jouees('d-bonjour')) })).page;
  await ouvrir(page, 'path');
  const ordre = await page.evaluate(() =>
    [...document.querySelectorAll('.par .uhead, .halte')].map(e =>
      e.matches('.halte') ? `  ${e.querySelector('b').textContent}` : e.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );
  expect(ordre).toEqual([
    'Hiragana · les bases 10 / 10',
    '  Bonjour\u00a0!',
    'Hiragana · sons voisés 5 / 5',
    '  Faire connaissance',
    'Hiragana · combinaisons 4 / 4',
    '  Merci, pardon',
    'Hiragana · lire des mots 3 / 3',
    '  Au konbini',
    'Les particules 5 / 5',
    '  Au restaurant',
    'Katakana · les bases 3 / 10',
    '  Combien ça coûte\u00a0?',
    'Katakana · sons voisés 0 / 5',
    'Katakana · combinaisons 0 / 4',
    'Katakana · sons étrangers 0 / 6',
  ]);
  // scènes laissées derrière : ouvertes, sans rappel ; le Parcours s'ouvre sur la leçon
  await expect(page.locator('.halte .seal')).toHaveCount(1);
  await expect(page.locator('.halte button').first()).toContainText('Faite');
  await expect(page.locator('.halte button:disabled, .halte.cur')).toHaveCount(0);
  await expect(page.locator('.stp.cur')).toHaveAttribute('data-id', LECONS[30].id);
  await ouvrir(page, 'home');
  await expect(page.locator('.hero [data-act="lesson"]')).toHaveText('Commencer la leçon');
});

test('Parcours : scènes fermées avant la fin des hiragana de base', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(4) })).page;
  await ouvrir(page, 'path');
  await expect(page.locator('.halte button:disabled')).toHaveCount(6);
  await expect(page.locator('.halte.cur')).toHaveCount(0);
});

test('tour d’une scène : le Parcours s’ouvre dessus, l’Accueil la propose, et « Leçon suivante » la saute', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: apres(10) })).page;
  await expect(page.locator('.hero .kick')).toHaveText(['Dialogue', 'Scène 1 sur 6']);
  await expect(page.locator('.hero h1')).toHaveText('Bonjour\u00a0!');
  await expect(page.locator('.hero-s')).toContainText('おはよう ございます。');
  await expect(page.locator('.hero-s')).toContainText('Bonjour (le matin)');
  await expect(page.locator('.hero .btn')).toHaveText(['Jouer la scène', 'Leçon suivante']);

  await ouvrir(page, 'path');
  await expect(page.locator('.stp.cur')).toHaveCount(0);
  await expect(page.locator('.par .go')).toHaveText('Commencer');
  const h = await page.locator('.halte.cur button').evaluate(e => e.getBoundingClientRect().top / window.innerHeight);
  expect(h).toBeGreaterThan(0.35);
  expect(h).toBeLessThan(0.55);

  await ouvrir(page, 'home');
  await page.locator('.hero .btn.gh').click();
  expect(await hanko.run(H => [H.view, H.ses.id])).toEqual(['cards', 'h-ga']);
  await page.locator('[data-act="quit"]').click();
  await expect(page.locator('.hero h1')).toHaveText('Bonjour\u00a0!'); // leçon quittée : rien n'est encore sauté
  await finirLecon(hanko, 'h-ga');
  await expect(page.locator('.gacts .btn')).toHaveText(['Leçon suivante', 'Retour']);
  await page.locator('.gacts [data-act="home"]').click();
  await expect(page.locator('.stp.cur')).toHaveAttribute('data-id', 'h-za');
  await expect(page.locator('.halte.cur')).toHaveCount(0);
  await expect(page.locator('.halte button').first()).toBeEnabled();
});

test('un seul chemin : dernière leçon de l’unité, scène, puis première leçon de l’unité suivante', async ({
  hanko,
}) => {
  const page = (await hanko.open({ state: apres(14, jouees('d-bonjour')) })).page;
  await finirLecon(hanko, LECONS[14].id);
  await expect(page.locator('h1')).toHaveText('Leçon terminée');
  await expect(page.locator('.gres .lead')).toContainText(/une scène\. .*Faire connaissance/);
  await expect(page.locator('.gacts .btn')).toHaveText(['Jouer la scène', 'Leçon suivante']);
  await page.locator('.gacts .btn.ac').click();
  expect(await hanko.run(H => [H.ses.kind, H.ses.id])).toEqual(['scene', 'd-connaitre']);
  await finirScene(hanko);
  await expect(page.locator('h1')).toHaveText('Scène terminée');
  await expect(page.locator('.gacts .btn')).toHaveText(['Leçon suivante', 'Rejouer']);
  await page.locator('.gacts .btn.ac').click();
  expect(await hanko.run(H => [H.view, H.ses.id])).toEqual(['cards', LECONS[15].id]);
});

test('scène quittée depuis le Parcours : on y revient ; jouée, il se rouvre sur la leçon', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(10) })).page;
  await ouvrir(page, 'path');
  await page.locator('.halte.cur button').click();
  await page.locator('[data-act="quit"]').click();
  await expect(page.locator('.halte.cur button')).toBeInViewport();
  await page.locator('.halte.cur button').click();
  await finirScene(hanko);
  await page.locator('.gres-top [data-act="home"]').click();
  await expect(page.locator('.halte.cur')).toHaveCount(0);
  await expect(page.locator('.halte .seal')).toHaveCount(1);
  await expect(page.locator('.stp.cur')).toHaveAttribute('data-id', 'h-ga');
  expect(await hauteur(page)).toBeGreaterThan(0.35);
  expect(await hauteur(page)).toBeLessThan(0.55);
});

test('parcours fini : il s’ouvre sur la prochaine scène, celle de l’Accueil', async ({ hanko }) => {
  const page = (await hanko.open({ state: apres(LECONS.length, jouees('d-bonjour')) })).page;
  await expect(page.locator('.hero [data-act="scene"]')).toHaveAttribute('data-id', 'd-connaitre');
  await ouvrir(page, 'path');
  await expect(page.locator('.halte.cur button')).toHaveAttribute('data-id', 'd-connaitre');
  await expect(page.locator('.halte.cur button')).toBeInViewport();
});

for (const [larg, taille] of [
  [390, 32],
  [320, 16],
  [320, 32],
])
  test(`scène dans le Parcours et à l’Accueil : tout tient à ${larg} px, texte à ${(taille / 16) * 100} %`, async ({
    hanko,
  }) => {
    const page = (await hanko.open({ state: apres(10) })).page;
    await page.setViewportSize({ width: larg, height: 640 });
    await page.addStyleTag({ content: `html { font-size: ${taille}px; }` });
    /** Ce qui sort de l'écran ou de sa carte. */
    const sorties = () =>
      page.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('page');
        for (const c of document.querySelectorAll('.halte button, .hero')) {
          const r = c.getBoundingClientRect();
          if (r.left < 0 || r.right > innerWidth) out.push('carte');
          for (const e of c.querySelectorAll('b, small, h1, p, span:not(.go):not(.vh), .btn')) {
            const s = document.createRange();
            s.selectNodeContents(e);
            const b = s.getBoundingClientRect();
            if (b.left < r.left - 1 || b.right > r.right + 1) out.push(e.textContent.slice(0, 20));
          }
        }
        return out;
      });
    for (let i = 0; i < SCENES.length; i++) {
      // chaque scène à son tour : les unités d'avant finies, les scènes d'avant jouées
      await hanko.run(
        (H, [i, ids]) => {
          H.S.done = Object.fromEntries(H.UNITS.slice(0, i + 1).flatMap(u => u.lessons.map(l => [l.id, true])));
          H.S.scenes = Object.fromEntries(ids.map(id => [id, { n: 1, at: 1 }]));
          H.render();
        },
        [i, SCENES.slice(0, i).map(s => s.id)],
      );
      await expect(page.locator('.hero [data-act="scene"]')).toHaveAttribute('data-id', SCENES[i].id);
      expect(await sorties(), SCENES[i].t).toEqual([]);
    }
    await hanko.run(H => {
      H.S.done = Object.fromEntries(H.UNITS[0].lessons.map(l => [l.id, true]));
      H.S.scenes = {};
      H.render();
    });
    await ouvrir(page, 'path');
    expect(await sorties()).toEqual([]);
    // la bulle « Commencer » reste au-dessus de sa carte, sans toucher le test de l'unité
    const [go, carte, avant] = await page.evaluate(() => {
      const c = document.querySelector('.halte.cur');
      const u = c.previousElementSibling.querySelector('.stp.test');
      return [c.querySelector('.go'), c.querySelector('button'), u].map(e => {
        const r = e.getBoundingClientRect();
        return { h: r.top, b: r.bottom };
      });
    });
    expect(go.b).toBeLessThanOrEqual(carte.h);
    expect(go.h).toBeGreaterThanOrEqual(avant.b);
  });

/** Va à la dernière question de la scène en cours et y répond juste. */
async function finirScene(hanko) {
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 1;
    H.render();
  });
  await etape(hanko);
}
/** Joue une leçon depuis le Parcours, en allant tout de suite à sa dernière question. */
async function finirLecon(hanko, id) {
  await ouvrir(hanko.page, 'path');
  await toucher(hanko.page, `[data-act="lesson"][data-id="${id}"]`);
  await hanko.page.locator('[data-act="go"]').first().click();
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 1;
    H.render();
  });
  const part = await hanko.run(H => {
    const q = H.ses.queue[H.ses.i];
    return H.PHRASE[q.c] ? q.o.indexOf(H.PHRASE[q.c].p) : H.LECTURE[q.c] ? q.o.indexOf(H.LECTURE[q.c].r) : -1;
  });
  if (part < 0) return void (await finirQuiz(hanko));
  await hanko.page.locator('.opts .opt').nth(part).click();
  await hanko.page.locator('#nb').click();
}
