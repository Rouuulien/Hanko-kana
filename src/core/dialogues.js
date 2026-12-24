// @ts-check
/* ---------- dialogues : ouverture des scènes, tuiles, file d'une scène, choix, romaji, notes ----------
   Une scène passe par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'scene'), en trois étapes : Découvre (une
   entrée `dline` par réplique), Retiens (une carte `dkey` par phrase clé), Réponds (les exercices `dsens`, `drep`,
   `dfill`, et `dprix` pour un prix entendu : src/core/prix.js). Les répliques ratées pèsent dans S.dial (comme S.part),
   les scènes finies sont comptées dans S.scenes.
   Conception : docs/superpowers/specs/2026-12-23-dialogues-trois-temps-design.md. */
import { LIGNE, SCENE, SCENES, SENS } from '../data/dialogues.js';
import { ITEMS, UN } from '../data/kana.js';
import { shuffleWith } from '../util.js';
import { adversaires, memeLecture } from './ecoute.js';
import { questionPrix } from './prix.js';
import { romaji } from './romaji.js';
import { S } from './state.js';

/** @typedef {import('../data/dialogues.js').Exo} Exo */
/** @typedef {{ c: string, type: 'dline' | 'dkey' | 'dfill' | 'dsens' | 'drep' | 'dprix', o?: string[], n?: number }} QD */

/** Les scènes s'ouvrent quand les leçons de « Hiragana · les bases » (h1) sont toutes faites, ou avec « Tout débloquer ». */
const ouvertes = () => S.unlock || UN.h1.lessons.every(l => S.done[l.id]);

/** Tuiles d'un mot : une combinaison (きゃ, ニュ) d'un bloc, sinon un caractère, petit っ et trait ー compris. @param {string} mot @returns {string[]} */
function decoupe(mot) {
  const ch = [...mot],
    o = [];
  for (let i = 0; i < ch.length;) {
    const two = ch[i] + (ch[i + 1] || '');
    if (ITEMS[two]) {
      o.push(two);
      i += 2;
    } else o.push(ch[i++]);
  }
  return o;
}

/**
 * Tuiles de « Complète ce que tu entends » : celles du mot et deux pièges de la même écriture, qui sonnent proche
 * d'un kana du mot quand c'est possible (adversaires de l'écoute), jamais de même lecture qu'un kana du mot.
 * @param {string} mot @param {() => number} [rnd] @returns {string[]}
 */
function tuiles(mot, rnd = Math.random) {
  const d = decoupe(mot),
    kana = d.filter(x => ITEMS[x]),
    s = ITEMS[kana[0]].s;
  const ok = (/** @type {string} */ x) =>
    !!ITEMS[x] && ITEMS[x].s === s && !d.includes(x) && !kana.some(y => memeLecture(x, y));
  const pieges = shuffleWith([...new Set(kana.flatMap(adversaires))].filter(ok), rnd).slice(0, 2);
  if (pieges.length < 2)
    pieges.push(
      ...shuffleWith(
        Object.keys(ITEMS).filter(x => ok(x) && !pieges.includes(x)),
        rnd,
      ).slice(0, 2 - pieges.length),
    );
  return shuffleWith([...d, ...pieges], rnd);
}

/** La réplique d'avant dans la scène (null pour la première ou une réplique inconnue). @param {string} id @returns {string | null} */
function precedente(id) {
  const s = SCENE[LIGNE[id]?.scene];
  const i = s ? s.lignes.findIndex(l => l.id === id) : -1;
  return i > 0 ? s.lignes[i - 1].id : null;
}

/** Exercice porté par une réplique. @param {string} id @returns {Exo | undefined} */
const exo = id => SCENE[LIGNE[id]?.scene]?.exos.find(e => e.l === id);

/** La réplique avec le mot de « Complète » remplacé par ＿＿ (la réplique telle quelle sans cet exercice). @param {string} id */
function trou(id) {
  const e = exo(id),
    j = LIGNE[id].j;
  if (!e || e.t !== 'complete') return j;
  return j.replace(new RegExp(`(^|[ 、])${e.mot}(?=[ 、。？]|$)`), '$1＿＿');
}

/** La question d'une réplique d'exercice (null sans exercice). @param {string} id @param {() => number} rnd @returns {QD | null} */
function question(id, rnd) {
  const e = exo(id);
  if (!e) return null;
  const l = LIGNE[id];
  if (e.t === 'complete') return { c: id, type: 'dfill', o: tuiles(e.mot, rnd) };
  if (e.t === 'prix') return questionPrix(id, rnd);
  if (e.t === 'reponse') return { c: id, type: 'drep', o: shuffleWith([l.j, ...e.pieges], rnd) };
  const autres = shuffleWith(
    [...new Set(SCENE[l.scene].lignes.map(x => x.f))].filter(f => f !== l.f),
    rnd,
  ).slice(0, 2);
  return { c: id, type: 'dsens', o: shuffleWith([l.f, ...autres], rnd) };
}

/** Rang d'un exercice dans l'étape Réponds : du plus simple au plus difficile. @type {Record<Exo['t'], number>} */
const RANG = { sens: 0, reponse: 1, complete: 2, prix: 3 };
/** Un prix ne se pose qu'à l'oreille. @param {Exo} e @param {boolean} oreille l'écoute est possible */
const posable = (e, oreille) => oreille || e.t !== 'prix';

/**
 * File d'une scène : toutes les répliques (Découvre), les phrases clés (Retiens), puis les exercices (Réponds).
 * @param {string} id @param {() => number} [rnd] @param {boolean} [oreille] l'écoute est possible @returns {QD[]}
 */
function sceneQueue(id, rnd = Math.random, oreille = true) {
  const s = SCENE[id];
  if (!s) return [];
  return [
    ...s.lignes.map(l => /** @type {QD} */ ({ c: l.id, type: 'dline' })),
    ...s.sais.map(c => /** @type {QD} */ ({ c, type: 'dkey' })),
    ...s.exos
      .filter(e => posable(e, oreille))
      .sort((a, b) => RANG[a.t] - RANG[b.t])
      .map(e => /** @type {QD} */ (question(e.l, rnd))),
  ];
}
/** Début de chaque étape dans la file d'une scène : Découvre, Retiens, Réponds. @param {string} id */
function etapes(id) {
  const n = SCENE[id].lignes.length;
  return [0, n, n + SCENE[id].sais.length];
}
/** Étape (0, 1, 2) de la position `i` dans la file d'une scène. @param {string} id @param {number} i */
const etapeDe = (id, i) => etapes(id).filter(d => i >= d).length - 1;

/**
 * La réponse choisie, en japonais et en français, pour expliquer une erreur ; null pour « Complète ».
 * @param {{ c: string, type: string, o?: string[] }} Q @param {number} i @returns {{ j: string, f: string } | null}
 */
function choisi(Q, i) {
  const x = Q.o && Q.o[i];
  if (!x) return null;
  if (Q.type === 'drep') {
    const l = Object.values(LIGNE).find(y => y.j === x);
    return { j: x, f: SENS[x] || (l ? l.f : '') };
  }
  if (Q.type !== 'dsens') return null;
  const l = SCENE[LIGNE[Q.c].scene].lignes.find(y => y.f === x);
  return l ? { j: l.j, f: x } : null;
}

/** Bonne réponse : le mot à compléter, le sens, le prix, ou la réplique. @param {{ c: string, type: string, n?: number }} Q */
function bonneD(Q) {
  if (Q.type === 'dprix') return String(Q.n);
  if (Q.type === 'dfill') {
    const e = exo(Q.c);
    return e && e.t === 'complete' ? e.mot : '';
  }
  return Q.type === 'dsens' ? LIGNE[Q.c].f : LIGNE[Q.c].j;
}

/** Le français de la phrase clé d'une scène : dite par toi, sinon par l'autre ou dans une autre scène.
 *  @param {import('../data/dialogues.js').Scene} s */
function sensCle(s) {
  const dite = [...s.lignes.filter(l => l.qui === 'toi'), ...s.lignes, ...Object.values(LIGNE)].find(
    l => l.j === s.cle,
  );
  return dite ? dite.f : SENS[s.cle] || '';
}

/** Particules seules lues autrement qu'écrites. @type {Record<string, string>} */
const PARTICULE = { は: 'wa', へ: 'e', を: 'o' };
/** @type {Record<string, string>} */
const PONCT = { '。': '.', '、': ',', '？': '?' };
/** Romaji d'une réplique : mot par mot, particules は, へ, を lues wa, e, o, ponctuation gardée. @param {string} j */
const romajiLigne = j =>
  j
    .replace(/、/g, '、 ')
    .split(' ')
    .filter(Boolean)
    .map(t => {
      const [, mot, p] = /** @type {RegExpExecArray} */ (/^(.*?)([。、？]?)$/.exec(t));
      return (PARTICULE[mot] || romaji(mot)) + (PONCT[p] || '');
    })
    .join(' ');

/** Note une réponse : une erreur alourdit la réplique, une réussite l'allège (jamais sous 0). @param {string} id @param {boolean} ok */
function noteDial(id, ok) {
  const n = (S.dial[id] && S.dial[id].n) || 0;
  S.dial[id] = { n: Math.max(0, n + (ok ? -1 : 1)), at: Date.now() };
}

/** Une scène jouée jusqu'au bout. @param {string} id */
function finScene(id) {
  S.scenes[id] = { n: ((S.scenes[id] && S.scenes[id].n) || 0) + 1, at: Date.now() };
}

/**
 * Questions de dialogue de la fin des révisions : « Complète », « Que réponds-tu ? » et « Quel prix entends-tu ? » des
 * scènes faites, les répliques ratées d'abord. Vide sans scène faite.
 * @param {number} [n] @param {() => number} [rnd] @param {boolean} [oreille] l'écoute est possible @returns {QD[]}
 */
function dialRevue(n = 2, rnd = Math.random, oreille = true) {
  const poids = (/** @type {Exo} */ e) => (S.dial[e.l] && S.dial[e.l].n) || 0;
  const es = SCENES.filter(s => S.scenes[s.id])
    .flatMap(s => s.exos)
    .filter(e => e.t !== 'sens' && posable(e, oreille));
  return shuffleWith(es, rnd)
    .sort((a, b) => poids(b) - poids(a))
    .slice(0, n)
    .map(e => /** @type {QD} */ (question(e.l, rnd)));
}

export {
  ouvertes,
  decoupe,
  tuiles,
  exo,
  trou,
  precedente,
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
};
