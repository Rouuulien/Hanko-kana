/* ---------- Conseils du tracé ----------
   Textes affichés après un tracé : conseils quand il est accepté (traits liés, ordre, sens),
   explication quand il est refusé (signe diacritique, sosie, forme). Pur, sans DOM. */
import { ITEMS } from '../data/kana.js';
import { NOTE_S } from '../data/notes.js';

const DIRS = [
  'de gauche à droite',
  'en montant vers la droite',
  'de bas en haut',
  'en montant vers la gauche',
  'de droite à gauche',
  'en descendant vers la gauche',
  'de haut en bas',
  'en descendant vers la droite',
];
/** Sens d'un trait en mots, en repère écran (y vers le bas). */
const dirWords = (dx, dy) => DIRS[((Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];

const markOf = c => {
  const m = c.normalize('NFD')[1];
  return m === '゙' ? 'dakuten' : m === '゚' ? 'handakuten' : null;
};
const baseOf = c => c.normalize('NFD')[0];
const SIGN = { dakuten: '゛ (deux petits traits)', handakuten: '゜ (un petit rond)' };

const ja = c => `<span lang="ja">${c}</span>`;
const named = c => `${ja(c)} (${ITEMS[c] ? ITEMS[c].r : '?'})`;
const traits = n => `${n} trait${n > 1 ? 's' : ''}`;

// paires que seul le sens du trait distingue
const DIR_PAIR = { ン: 'ソ', ソ: 'ン', シ: 'ツ', ツ: 'シ' };

/**
 * Conseils pour un tracé accepté ('' s'il est parfait).
 * firstMove : [i, j] = à la place i, le joueur a tracé le trait j du modèle. rev : traits du modèle tracés à l'envers.
 * tplDir(j) : [dx, dy] du trait j du modèle.
 */
function adviceOk({ c, need, got, order, firstMove, rev, tplDir }) {
  const t = [];
  if (got !== need) t.push(`Ce kana se trace normalement en ${traits(need)} (tu en as fait ${got}).`);
  if (!order && firstMove)
    t.push(
      `Ordre des traits : trace le trait ${firstMove[0] + 1} avant le trait ${firstMove[1] + 1}. Le bon ordre garde les proportions justes et rend ton écriture lisible quand tu écris vite.`,
    );
  if (rev.length) {
    const j = rev[0],
      [dx, dy] = tplDir(j);
    t.push(`Le trait ${j + 1} se trace ${dirWords(dx, dy)}.`);
    t.push(
      DIR_PAIR[c]
        ? `C’est ce sens qui distingue ${ja(c)} de ${ja(DIR_PAIR[c])}.`
        : 'Le bon sens donne au trait sa forme, avec un départ appuyé et une fin effilée.',
    );
  }
  return t.join(' ');
}

/** Explication d'un tracé refusé. like : kana dont le tracé est le plus proche ; fam : même kana de base. */
function adviceKo({ c, need, got, like, fam }) {
  if (fam && like !== c) {
    const mc = markOf(c),
      ml = markOf(like);
    if (mc && ml)
      return `Pour ${named(c)}, le signe en haut à droite est ${SIGN[mc]}. Ton tracé ressemble à ${named(like)}.`;
    if (mc) return `Il manque le signe ${SIGN[mc]} en haut à droite : sans lui, c’est ${named(like)}.`;
    return `Pas de signe en haut à droite : avec, ce serait ${named(like)}.`;
  }
  const t = [];
  if (got !== need) t.push(`Ce kana se trace en ${traits(need)} (tu en as fait ${got}).`);
  else if (like === c || !ITEMS[like]) t.push('La forme ne correspond pas encore.');
  if (like !== c && ITEMS[like]) {
    t.push(`Ton tracé ressemble plutôt à ${named(like)}.`);
    if (NOTE_S[c] && NOTE_S[c].includes(like)) t.push(NOTE_S[c]);
  }
  return t.join(' ');
}

export { dirWords, markOf, baseOf, adviceOk, adviceKo };
