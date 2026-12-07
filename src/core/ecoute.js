// @ts-check
/* ---------- écoute : kana qui sonnent proche, paires de mots, confusions à l'oreille ----------
   Le piège de « Quel kana entends-tu ? » est un kana qui sonne proche (jamais un kana de même lecture, お/を) ;
   une erreur à l'oreille est retenue dans S.earMix, comme S.mix pour les sosies à l'œil (src/core/duels.js).
   Conception : docs/superpowers/specs/2026-12-07-ecoute-design.md. */
import { ITEMS } from '../data/kana.js';
import { MOT_E, PAIRES, SONS, SORTE } from '../data/ecoute.js';
import { H2K, K2H, shuffleWith } from '../util.js';
import { notePair, pairKey } from './duels.js';
import { S } from './state.js';

/** @typedef {import('../data/ecoute.js').Paire} Paire */
/** @typedef {{ c: string, foe: string, type: 'ear' | 'wear', o: string[] }} QE */

/** Lectures d'un kana (romaji principal et variantes). @param {string} c */
const lectures = c => (ITEMS[c] ? [ITEMS[c].r, ...ITEMS[c].al] : []);

/** Les deux kana se lisent pareil (お/を, じ/ぢ, ず/づ) : à l'oreille, impossible de les départager. @param {string} a @param {string} b */
const memeLecture = (a, b) => {
  const la = lectures(a);
  return lectures(b).some(r => la.includes(r));
};

/** Groupe de SONS qui contient les deux kana (hiragana). @param {string} a @param {string} b */
const groupe = (a, b) => SONS.find(g => g.k.includes(K2H(a)) && g.k.includes(K2H(b)));

/** Kana qui sonnent proche de `c`, dans son écriture. @param {string} c @returns {string[]} */
function sosiesSon(c) {
  const h = K2H(c),
    kata = ITEMS[c]?.s === 'k';
  const out = [...new Set(SONS.filter(g => g.k.includes(h)).flatMap(g => g.k))].filter(x => x !== h);
  return out.map(x => (kata ? H2K(x) : x)).filter(x => ITEMS[x]);
}

/**
 * Choix de « Quel kana entends-tu ? » : `c`, un kana qui sonne proche s'il y en a (un connu d'abord), puis d'autres
 * kana de la même écriture (connus d'abord s'il y en a au moins 3) ; jamais deux kana de même lecture.
 * @param {string} c @param {(x: string) => unknown} known @param {() => number} [rnd] @returns {string[]}
 */
function earOpts(c, known, rnd = Math.random) {
  const it = ITEMS[c];
  const P = Object.values(ITEMS).filter(x => x.s === it.s && x.c !== c && !memeLecture(c, x.c));
  const sos = shuffleWith(sosiesSon(c), rnd),
    trap = sos.find(known) || sos[0];
  const pref = P.filter(x => known(x.c));
  const out = [c];
  if (trap) out.push(trap);
  for (const x of shuffleWith(pref.length >= 3 ? pref : P, rnd)) {
    if (out.length === 4) break;
    if (!out.some(y => memeLecture(x.c, y))) out.push(x.c);
  }
  return shuffleWith(out, rnd);
}

/** Ce qui distingue deux sons : l'aide du groupe pour des kana (dans leur écriture), la sorte pour des mots. @param {string} a @param {string} b */
function earHint(a, b) {
  if (MOT_E[a] && MOT_E[b]) return SORTE[MOT_E[a].p.sorte];
  const g = ITEMS[a] && ITEMS[b] && groupe(a, b);
  if (!g) return '';
  return ITEMS[a].s === 'k' ? H2K(g.hint) : g.hint;
}

/** Note une question à l'oreille (`a` la bonne réponse, `b` le piège) dans S.earMix. @param {string} a @param {string} b @param {boolean} ok */
const noteEar = (a, b, ok) => notePair(S.earMix, a, b, ok);

/** Paires confondues à l'oreille (deux kana ou deux mots), la plus fréquente puis la plus récente d'abord. @returns {{ a: string, b: string, n: number }[]} */
function earConfusions() {
  return Object.entries(S.earMix)
    .filter(([k, v]) => {
      const p = k.split('|');
      return v && v.n > 0 && p.length === 2 && (p.every(c => ITEMS[c]) || p.every(j => MOT_E[j]));
    })
    .sort(([, x], [, y]) => y.n - x.n || (y.at || 0) - (x.at || 0))
    .map(([k, v]) => {
      const [a, b] = k.split('|');
      return { a, b, n: v.n };
    });
}

/** Paires disponibles : kana de SONS appris tous les deux (hiragana, katakana), mots des leçons faites. @returns {[string, string][]} */
function earPairs() {
  /** @type {[string, string][]} */
  const out = [];
  for (const conv of [(/** @type {string} */ x) => x, H2K])
    for (const g of SONS) {
      const [a, b] = g.k.map(conv);
      if (S.learned[a] && S.learned[b]) out.push([a, b]);
    }
  for (const p of PAIRES) if (S.done[p.l]) out.push([p.k[0], p.k[1]]);
  return out;
}

/** Une question sur la paire, `c` la bonne réponse. @param {string} c @param {string} foe @param {() => number} rnd @returns {QE} */
const question = (c, foe, rnd) => ({ c, foe, type: ITEMS[c] ? 'ear' : 'wear', o: shuffleWith([c, foe], rnd) });

/**
 * File d'une session de Duels à l'oreille : les confusions d'abord, puis les autres paires au hasard ; deux questions
 * par paire (chaque son à son tour), reprises en boucle s'il y a peu de paires. Vide sans paire disponible.
 * @param {number} [size] @param {() => number} [rnd] @returns {QE[]}
 */
function earDuelQueue(size = 12, rnd = Math.random) {
  const conf = earConfusions().map(p => /** @type {[string, string]} */ ([p.a, p.b]));
  const vus = new Set(conf.map(([a, b]) => pairKey(a, b)));
  const pairs = [...conf, ...shuffleWith(earPairs(), rnd).filter(([a, b]) => !vus.has(pairKey(a, b)))];
  if (!pairs.length) return [];
  /** @type {QE[]} */
  const q = [];
  for (let i = 0; q.length < size; i++) {
    const [a, b] = pairs[i % pairs.length];
    q.push(question(a, b, rnd));
    if (q.length < size) q.push(question(b, a, rnd));
  }
  return shuffleWith(q, rnd);
}

/** Une question « Quel mot entends-tu ? » sur une paire, mot joué au hasard. @param {Paire} p @param {() => number} rnd @returns {QE} */
const questionMot = (p, rnd) => {
  const i = rnd() < 0.5 ? 0 : 1;
  return question(p.k[i], p.k[1 - i], rnd);
};

/** Questions « Quel mot entends-tu ? » de la fin d'une leçon de notion (sans les paires à petit ゃ ゅ ょ). @param {string} id @param {number} [n] @param {() => number} [rnd] @returns {QE[]} */
function wearQueue(id, n = 3, rnd = Math.random) {
  const ps = PAIRES.filter(p => p.l === id && p.sorte !== 'yoon');
  return shuffleWith(ps, rnd)
    .slice(0, n)
    .map(p => questionMot(p, rnd));
}

/** Questions de mots à la fin des révisions : paires des leçons faites, les confondues d'abord. @param {number} [n] @param {() => number} [rnd] @returns {QE[]} */
function wearRevue(n = 2, rnd = Math.random) {
  const ps = PAIRES.filter(p => S.done[p.l]);
  const conf = (/** @type {Paire} */ p) => (S.earMix[pairKey(p.k[0], p.k[1])]?.n || 0) > 0;
  return [
    ...shuffleWith(ps.filter(conf), rnd),
    ...shuffleWith(
      ps.filter(p => !conf(p)),
      rnd,
    ),
  ]
    .slice(0, n)
    .map(p => questionMot(p, rnd));
}

export {
  memeLecture,
  sosiesSon,
  earOpts,
  earHint,
  noteEar,
  earConfusions,
  earPairs,
  earDuelQueue,
  wearQueue,
  wearRevue,
};
