// Logique des dialogues (src/core/dialogues.js) : ouverture, tuiles, file d'une scène, choix, romaji d'une réplique,
// répliques ratées S.dial, scènes faites S.scenes, questions de fin de révision.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { hasard } from './_outils.js';
import { ITEMS, UN } from '../../src/data/kana.js';
import { LIGNE, SCENE, SCENES } from '../../src/data/dialogues.js';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { memeLecture } from '../../src/core/ecoute.js';
import {
  ouvertes,
  decoupe,
  tuiles,
  trou,
  exo,
  sceneQueue,
  etapes,
  etapeDe,
  choisi,
  bonneD,
  sensCle,
  romajiLigne,
  noteDial,
  finScene,
  dialRevue,
  precedente,
} from '../../src/core/dialogues.js';

beforeEach(() => replaceState(fresh()));

/** Les tuiles moins une occurrence de chaque morceau du mot. @param {string[]} o @param {string[]} d */
const reste = (o, d) => {
  const r = [...o];
  for (const x of d) {
    const i = r.indexOf(x);
    assert.ok(i >= 0, `${x} manque dans ${o.join(' ')}`);
    r.splice(i, 1);
  }
  return r;
};

test("ouvertes : faux tant qu'une des dix leçons h1 manque, vrai ensuite", () => {
  const ids = UN.h1.lessons.map(l => l.id);
  assert.equal(ids.length, 10);
  for (const id of ids.slice(0, 9)) S.done[id] = true;
  assert.equal(ouvertes(), false);
  S.done[ids[9]] = true;
  assert.equal(ouvertes(), true);
  S.done = {};
  S.unlock = true;
  assert.equal(ouvertes(), true, '« Tout débloquer » ouvre aussi les scènes');
});

test('decoupe : combinaisons, petit っ et trait ー gardés', () => {
  assert.deepEqual(decoupe('ろっぴゃく'), ['ろ', 'っ', 'ぴゃ', 'く']);
  assert.deepEqual(decoupe('カード'), ['カ', 'ー', 'ド']);
  assert.deepEqual(decoupe('メニュー'), ['メ', 'ニュ', 'ー']);
  assert.equal(decoupe('おねがいします').length, 7);
});

test('tuiles : la découpe + 2 pièges de la même écriture, jamais de même lecture qu’une tuile du mot', () => {
  const rnd = hasard(3);
  for (const mot of ['ふくろ', 'フランス', 'ろっぴゃく', 'おはよう', 'メニュー', 'だいじょうぶ'])
    for (let i = 0; i < 50; i++) {
      const d = decoupe(mot),
        o = tuiles(mot, rnd),
        p = reste(o, d);
      assert.equal(p.length, 2, `${mot} : ${o.join(' ')}`);
      const s = ITEMS[d.find(x => ITEMS[x]) || ''].s;
      for (const x of p) {
        assert.ok(ITEMS[x], `${mot} : piège ${x}`);
        assert.equal(ITEMS[x].s, s, `${mot} : piège ${x} d'une autre écriture`);
        assert.ok(!d.includes(x), `${mot} : piège ${x} dans le mot`);
        for (const y of d) if (ITEMS[y]) assert.ok(!memeLecture(x, y), `${mot} : ${x} se lit comme ${y}`);
      }
      assert.notEqual(p[0], p[1]);
    }
});

test('trou : le mot de l’exercice remplacé par ＿＿', () => {
  assert.equal(trou('d-konbini-02'), '＿＿ は いりますか。');
  assert.equal(trou('d-merci-05'), 'はい、＿＿ です。');
  assert.equal(exo('d-konbini-02')?.t, 'complete');
  assert.equal(exo('d-konbini-01'), undefined);
});

test('sceneQueue : toutes les répliques, puis les phrases clés, puis les questions (sens, réponse, complète, prix)', () => {
  const rnd = hasard(5);
  const ordre = { dsens: 0, drep: 1, dfill: 2, dprix: 3 };
  for (const id of Object.keys(SCENE)) {
    const s = SCENE[id],
      q = sceneQueue(id, rnd),
      [, k, r] = etapes(id);
    assert.deepEqual(
      q.slice(0, k),
      s.lignes.map(l => ({ c: l.id, type: 'dline' })),
    );
    assert.deepEqual(
      q.slice(k, r),
      s.sais.map(c => ({ c, type: 'dkey' })),
    );
    const qs = q.slice(r);
    assert.deepEqual(qs.map(x => x.c).sort(), s.exos.map(e => e.l).sort());
    const rangs = qs.map(x => ordre[/** @type {'dsens'} */ (x.type)]);
    assert.deepEqual(
      rangs,
      [...rangs].sort((x, y) => x - y),
      id,
    );
    for (const x of qs) {
      assert.equal(
        x.type,
        { complete: 'dfill', sens: 'dsens', reponse: 'drep', prix: 'dprix' }[exo(x.c)?.t || 'sens'],
        x.c,
      );
      if (x.type === 'dfill') reste(/** @type {string[]} */ (x.o), decoupe(bonneD(x)));
      else {
        assert.equal(new Set(x.o).size, x.type === 'dprix' ? 4 : 3, x.c);
        assert.ok(x.o?.includes(bonneD(x)), x.c);
      }
    }
  }
});

test('étapes : début de Découvre, Retiens et Réponds, et étape d’une position', () => {
  assert.deepEqual(etapes('d-konbini'), [0, 8, 11]);
  assert.deepEqual(
    [0, 7, 8, 10, 11, 14].map(i => etapeDe('d-konbini', i)),
    [0, 0, 1, 1, 2, 2],
  );
});

test('choisi : la réplique choisie et son sens, pour expliquer une erreur', () => {
  const o = ['いってきます。', 'おやすみなさい。', 'ただいま。'];
  assert.deepEqual(choisi({ c: 'd-bonjour-04', type: 'drep', o }, 1), { j: 'おやすみなさい。', f: 'Bonne nuit !' });
  assert.deepEqual(choisi({ c: 'd-konbini-07', type: 'dsens', o: ['680 yens.', 'Bienvenue.'] }, 0), {
    j: 'ろっぴゃく はちじゅう えん です。',
    f: '680 yens.',
  });
  // une mauvaise réponse qui n'est dans aucune scène a son sens dans SENS
  assert.equal(choisi({ c: 'd-resto-03', type: 'drep', o: ['ひとつ です。'] }, 0)?.f, 'Un seul, pour un objet.');
  assert.equal(choisi({ c: 'd-konbini-02', type: 'dfill', o: ['ふ'] }, 0), null);
  for (const s of Object.values(SCENE))
    for (const x of sceneQueue(s.id, hasard(2)))
      if (x.type === 'drep' || x.type === 'dsens')
        x.o?.forEach((_, i) => assert.ok(choisi(x, i)?.j && choisi(x, i)?.f, `${x.c} : choix ${i}`));
});

test('bonneD : le mot, le sens ou la réplique', () => {
  assert.equal(bonneD({ c: 'd-konbini-02', type: 'dfill' }), 'ふくろ');
  assert.equal(bonneD({ c: 'd-konbini-07', type: 'dsens' }), 'Par carte, s’il vous plaît.');
  assert.equal(bonneD({ c: 'd-konbini-05', type: 'drep' }), 'はい、おねがいします。');
});

test('dsens : les deux mauvais sens viennent d’autres répliques de la scène, différents du bon', () => {
  const rnd = hasard(8);
  for (let i = 0; i < 30; i++) {
    const q = sceneQueue('d-bonjour', rnd).find(x => x.type === 'dsens');
    assert.ok(q);
    const fs = new Set(SCENE['d-bonjour'].lignes.map(l => l.f));
    for (const o of q.o || []) assert.ok(fs.has(o), o);
    assert.equal((q.o || []).filter(o => o === LIGNE[q.c].f).length, 1);
  }
});

test('romajiLigne : は, へ, を seuls se lisent wa, e, o ; ponctuation gardée', () => {
  assert.equal(romajiLigne('わたし は がくせい です。'), 'watashi wa gakusei desu.');
  assert.equal(romajiLigne('いいえ、だいじょうぶ です。'), 'iie, daijoubu desu.');
  assert.equal(romajiLigne('こちら へ どうぞ。'), 'kochira e douzo.');
  assert.equal(romajiLigne('メニュー を ください。'), 'menyuu o kudasai.');
  assert.equal(romajiLigne('これ は？'), 'kore wa?');
});

test('noteDial : erreur n+1, réussite n-1 jamais sous 0, at daté', () => {
  noteDial('d-konbini-05', false);
  noteDial('d-konbini-05', false);
  assert.equal(S.dial['d-konbini-05'].n, 2);
  noteDial('d-konbini-05', true);
  assert.equal(S.dial['d-konbini-05'].n, 1);
  noteDial('d-konbini-03', true);
  assert.equal(S.dial['d-konbini-03'].n, 0);
  assert.ok(S.dial['d-konbini-03'].at > 0);
});

test('finScene : n compte les fois, at daté', () => {
  finScene('d-prix');
  finScene('d-prix');
  assert.equal(S.scenes['d-prix'].n, 2);
  assert.ok(S.scenes['d-prix'].at > 0);
});

test('dialRevue : vide sans scène faite ; sinon des dfill, drep ou dprix des scènes faites, les répliques ratées d’abord', () => {
  assert.deepEqual(dialRevue(2, hasard(1)), []);
  finScene('d-konbini');
  S.dial['d-konbini-05'] = { n: 2, at: 1 };
  for (let s = 1; s <= 10; s++) {
    const q = dialRevue(2, hasard(s));
    assert.equal(q.length, 2);
    assert.equal(q[0].c, 'd-konbini-05');
    for (const x of q) {
      assert.ok(['dfill', 'drep', 'dprix'].includes(x.type), x.type);
      assert.equal(LIGNE[x.c].scene, 'd-konbini');
    }
  }
});

test('precedente : la réplique d’avant dans la scène, null pour la première', () => {
  assert.equal(precedente('d-konbini-03'), 'd-konbini-02');
  assert.equal(precedente('d-konbini-01'), null);
  assert.equal(precedente('inconnue'), null);
});

test('phrase clé d’une scène : son français, dit par toi si possible', () => {
  assert.deepEqual(
    SCENES.map(s => sensCle(s)),
    [
      'Bonjour (le matin) !',
      'Enchanté(e) !',
      'Merci beaucoup !',
      'Bienvenue.',
      'Vous êtes combien ?',
      'C’est combien ?',
    ],
  );
});
