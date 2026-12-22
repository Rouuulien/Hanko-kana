// Synchronisation (src/sync/cloud.js) avec un faux service en ligne : envoi différé et regroupé,
// envoi pendant un envoi en cours, fusion à la réception, erreurs.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { fauxStockage, fixture, T0, HOUR } from './_outils.js';

globalThis.document = { addEventListener() {}, querySelectorAll: () => [], visibilityState: 'visible' };
const { cloud, save, cloudPull, cloudPush, cloudFlush, cloudText, bindUI, resetProgress, ongletVoisin } =
  await import('../../src/sync/cloud.js');
const { S, fresh, replaceState, loadLocal, stockage, KEY } = await import('../../src/core/state.js');

const REAL = fixture('vraie-sauvegarde');
let renders, stock;
const flush = () => new Promise(r => setImmediate(r));

/**
 * Faux service : `remote` = document en ligne. `delay` : chaque envoi reste en attente jusqu'à pending.shift()().
 * `delayGet` : de même pour les lectures (dans `reads`), qui rendent le document tel qu'il était à la demande.
 * `id` : le compte (deux services de même id = le même compte, par exemple après relance de l'appli).
 */
function service(remote = null, { failGet, failPut, delay, delayGet, id = 'joueur-1' } = {}) {
  const f = { remote, puts: [], pending: [], reads: [] };
  f.api = {
    id,
    get: async () => {
      if (failGet) throw new Error('réseau');
      const v = f.remote && JSON.parse(JSON.stringify(f.remote));
      if (delayGet) await new Promise(ok => f.reads.push(ok));
      return v;
    },
    put: st => {
      const envoi = JSON.parse(JSON.stringify(st)); // comme les vrais services : figé au départ de l'envoi
      f.puts.push(envoi);
      if (failPut) return Promise.reject(failPut);
      if (!delay) {
        f.remote = envoi;
        return Promise.resolve();
      }
      return new Promise(ok =>
        f.pending.push(() => {
          f.remote = envoi;
          ok();
        }),
      );
    },
  };
  return f;
}
const brancher = f =>
  Object.assign(cloud, {
    api: f.api,
    ready: true,
    busy: false,
    dirty: false,
    st: 'sync',
    mode: 'sb',
    email: 'joueur@example.test',
    last: 0,
  });

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: T0 });
  stock = fauxStockage();
  replaceState(fresh());
  renders = 0;
  cloud.reset = null;
  bindUI({ render: () => renders++, view: () => 'home', go() {} });
});
afterEach(() => mock.timers.reset());

test('save() écrit tout de suite en local, puis envoie en ligne 1,2 s après la dernière sauvegarde', async () => {
  const f = service();
  brancher(f);
  S.xp = 1;
  save();
  assert.equal(JSON.parse(stock.get(KEY)).at, T0);
  mock.timers.tick(1000);
  S.xp = 2;
  save();
  mock.timers.tick(1000);
  await flush();
  assert.equal(f.puts.length, 0, 'pas encore : le délai repart à chaque sauvegarde');
  mock.timers.tick(200);
  await flush();
  assert.equal(f.puts.length, 1);
  assert.equal(f.puts[0].xp, 2);
  assert.equal(cloud.st, 'ok');
});

test('appli mise en arrière-plan : l’envoi en attente part tout de suite, sans doublon', async () => {
  const f = service();
  brancher(f);
  cloudFlush();
  await flush();
  assert.equal(f.puts.length, 0, 'rien en attente : rien à envoyer');
  S.xp = 5;
  save();
  cloudFlush();
  await flush();
  assert.equal(f.puts.length, 1);
  assert.equal(f.puts[0].xp, 5);
  mock.timers.tick(2000);
  await flush();
  assert.equal(f.puts.length, 1, 'l’envoi différé est annulé');
});

test('sauvegarde pendant un envoi en cours : un seul envoi supplémentaire, avec le dernier état', async () => {
  const f = service(null, { delay: true });
  brancher(f);
  S.xp = 1;
  const p = cloudPush();
  await flush(); // la version en ligne est lue, le premier envoi est en cours
  S.xp = 2;
  cloudPush();
  S.xp = 3;
  cloudPush();
  assert.equal(f.puts.length, 1);
  f.pending.shift()();
  await p;
  await flush();
  assert.equal(f.puts.length, 2);
  assert.equal(f.puts[1].xp, 3);
  f.pending.shift()();
  await flush();
  assert.equal(cloud.st, 'ok');
});

test('pas d’envoi tant que la première réception n’a pas eu lieu (sinon on écraserait la version en ligne)', async () => {
  const f = service(REAL);
  brancher(f);
  cloud.ready = false;
  S.xp = 1;
  save();
  mock.timers.tick(5000);
  await flush();
  assert.equal(f.puts.length, 0);
});

test('réception : vraie sauvegarde en ligne sur un appareil vierge → récupérée et gardée en local', async () => {
  const f = service(REAL);
  brancher(f);
  cloud.ready = false;
  await cloudPull();
  await flush();
  assert.equal(S.xp, 500);
  assert.equal(Object.keys(S.learned).length, 15);
  assert.equal(JSON.parse(stock.get(KEY)).xp, 500);
  assert.ok(renders > 0, 'l’accueil est réaffiché');
  assert.equal(cloud.ready, true);
});

test('réception : progression locale plus riche → fusion, puis renvoi en ligne', async () => {
  replaceState({
    ...fresh(),
    ...REAL,
    at: REAL.at + HOUR,
    xp: 510,
    learned: { ...REAL.learned, た: { box: 1, due: T0 } },
  });
  const f = service(REAL);
  brancher(f);
  cloud.ready = false;
  await cloudPull();
  await flush();
  assert.equal(f.puts.length, 1);
  assert.equal(f.remote.xp, 510);
  assert.ok(f.remote.learned.た);
});

test('réception : rien en ligne → la progression locale est envoyée ; appareil vierge → rien à envoyer', async () => {
  replaceState({ ...fresh(), xp: 5, learned: { あ: { box: 1, due: 0 } } });
  let f = service(null);
  brancher(f);
  cloud.ready = false;
  await cloudPull();
  await flush();
  assert.equal(f.puts.length, 1);
  replaceState(fresh());
  f = service(null);
  brancher(f);
  cloud.ready = false;
  await cloudPull();
  await flush();
  assert.equal(f.puts.length, 0);
  assert.equal(cloud.st, 'ok');
});

test('erreurs : serveur injoignable → « err », accès révoqué → « local », progression locale intacte', async () => {
  replaceState({ ...fresh(), xp: 42 });
  brancher(service(REAL, { failGet: true }));
  await cloudPull();
  assert.equal(cloud.st, 'err');
  assert.equal(S.xp, 42);
  assert.match(cloudText(), /gardée sur cet appareil/);
  brancher(service(null, { failPut: { code: 'revoked' } }));
  await cloudPush();
  assert.equal(cloud.st, 'local');
  brancher(service(null, { failPut: new Error('500') }));
  await cloudPush();
  assert.equal(cloud.st, 'err');
});

test('réception d’une sauvegarde en ligne abîmée (learned à null) : fusionnée sans plantage, puis réparée en ligne', async () => {
  replaceState({ ...fresh(), learned: { あ: { box: 3, due: T0 } }, xp: 10, at: T0 - HOUR });
  const f = service({ learned: null, done: { 'h-a': true }, xp: 300, at: T0 });
  brancher(f);
  cloud.ready = false;
  await cloudPull();
  await flush();
  assert.deepEqual(S.learned, { あ: { box: 3, due: T0 } });
  assert.deepEqual(S.done, { 'h-a': true });
  assert.equal(S.xp, 300);
  assert.equal(f.puts.length, 1, 'la version réparée et fusionnée est renvoyée');
  assert.deepEqual(f.remote.learned, { あ: { box: 3, due: T0 } });
});

/* ---------- lire avant d'écrire : un envoi ne doit pas écraser ce qu'un autre appareil a mis en ligne ---------- */
const AUTRE = { learned: { い: { box: 4, due: T0 } }, done: { 'h-ka': true }, xp: 300, at: T0 - HOUR };
const MOI = () => ({ ...fresh(), learned: { あ: { box: 2, due: T0 } }, xp: 10, at: T0 });

test('envoi : la version en ligne est lue et fusionnée avant d’écrire, des deux côtés', async () => {
  replaceState(MOI());
  const f = service(AUTRE);
  brancher(f);
  await cloudPush();
  assert.deepEqual(Object.keys(f.remote.learned).sort(), ['あ', 'い']);
  assert.deepEqual(f.remote.done, { 'h-ka': true });
  assert.equal(f.remote.xp, 300);
  assert.ok(S.learned.い, 'la progression de cet appareil est complétée aussi');
  assert.ok(JSON.parse(stock.get(KEY)).learned.い);
  assert.equal(renders, 1, 'l’accueil est réaffiché');
});

test('envoi sans rien de nouveau en ligne : pas de réaffichage', async () => {
  replaceState(MOI());
  const f = service(MOI());
  brancher(f);
  await cloudPush();
  assert.equal(f.puts.length, 1);
  assert.equal(renders, 0);
});

test('envoi : version en ligne illisible (réseau) → rien n’est écrit', async () => {
  replaceState(MOI());
  const f = service(AUTRE, { failGet: true });
  brancher(f);
  await cloudPush();
  assert.equal(f.puts.length, 0);
  assert.equal(cloud.st, 'err');
});

test('changement de compte pendant un envoi : rien n’est lu pour l’un et écrit chez l’autre', async () => {
  replaceState(MOI());
  const a = service(AUTRE, { delayGet: true }),
    b = service(null);
  brancher(a);
  const p = cloudPush();
  cloud.api = b.api; // déconnexion puis autre compte, pendant la lecture
  a.reads.shift()();
  await p;
  assert.equal(a.puts.length + b.puts.length, 0);
  assert.equal(S.learned.い, undefined);
});

/* ---------- remise à zéro voulue (Réglages → Effacer) : elle remplace la version en ligne ---------- */
const vide = r => assert.deepEqual([r.learned, r.done, r.tests, r.xp], [{}, {}, {}, 0]);

test('remise à zéro : la version en ligne est remplacée, pas fusionnée ; ensuite on fusionne de nouveau', async () => {
  replaceState(REAL);
  const f = service(REAL);
  brancher(f);
  resetProgress();
  vide(S);
  vide(JSON.parse(stock.get(KEY)));
  mock.timers.tick(1200);
  await flush();
  vide(f.remote);
  vide(S);
  f.remote = { ...f.remote, learned: { い: { box: 1, due: T0 } } }; // ajouté ensuite par un autre appareil
  await cloudPush();
  assert.ok(S.learned.い);
});

test('remise à zéro sans réseau : la version en ligne est quand même remplacée au retour de la connexion', async () => {
  replaceState(REAL);
  const f = service(REAL, { failPut: new Error('réseau') });
  brancher(f);
  resetProgress();
  mock.timers.tick(1200);
  await flush();
  assert.equal(cloud.st, 'err');
  f.api.put = async st => {
    f.remote = JSON.parse(JSON.stringify(st));
  };
  await cloudPull(); // retour sur l'onglet
  await flush();
  vide(f.remote);
  vide(S);
});

test('remise à zéro pendant une lecture : la version lue avant ne revient pas', async () => {
  for (const lancer of [cloudPush, cloudPull]) {
    replaceState(REAL);
    const f = service(REAL, { delayGet: true });
    brancher(f);
    const p = lancer();
    resetProgress();
    f.reads.shift()();
    await flush();
    for (const r of f.reads.splice(0)) r(); // lecture de l'envoi qui suit une réception
    await p;
    await flush();
    mock.timers.tick(1200);
    await flush();
    for (const r of f.reads.splice(0)) r();
    await flush();
    vide(S);
    vide(f.remote);
  }
});

test('remise à zéro pendant une réception lente, déjà remplacée en ligne : l’ancienne version ne revient pas', async () => {
  replaceState(REAL);
  const f = service(REAL, { delayGet: true });
  brancher(f);
  const p = cloudPull(); // lecture de l'ancienne version, réponse lente
  const lente = f.reads.shift();
  resetProgress();
  mock.timers.tick(1200); // l'envoi qui remplace la version en ligne passe avant la réponse lente
  await flush();
  for (const r of f.reads.splice(0)) r(); // sa propre lecture
  await flush();
  vide(f.remote);
  lente();
  await flush();
  for (const r of f.reads.splice(0)) r(); // la lecture de l'envoi qui suit
  await p;
  await flush();
  vide(S);
  vide(f.remote);
});

test('seconde remise à zéro pendant que la première s’écrit : la progression effacée ne revient pas', async () => {
  replaceState(REAL);
  const f = service(REAL, { delay: true });
  brancher(f);
  resetProgress();
  S.xp = 7; // rejoué un peu après la première
  save();
  mock.timers.tick(1200);
  await flush(); // l'envoi (avec ces 7 XP) est en cours
  resetProgress();
  mock.timers.tick(1200);
  f.pending.shift()();
  await flush();
  for (const r of f.pending.splice(0)) r();
  await flush();
  vide(S);
  vide(f.remote);
});

test('remise à zéro en attente puis autre compte : sa progression en ligne n’est pas effacée', async () => {
  replaceState(REAL);
  const a = service(REAL, { failPut: new Error('réseau') });
  brancher(a);
  resetProgress();
  mock.timers.tick(1200);
  await flush();
  const b = service(REAL, { id: 'joueur-2' });
  brancher(b);
  cloud.ready = false;
  await cloudPull();
  await flush();
  assert.deepEqual(b.remote.learned, REAL.learned);
});

/** Appli fermée puis rouverte sur le même compte : la mémoire est perdue, il reste le stockage de l'appareil. */
async function relancer(f) {
  clearTimeout(cloud.t);
  cloud.reset = null;
  replaceState(fresh());
  loadLocal();
  brancher(f);
  cloud.ready = false;
  await cloudPull();
  await flush();
}

test('remise à zéro puis appli fermée avant l’envoi : au retour, la version en ligne est effacée', async () => {
  replaceState(REAL);
  brancher(service(REAL));
  resetProgress();
  const g = service(REAL); // l'envoi n'est jamais parti
  await relancer(g);
  vide(g.remote);
  vide(S);
  assert.equal(stock.get('hanko-kana-reset'), undefined, 'faite, elle est oubliée');
});

test('remise à zéro restée en attente : ce qu’un autre appareil a enregistré depuis n’est pas effacé', async () => {
  replaceState(REAL);
  brancher(service(REAL, { failPut: new Error('réseau') }));
  resetProgress();
  mock.timers.tick(1200);
  await flush();
  const depuis = { ...REAL, xp: 900, at: T0 + HOUR }; // enregistré après la remise à zéro
  const g = service(depuis);
  await relancer(g);
  assert.equal(g.remote.xp, 900);
  assert.equal(S.xp, 900);
  assert.equal(stock.get('hanko-kana-reset'), undefined, 'dépassée, elle est abandonnée');
});

test('remise à zéro sans compte connecté : rien à remplacer plus tard', async () => {
  Object.assign(cloud, { api: null, ready: false });
  replaceState(REAL);
  resetProgress();
  const f = service(REAL);
  brancher(f);
  cloud.ready = false;
  await cloudPull();
  await flush();
  assert.equal(S.xp, REAL.xp, 'la progression du compte est récupérée, comme avant');
});

test('textes d’état', () => {
  Object.assign(cloud, { st: 'ok', mode: 'sb', last: 0 });
  assert.equal(cloudText(), 'Sauvegardée sur ton compte (joueur@example.test).');
  cloud.mode = 'claude';
  assert.equal(cloudText(), 'Sauvegardée automatiquement sur ton compte Claude.');
  cloud.st = 'anon';
  assert.match(cloudText(), /Crée un compte gratuit/);
  assert.doesNotMatch(cloudText(), /7 jours/);
  // Safari sur iPhone, hors appli installée : les données d'un site non ouvert depuis 7 jours sont effacées
  Object.defineProperty(globalThis.navigator, 'standalone', { value: false, configurable: true });
  try {
    assert.match(cloudText(), /Safari efface .* 7 jours/);
    assert.match(cloudText(), /écran d’accueil/);
  } finally {
    delete globalThis.navigator.standalone;
  }
});

test('deux onglets ouverts : ce que l’un enregistre est réuni dans l’autre, qui ne l’écrase plus', () => {
  replaceState({ ...fresh(), learned: { あ: { box: 2, due: T0 } }, xp: 10, at: T0 });
  const autre = { ...fresh(), learned: { い: { box: 3, due: T0 } }, xp: 30, at: T0 + 1 };
  ongletVoisin({ key: KEY, newValue: JSON.stringify(autre) });
  assert.deepEqual(Object.keys(S.learned).sort(), ['あ', 'い']);
  assert.equal(S.xp, 30);
  assert.deepEqual(JSON.parse(stock.get(KEY)).learned, S.learned, 'la réunion est enregistrée');
  assert.equal(renders, 1);
});

test('deux onglets : rien de neuf, autre clé ou texte illisible → ni écriture ni réaffichage', () => {
  replaceState({ ...fresh(), learned: { あ: { box: 2, due: T0 } }, xp: 10, at: T0 });
  const avant = JSON.stringify(S);
  ongletVoisin({ key: KEY, newValue: avant });
  ongletVoisin({ key: 'autre', newValue: '{"learned":{}}' });
  ongletVoisin({ key: KEY, newValue: '{"learned":' });
  ongletVoisin({ key: KEY, newValue: null }); // clé retirée à la main : la progression en mémoire reste
  assert.equal(JSON.stringify(S), avant);
  assert.equal(stock.has(KEY), false);
  assert.equal(renders, 0);
});

test('deux onglets : « Effacer ma progression » dans l’un vide aussi l’autre', () => {
  replaceState({ ...fresh(), learned: { あ: { box: 2, due: T0 } }, xp: 10, at: T0 });
  ongletVoisin({ key: KEY, newValue: JSON.stringify({ ...fresh(), at: T0 + 5 }) });
  assert.deepEqual(S.learned, {});
  assert.equal(S.xp, 0);
});

test('stockage plein ou refusé : le texte d’état le dit, quel que soit le mode', () => {
  Object.assign(cloud, { st: 'anon', mode: 'sb' });
  stockage.ok = false;
  try {
    assert.match(cloudText(), /n’arrive pas à enregistrer/);
  } finally {
    stockage.ok = true;
  }
  assert.doesNotMatch(cloudText(), /n’arrive pas à enregistrer/);
});
