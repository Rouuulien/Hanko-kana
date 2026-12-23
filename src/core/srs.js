// @ts-check
/* ---------- révisions espacées (boîtes de Leitner) : chaque kana, et chaque mot (src/core/vocab.js), revient de 4 h à 35 jours ---------- */
import { ITEMS } from '../data/kana.js';
import { WORD } from '../data/words.js';
import { S } from './state.js';
/** Intervalle avant la prochaine révision, par boîte (ms) : 4 h, 1 j, 3 j, 7 j, 16 j, 35 j. */
const IV = [0, 4 * 36e5, 864e5, 3 * 864e5, 7 * 864e5, 16 * 864e5, 35 * 864e5];
/**
 * Note une réponse. Fausse : retour en boîte 1, et date de l'échec gardée (lapse) pour la fusion entre appareils.
 * Juste : boîte suivante (plafond 6), seulement pour ce qui est à revoir ; une réussite en avance ne change rien.
 * @param {import('../../types/hanko').Learned | undefined} L kana ou mot appris @param {boolean} ok
 */
function noter(L, ok) {
  const now = Date.now();
  if (!L || (ok && L.due > now)) return;
  if (!ok) L.lapse = now;
  L.box = ok ? Math.min(6, L.box + 1) : 1;
  L.due = now + IV[L.box];
}
/** Note un kana appris. @param {string} c @param {boolean} ok */
const grade = (c, ok) => noter(S.learned[c], ok);
/** Kana appris que cette version du jeu connaît. Une version plus récente (site et appli n'avancent pas toujours
 *  ensemble) peut en avoir enregistré d'autres : ils restent dans la sauvegarde, sans être proposés ici. @returns {string[]} */
const appris = () => Object.keys(S.learned).filter(c => Object.hasOwn(ITEMS, c));
/** Kana à réviser maintenant, du plus en retard au moins en retard. @returns {string[]} */
const dueList = () => {
  const n = Date.now();
  return appris()
    .filter(c => S.learned[c].due <= n)
    .sort((a, b) => S.learned[a].due - S.learned[b].due);
};
/** Annonce de la prochaine révision. @returns {string} */
function nextDue() {
  const now = Date.now();
  let m = Infinity;
  const mots = Object.keys(S.vocab).filter(j => Object.hasOwn(WORD, j)); // un mot d'une version plus récente n'est pas proposé
  for (const L of [...Object.values(S.learned), ...mots.map(j => S.vocab[j])]) if (L.due > now && L.due < m) m = L.due;
  if (m === Infinity) return Object.keys(S.learned).length ? '' : 'Termine une leçon pour lancer tes révisions.';
  const h = (m - now) / 36e5;
  return (
    'Prochaine révision ' +
    (h < 1 ? 'dans moins d’une heure' : h < 24 ? 'dans ' + Math.round(h) + ' h' : 'dans ' + Math.round(h / 24) + ' j') +
    '.'
  );
}

export { IV, appris, noter, grade, dueList, nextDue };
