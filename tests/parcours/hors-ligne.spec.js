// Hors ligne et mises à jour, sur le site tel qu'il est publié (construit par scripts/build.mjs).
// Le jeu n'enregistre le service worker qu'en HTTPS : ici on l'enregistre à la main sur localhost.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '../helpers/hanko.js';
import { build, PUBLISHED } from '../../scripts/build.mjs';
import { REAL, ouvrir } from './_commun.js';

const ROOT = new URL('../../', import.meta.url).pathname;
test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'Service worker et mode hors ligne fiables sous Chromium uniquement dans Playwright',
);

/** Copie des sources publiées dans `dir`, éventuellement modifiées, puis construction de `dir/dist`. */
function site(dir, edit = () => {}) {
  mkdirSync(dir, { recursive: true });
  for (const f of [...PUBLISHED, 'sw.js']) cpSync(join(ROOT, f), join(dir, f), { recursive: true });
  edit(dir);
  return build({ root: dir, out: join(dir, 'dist') });
}
/** Sert le site construit dans `dir` sous /maj/<clé>/ (une clé par test). */
const serve = (request, key, dir) => request.get(`/__maj?key=${key}&dir=` + encodeURIComponent(join(dir, 'dist')));
async function installe(page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}
/** Caches présents, triés ; `caches_(X)` : ceux attendus pour la version construite X (code, et sons/polices/icônes). */
const versionActive = page => page.evaluate(async () => (await caches.keys()).sort().join(','));
const caches_ = X => [X.A, X.V].sort().join(',');
/** Fichiers servis sous la clé depuis le dernier appel. */
const servis = async (request, key) => (await request.get('/__majlog?key=' + key)).json();

test('après une visite, le jeu fonctionne sans réseau', async ({ hanko, context, request }, info) => {
  const A = site(info.outputPath('a'));
  await serve(request, 'horsligne', info.outputPath('a'));
  await hanko.page.addInitScript(s => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('hanko-kana-v1', s);
      sessionStorage.setItem('seeded', '1');
    }
  }, JSON.stringify(REAL));
  const page = hanko.page;
  await page.goto('/maj/horsligne/');
  await installe(page);
  expect(await versionActive(page)).toBe(caches_(A));

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.figs .fig1 b').first()).toHaveText('15 / 224');
  await ouvrir(page, 'brush'); // tracés des kana (data/kana-strokes.json) en cache
  await expect(page.locator('[data-act="bstart"]')).toBeEnabled();
  await ouvrir(page, 'home');
  await page.locator('.hero [data-act="lesson"]').click();
  await expect(page.locator('.card .pk')).toHaveText('た');
  await context.setOffline(false);
});

test('les polices viennent de l’appli, même hors ligne', async ({ hanko, context, request }, info) => {
  site(info.outputPath('a'));
  await serve(request, 'polices', info.outputPath('a'));
  const page = hanko.page;
  const externes = [];
  page.on('request', r => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) externes.push(r.url());
  });
  await page.goto('/maj/polices/');
  await installe(page);
  await context.setOffline(true);
  await page.reload();
  // check() répond vrai pour une famille inconnue : on exige une police @font-face de l'appli, chargée.
  const ok = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('16px "Inter"'),
      document.fonts.load('16px "Noto Sans JP"', 'あ'),
      document.fonts.load('40px "Klee One"', 'あ'),
    ]);
    const charge = nom => [...document.fonts].some(f => f.family.replace(/"/g, '') === nom && f.status === 'loaded');
    return ['Inter', 'Noto Sans JP', 'Klee One'].map(charge);
  });
  expect(ok).toEqual([true, true, true]);
  expect(externes).toEqual([]);
  await context.setOffline(false);
});

test('mise à jour : la nouvelle page n’est jamais servie avec d’anciens modules, puis fonctionne hors ligne', async ({
  hanko,
  context,
  request,
}, info) => {
  const errors = [];
  const page = hanko.page;
  page.on('pageerror', e => errors.push(e.message));
  const A = site(info.outputPath('a'));
  // Version B : un module gagne un export que le point d'entrée utilise. Un ancien util.js en cache casserait la page.
  const B = site(info.outputPath('b'), dir => {
    writeFileSync(
      join(dir, 'src/util.js'),
      readFileSync(join(dir, 'src/util.js'), 'utf8') + "export const VERSION='B';\n",
    );
    const m = join(dir, 'src/main.js');
    writeFileSync(m, readFileSync(m, 'utf8') + "import{VERSION}from'./util.js';document.title='Hanko '+VERSION;\n");
  });
  expect(B.V).not.toBe(A.V);

  await serve(request, 'maj', info.outputPath('a'));
  await page.goto('/maj/maj/');
  await installe(page);
  await expect(page).toHaveTitle('Hanko · kana');

  await serve(request, 'maj', info.outputPath('b')); // déploiement de B
  await page.reload();
  await expect(page).toHaveTitle('Hanko B');
  await expect(page.locator('.dep h1')).toHaveText('Par où commencer ?');
  await expect.poll(() => versionActive(page), { timeout: 10000 }).toBe(caches_(B)); // l'ancien cache est supprimé

  await context.setOffline(true);
  await page.reload();
  await expect(page).toHaveTitle('Hanko B');
  await expect(page.locator('.dep h1')).toHaveText('Par où commencer ?');
  await context.setOffline(false);
  expect(errors).toEqual([]);
});

test('mise à jour du code seul : sons et polices ne sont pas re-téléchargés, et restent hors ligne', async ({
  hanko,
  context,
  request,
}, info) => {
  const page = hanko.page;
  const A = site(info.outputPath('a'));
  const B = site(info.outputPath('b'), dir => {
    writeFileSync(join(dir, 'styles.css'), readFileSync(join(dir, 'styles.css'), 'utf8') + '\n/* B */\n');
  });
  expect(B.V).not.toBe(A.V);
  expect(B.A).toBe(A.A);

  await serve(request, 'assets', info.outputPath('a'));
  await page.goto('/maj/assets/');
  await installe(page);
  await expect.poll(() => versionActive(page)).toBe(caches_(A));
  expect((await servis(request, 'assets')).filter(f => f.startsWith('/audio/')).length).toBeGreaterThan(100);

  await serve(request, 'assets', info.outputPath('b')); // déploiement de B
  await page.reload();
  await expect.poll(() => versionActive(page), { timeout: 10000 }).toBe(caches_(B));
  const charges = await servis(request, 'assets');
  expect(charges).toContain('/styles.css');
  expect(charges.filter(f => /\.(mp3|woff2|png|svg)$/.test(f))).toEqual([]); // audio/sources.json est du code

  await context.setOffline(true);
  expect(
    await page.evaluate(async () => {
      const r = await fetch('audio/3042.mp3');
      return r.ok && (await r.arrayBuffer()).byteLength > 1000;
    }),
  ).toBe(true);
  await context.setOffline(false);
});

test('réseau présent mais muet (métro) : le jeu s’ouvre depuis le cache au bout de quelques secondes', async ({
  hanko,
  request,
}, info) => {
  site(info.outputPath('a'));
  await serve(request, 'muet', info.outputPath('a'));
  const page = hanko.page;
  await page.goto('/maj/muet/');
  await installe(page);
  await request.get('/__majmuet?key=muet'); // le serveur accepte les demandes et ne répond plus
  const t = Date.now();
  await page.reload({ waitUntil: 'commit' });
  await expect(page.locator('.dep')).toBeVisible({ timeout: 15000 });
  expect(Date.now() - t).toBeLessThan(12000); // une seule attente pour toute la page, pas une par fichier
  await request.get('/__majmuet?key=muet&fin=1');
});
