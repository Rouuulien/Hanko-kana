// @ts-check
/* ---------- duels : confusions entre kana qui se ressemblent ----------
   Une erreur sur un sosie (quiz habituels ou duels) est retenue dans S.mix ; trois duels gagnés d'affilée la font sortir
   de la liste (l'entrée reste, à n = 0, pour que la fusion avec un autre appareil ne la fasse pas revenir). */
import { ITEMS } from '../data/kana.js';
import { LOOKALIKE } from '../data/lookalike.js';
import { shuffle } from '../util.js';
import { S } from './state.js';

/** Clé stable d'une paire, triée (« シ|ツ »). @param {string} a @param {string} b */
const pairKey = (a, b) => [a, b].sort().join('|');

/** Kana qui ressemblent à `c` (autres kana des groupes qui le contiennent). @param {string} c @returns {string[]} */
const lookalikes = c => [...new Set(LOOKALIKE.filter(g => g.k.includes(c)).flatMap(g => g.k))].filter(x => x !== c);

/** Aide du groupe qui contient les deux kana. @param {string} a @param {string} b */
const pairHint = (a, b) => (LOOKALIKE.find(g => g.k.includes(a) && g.k.includes(b)) || { hint: '' }).hint;

/** Toutes les paires des groupes, chacune une fois. @returns {[string, string][]} */
function allPairs() {
  /** @type {Map<string, [string, string]>} */
  const m = new Map();
  for (const { k } of LOOKALIKE)
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) m.set(pairKey(k[i], k[j]), [k[i], k[j]]);
  return [...m.values()];
}

/**
 * Note dans `m` une question où `a` était la bonne réponse et `b` le piège. Faux : une erreur de plus, victoires
 * remises à zéro. Juste (duel) : une victoire de plus sur une paire confondue ; à 3, la paire sort de la liste.
 * @param {Record<string, import('../../types/hanko').Mix>} m @param {string} a @param {string} b @param {boolean} ok
 */
function notePair(m, a, b, ok) {
  const k = pairKey(a, b),
    e = m[k];
  if (!ok) m[k] = { n: ((e && e.n) || 0) + 1, w: 0, at: Date.now() };
  else if (e && e.n > 0) m[k] = e.w + 1 >= 3 ? { n: 0, w: 0, at: Date.now() } : { n: e.n, w: e.w + 1, at: Date.now() };
}

/** Confusion entre sosies à l'œil (S.mix). @param {string} a @param {string} b @param {boolean} ok */
const noteMix = (a, b, ok) => notePair(S.mix, a, b, ok);

/** Paires confondues (deux kana connus), la plus fréquente puis la plus récente d'abord. @returns {{ a: string, b: string, n: number }[]} */
function confusions() {
  return Object.entries(S.mix)
    .filter(([k, v]) => v && v.n > 0 && k.split('|').length === 2 && k.split('|').every(c => ITEMS[c])) // clé abîmée : ignorée
    .sort(([, x], [, y]) => y.n - x.n || (y.at || 0) - (x.at || 0))
    .map(([k, v]) => {
      const [a, b] = k.split('|');
      return { a, b, n: v.n };
    });
}

/** Paires dont les deux kana sont appris, hors confusions. @returns {[string, string][]} */
function classicPairs() {
  const conf = new Set(confusions().map(p => pairKey(p.a, p.b)));
  return allPairs().filter(([a, b]) => S.learned[a] && S.learned[b] && !conf.has(pairKey(a, b)));
}

/**
 * File d'une session de duels : les confusions d'abord, puis les paires classiques au hasard ; deux questions par
 * paire (chaque kana à son tour), reprises en boucle s'il y a peu de paires. Vide sans paire disponible.
 * @param {number} [size]
 * @returns {{ c: string, foe: string, type: 'r2k' | 'k2r', o: string[] }[]}
 */
function duelQueue(size = 12) {
  /** @type {[string, string][]} */
  const pairs = [...confusions().map(p => /** @type {[string, string]} */ ([p.a, p.b])), ...shuffle(classicPairs())];
  if (!pairs.length) return [];
  /** @type {{ c: string, foe: string, type: 'r2k' | 'k2r', o: string[] }[]} */
  const q = [];
  for (let i = 0; q.length < size; i++) {
    const [a, b] = pairs[i % pairs.length];
    for (const [c, foe] of [
      [a, b],
      [b, a],
    ])
      if (q.length < size) q.push({ c, foe, type: Math.random() < 0.5 ? 'r2k' : 'k2r', o: shuffle([c, foe]) });
  }
  return shuffle(q);
}

export { pairKey, lookalikes, pairHint, notePair, noteMix, confusions, classicPairs, duelQueue };
