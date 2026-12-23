// Nombres et prix à l'oreille (docs/superpowers/specs/2026-12-23-nombres-et-prix-design.md) : thème « Compter » en
// chiffres, « Quel prix entends-tu ? » dans une scène et en révision.
import { test, expect, T0, HOUR, DAY } from '../helpers/hanko.js';
import { finirQuiz, repondre } from '../helpers/joueur.js';
import { UN, unitItems } from '../../src/data/kana.js';
import { ouvrirTheme } from './_commun.js';

/** Tous les hiragana appris ; `plus` : le reste de la sauvegarde. */
const H = (plus = {}) => ({
  learned: Object.fromEntries(
    ['h1', 'h2', 'h3'].flatMap(u => unitItems(UN[u])).map(c => [c, { box: 2, due: T0 + 9 * DAY }]),
  ),
  done: Object.fromEntries(['h1', 'h2', 'h3'].flatMap(u => UN[u].lessons).map(l => [l.id, true])),
  xp: 500,
  goal: 0,
  ...plus,
});
const fichier = cle => 'audio/' + [...cle].map(c => c.codePointAt(0).toString(16)).join('-') + '.mp3';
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
/** Ouvre une scène à l'étape Réponds, sur sa question de prix, avec ce prix et ces choix. */
async function prix(hanko, id, n, o, plus) {
  const page = (await hanko.open({ state: H(plus) })).page;
  await page.locator('.tabbar [data-id="words"]').click();
  await page.locator(`.sc[data-id="${id}"]`).click();
  await page.locator('.etapes [data-n="2"]').click();
  await hanko.run(
    (H, [n, o]) => {
      const i = H.ses.queue.findIndex(x => x.type === 'dprix');
      Object.assign(H.ses.queue[i], { n, o: o.map(String) });
      H.ses.i = i;
      H.render();
    },
    [n, o],
  );
  return page;
}

test('Compter : vingt nombres en chiffres ; la fiche d’un nombre piégeux a sa note', async ({ hanko }) => {
  const page = (await hanko.open({ state: H() })).page;
  await ouvrirTheme(page, 'compter');
  await expect(page.locator('.wd')).toHaveCount(20);
  await expect(page.locator('.wd .f.chf').first()).toHaveText('1');
  await expect(page.locator('.wd[data-t="せん"]')).toHaveAttribute('aria-label', /, sen, 1\s000, /);
  await page.locator('.words > .btn').click();
  await expect(page.locator('.card .pkm')).toHaveText('いち');
  await expect(page.locator('.card > .f')).toHaveText('1');
  await expect(page.locator('.card .nx')).toHaveCount(0);
  await page.locator('[data-act="cnext"]').click();
  await expect(page.locator('.card .pkm')).toHaveText('に');
  await expect(page.locator('.card .mex')).toHaveCount(0); // に y serait la particule
  for (let i = 0; i < 2; i++) await page.locator('[data-act="cnext"]').click();
  await expect(page.locator('.card .nx')).toHaveText('On dit aussi し. Pour un prix, c’est よん.');
  await page.locator('[data-act="cnext"]').click();
  await page.locator('[data-act="go"]').click();
  await expect(page.locator('.opt.chf').first()).toBeVisible();
  await finirQuiz(hanko);
  expect(Object.keys((await hanko.stored()).vocab)).toEqual(['いち', 'に', 'さん', 'よん', 'ご']);
});

test('quel prix : entendu, jamais écrit avant la réponse ; juste, le prix est montré et redit', async ({ hanko }) => {
  await espion(hanko);
  const page = await prix(hanko, 'd-konbini', 860, [680, 860, 360, 8600]);
  const son = '@d-konbini-06=860';
  await expect(page.locator('.ask2')).toHaveText('Quel prix entends-tu ?');
  await expect(page.locator('.bl .j')).toHaveText('＿＿ えん です。');
  await expect(page.locator('.bl .tr')).toHaveCount(0);
  await expect(page.locator('.bl .say')).toHaveAttribute('data-t', son);
  await expect(page.locator('.opt.px')).toHaveText([/^680\s¥$/, /^860\s¥$/, /^360\s¥$/, /^8\s600\s¥$/]);
  await expect.poll(() => page.evaluate(() => window.__joue.at(-1))).toBe(fichier(son));
  const avant = await page.evaluate(() => window.__joue.length);
  await page.locator('.opt[data-i="1"]').click();
  await expect(page.locator('.fb')).toHaveClass(/\bok\b/);
  await expect(page.locator('.bl .j')).toHaveText('はっぴゃく ろくじゅう えん です。');
  await expect(page.locator('.bl .tr')).toContainText('happyaku rokujuu en desu');
  await expect(page.locator('.bl .tr')).toContainText('860 yens.');
  await expect.poll(() => page.evaluate(() => window.__joue.length)).toBe(avant + 1); // redit une fois
  expect(await hanko.run(H => H.S.dial['d-konbini-06'].n)).toBe(0);
  await page.locator('#nb').click();
  await expect(page.locator('.gres h1')).toHaveText('Scène terminée');
});

test('quel prix : une erreur découpe le prix et dit celui qu’on avait choisi ; elle pèse sur la réplique', async ({
  hanko,
}) => {
  const page = await prix(hanko, 'd-prix', 1500, [5100, 1500, 1200, 15000]);
  await page.keyboard.press('1');
  const note = page.locator('.fb .note');
  await expect(note).toContainText(/せん \(1\s000\) et ごひゃく \(500\)\s: 1\s500 yens\./);
  await expect(note).toContainText(/5\s100 se dit ごせん ひゃく\./);
  await expect(page.locator('.opt.bad')).toHaveText(/^5\s100\s¥$/);
  await expect(page.locator('.opt.ok')).toHaveText(/^1\s500\s¥$/);
  expect(await hanko.run(H => H.S.dial['d-prix-02'].n)).toBe(1);
});

test('les prix suivent les nombres connus : ceux de la scène, puis ceux appris dans « Compter »', async ({ hanko }) => {
  const page = await prix(hanko, 'd-prix', 1500, [1500, 500, 1000, 5100]);
  const tires = async () => {
    const vus = new Set();
    for (let k = 0; k < 12; k++) {
      await page.locator('.etapes [data-n="2"]').click();
      vus.add(await hanko.run(H => H.ses.queue.at(-1).n));
    }
    return [...vus].sort((a, b) => a - b);
  };
  expect(await tires()).toEqual([500, 1000, 1500]);
  await hanko.run(H => {
    for (const j of ['に', 'ご', 'いちまん']) H.S.vocab[j] = { box: 1, due: 0 };
  });
  expect((await tires()).every(n => [500, 1000, 1500, 2000, 2500, 5000, 10000, 12000, 15000].includes(n))).toBe(true);
});

test('écoute coupée dans les Réglages : pas de question de prix', async ({ hanko }) => {
  const page = (await hanko.open({ state: H({ ear: false }) })).page;
  await page.locator('.tabbar [data-id="words"]').click();
  await page.locator('.sc[data-id="d-prix"]').click();
  expect(await hanko.run(H => H.ses.queue.some(x => x.type === 'dprix'))).toBe(false);
});

test('révisions : un prix raté revient à la fin, sans allonger la séance ni toucher aux niveaux', async ({ hanko }) => {
  const etat = H({ scenes: { 'd-prix': { n: 1, at: 1 } }, dial: { 'd-prix-02': { n: 3, at: 1 } } });
  etat.learned.あ = { box: 2, due: T0 - HOUR };
  const page = (await hanko.open({ state: etat })).page;
  await page.locator('[data-act="review"]').click();
  const q = await hanko.run(H => H.ses.queue.map(x => x.type));
  expect(q.length).toBe(3);
  expect(q[1]).toBe('dprix');
  await repondre(hanko);
  await expect(page.locator('.scap')).toHaveText('Combien ça coûte ?');
  await expect(page.locator('.ask2')).toHaveText('Quel prix entends-tu ?');
  const avant = await hanko.run(H => JSON.stringify([H.S.learned, H.S.vocab]));
  const i = await hanko.run(H => H.ses.queue[1].o.findIndex(x => x !== String(H.ses.queue[1].n)));
  await page.locator(`.opt[data-i="${i}"]`).click();
  await page.locator('#nb').click();
  expect(await hanko.run(H => [H.ses.i, H.ses.queue.length])).toEqual([2, 3]);
  expect(await hanko.run(H => JSON.stringify([H.S.learned, H.S.vocab]))).toBe(avant);
  // à la fin, « À retravailler » montre le prix demandé, pas la réplique de la scène
  const n = await hanko.run(H => H.ses.queue[1].n);
  await hanko.run(H => {
    H.ses.queue.length = 2;
    H.ses.i = 1;
    H.ses.ans = { ok: false, msg: '', i: 0 };
    H.render();
  });
  await page.locator('#nb').click();
  const mk = page.locator(`.mk[data-t="@d-prix-02=${n}"]`);
  await expect(mk).toContainText('えん です。');
  await expect(mk.locator('small')).toHaveText(new RegExp(`^${String(n).replace(/\B(?=(\d{3})+$)/g, '\\s')} yens\\.$`));
});

for (const [nom, w, h, px] of [
  ['320 px', 320, 568, 16],
  ['texte à 200 %', 390, 844, 32],
])
  test(`rien ne déborde : prix et nombres, ${nom}`, async ({ hanko }) => {
    await hanko.page.setViewportSize({ width: w, height: h });
    const page = await prix(hanko, 'd-prix', 15000, [15000, 51000, 25000, 1500]);
    await page.addStyleTag({ content: `html { font-size: ${px}px; }` });
    // le quiz glisse de quelques pixels à l'ouverture : on attend qu'il soit posé
    const deborde = () =>
      page.evaluate(() => [
        ...[...document.querySelectorAll('.opt, .bb, .bb .tx, .fb .note, .wd, .card')]
          .filter(e => e.scrollWidth > e.clientWidth + 1)
          .map(e => `${e.className} : ${e.textContent.trim().slice(0, 30)}`),
        ...(document.documentElement.scrollWidth > innerWidth ? ['page'] : []),
      ]);
    await expect.poll(deborde).toEqual([]);
    await page.locator('.opt[data-i="1"]').click();
    await expect.poll(deborde).toEqual([]);
    await page.locator('[data-act="quit"]').click();
    await ouvrirTheme(page, 'compter');
    await expect.poll(deborde).toEqual([]);
  });
