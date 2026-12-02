// @ts-check
/* ---------- sons : à chaque kana et à chaque mot son fichier audio (audio/*.mp3) ----------
   Un katakana se prononce comme son hiragana : il partage son fichier. Les fichiers sont nommés par les points de code
   de leur clé (じ et ぢ se lisent tous deux « ji » : un nom en romaji serait ambigu). */
import { ITEMS } from '../data/kana.js';
import { WORD, WORDS } from '../data/words.js';
import { wordTokens } from './romaji.js';

/** Katakana → hiragana (ー et le reste inchangés). @param {string} s */
const toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

/**
 * Clé du son d'un texte : un kana prend sa forme hiragana, un mot reste tel quel ; null pour tout autre texte.
 * @param {unknown} t
 * @returns {string | null}
 */
function soundKey(t) {
  if (typeof t !== 'string') return null;
  if (ITEMS[t]) return toHira(t);
  if (WORD[t]) return t;
  return null;
}

/** Nom de fichier d'une clé. @param {string} key */
const fileOf = key => [...key].map(c => /** @type {number} */ (c.codePointAt(0)).toString(16)).join('-') + '.mp3';

/**
 * Chemin du fichier audio d'un texte, ou null s'il n'en a pas.
 * @param {unknown} t
 * @returns {string | null}
 */
function soundPath(t) {
  const k = soundKey(t);
  return k ? 'audio/' + fileOf(k) : null;
}

/** Particules lues autrement que leur kana, et le kana qui se dit ainsi. */
const SPOKEN = /** @type {Record<string, string>} */ ({ 'は wa': 'わ', 'へ e': 'え', 'を o': 'お', 'を wo': 'お' });

/**
 * Texte à faire dire à la synthèse vocale : は lu « wa », へ lu « e » et を deviennent わ, え, お.
 * @param {import('../../types/hanko').Word} w
 * @returns {string}
 */
function spokenText(w) {
  return wordTokens(w)
    .map(k => SPOKEN[k.c + ' ' + k.r] || k.c)
    .join('');
}

/**
 * Tous les sons à produire, une entrée par clé. `base` : hiragana simples (enregistrés par une même voix) ; `kana` :
 * combinaisons, katakana étendus, ゔ ; `word` : mots. `text` : texte d'origine (recherche chez Lingua Libre) ;
 * `spoken` : texte à faire dire à la synthèse.
 * @returns {{ key: string, file: string, kind: 'base' | 'kana' | 'word', spoken: string, text: string }[]}
 */
function soundList() {
  /** @type {Map<string, { key: string, file: string, kind: 'base' | 'kana' | 'word', spoken: string, text: string }>} */
  const m = new Map();
  for (const c in ITEMS) {
    const key = toHira(c);
    if (m.has(key)) continue;
    const kind = key.length === 1 && key !== 'ゔ' ? 'base' : 'kana';
    m.set(key, { key, file: fileOf(key), kind, spoken: key, text: key });
  }
  for (const w of WORDS)
    if (!m.has(w.j)) m.set(w.j, { key: w.j, file: fileOf(w.j), kind: 'word', spoken: spokenText(w), text: w.j });
  return [...m.values()];
}

export { soundKey, soundPath, spokenText, soundList };
