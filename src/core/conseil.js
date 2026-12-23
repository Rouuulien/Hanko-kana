// @ts-check
/* ---------- entraînement conseillé (onglet Entraîner, Accueil après le parcours) ----------
   Un seul mode est mis en avant, avec sa raison : ce que le joueur confond d'abord, puis ce qu'il a raté, puis ce qu'il
   n'a jamais essayé, sinon un mode différent chaque jour.
   Conception : docs/superpowers/specs/2026-12-23-entrainer-depart-design.md. */
import { confusions } from './duels.js';
import { earConfusions } from './ecoute.js';
import { S } from './state.js';

/** @typedef {'rush' | 'brush' | 'duel' | 'part'} Mode */
/** @typedef {{ mode: Mode, face?: 'oeil' | 'oreille', raison: 'sosies' | 'sons' | 'phrases' | 'essai' | 'tour', a?: string, b?: string, n?: number }} Conseil */

/**
 * @param {Mode[]} libres modes jouables maintenant, dans l'ordre de l'écran
 * @param {boolean} oreille les exercices d'écoute sont possibles
 * @param {number} jour numéro du jour, pour changer de mode d'un jour à l'autre
 * @returns {Conseil | null}
 */
function conseil(libres, oreille, jour) {
  if (!libres.length) return null;
  const a = (/** @type {Mode} */ m) => libres.includes(m);
  if (a('duel')) {
    const [x] = confusions(),
      [y] = oreille ? earConfusions() : [];
    if (y && (!x || y.n > x.n)) return { mode: 'duel', face: 'oreille', raison: 'sons', ...y };
    if (x) return { mode: 'duel', face: 'oeil', raison: 'sosies', ...x };
  }
  const ratees = Object.values(S.part).filter(v => v && v.n > 0).length;
  if (ratees && a('part')) return { mode: 'part', raison: 'phrases', n: ratees };
  const joue = (/** @type {RegExp} */ cle) => Object.keys(S.best).some(k => cle.test(k));
  if (a('brush') && !joue(/^brush-/)) return { mode: 'brush', raison: 'essai' };
  if (a('rush') && !joue(/^(deck|time)-/)) return { mode: 'rush', raison: 'essai' };
  const mode = libres[jour % libres.length];
  return mode === 'duel' ? { mode, face: 'oeil', raison: 'tour' } : { mode, raison: 'tour' };
}

export { conseil };
