// @ts-check
/* ---------- sons : à chaque kana et à chaque mot son fichier audio (audio/*.mp3) ----------
   Un katakana se prononce comme son hiragana : il partage son fichier. Les fichiers sont nommés par les points de code
   de leur clé (じ et ぢ se lisent tous deux « ji » : un nom en romaji serait ambigu). */
import { ITEMS } from '../data/kana.js';
import { WORD, WORDS } from '../data/words.js';
import { wordTokens } from './romaji.js';
import { K2H } from '../util.js';
import { PHRASES } from '../data/particules.js';
import { parlee, pleine } from './particules.js';
import { MOT_E } from '../data/ecoute.js';
/** Clé du son d'une phrase de particules : la phrase pleine, sans espaces. @param {import('../data/particules.js').Phrase} ph */
const phraseKey = ph => pleine(ph).replace(/ /g, '');
const PHRASE_SON = new Set(PHRASES.map(phraseKey));

/**
 * Clé du son d'un texte : un kana prend sa forme hiragana, un mot reste tel quel, un mot de l'écoute garde son « ~ » ;
 * null pour tout autre texte.
 * @param {unknown} t
 * @returns {string | null}
 */
function soundKey(t) {
  if (typeof t !== 'string') return null;
  if (t[0] === '~') return MOT_E[t.slice(1)] ? t : null; // mot d'une paire de l'écoute (src/data/ecoute.js)
  if (ITEMS[t]) return K2H(t);
  if (WORD[t]) return t;
  if (PHRASE_SON.has(t)) return t; // phrase de particules (src/data/particules.js)
  return null;
}

/** Clé du son d'écoute d'un mot de paire : à lui, d'une même voix pour les deux mots de la paire. @param {string} j */
const earKey = j => '~' + j;
/** Texte d'une clé d'écoute (sans le « ~ »), pour la voix de l'appareil. @param {string} key */
const earText = key => (key[0] === '~' ? key.slice(1) : key);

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
 * combinaisons, katakana étendus, ゔ ; `word` : mots ; `phrase` : phrases de particules (synthèse Kokoro) ; `ecoute` : mots des
 * paires de l'écoute (synthèse Kokoro, clé « ~mot »). `text` : texte d'origine (recherche chez Lingua Libre) ;
 * `spoken` : texte à faire dire à la synthèse.
 * @returns {{ key: string, file: string, kind: 'base' | 'kana' | 'word' | 'phrase' | 'ecoute', spoken: string, text: string }[]}
 */
function soundList() {
  /** @type {Map<string, { key: string, file: string, kind: 'base' | 'kana' | 'word' | 'phrase' | 'ecoute', spoken: string, text: string }>} */
  const m = new Map();
  for (const c in ITEMS) {
    const key = K2H(c);
    if (m.has(key)) continue;
    const kind = key.length === 1 && key !== 'ゔ' ? 'base' : 'kana';
    m.set(key, { key, file: fileOf(key), kind, spoken: key, text: key });
  }
  for (const w of WORDS)
    if (!m.has(w.j)) m.set(w.j, { key: w.j, file: fileOf(w.j), kind: 'word', spoken: spokenText(w), text: w.j });
  for (const ph of PHRASES) {
    const key = phraseKey(ph);
    if (!m.has(key)) m.set(key, { key, file: fileOf(key), kind: 'phrase', spoken: parlee(ph), text: key });
  }
  for (const j in MOT_E) {
    const key = earKey(j);
    m.set(key, { key, file: fileOf(key), kind: 'ecoute', spoken: j, text: j });
  }
  return [...m.values()];
}

export { phraseKey, soundKey, soundPath, spokenText, soundList, earKey, earText };
