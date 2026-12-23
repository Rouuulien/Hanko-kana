// @ts-check
/* ---------- prix à l'oreille : les prix faits de nombres connus, et la question « Quel prix entends-tu ? » ----------
   Une question de prix est une question de dialogue (src/core/dialogues.js) : elle porte sur la réplique qui donne le
   prix, et une erreur pèse sur cette réplique dans S.dial.
   Conception : docs/superpowers/specs/2026-12-23-nombres-et-prix-design.md. */
import { LIGNE } from '../data/dialogues.js';
import { PRIX } from '../data/prix.js';
import { shuffleWith } from '../util.js';
import { leurres, morceaux } from './nombres.js';
import { S } from './state.js';

/** Nombres connus pour cette réplique : mots appris, nombres dits par sa scène et par les scènes déjà faites. @param {string} id */
function nombresConnus(id) {
  const faites = Object.keys(PRIX).filter(x => x === id || (S.scenes[LIGNE[x].scene]?.n || 0) > 0);
  return new Set([...Object.keys(S.vocab), ...faites.flatMap(x => PRIX[x].dits)]);
}
/** Prix que cette réplique peut annoncer : chacun de leurs nombres est connu, ou se déduit de mots connus. @param {string} id */
function possibles(id) {
  const su = nombresConnus(id);
  return PRIX[id].prix.filter(n => morceaux(n).every(m => su.has(m.j) || (m.de && m.de.every(j => su.has(j)))));
}

/** Dernier prix tiré par réplique (jamais sauvegardé). @type {Record<string, number>} */
const dernier = {};
/** Un prix au hasard, différent du précédent. @param {string} id @param {() => number} [rnd] */
function tire(id, rnd = Math.random) {
  const xs = possibles(id);
  dernier[id] = shuffleWith(xs.length > 1 ? xs.filter(n => n !== dernier[id]) : xs, rnd)[0];
  return dernier[id];
}

/** La question : le prix entendu, et quatre prix au choix. @param {string} id @param {() => number} [rnd]
 *  @returns {{ c: string, type: 'dprix', n: number, o: string[] }} */
function questionPrix(id, rnd = Math.random) {
  const n = tire(id, rnd);
  return { c: id, type: 'dprix', n, o: shuffleWith([n, ...leurres(n, rnd)], rnd).map(String) };
}

export { possibles, tire, questionPrix };
