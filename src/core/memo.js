// @ts-check
/* ---------- phrase personnelle pour retenir un kana (carte du Tableau) ----------
   Gardée dans S.memo, une entrée par kana : { t: texte, at: date }. Effacer garde l'entrée avec t = '' et la date,
   pour que l'effacement gagne aussi sur les autres appareils à la fusion (src/core/merge.js). */
import { S } from './state.js';
/** Longueur maximale d'une phrase. */
const MEMO_MAX = 200;
/** Phrase du joueur pour ce kana, ou '' (aucune, effacée ou entrée abîmée). @param {string} c */
const memoOf = c => {
  const m = S.memo && S.memo[c];
  return m && typeof m === 'object' && typeof m.t === 'string' ? m.t : '';
};
/**
 * Enregistre la phrase du joueur (espaces de bord retirés, coupée à MEMO_MAX) ; une phrase vide l'efface.
 * @param {string} c @param {string} text @returns {string} la phrase gardée ('' : effacée)
 */
function setMemo(c, text) {
  const t = String(text).trim().slice(0, MEMO_MAX);
  if (!S.memo || typeof S.memo !== 'object' || Array.isArray(S.memo)) S.memo = {};
  S.memo[c] = { t, at: Date.now() };
  return t;
}

export { MEMO_MAX, memoOf, setMemo };
