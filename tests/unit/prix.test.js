// Prix à l'oreille (docs/superpowers/specs/2026-12-23-nombres-et-prix-design.md) : dire un nombre, choisir un prix
// parmi les nombres connus, mauvais choix, question des dialogues.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fauxStockage, hasard } from './_outils.js';
fauxStockage();
const { S, fresh, replaceState } = await import('../../src/core/state.js');
const { ecrit, kanaPrix, leurres, morceaux, nombreKana } = await import('../../src/core/nombres.js');
const P = await import('../../src/core/prix.js');
const { PRIX } = await import('../../src/data/prix.js');
const { LIGNE, SCENE } = await import('../../src/data/dialogues.js');
const { THEME } = await import('../../src/data/themes.js');
const { WORD } = await import('../../src/data/words.js');
const { bonneD, dialRevue, exo, romajiLigne, sceneQueue } = await import('../../src/core/dialogues.js');
const { soundKey, soundList, sayText, prixKey } = await import('../../src/core/sound.js');

const KONBINI = 'd-konbini-06',
  SHOP = 'd-prix-02';
beforeEach(() => replaceState(fresh()));
const su = (...js) => {
  for (const j of js) S.vocab[j] = { box: 1, due: 0 };
};

test('dire un nombre : réguliers et irréguliers', () => {
  for (const [n, j] of /** @type {[number, string][]} */ ([
    [10, 'じゅう'],
    [80, 'はちじゅう'],
    [100, 'ひゃく'],
    [300, 'さんびゃく'],
    [440, 'よんひゃく よんじゅう'],
    [600, 'ろっぴゃく'],
    [790, 'ななひゃく きゅうじゅう'],
    [860, 'はっぴゃく ろくじゅう'],
    [1000, 'せん'],
    [1500, 'せん ごひゃく'],
    [2400, 'にせん よんひゃく'],
    [3000, 'さんぜん'],
    [8080, 'はっせん はちじゅう'],
    [10000, 'いちまん'],
    [12300, 'いちまん にせん さんびゃく'],
    [51000, 'ごまん せん'],
  ]))
    assert.equal(nombreKana(n), j, String(n));
  assert.equal(kanaPrix(860), 'はっぴゃく ろくじゅう えん です。');
  assert.equal(romajiLigne(kanaPrix(1500)), 'sen gohyaku en desu.');
  assert.deepEqual(
    morceaux(860).map(m => [m.v, m.j]),
    [
      [800, 'はっぴゃく'],
      [60, 'ろくじゅう'],
    ],
  );
});

test('les nombres dits s’accordent avec les mots du thème « Compter »', () => {
  for (const j of THEME.compter.m) {
    const n = Number(WORD[j].f.replace(/\s/g, ''));
    if (n >= 10) assert.equal(nombreKana(n), j, WORD[j].f);
  }
});

test('écrire un prix : milliers séparés par une espace insécable', () => {
  assert.equal(ecrit(680), '680');
  assert.equal(ecrit(1500), '1 500');
  assert.equal(ecrit(12000), '12 000');
});

test('données : une réplique de l’autre par scène de prix, qui donne un prix ; des prix ronds, sans double', () => {
  for (const [id, p] of Object.entries(PRIX)) {
    assert.equal(LIGNE[id].qui, 'autre', id);
    assert.match(LIGNE[id].j, / えん です。$/, id);
    assert.equal(exo(id)?.t, 'prix', id);
    assert.equal(new Set(p.prix).size, p.prix.length, id);
    for (const n of p.prix) assert.ok(n % 10 === 0 && n >= 100 && n < 100000, `${id} ${n}`);
    const dites = SCENE[LIGNE[id].scene].lignes.flatMap(l => l.j.split(/[ 、。？]/));
    for (const j of p.dits) assert.ok(WORD[j] && THEME.compter.m.includes(j) && dites.includes(j), `${id} ${j}`);
  }
  for (const s of Object.values(SCENE))
    for (const e of s.exos) if (e.t === 'prix') assert.ok(PRIX[e.l], `${e.l} sans prix`);
});

test('possibles : seulement des nombres connus, ceux de la scène d’abord', () => {
  assert.deepEqual(P.possibles(SHOP), [500, 1000, 1500]);
  assert.deepEqual(P.possibles(KONBINI), [600, 680]);
  S.scenes['d-prix'] = { n: 1, at: 1 }; // scène faite : ses nombres servent aussi au konbini
  assert.ok(P.possibles(KONBINI).includes(580));
  assert.ok(!P.possibles(KONBINI).includes(480));
  su('よん', 'ひゃく');
  assert.ok(P.possibles(KONBINI).includes(480), 'よん et ひゃく donnent よんひゃく');
  assert.ok(!P.possibles(KONBINI).includes(860), 'はっぴゃく est irrégulier : はち et ひゃく ne suffisent pas');
  su('はち', 'ろく', 'じゅう');
  assert.ok(!P.possibles(KONBINI).includes(860));
  su('はっぴゃく');
  assert.ok(P.possibles(KONBINI).includes(860));
});

test('possibles : tous les nombres appris ouvrent tous les prix', () => {
  su(...THEME.compter.m);
  for (const id in PRIX) assert.deepEqual(P.possibles(id), PRIX[id].prix, id);
});

test('tirage : jamais deux fois le même prix de suite', () => {
  const rnd = hasard(4);
  for (const id in PRIX) {
    let avant = 0;
    for (let k = 0; k < 60; k++) {
      const n = P.tire(id, rnd);
      assert.notEqual(n, avant, id);
      assert.ok(P.possibles(id).includes(n));
      avant = n;
    }
  }
});

test('mauvais choix : trois autres prix, dont un aux chiffres échangés et un d’un zéro en plus ou en moins', () => {
  const rnd = hasard(6);
  for (const n of Object.values(PRIX).flatMap(p => p.prix))
    for (let k = 0; k < 20; k++) {
      const o = leurres(n, rnd);
      assert.equal(new Set([n, ...o]).size, 4, `${n} : ${o}`);
      for (const x of o) assert.ok(Number.isInteger(x) && x % 10 === 0 && x >= 10 && x < 100000, `${n} : ${x}`);
      assert.ok(
        o.some(x => x === n * 10 || x === n / 10),
        `${n} : ${o}`,
      );
      for (const x of o) assert.ok(nombreKana(x), String(x));
    }
  for (let k = 0; k < 20; k++) {
    assert.ok(leurres(860, rnd).includes(680));
    const o = leurres(1500, rnd);
    assert.ok(o.includes(5100) || o.includes(1050), String(o));
  }
});

test('question : quatre prix dont le bon, à une place qui change', () => {
  const rnd = hasard(9),
    places = new Set();
  su(...THEME.compter.m);
  for (let k = 0; k < 40; k++) {
    const q = sceneQueue('d-konbini', rnd).at(-1);
    assert.equal(q.type, 'dprix');
    assert.equal(q.c, KONBINI);
    assert.equal(q.o.length, 4);
    assert.equal(bonneD(q), String(q.n));
    assert.ok(q.o.includes(String(q.n)));
    places.add(q.o.indexOf(String(q.n)));
  }
  assert.deepEqual([...places].sort(), [0, 1, 2, 3]);
});

test('sans son possible : pas de question de prix, ni dans la scène ni en révision', () => {
  assert.ok(sceneQueue('d-prix', hasard(1), false).every(q => q.type !== 'dprix'));
  S.scenes['d-prix'] = { n: 1, at: 1 };
  S.dial[SHOP] = { n: 5, at: 1 };
  assert.equal(dialRevue(2, hasard(1))[0].type, 'dprix');
  assert.ok(dialRevue(2, hasard(1), false).every(q => q.type !== 'dprix'));
  assert.equal(dialRevue(2, hasard(1), false).length, 2);
});

test('sons : un fichier par prix, dit par la voix de la scène ; la voix de l’appareil lit les kana', () => {
  const L = soundList().filter(x => x.kind === 'prix');
  assert.equal(
    L.length,
    Object.values(PRIX).reduce((s, p) => s + p.prix.length, 0),
  );
  const x = L.find(y => y.key === prixKey(KONBINI, 860));
  assert.equal(x.spoken, 'はっぴゃくろくじゅうえんです。');
  assert.equal(x.voice, SCENE['d-konbini'].voix);
  assert.equal(soundKey(prixKey(KONBINI, 860)), prixKey(KONBINI, 860));
  assert.equal(soundKey(prixKey(KONBINI, 861)), null);
  assert.equal(soundKey('@inconnue=860'), null);
  assert.equal(sayText(prixKey(KONBINI, 860)), 'はっぴゃくろくじゅうえんです。');
});
