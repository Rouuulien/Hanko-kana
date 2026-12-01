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
 * Quatre lectures à proposer pour `w`, dont la bonne : d'abord les pièges réalistes (particule lue comme son kana,
 * petit っ oublié, voyelle longue raccourcie), puis des lectures d'autres mots de longueur proche.
 * @param {Word} w @param {Word[]} pool @param {() => number} [rnd] @returns {string[]}
 */
function readingChoices(w, pool, rnd = Math.random) {
  const good = /** @type {string} */ (w.r),
    t = wordTokens(w),
    join = (/** @type {{ c: string, r: string }[]} */ k) => k.map(x => x.r).join('');
  const traps = [
    typingTokens(w.j)
      .map(x => x.r)
      .join(''), // particule lue comme son kana
    join(t.filter(x => !SOKUON.has(x.c))), // petit っ oublié
    join(t.filter(x => x.c !== 'ー'))
      .replace(/ou/g, 'o')
      .replace(/([aiueo])\1/g, '$1'), // voyelle longue raccourcie
  ];
  const others = mix(
    pool.filter(x => x !== w && x.r),
    rnd,
  )
    .sort((a, b) => Math.abs((a.r || '').length - good.length) - Math.abs((b.r || '').length - good.length))
    .map(x => /** @type {string} */ (x.r));
  const seen = new Set([flat(good)]),
    out = [];
  for (const x of [...traps, ...others]) {
    if (out.length === 3) break;
    if (seen.has(flat(x))) continue;
    seen.add(flat(x));
    out.push(x === traps[0] && /\s/.test(good) ? spaced(x, good) : x);
  }
  return mix([good, ...out], rnd);
}
/** Remet les espaces de la bonne lecture dans un piège de même découpage (« watashi ha » pour « watashi wa »). */
function spaced(/** @type {string} */ x, /** @type {string} */ good) {
  const parts = good.split(' ');
  if (parts.length < 2) return x;
  const head = parts.slice(0, -1).join(' ');
  return x.startsWith(head.replace(/\s/g, '')) ? head + ' ' + x.slice(head.replace(/\s/g, '').length) : x;
}

export { readingOk, readingChoices };
