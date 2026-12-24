// @ts-check
/* ---------- données : textes du repérage (étapes de « Ta progression », place d'une leçon, fin d'une leçon) et place des
   scènes de dialogue dans le Parcours ----------
   Conception : docs/superpowers/specs/2026-12-24-se-reperer-design.md et 2026-12-24-un-seul-chemin-design.md. */
import { TR } from './entrainer.js';

/** @typedef {'base' | 'scenes' | 'phrases' | 'kata'} EtapeId */
/** @typedef {'ok' | 'cur' | 'commencee' | 'avenir'} Etat finie, en cours (la prochaine leçon y est), commencée à côté, à venir */
/** @typedef {{ id: EtapeId, fait: number, total: number, etat: Etat }} Etape */

/** Scène posée après chaque unité, dans l'ordre des Dialogues : à cette place, on sait déjà lire presque tous ses kana.
 *  @type {Record<string, string>} */
const HALTES = { h1: 'd-bonjour', h2: 'd-connaitre', h3: 'd-merci', h4: 'd-konbini', hp: 'd-resto', k1: 'd-prix' };

const pl = (/** @type {number} */ n) => (n > 1 ? 's' : '');

const CH = {
  titre: 'Ta progression',
  /** Ce qu'on sait faire à la fin de chaque étape. @type {Record<EtapeId, string>} */
  etapes: {
    base: 'Lire les hiragana de base',
    scenes: 'Jouer des scènes au Japon',
    phrases: 'Lire des phrases en hiragana',
    kata: 'Lire les katakana des menus',
  },
  finie: 'Étape terminée',
  faite: 'Terminée',
  /** À venir : ce qu'elle contient ; sinon, où on en est. @param {Etape} e */
  compte: e =>
    e.etat === 'avenir'
      ? `${e.total} ${e.id === 'scenes' ? 'scène' : 'leçon'}${pl(e.total)}`
      : `${e.fait} / ${e.total}`,
  /** @param {number} n @param {number} total */
  lecon: (n, total) => `Leçon ${n} sur ${total}`,
  /** Fin d'une leçon : ce qui attend. @param {EtapeId} id @param {number} n leçons qui restent @param {boolean} ouverts les dialogues le sont déjà */
  encore: (id, n, ouverts) =>
    `Encore ${n} leçon${pl(n)} avant ${
      id === 'kata'
        ? 'de finir les katakana'
        : id === 'phrases'
          ? 'de finir les hiragana'
          : ouverts
            ? 'de finir les hiragana de base'
            : 'les dialogues'
    }`,
  /** Fin d'une étape : son nom au-dessus de la barre pleine. @type {Record<string, string>} */
  barre: { base: 'Hiragana · les bases', phrases: 'Hiragana · la suite', kata: 'Katakana' },
  /** Fin d'une étape : le titre. @type {Record<string, string>} */
  sais: {
    base: 'Tu sais lire les hiragana de base',
    phrases: 'Tu sais lire des phrases en hiragana',
    kata: 'Tu sais lire les katakana des menus',
  },
  /** Ce qui s'ouvre après les bases. @param {number} n scènes pas encore jouées @param {number} total @param {string} t la prochaine */
  ouverts: (n, total, t) => `${n === total ? '<b>Les dialogues sont ouverts.</b> ' : ''}${TR.scenes(n, total, t)}`,
  /** Après une étape : l'écriture de la prochaine leçon. @param {import('../../types/hanko').Script} s @param {number} n leçons qui restent */
  suite: (s, n) =>
    s === 'k'
      ? `<b>La suite : les katakana.</b> Les menus, les enseignes et les mots venus d’ailleurs. Encore ${n} leçon${pl(n)}.`
      : `<b>La suite : les hiragana.</b> Encore ${n} leçon${pl(n)} pour lire des phrases entières.`,
  /** Une scène du parcours : son étiquette, et sa place parmi les scènes. */
  dialogue: 'Dialogue',
  /** @param {number} n @param {number} total */
  rang: (n, total) => `Scène ${n} sur ${total}`,
  /** Fin d'une unité : la scène posée après elle, puis l'écriture qui suit quand l'étape est finie.
   *  @param {string} t titre de la scène @param {import('../../types/hanko').Script} [s] */
  scene: (t, s) =>
    `<b>La suite : une scène.</b> « ${t} », ${s ? `puis les ${s === 'k' ? 'katakana' : 'hiragana'}` : 'pour te servir de ce que tu sais lire'}.`,
  leconSuivante: 'Leçon suivante',
  commencer: 'Commencer',
  jouer: 'Jouer la scène',
  premiere: 'Jouer la première scène',
  prochaine: 'Jouer la scène suivante',
};

export { CH, HALTES };
