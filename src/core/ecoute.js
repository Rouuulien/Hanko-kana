// @ts-check
/* ---------- écoute : kana qui sonnent proche, paires de mots, confusions à l'oreille ----------
   Le piège de « Quel kana entends-tu ? » est un kana qui sonne proche (jamais un kana de même lecture, お/を) ;
   une erreur à l'oreille est retenue dans S.earMix, comme S.mix pour les sosies à l'œil (src/core/duels.js).
   Conception : docs/superpowers/specs/2026-12-07-ecoute-design.md. */
import { ITEMS } from '../data/kana.js';
import { AIDE, ENREGISTRES, MOT_E, PAIRES, SONS, SORTE, VOYELLE } from '../data/ecoute.js';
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
const groupe = (a, b) => {
  const ha = K2H(a),
    hb = K2H(b);
  return SONS.find(g => g.k.includes(ha) && g.k.includes(hb));
};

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

const MARQUES = /[\u3099\u309a]/g;

/** @typedef {{ h: string, voix: boolean, k: string, v: string, base: string, sonore: boolean }} Fiche */
/** @type {Map<string, Fiche>} */
const FICHES = new Map();
/**
 * Ce qui compte d'un kana pour le comparer à l'oreille, calculé une fois : hiragana, voix enregistrée ou de synthèse, consonne et
 * voyelle d'après sa lecture (を se dit o ; ん n'a pas de voyelle), forme sans ゛ ゜ et présence de ゛.
 * @param {string} c @returns {Fiche}
 */
function fiche(c) {
  let f = FICHES.get(c);
  if (!f) {
    const h = K2H(c),
      n = c.normalize('NFD'),
      r = h === 'を' ? 'o' : ITEMS[c].r;
    f = {
      h,
      voix: ENREGISTRES.has(h),
      k: r === 'n' ? 'ん' : r.slice(0, -1),
      v: r === 'n' ? '' : r.slice(-1),
      base: n.replace(MARQUES, ''),
      sonore: n.includes('\u3099'),
    };
    FICHES.set(c, f);
  }
  return f;
}

/** Deux kana qui ne diffèrent que par ゛ (か/が, ぱ/ば) : le sourd et le sonore, sinon null. @param {string} a @param {string} b */
function voisement(a, b) {
  const fa = fiche(a),
    fb = fiche(b);
  if (fa.base !== fb.base || fa.sonore === fb.sonore) return null;
  return fa.sonore ? { sourd: b, sonore: a } : { sourd: a, sonore: b };
}

/** Voyelles voisines. @type {Record<string, string>} */
const VOISINES = { u: 'o', o: 'u', i: 'e', e: 'i' };

/** @typedef {'sons' | 'gorge' | 'levres' | 'uo' | 'ie' | 'nm' | 'yw' | 'nmu' | 'shch' | 'autre'} Lien */

/**
 * Ce qui sépare deux kana à l'oreille : un groupe de SONS, la gorge qui vibre ou non, une voyelle voisine, une
 * consonne voisine, ou à défaut la même consonne avec une autre voyelle. `x` et `y` dans l'ordre de l'aide (AIDE).
 * Null s'ils ne font pas une paire : écritures ou voix différentes, même lecture, rien de proche.
 * @param {string} a @param {string} b @returns {{ sorte: Lien, x: string, y: string } | null}
 */
function lien(a, b) {
  if (a === b || !ITEMS[a] || !ITEMS[b] || ITEMS[a].s !== ITEMS[b].s || fiche(a).voix !== fiche(b).voix) return null;
  const l = proche(a, b);
  return l && !memeLecture(a, b) ? l : null;
}

/** `lien` sans les vérifications d'écriture, de voix et de lecture. @param {string} a @param {string} b @returns {{ sorte: Lien, x: string, y: string } | null} */
function proche(a, b) {
  const fa = fiche(a),
    fb = fiche(b);
  if (SONS.some(g => g.k.includes(fa.h) && g.k.includes(fb.h))) return { sorte: 'sons', x: a, y: b };
  const v = voisement(a, b);
  if (v) return { sorte: /^[hf]/.test(ITEMS[v.sourd].r) ? 'levres' : 'gorge', x: v.sourd, y: v.sonore };
  const { k: ka, v: va } = fa,
    { k: kb, v: vb } = fb;
  /** `a` puis `b` si `a` est du côté `p`. @param {boolean} p @returns {[string, string]} */
  const ordre = p => (p ? [a, b] : [b, a]);
  if (ka === kb && VOISINES[va] === vb) {
    const [x, y] = ordre(va === 'u' || va === 'i');
    return { sorte: va === 'u' || va === 'o' ? 'uo' : 'ie', x, y };
  }
  if (ka === 'ん' || kb === 'ん') {
    if (ITEMS[a].r !== 'mu' && ITEMS[b].r !== 'mu') return null;
    const [x, y] = ordre(ka === 'ん');
    return { sorte: 'nmu', x, y };
  }
  if (va === vb)
    for (const [p, q, sorte] of /** @type {[string, string, Lien][]} */ ([
      ['n', 'm', 'nm'],
      ['sh', 'ch', 'shch'],
      ['y', 'w', 'yw'],
    ])) {
      const [x, y] = ordre(ka.startsWith(p));
      const [kx, ky] = x === a ? [ka, kb] : [kb, ka];
      if (kx.startsWith(p) && ky === q + kx.slice(p.length)) return { sorte, x, y };
    }
  if (ka === kb && ka !== '') return { sorte: 'autre', x: a, y: b };
  return null;
}

/** @type {Map<string, string[]>} */
const ADV = new Map();
/**
 * Adversaires d'un kana dans un Duel à l'oreille : les kana qui sonnent proche (`lien`), et seulement à défaut ceux de
 * même consonne et d'une autre voyelle (ちゃ/ち, フォ/ファ). @param {string} c @returns {string[]}
 */
function adversaires(c) {
  if (!ADV.has(c)) {
    const tous = Object.keys(ITEMS)
      .map(x => /** @type {[string, ReturnType<typeof lien>]} */ ([x, lien(c, x)]))
      .filter(([, l]) => l);
    const proches = tous.filter(([, l]) => l?.sorte !== 'autre');
    ADV.set(
      c,
      (proches.length ? proches : tous).map(([x]) => x),
    );
  }
  return /** @type {string[]} */ (ADV.get(c));
}

/** Ce qui distingue deux sons : l'aide du groupe ou de ce qui les sépare pour des kana (dans leur écriture), la sorte pour des mots. @param {string} a @param {string} b */
function earHint(a, b) {
  if (MOT_E[a] && MOT_E[b]) return SORTE[MOT_E[a].p.sorte];
  const l = lien(a, b);
  if (!l) return '';
  if (l.sorte === 'sons') {
    const g = /** @type {{ hint: string }} */ (groupe(a, b));
    return ITEMS[a].s === 'k' ? H2K(g.hint) : g.hint;
  }
  if (l.sorte === 'autre') return AIDE.autre(l.x, l.y, VOYELLE[fiche(l.x).v], VOYELLE[fiche(l.y).v]);
  return AIDE[l.sorte](l.x, l.y);
}

/** Une paire piège : deux mots, ou deux kana d'un groupe de SONS (les confusions courantes d'une oreille française). @param {string} a @param {string} b */
const piege = (a, b) => !!MOT_E[a] || !!groupe(a, b);

/** Note une question à l'oreille (`a` la bonne réponse, `b` le piège) dans S.earMix. @param {string} a @param {string} b @param {boolean} ok */
const noteEar = (a, b, ok) => notePair(S.earMix, a, b, ok);

/** Paires confondues à l'oreille (deux kana enregistrés ou deux mots), la plus fréquente puis la plus récente d'abord. @returns {{ a: string, b: string, n: number }[]} */
function earConfusions() {
  return Object.entries(S.earMix)
    .filter(([k, v]) => {
      const p = k.split('|');
      return v && v.n > 0 && p.length === 2 && (p.every(c => ITEMS[c] && fiche(c).voix) || p.every(j => MOT_E[j]));
    })
    .sort(([, x], [, y]) => y.n - x.n || (y.at || 0) - (x.at || 0))
    .map(([k, v]) => {
      const [a, b] = k.split('|');
      return { a, b, n: v.n };
    });
}

/**
 * Paires disponibles : les pièges d'abord (kana d'un groupe de SONS appris tous les deux, en hiragana puis en katakana ;
 * mots des leçons faites), puis chaque kana enregistré appris face à ses adversaires appris. @returns {[string, string][]}
 */
function earPairs() {
  /** @type {[string, string][]} */
  const out = [];
  const vus = new Set();
  const ajoute = (/** @type {string} */ a, /** @type {string} */ b) => {
    if (vus.has(pairKey(a, b))) return;
    vus.add(pairKey(a, b));
    out.push([a, b]);
  };
  for (const conv of [(/** @type {string} */ x) => x, H2K])
    for (const g of SONS) {
      const [a, b] = g.k.map(conv);
      if (S.learned[a] && S.learned[b]) ajoute(a, b);
    }
  for (const p of PAIRES) if (S.done[p.l]) ajoute(p.k[0], p.k[1]);
  // kana enregistrés seulement (leurs adversaires le sont aussi) : la synthèse dit mal une combinaison seule
  for (const c of Object.keys(ITEMS))
    if (S.learned[c] && fiche(c).voix) for (const x of adversaires(c)) if (S.learned[x]) ajoute(c, x);
  return out;
}

/** Une question sur la paire, `c` la bonne réponse. @param {string} c @param {string} foe @param {() => number} rnd @returns {QE} */
const question = (c, foe, rnd) => ({ c, foe, type: ITEMS[c] ? 'ear' : 'wear', o: shuffleWith([c, foe], rnd) });

/**
 * File d'une session de Duels à l'oreille : les confusions d'abord, puis les autres paires au hasard, un piège sur deux ; deux questions
 * par paire (chaque son à son tour), reprises en boucle s'il y a peu de paires. Vide sans paire disponible.
 * @param {number} [size] @param {() => number} [rnd] @returns {QE[]}
 */
function earDuelQueue(size = 12, rnd = Math.random) {
  const conf = earConfusions().map(p => /** @type {[string, string]} */ ([p.a, p.b]));
  const vus = new Set(conf.map(([a, b]) => pairKey(a, b)));
  const reste = earPairs().filter(([a, b]) => !vus.has(pairKey(a, b)));
  const pieges = shuffleWith(
      reste.filter(p => piege(...p)),
      rnd,
    ),
    autres = shuffleWith(
      reste.filter(p => !piege(...p)),
      rnd,
    );
  /** @type {[string, string][]} */
  const pairs = [...conf];
  for (let i = 0; i < Math.max(pieges.length, autres.length); i++)
    pairs.push(...pieges.slice(i, i + 1), ...autres.slice(i, i + 1));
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
  adversaires,
  wearQueue,
  wearRevue,
};
