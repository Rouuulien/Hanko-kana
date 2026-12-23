// @ts-check
/* ---------- mots appris avec leur sens : ce qu'il reste à apprendre, questions, révisions ----------
   Un mot s'apprend quand tous ses kana sont connus. Il est ensuite noté comme un kana (src/core/srs.js), dans son propre
   champ S.vocab : き, め et て sont à la fois un kana et un mot. Une question sur un mot se reconnaît à son type.
   Conception : docs/superpowers/specs/2026-12-23-mots-avec-sens-design.md. */
import { LIGNE, SCENE } from '../data/dialogues.js';
import { MOTS_DOUTEUX } from '../data/ecoute.js';
import { UNITS, unitItems } from '../data/kana.js';
import { PHRASES } from '../data/particules.js';
import { EXEMPLES, SANS_EXEMPLE, THEME, THEME_DE, THEMES } from '../data/themes.js';
import { WORD, WORDS } from '../data/words.js';
import { shuffleWith } from '../util.js';
import { pleine } from './particules.js';
import { canRead } from './reading.js';
import { dialKey, phraseKey } from './sound.js';
import { IV, dueList, noter } from './srs.js';
import { S } from './state.js';

/** vsens : lire le mot, choisir son sens ; vson : l'entendre, choisir son sens ; vmot : partir du français.
 *  @typedef {'vsens' | 'vson' | 'vmot'} TypeMot */
/** Une question sur un mot : le mot, et quatre mots au choix (affichés en français, ou en kana pour vmot).
 *  @typedef {{ c: string, type: TypeMot, o: string[] }} QM */

/** Mots d'une séance. */
const SEANCE = 5;
/** En dessous, un thème n'est proposé que s'il ne reste rien de plus fourni. */
const MINI = 3;

/** La question porte-t-elle sur un mot et son sens ? @param {{ type: string }} Q */
const surMot = Q => Q.type === 'vsens' || Q.type === 'vson' || Q.type === 'vmot';

/** Mots appris que cette version du jeu connaît (les autres restent dans la sauvegarde). @returns {string[]} */
const connus = () => Object.keys(S.vocab).filter(j => Object.hasOwn(WORD, j));
/** Mots d'un thème lisibles et pas encore appris, dans l'ordre du thème. @param {string} id @returns {string[]} */
const aApprendre = id => (THEME[id] ? THEME[id].m.filter(j => !Object.hasOwn(S.vocab, j) && canRead(WORD[j])) : []);

/** La prochaine séance à proposer, ou null s'il n'y a rien à apprendre. @returns {{ id: string, mots: string[] } | null} */
function proposition() {
  const xs = THEMES.map(t => ({ id: t.id, mots: aApprendre(t.id) }));
  const x = xs.find(y => y.mots.length >= MINI) || xs.find(y => y.mots.length);
  return x ? { id: x.id, mots: x.mots.slice(0, SEANCE) } : null;
}

/** Première unité du Parcours après laquelle un mot du thème devient lisible. @param {string} id */
function ouvertPar(id) {
  const vus = new Set();
  for (const u of UNITS) {
    for (const c of unitItems(u)) vus.add(c);
    if (THEME[id].m.some(j => (WORD[j].t || []).every(c => vus.has(c)))) return u.id;
  }
  return '';
}

/** Fin de séance : ces mots entrent dans les révisions, au niveau 1. @param {string[]} js */
function apprend(js) {
  for (const j of js) if (!Object.hasOwn(S.vocab, j)) S.vocab[j] = { box: 1, due: Date.now() + IV[1] };
}
/** Note un mot appris, comme un kana. @param {string} j @param {boolean} ok */
const noterMot = (j, ok) => noter(Object.hasOwn(S.vocab, j) ? S.vocab[j] : undefined, ok);

/** Mots à réviser maintenant, du plus en retard au moins en retard. @returns {string[]} */
const motsDus = () => {
  const n = Date.now();
  return connus()
    .filter(j => S.vocab[j].due <= n)
    .sort((a, b) => S.vocab[a].due - S.vocab[b].due);
};
/** Tout ce qui est à réviser, kana et mots, du plus en retard au moins en retard. @returns {{ c: string, mot: boolean }[]} */
const aReviser = () =>
  [...dueList().map(c => ({ c, mot: false })), ...motsDus().map(c => ({ c, mot: true }))].sort(
    (a, b) => (a.mot ? S.vocab : S.learned)[a.c].due - (b.mot ? S.vocab : S.learned)[b.c].due,
  );

/** Les sens d'une traduction, sans ses précisions : « café (le lieu) » → café ; « moi, je » → moi, je. @param {string} f */
const sens = f =>
  f
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .split(',')
    .map(x => x.replace(/[\s?!]+$/, '').trim())
    .filter(Boolean);
/** Deux traductions acceptables l'une pour l'autre : jamais ensemble dans les choix. @param {string} a @param {string} b */
const memeSens = (a, b) => sens(a).some(x => sens(b).includes(x));

/**
 * Quatre mots au choix, dont le bon : d'abord des mots de son thème déjà vus (`vus` : ceux de la séance, et les mots
 * appris), puis le reste du thème, puis les autres.
 * @param {string} j @param {Set<string>} [vus] @param {() => number} [rnd] @returns {string[]}
 */
function choixMot(j, vus = new Set(), rnd = Math.random) {
  const theme = THEME_DE[j],
    vu = (/** @type {string} */ x) => vus.has(x) || Object.hasOwn(S.vocab, x),
    m = theme.m.filter(x => x !== j);
  const rangs = [m.filter(vu), m.filter(x => !vu(x)), WORDS.map(w => w.j).filter(x => THEME_DE[x] !== theme)];
  const o = [j];
  for (const x of rangs.flatMap(r => shuffleWith(r, rnd))) {
    if (o.length === 4) break;
    if (!o.some(y => memeSens(WORD[y].f, WORD[x].f))) o.push(x);
  }
  return shuffleWith(o, rnd);
}

/** @param {string} c @param {TypeMot} type @param {Set<string>} [vus] @param {() => number} [rnd] @returns {QM} */
const question = (c, type, vus, rnd) => ({ c, type, o: choixMot(c, vus, rnd) });

/** Le mot peut-il être une question à l'oreille ? @param {string} j @param {boolean} oreille l'écoute est possible */
const aEntendre = (j, oreille) => oreille && !MOTS_DOUTEUX.has(j);

/** Questions d'une séance : chaque mot lu, puis chaque mot entendu (sans son possible, à partir du français).
 *  @param {string[]} js @param {boolean} oreille @param {() => number} [rnd] @returns {QM[]} */
function seance(js, oreille, rnd = Math.random) {
  const vus = new Set(js);
  return [
    ...shuffleWith(js, rnd).map(j => question(j, 'vsens', vus, rnd)),
    ...shuffleWith(js, rnd).map(j => question(j, aEntendre(j, oreille) ? 'vson' : 'vmot', vus, rnd)),
  ];
}

/** Forme d'une question de révision selon le niveau du mot. @param {number} box @param {boolean} oreille @param {() => number} [rnd] @returns {TypeMot} */
function typeMot(box, oreille, rnd = Math.random) {
  if (box <= 1) return 'vsens';
  const son = oreille ? 'vson' : 'vmot';
  if (box === 2) return son;
  const r = rnd();
  return r < 0.4 ? 'vmot' : r < 0.7 ? son : 'vsens';
}

/** Question de révision d'un mot appris. @param {string} j @param {boolean} oreille @param {() => number} [rnd] */
const revision = (j, oreille, rnd) => question(j, typeMot(S.vocab[j].box, aEntendre(j, oreille), rnd), undefined, rnd);

/** Phrases de Hanko qui peuvent servir d'exemple : les répliques des dialogues, puis les phrases de particules. */
/** @type {{ j: string, f: string, son: string, titre: string }[]} */
const SOURCES = [
  ...Object.values(LIGNE).map(l => ({ j: l.j, f: l.f, son: dialKey(l.id), titre: SCENE[l.scene].t })),
  ...PHRASES.map(ph => ({ j: pleine(ph), f: ph.f, son: phraseKey(ph), titre: '' })),
];
/** Une phrase où le mot sert tel quel (un mot entier, pas toute la phrase), avec son son ; null s'il n'y en a pas.
 *  @param {string} j @returns {{ j: string, f: string, son: string, titre: string } | null} */
function exemple(j) {
  if (SANS_EXEMPLE.has(j)) return null;
  const coupe = (/** @type {string} */ s) => s.split(/[ 、。？]+/).filter(Boolean);
  const choisie = EXEMPLES[j] && dialKey(EXEMPLES[j]);
  return SOURCES.find(x => (choisie ? x.son === choisie : coupe(x.j).length > 1 && coupe(x.j).includes(j))) || null;
}

export {
  SEANCE,
  MINI,
  surMot,
  connus,
  aApprendre,
  proposition,
  ouvertPar,
  apprend,
  noterMot,
  motsDus,
  aReviser,
  memeSens,
  choixMot,
  question,
  seance,
  typeMot,
  revision,
  exemple,
};
