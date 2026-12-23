// Synchronisation en ligne avec de faux services (aucun appel réseau) : Supabase et compte Claude.
import { test, expect, T0, HOUR } from '../helpers/hanko.js';
import { finirQuiz } from '../helpers/joueur.js';
import { REAL, sortKeys, ouvrir } from './_commun.js';

const SESSION = { user: { id: 'joueur-1', email: 'joueur@example.test' }, access_token: 'x' };
const synced = hanko => hanko.page.waitForFunction(() => __hanko.cloud.st === 'ok' && !__hanko.cloud.busy);

test.describe('Supabase', () => {
  test('nouvel appareil connecté : la progression en ligne est récupérée', async ({ hanko }) => {
    const page = (await hanko.open({ neuf: true, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await expect(page.locator('.hero')).toBeVisible(); // pas « Par où commencer ? » : la progression est retrouvée
    expect(sortKeys(await hanko.run(H => H.S))).toEqual(
      sortKeys({
        ...REAL,
        mix: {},
        romaji: false,
        memo: {},
        goal: null,
        days: {},
        stamps: {},
        part: {},
        earMix: {},
        scenes: {},
        dial: {},
        depart: '',
        vocab: {},
      }),
    );
    expect(sortKeys(await hanko.stored())).toEqual(
      sortKeys({
        ...REAL,
        mix: {},
        romaji: false,
        memo: {},
        goal: null,
        days: {},
        stamps: {},
        part: {},
        earMix: {},
        scenes: {},
        dial: {},
        depart: '',
        vocab: {},
      }),
    );
    await page.locator('header [data-act="settings"]').click();
    await expect(page.locator('.set [data-cloud]')).toContainText('Sauvegardée sur ton compte (joueur@example.test)');
    await page.locator('.set [data-act="home"]').click();
  });

  test('progression hors ligne plus récente : fusionnée et renvoyée en ligne', async ({ hanko }) => {
    const local = {
      ...REAL,
      at: REAL.at + HOUR,
      xp: 510,
      learned: { ...REAL.learned, た: { box: 1, due: T0 } },
      done: { ...REAL.done, 'h-ta': true },
    };
    const remote = { ...REAL, learned: { ...REAL.learned, あ: { box: 5, due: T0 + 99 * HOUR } }, tests: { h1: 70 } };
    await hanko.open({ state: local, supabase: { session: SESSION, remote } });
    await synced(hanko);
    const row = (await hanko.fake()).rows['joueur-1'];
    expect(row.learned.た).toEqual({ box: 1, due: T0 });
    expect(row.learned.あ.box).toBe(5);
    expect(row.done['h-ta']).toBe(true);
    expect(row.tests).toEqual({ h1: 70 });
    expect(row.xp).toBe(510);
  });

  test('un échec subi hors ligne n’est pas effacé au retour en ligne', async ({ hanko }) => {
    const echec = { box: 1, due: T0 + 3 * HOUR, lapse: T0 - HOUR };
    const local = { ...REAL, at: T0 - HOUR, learned: { ...REAL.learned, お: echec } };
    await hanko.open({ state: local, supabase: { session: SESSION, remote: REAL } }); // en ligne : お en boîte 2
    await synced(hanko);
    await expect.poll(async () => (await hanko.fake()).rows['joueur-1'].learned.お, { timeout: 5000 }).toEqual(echec);
    expect((await hanko.stored()).learned.お).toEqual(echec);
  });

  test('« Effacer ma progression » connecté : la version en ligne est effacée aussi et ne revient pas', async ({
    hanko,
  }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="reset"]').click();
    await page.locator('[data-act="reset"]').click();
    await expect
      .poll(async () => Object.keys((await hanko.fake()).rows['joueur-1'].learned), { timeout: 5000 })
      .toEqual([]);
    const lectures = (await hanko.fake()).calls.filter(c => c === 'select').length;
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // retour sur l'onglet
    await expect
      .poll(async () => (await hanko.fake()).calls.filter(c => c === 'select').length)
      .toBeGreaterThan(lectures);
    await synced(hanko);
    expect((await hanko.stored()).learned).toEqual({});
    expect((await hanko.fake()).rows['joueur-1']).toMatchObject({ learned: {}, done: {}, xp: 0 });
  });

  test('« Effacer » puis appli fermée aussitôt : au retour, la version en ligne est effacée', async ({ hanko }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="reset"]').click();
    await page.locator('[data-act="reset"]').click();
    // réseau coupé : l'envoi parti à la fermeture n'arrive pas, le faux serveur repart de l'ancienne version
    await page.evaluate(() => (window.__fake.hang = true));
    await page.reload();
    await page.waitForFunction(() => !!globalThis.__hanko);
    await synced(hanko);
    await expect.poll(async () => (await hanko.fake()).rows['joueur-1'].learned, { timeout: 5000 }).toEqual({});
    expect((await hanko.stored()).learned).toEqual({});
  });

  test('appli mise en arrière-plan : la progression part en ligne sans attendre', async ({ hanko }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await hanko.run(H => H.addXp(7)); // sauvegarde : envoi en ligne prévu dans 1,2 s
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect.poll(async () => (await hanko.fake()).rows['joueur-1'].xp, { timeout: 600 }).toBe(REAL.xp + 7);
  });

  test('une leçon jouée connecté est envoyée en ligne', async ({ hanko }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await page.locator('.hero [data-act="lesson"]').click();
    await page.locator('[data-act="go"]').first().click();
    await finirQuiz(hanko);
    await expect.poll(async () => (await hanko.fake()).rows['joueur-1'].done['h-ta'], { timeout: 5000 }).toBe(true);
  });

  test('mots appris sur deux appareils : réunis ici et en ligne, les kana intacts', async ({ hanko }) => {
    const mot = { box: 3, due: T0 + 9 * HOUR };
    await hanko.open({
      state: { ...REAL, vocab: { いえ: mot } },
      supabase: { session: SESSION, remote: { ...REAL, vocab: { うえ: mot }, at: REAL.at + 1 } },
    });
    await synced(hanko);
    expect(await hanko.run(H => H.S.vocab)).toEqual({ いえ: mot, うえ: mot });
    expect(await hanko.run(H => H.S.learned)).toEqual(REAL.learned);
    await expect
      .poll(async () => Object.keys((await hanko.fake()).rows['joueur-1'].vocab || {}).sort(), { timeout: 5000 })
      .toEqual(['いえ', 'うえ'].sort());
  });

  test('non connecté : progression locale seulement, invitation à créer un compte', async ({ hanko }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: null } })).page;
    await page.locator('header [data-act="settings"]').click();
    await expect(page.locator('.set [data-cloud]')).toContainText('sur cet appareil uniquement');
    await page.locator('.set [data-act="home"]').click();
    expect((await hanko.fake()).calls).toEqual([]);
  });

  test('connexion par lien : on invite à ouvrir le lien, sans champ de code (aucun code n’est envoyé)', async ({
    hanko,
  }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: null } })).page;
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="atab"][data-id="code"]').click();
    await page.locator('#lmail').fill('joueur@example.test');
    await page.locator('#login .btn.ac').click();
    await expect(page.locator('#login')).toContainText('E-mail envoyé à joueur@example.test');
    await expect(page.locator('#login')).toContainText('ouvre le lien');
    await expect(page.locator('#login')).not.toContainText('code');
    await expect(page.locator('#lcode')).toHaveCount(0);
    expect((await hanko.fake()).calls).toEqual(['otp:joueur@example.test']);
  });

  test('« Se déconnecter » ne ferme que la session de cet appareil', async ({ hanko }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="logout"]').click();
    await expect(page.locator('#login')).toBeVisible();
    expect((await hanko.fake()).calls).toContain('signOut:local');
    expect((await hanko.stored()).learned).toEqual(REAL.learned); // la progression reste sur l'appareil
  });

  test('suppression du compte désarmée par une autre action : libellé remis, rien n’est supprimé', async ({
    hanko,
  }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="delacc"]').click();
    await expect(page.locator('[data-act="delacc"]')).toHaveText('Confirmer : tout supprimer');
    await page.locator('[data-act="tog"][data-k="snd"]').click();
    await expect(page.locator('[data-act="delacc"]')).toHaveText('Supprimer mon compte');
    await page.locator('[data-act="delacc"]').click();
    await expect(page.locator('[data-act="delacc"]')).toHaveText('Confirmer : tout supprimer');
    expect((await hanko.fake()).calls).not.toContain('rpc:delete_user');
  });

  test('armer la suppression du compte garde un mot de passe en cours de saisie', async ({ hanko }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="pwopen"]').click();
    await page.locator('#npw').fill('nouveau-mot-de-passe');
    await page.locator('[data-act="delacc"]').click();
    await expect(page.locator('[data-act="delacc"]')).toHaveText('Confirmer : tout supprimer');
    await expect(page.locator('#npw')).toHaveValue('nouveau-mot-de-passe');
  });

  test('suppression du compte : confirmation, appel serveur, progression effacée', async ({ hanko }) => {
    const page = (await hanko.open({ state: REAL, supabase: { session: SESSION, remote: REAL } })).page;
    await synced(hanko);
    await ouvrir(page, 'words'); // Réglages ouverts depuis un autre onglet que l'Accueil
    await page.locator('header [data-act="settings"]').click();
    await page.locator('[data-act="delacc"]').click();
    await expect(page.locator('[data-act="delacc"]')).toHaveText('Confirmer : tout supprimer');
    await page.locator('[data-act="delacc"]').click();
    await expect(page.locator('.amsg')).toHaveText('Ton compte et ta progression en ligne ont été supprimés.');
    await page.locator('.set [data-act="home"]').click(); // Retour mène à l'Accueil, comme après « Effacer »
    await expect(page.locator('.dep h1')).toHaveText('Par où commencer ?');
    const f = await hanko.fake();
    expect(f.calls).toEqual(expect.arrayContaining(['rpc:delete_user', 'signOut:local']));
    expect(f.rows['joueur-1']).toBeUndefined();
    expect((await hanko.stored()).learned).toEqual({});
  });
});

test.describe('compte Claude (version claude.ai)', () => {
  test('progression en ligne récupérée, puis enregistrée au format attendu', async ({ hanko }) => {
    const page = (await hanko.open({ neuf: true, claude: { remote: REAL } })).page;
    await synced(hanko);
    await expect(page.locator('.hero')).toBeVisible();
    expect(sortKeys(await hanko.run(H => H.S))).toEqual(
      sortKeys({
        ...REAL,
        mix: {},
        romaji: false,
        memo: {},
        goal: null,
        days: {},
        stamps: {},
        part: {},
        earMix: {},
        scenes: {},
        dial: {},
        depart: '',
        vocab: {},
      }),
    );
    await page.locator('header [data-act="settings"]').click();
    await expect(page.locator('.set [data-cloud]')).toContainText('Sauvegardée automatiquement sur ton compte Claude');
    await page.locator('.set [data-act="home"]').click();
    await ouvrir(page, 'sheet'); // changer d'onglet n'enregistre rien (état d'interface) ; choisir les katakana, si
    await page.locator('[data-act="tab"][data-id="k"]').click();
    await expect.poll(async () => JSON.parse((await hanko.fake()).doc.data).tab, { timeout: 5000 }).toBe('k');
    const doc = (await hanko.fake()).doc;
    expect(doc).toMatchObject({ v: 1, at: T0 });
  });
});
