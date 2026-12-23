// Appli iPhone : le même jeu, avec le pont vers l'iPhone (src/native/). L'iPhone est simulé (tests/helpers/faux-natif.js) ;
// la vraie appli est construite et lancée dans un simulateur par .github/workflows/ios.yml.
import { test, expect } from '../helpers/hanko.js';
import { fauxNatif } from '../helpers/faux-natif.js';
import { REAL } from './_commun.js';

const CLE = 'hanko-kana-v1';
async function appli(hanko, { state, ...iphone } = {}) {
  await hanko.page.setViewportSize({ width: 393, height: 852 });
  await hanko.page.addInitScript(fauxNatif, iphone);
  return (await hanko.open({ state })).page;
}
const iphone = page => page.evaluate(() => window.__iphone);

test('stockage de la page vidé par iOS : la progression revient des préférences, dès le premier écran', async ({
  hanko,
}) => {
  const page = await appli(hanko, { prefs: { [CLE]: JSON.stringify(REAL) } });
  await expect(page.locator('.figs .fig1 b').first()).toHaveText('15 / 224');
  expect((await hanko.stored()).learned).toEqual(REAL.learned);
});

test('chaque sauvegarde est recopiée dans les préférences ; préférences illisibles : le jeu s’ouvre quand même', async ({
  hanko,
}) => {
  const page = await appli(hanko, { state: REAL, prefs: { [CLE]: '{"learned":' } });
  await expect(page.locator('.figs .fig1 b').first()).toHaveText('15 / 224');
  await hanko.run(H => H.addXp(7));
  expect(JSON.parse((await iphone(page)).prefs[CLE]).xp).toBe(REAL.xp + 7);
});

test('iPhone lent à répondre : le jeu s’ouvre, puis la progression arrive ; la copie n’est jamais écrasée avant d’être lue', async ({
  hanko,
}) => {
  const page = await appli(hanko, { prefs: { [CLE]: JSON.stringify(REAL) }, lent: 4000 });
  await expect(page.locator('.figs .fig1 b').first()).toHaveText('0 / 224');
  await hanko.run(H => H.addXp(3)); // une sauvegarde avant que la copie soit lue
  expect(JSON.parse((await iphone(page)).prefs[CLE])).toEqual(REAL);
  await expect(page.locator('.figs .fig1 b').first()).toHaveText('15 / 224', { timeout: 8000 });
  const copie = JSON.parse((await iphone(page)).prefs[CLE]);
  expect(copie.learned).toEqual(REAL.learned);
  expect(copie.xp).toBe(REAL.xp);
});

test('préférences indisponibles : le jeu marche, et la copie qu’on n’a pas pu lire est laissée telle quelle', async ({
  hanko,
}) => {
  const page = await appli(hanko, { prefs: { [CLE]: JSON.stringify(REAL) }, muet: true });
  await expect(page.locator('.hero')).toBeVisible();
  await hanko.run(H => H.addXp(3));
  expect(JSON.parse((await iphone(page)).prefs[CLE])).toEqual(REAL);
});

test('pas de compte, pas de service worker, pas de mention d’un navigateur ; confidentialité à portée', async ({
  hanko,
}) => {
  const externes = [];
  hanko.page.on('request', r => new URL(r.url()).hostname !== 'localhost' && externes.push(r.url()));
  const page = await appli(hanko, { state: REAL });
  await page.locator('header [data-act="settings"]').click();
  const set = page.locator('.set');
  await expect(set.locator('#login')).toHaveCount(0);
  await expect(set).not.toContainText('Compte');
  await expect(set).not.toContainText(/Safari|navigateur|écran d’accueil/);
  await expect(set.locator('[data-cloud]')).toContainText('sur cet iPhone');
  await expect(set.locator('a[href="confidentialite.html"]')).toBeVisible();
  expect(externes).toEqual([]);
});

test('rappel quotidien : autorisation demandée au moment de l’activer, une semaine programmée, heure modifiable', async ({
  hanko,
}) => {
  const page = await appli(hanko, { state: REAL });
  expect((await iphone(page)).appels).not.toContain('LocalNotifications.requestPermissions');
  await page.locator('header [data-act="settings"]').click();
  const tog = page.locator('[data-act="nrappel"]');
  await expect(tog).not.toBeChecked();
  await expect(page.locator('#rheure')).toHaveCount(0);
  await tog.click();
  await expect(page.locator('#rheure')).toHaveValue('19:00');
  await expect(tog).toBeChecked();
  // REAL a joué aujourd'hui (15 janvier) : du 16 au 21
  await expect.poll(async () => (await iphone(page)).prevus.length).toBe(6);
  expect((await iphone(page)).prevus[0]).toMatchObject({
    title: 'Hanko',
    body: '12 kana à réviser : c’est le bon moment pour ta mémoire.',
    schedule: { at: '2026-01-16T18:00:00.000Z' }, // 19 h à Paris
  });
  await page.locator('#rheure').fill('07:30');
  await expect.poll(async () => (await iphone(page)).prevus[0].schedule.at).toBe('2026-01-16T06:30:00.000Z');
  expect(JSON.parse((await iphone(page)).prefs['hanko-appareil'])).toEqual({
    vib: true,
    rappel: '07:30',
    heure: '07:30',
  });
  await tog.click();
  await expect.poll(async () => (await iphone(page)).prevus).toEqual([]);
});

test('notifications refusées : l’interrupteur reste éteint et dit où les autoriser', async ({ hanko }) => {
  const page = await appli(hanko, { state: REAL, autorise: false });
  await page.locator('header [data-act="settings"]').click();
  await page.locator('[data-act="nrappel"]').click();
  await expect(page.locator('.set')).toContainText('Autorise-les dans Réglages');
  await expect(page.locator('[data-act="nrappel"]')).not.toBeChecked();
  expect((await iphone(page)).prevus).toEqual([]);
});

test('rappel actif : reprogrammé à l’ouverture et en quittant l’appli', async ({ hanko }) => {
  const page = await appli(hanko, {
    state: REAL,
    prefs: { 'hanko-appareil': JSON.stringify({ vib: false, rappel: '20:00', heure: '20:00' }) },
  });
  await expect.poll(async () => (await iphone(page)).prevus.length).toBe(6);
  await page.evaluate(() => {
    window.__iphone.prevus = [];
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await iphone(page)).prevus.length).toBe(6);
  // un rappel resté d'avant, pour un jour où le joueur a déjà joué, est retiré
  await page.evaluate(() => window.__iphone.prevus.unshift({ id: 1, body: 'ancien' }));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(async () => (await iphone(page)).prevus.map(n => n.id)).toEqual([2, 3, 4, 5, 6, 7]);
});

test('notifications coupées depuis dans les réglages de l’iPhone : rappel éteint, rien de redemandé à l’ouverture', async ({
  hanko,
}) => {
  const page = await appli(hanko, {
    state: REAL,
    autorise: false,
    prefs: { 'hanko-appareil': JSON.stringify({ vib: true, rappel: '20:00', heure: '20:00' }) },
  });
  await page.locator('header [data-act="settings"]').click();
  await expect(page.locator('[data-act="nrappel"]')).not.toBeChecked();
  const f = await iphone(page);
  expect(f.prevus).toEqual([]);
  expect(f.appels).not.toContain('LocalNotifications.requestPermissions');
});

test('vibrations : une par réponse, même sons coupés ; coupées dans les Réglages', async ({ hanko }) => {
  const page = await appli(hanko, { state: { ...REAL, snd: false } });
  const vib = async () => (await iphone(page)).appels.filter(a => a.startsWith('Haptics'));
  await page.locator('.hero [data-act="lesson"]').click();
  await page.locator('[data-act="go"]').first().click();
  const [juste, faux] = await hanko.run(H => {
    const Q = H.ses.queue[0];
    return [Q.o.indexOf(Q.c), Q.o.findIndex(c => c !== Q.c)];
  });
  expect(juste).toBeGreaterThanOrEqual(0);
  await page.locator(`.opt[data-i="${faux}"]`).click();
  expect(await vib()).toEqual(['Haptics.notification:ERROR']);
  await page.locator('[data-act="quit"]').click();
  await page.locator('header [data-act="settings"]').click();
  await page.locator('[data-act="nvib"]').click();
  await page.locator('.set [data-act="home"]').click();
  await page.locator('.hero [data-act="lesson"]').click();
  await page.locator('[data-act="go"]').first().click();
  await page.locator('.opt').first().click();
  expect(await vib()).toHaveLength(1);
});

test('partager le code de secours ouvre la feuille de partage de l’iPhone', async ({ hanko }) => {
  const page = await appli(hanko, { state: REAL });
  await page.locator('header [data-act="settings"]').click();
  await page.locator('[data-act="partager"]').click();
  expect((await iphone(page)).appels).toContain('Share.share');
});

test('sur le site : rien de tout cela', async ({ hanko }) => {
  const page = (await hanko.open({ state: REAL })).page;
  await page.locator('header [data-act="settings"]').click();
  await expect(page.locator('.set')).not.toContainText('Sur cet iPhone');
  await expect(page.locator('[data-act="partager"]')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/natif/);
});
