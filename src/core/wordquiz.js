// @ts-check
/* ---------- questions sur des mots : lecture tapée et choix de lectures avec pièges ---------- */
import { typingTokens, wordTokens } from './romaji.js';
/** @typedef {import('../../types/hanko').Word} Word */
const SOKUON = new Set(['っ', 'ッ']);
const flat = s => s.toLowerCase().replace(/\s+/g, '');
/**
 * La lecture tapée est-elle juste ? Espaces et majuscules ignorés, variantes de chaque kana acceptées
 * (« susi » pour すし), particule lue comme son kana refusée (« konnichiha »).
 * @param {Word} w @param {string} typed @returns {boolean}
 */
function readingOk(w, typed) {
  const n = flat(typed),
    t = wordTokens(w);
  if (!n) return false;
  /** @type {(i: number, p: number) => boolean} */
  const go = (i, p) =>
    i === t.length
      ? p === n.length
      : [t[i].r, ...t[i].al].some(x => x && n.startsWith(x, p) && go(i + 1, p + x.length));
  return go(0, 0);
}
/** Mélange (Fisher-Yates) avec le tirage `rnd`. @template T @param {T[]} a @param {() => number} rnd @returns {T[]} */
const mix = (a, rnd) => {
  const o = a.slice();
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
};
/**
 * Quatre lectures à proposer pour `w`, sans espaces (un espace trahirait la bonne : « eki e iku »), dont la bonne :
 * d'abord les pièges réalistes (particule lue comme son kana, petit っ oublié, voyelle longue raccourcie), puis des
 * lectures d'autres mots de longueur proche. Aucun piège n'est une lecture acceptée (を « wo », « tyotto »…).
 * @param {Word} w @param {Word[]} pool @param {() => number} [rnd] @returns {string[]}
 */
function readingChoices(w, pool, rnd = Math.random) {
  const good = flat(/** @type {string} */ (w.r)),
    t = wordTokens(w),
    join = (/** @type {{ c: string, r: string }[]} */ k) => k.map(x => x.r).join('');
  const traps = [
    join(typingTokens(w.j)), // particule lue comme son kana
    join(t.filter(x => !SOKUON.has(x.c))), // petit っ oublié
    join(t.filter(x => x.c !== 'ー'))
      .replace(/ou/g, 'o')
      .replace(/([aiueo])\1/g, '$1'), // voyelle longue raccourcie
  ];
  const len = (/** @type {Word} */ x) => flat(x.r || '').length;
  const others = mix(
    pool.filter(x => x !== w && x.r),
    rnd,
  )
    .sort((a, b) => Math.abs(len(a) - good.length) - Math.abs(len(b) - good.length))
    .map(x => flat(/** @type {string} */ (x.r)));
  const out = [];
  for (const x of [...traps.map(flat), ...others]) {
    if (out.length === 3) break;
    if (x !== good && !out.includes(x) && !readingOk(w, x)) out.push(x);
  }
  return mix([good, ...out], rnd);
}
/** Lecture d'un mot telle que proposée dans les choix (sans espaces). @param {Word} w */
const choiceReading = w => flat(/** @type {string} */ (w.r));

export { readingOk, readingChoices, choiceReading };
