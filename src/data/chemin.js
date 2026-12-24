// @ts-check
/* ---------- données : textes du repérage (étapes de « Ta progression », place d'une leçon, fin d'une leçon) ----------
   Conception : docs/superpowers/specs/2026-12-24-se-reperer-design.md. */
import { TR } from './entrainer.js';

/** @typedef {'base' | 'scenes' | 'phrases' | 'kata'} EtapeId */
/** @typedef {'ok' | 'cur' | 'commencee' | 'avenir'} Etat finie, en cours (la prochaine leçon y est), commencée à côté, à venir */
/** @typedef {{ id: EtapeId, fait: number, total: number, etat: Etat }} Etape */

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
  premiere: 'Jouer la première scène',
  prochaine: 'Jouer la scène suivante',
};

export { CH };
