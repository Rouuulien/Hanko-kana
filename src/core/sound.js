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
import { ENREGISTRES, MOTS_DOUTEUX, MOT_E } from '../data/ecoute.js';
import { LIGNE, SCENE, VOIX_TOI } from '../data/dialogues.js';
import { PRIX } from '../data/prix.js';
import { kanaPrix } from './nombres.js';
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
  if (t[0] === '@') return LIGNE[t.slice(1)] || prixDe(t) ? t : null; // réplique (src/data/dialogues.js) ou prix
  if (ITEMS[t]) return K2H(t);
  if (WORD[t]) return t;
  if (PHRASE_SON.has(t)) return t; // phrase de particules (src/data/particules.js)
  return null;
}

/** Clé du son d'écoute d'un mot de paire : à lui, d'une même voix pour les deux mots de la paire. @param {string} j */
const earKey = j => '~' + j;
/** Texte d'une clé d'écoute (sans le « ~ »), pour la voix de l'appareil. @param {string} key */
const earText = key => (key[0] === '~' ? key.slice(1) : key);
/** Clé du son d'une réplique de dialogue : à elle, dite par la voix de la personne qui parle. @param {string} id */
const dialKey = id => '@' + id;
/** Clé du son d'un prix, dit à la place de celui d'une réplique : « @d-konbini-06=860 ». @param {string} id @param {number} n */
const prixKey = (id, n) => `${dialKey(id)}=${n}`;
/** Clé du son d'une question de dialogue : le prix tiré, ou la réplique. @param {{ c: string, type: string, n?: number }} Q */
const sonD = Q => (Q.type === 'dprix' ? prixKey(Q.c, Q.n || 0) : dialKey(Q.c));
/** Le prix d'une clé de prix, 0 pour toute autre clé. @param {string} key */
function prixDe(key) {
  const [id, n] = key.slice(1).split('=');
  return PRIX[id]?.prix.includes(Number(n)) ? Number(n) : 0;
}
/** Texte d'une clé pour la voix de l'appareil : mot d'écoute sans « ~ », réplique ou prix en kana sans « @ » ni espaces. @param {string} key */
function sayText(key) {
  if (key[0] !== '@') return earText(key);
  const n = prixDe(key);
  return (n ? kanaPrix(n) : LIGNE[key.slice(1)]?.j || key.slice(1)).replace(/ /g, '');
}
/** Particules seules dites autrement qu'écrites. @type {Record<string, string>} */
const DITES = { は: 'わ', へ: 'え', を: 'お' };
/** Texte donné à la synthèse pour une réplique : sans espaces, particules は, へ, を écrites comme elles se disent. @param {string} j */
const diteLigne = j =>
  j
    .replace(/、/g, '、 ')
    .split(' ')
    .map(t => {
      const [, mot, p] = /** @type {RegExpExecArray} */ (/^(.*?)([。、？]?)$/.exec(t));
      return (DITES[mot] || mot) + p;
    })
    .join('');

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

/**
 * Un kana sans enregistrement (les combinaisons きゃ, しゅ… sauf ちゃ, les sons étrangers ファ, ティ, ヴ…) : la synthèse
 * Kokoro dit mal une syllabe seule (consonne avalée : きゅ, きょ, りょ entendus « よ »), la voix de l'appareil le dit
 * à sa place quand elle existe, en attendant de vrais enregistrements. De même pour quelques mots (MOTS_DOUTEUX).
 * @param {unknown} t
 */
const parAppareil = t => typeof t === 'string' && (MOTS_DOUTEUX.has(t) || (!!ITEMS[t] && !ENREGISTRES.has(K2H(t))));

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
 * paires de l'écoute (clé « ~mot ») ; `dialogue` : répliques des dialogues (synthèse Kokoro, clé « @id », `voice` : la voix
 * de la personne qui parle) ; `prix` : prix annoncés dans une scène (clé « @id=prix », même voix). `text` : texte d'origine (recherche chez Lingua Libre) ; `spoken` : texte à faire dire à la synthèse.
 * @returns {{ key: string, file: string, kind: 'base' | 'kana' | 'word' | 'phrase' | 'ecoute' | 'dialogue' | 'prix', spoken: string, text: string, voice?: string }[]}
 */
function soundList() {
  /** @type {Map<string, { key: string, file: string, kind: 'base' | 'kana' | 'word' | 'phrase' | 'ecoute' | 'dialogue' | 'prix', spoken: string, text: string, voice?: string }>} */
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
  for (const id in LIGNE) {
    const l = LIGNE[id],
      key = dialKey(id),
      voice = l.qui === 'toi' ? VOIX_TOI : SCENE[l.scene].voix;
    m.set(key, {
      key,
      file: fileOf(key),
      kind: 'dialogue',
      spoken: diteLigne(l.j),
      text: l.j.replace(/ /g, ''),
      voice,
    });
  }
  for (const id in PRIX)
    for (const n of PRIX[id].prix) {
      const key = prixKey(id, n),
        dit = kanaPrix(n).replace(/ /g, '');
      m.set(key, { key, file: fileOf(key), kind: 'prix', spoken: dit, text: dit, voice: SCENE[LIGNE[id].scene].voix });
    }
  return [...m.values()];
}

export {
  phraseKey,
  soundKey,
  soundPath,
  spokenText,
  soundList,
  earKey,
  earText,
  dialKey,
  prixKey,
  prixDe,
  sonD,
  sayText,
  parAppareil,
};
