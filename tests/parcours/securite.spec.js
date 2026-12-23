// Sécurité et vie privée : aucun code ni service extérieur sans compte, politique de contenu (CSP) respectée partout,
// sauvegarde piégée sans effet.
import { test as base, expect } from '../helpers/hanko.js';
import { REAL, ouvrir } from './_commun.js';

// Les autres tests contournent la CSP (ils évaluent du code dans la page) ; ici elle s'applique comme en ligne.
const test = base.extend({ bypassCSP: false });

const ecoute = page => {
  const vus = { externes: [], csp: [], libs: [] };
  page.on('request', r => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.hostname !== 'localhost') vus.externes.push(r.url());
    if (/\/vendor\//.test(u.pathname)) vus.libs.push(u.pathname);
  });
  page.on('console', m => /Content Security Policy/i.test(m.text()) && vus.csp.push(m.text()));
  page.on('pageerror', e => vus.csp.push(e.message));
  return vus;
};

test('sans compte : aucune requête hors du site, bibliothèque de connexion pas chargée, CSP respectée partout', async ({
  hanko,
}) => {
  const vus = ecoute(hanko.page);
  const page = (await hanko.open({ state: { ...REAL, unlock: true }, hook: false })).page;
  for (const t of ['path', 'sheet', 'words', 'mots', 'rush', 'brush', 'duel', 'part'])
    if (t === 'duel' || t === 'part') await page.locator(`.seg [data-id="${t}"]`).click();
    else await ouvrir(page, t);
  await page.locator('.seg [data-id="brush"]').click();
  await page.locator('[data-act="bstart"]').click();
  await page.locator('[data-act="bquit"]').click();
  await ouvrir(page, 'words');
  await page.locator('[data-act="wface"][data-v="scenes"]').click();
  await page.locator('[data-act="scene"]').first().click();
  await page.locator('[data-act="quit"]').click();
  await page.locator('header [data-act="settings"]').click();
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
  expect(vus).toEqual({ externes: [], csp: [], libs: [] });

  // et elle agit : du code glissé dans la page ne s'exécute pas
  await page.locator('body').evaluate(b => {
    const s = document.createElement('script');
    s.textContent = 'window.__pirate = 1';
    b.append(s);
  });
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

test('première connexion : la bibliothèque vient du site, et seul Supabase est appelé', async ({ hanko }) => {
  const vus = ecoute(hanko.page);
  const page = (await hanko.open({ state: REAL, hook: false })).page;
  await page.locator('header [data-act="settings"]').click();
  await page.locator('#lmail').fill('joueur@example.test');
  await page.locator('#lpw').fill('mot-de-passe-1');
  await page.locator('[data-sub="login"]').click();
  await expect(page.locator('.amsg')).toContainText('Opération impossible pour le moment'); // réseau coupé par le test
  expect(vus.libs).toHaveLength(1);
  expect([...new Set(vus.externes.map(u => new URL(u).hostname.split('.').slice(-2).join('.')))]).toEqual([
    'supabase.co',
  ]);
});

test('hors ligne, bibliothèque introuvable : la connexion le dit, sans perdre l’adresse saisie', async ({ hanko }) => {
  await hanko.page.route('**/vendor/**', r => r.abort());
  const page = (await hanko.open({ state: REAL })).page;
  await page.locator('header [data-act="settings"]').click();
  await page.locator('#lmail').fill('joueur@example.test');
  await page.locator('#lpw').fill('mot-de-passe-1');
  await page.locator('[data-sub="login"]').click();
  await expect(page.locator('.amsg')).toContainText('Connexion impossible');
  await expect(page.locator('#lmail')).toHaveValue('joueur@example.test');
});

test('session enregistrée, bibliothèque introuvable à l’ouverture : la connexion reprend au retour du réseau', async ({
  hanko,
}) => {
  await hanko.page.route('**/vendor/**', r => r.abort());
  await hanko.page.addInitScript(() => localStorage.setItem('sb-hxnptpndukqivjewwxnj-auth-token', '{}'));
  const page = (await hanko.open({ state: REAL })).page;
  await page.locator('header [data-act="settings"]').click();
  await expect(page.locator('.set')).toContainText('Connexion impossible hors ligne');
  await hanko.page.unroute('**/vendor/**');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => hanko.run(H => H.cloud.st)).not.toBe('off'); // session illisible : formulaire de connexion
  await page.locator('.set [data-act="home"]').click();
  await page.locator('header [data-act="settings"]').click();
  await expect(page.locator('#login')).toBeVisible();
});

test('sauvegarde piégée : aucun HTML injecté, le jeu s’ouvre', async ({ hanko }) => {
  const mal = '<img src=x onerror="window.__pirate=1">';
  const page = (
    await hanko.open({
      state: {
        ...REAL,
        last: '2026-01-15',
        streak: mal,
        goal: mal,
        tests: { h1: mal },
        best: { 'deck-h-kana': { ms: 1, n: mal, acc: mal } },
        scenes: { 'd-bonjour': { n: mal, at: 1 } },
        mix: { 'ぬ|め': { n: mal, w: 0, at: 1 } },
        memo: { あ: { t: mal, at: 1 } },
      },
    })
  ).page;
  for (const t of ['path', 'sheet', 'words', 'rush', 'brush']) await ouvrir(page, t);
  await page.locator('.seg [data-id="duel"]').click();
  await page.locator('header [data-act="settings"]').click();
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  await expect(page.locator('img')).toHaveCount(0);
});
