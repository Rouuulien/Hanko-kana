// @ts-check
/* ---------- nombres : les dire en japonais, les écrire, leur trouver de mauvais voisins ----------
   Nombres ronds de 10 à 99 990 (les prix). Sans état : testé en unitaire, et utilisé par la fabrication des sons.
   Conception : docs/superpowers/specs/2026-12-23-nombres-et-prix-design.md. */
import { shuffleWith } from '../util.js';

const CHIFFRE = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
/** Rangs, du plus grand au plus petit : leur nom, et les formes qui ne se déduisent pas du chiffre.
 *  @type {{ v: number, j: string, mot: string, irr: Record<number, string> }[]} */
const RANGS = [
  { v: 10000, j: 'まん', mot: 'いちまん', irr: { 1: 'いちまん' } },
  { v: 1000, j: 'せん', mot: 'せん', irr: { 1: 'せん', 3: 'さんぜん', 8: 'はっせん' } },
  { v: 100, j: 'ひゃく', mot: 'ひゃく', irr: { 1: 'ひゃく', 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' } },
  { v: 10, j: 'じゅう', mot: 'じゅう', irr: { 1: 'じゅう' } },
];

/** Un morceau d'un nombre : sa valeur, comment il se dit, et les deux mots dont il se déduit (null : irrégulier).
 *  @typedef {{ v: number, j: string, de: string[] | null }} Morceau */

/** Découpe un nombre rond : 860 → 800 et 60. @param {number} n @returns {Morceau[]} */
const morceaux = n =>
  RANGS.flatMap(r => {
    const c = Math.floor(n / r.v) % 10;
    if (!c) return [];
    const irr = r.irr[c];
    return [{ v: c * r.v, j: irr || CHIFFRE[c] + r.j, de: irr ? null : [CHIFFRE[c], r.mot] }];
  });
/** Un nombre en kana, un espace entre ses morceaux. @param {number} n */
const nombreKana = n =>
  morceaux(n)
    .map(m => m.j)
    .join(' ');
/** La réplique qui donne un prix. @param {number} n */
const kanaPrix = n => `${nombreKana(n)} えん です。`;
/** Un nombre en chiffres, milliers séparés par une espace insécable. @param {number} n */
const ecrit = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

/** Chiffres qu'on prend l'un pour l'autre à l'oreille (さんびゃく, ろっぴゃく, はっぴゃく ; いち, はち…). */
const PROCHES = [[], [8, 2], [1, 4], [4, 8], [3, 7], [2, 6], [8, 3], [4, 1], [6, 3], [6, 2]];
/** Un prix qu'on peut entendre et choisir : rond, dans les limites. @param {number} x */
const valable = x => Number.isInteger(x) && x % 10 === 0 && x >= 10 && x < 100000;

/**
 * Trois mauvais prix pour `n` : deux chiffres échangés (680 pour 860) quand c'est possible, un zéro de trop ou de
 * moins, puis un chiffre au son proche.
 * @param {number} n @param {() => number} [rnd] @returns {number[]}
 */
function leurres(n, rnd = Math.random) {
  const s = String(n),
    avec = (/** @type {number} */ i, /** @type {string} */ x) => Number(s.slice(0, i) + x + s.slice(i + x.length));
  const echanges = [...s].flatMap((c, i) => {
    const d = s[i + 1];
    return i + 1 < s.length && c !== d && !(i === 0 && d === '0') ? [avec(i, d + c)] : [];
  });
  const zeros = [n * 10, n / 10].filter(x => x >= 100);
  const proches = [...s].flatMap((c, i) => PROCHES[Number(c)].map(x => avec(i, String(x))));
  const [e, z, p] = [echanges, zeros, proches].map(xs => shuffleWith(xs.filter(valable), rnd));
  return [...new Set([...e.slice(0, 1), ...z.slice(0, 1), ...p])].filter(x => x !== n).slice(0, 3);
}

export { morceaux, nombreKana, kanaPrix, ecrit, leurres };
