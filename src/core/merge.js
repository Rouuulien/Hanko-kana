// @ts-check
/* ---------- fusion de deux progressions (cet appareil / en ligne) ----------
   Rien ne doit être perdu : union des kana, des mots, des leçons, meilleurs scores et records, XP maximale.
   Kana ou mot connu des deux côtés : un échec que l'autre version ne connaît pas l'emporte, sinon la meilleure boîte.
   Série de jours : les jours joués des deux côtés sont réunis. Réglages : ceux de la version la plus récente (champ at). */
import { beats } from './records.js';
import { fresh } from './state.js';
import { IV } from './srs.js';
/** @typedef {import('../../types/hanko').Learned} Learned */
/**
 * Vrai si `a` a raté ce kana après la dernière révision de `b` (échéance de `b` moins l'intervalle de sa boîte).
 * Seule la date d'un échec compte : une leçon refaite (kana neuf en boîte 1) ne fait pas retomber les niveaux.
 * @param {Learned} a @param {Learned} b
 */
const failedSince = (a, b) => a.lapse != null && a.lapse > b.due - IV[b.box];
/**
 * Entrée à garder pour un kana connu des deux côtés ; `n` vient de la version la plus récente.
 * @param {Learned} o @param {Learned} n @returns {Learned}
 */
function pickLearned(o, n) {
  const w = failedSince(n, o) ? n : failedSince(o, n) ? o : n.box >= o.box ? n : o;
  // la date du dernier échec connu reste attachée au kana, pour les fusions suivantes
  const lapse = Math.max(o.lapse || 0, n.lapse || 0);
  return lapse > (w.lapse || 0) ? { ...w, lapse } : w;
}
/** Numéro du jour d'une date « AAAA-MM-JJ », ou NaN si ce n'en est pas une. @param {unknown} d */
const dayNo = d =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(d + 'T00:00:00Z') / 864e5 : NaN;
/**
 * Série de jours d'une version : `streak` jours joués d'affilée jusqu'au `last` inclus, ou null.
 * @param {import('../../types/hanko').SavedState} s @returns {{ from: number, to: number, last: string } | null}
 */
function run(s) {
  const to = dayNo(s.last),
    n = Number(s.streak);
  if (!Number.isFinite(to) || !Number.isFinite(n) || n < 1) return null;
  return { from: to - Math.floor(n) + 1, to, last: /** @type {string} */ (s.last) };
}
/**
 * Réunit les séries des deux versions : chaque jour compté a été joué sur l'un des appareils.
 * Deux séries qui se touchent ou se chevauchent s'ajoutent ; sinon la plus récente reste.
 * @param {import('../../types/hanko').SavedState} a @param {import('../../types/hanko').SavedState} b
 * @returns {{ streak: number, last: string } | null}
 */
function mergeRun(a, b) {
  const x = run(a),
    y = run(b);
  if (!x || !y)
    return x ? { streak: x.to - x.from + 1, last: x.last } : y && { streak: y.to - y.from + 1, last: y.last };
  const [p, q] = x.to >= y.to ? [x, y] : [y, x]; // p : celle qui finit le plus tard
  const from = q.to >= p.from - 1 ? Math.min(p.from, q.from) : p.from;
  return { streak: p.to - from + 1, last: p.last };
}
/**
 * @param {import('../../types/hanko').SavedState} a
 * @param {import('../../types/hanko').SavedState} b
 * @returns {import('../../types/hanko').State}
 */
function merge(a, b) {
  const n = (a.at || 0) >= (b.at || 0) ? a : b,
    o = n === a ? b : a,
    r = Object.assign(fresh(), o, n);
  // kana et mots appris : même règle, chacun dans son champ (き est à la fois un kana et un mot)
  for (const k of /** @type {const} */ (['learned', 'vocab'])) {
    r[k] = Object.assign({}, o[k]);
    for (const [c, L] of Object.entries(n[k] || {})) {
      const p = r[k][c];
      r[k][c] = p ? pickLearned(p, L) : L;
    }
  }
  r.done = Object.assign({}, o.done, n.done);
  r.tests = Object.assign({}, o.tests);
  for (const [k, v] of Object.entries(n.tests || {})) r.tests[k] = Math.max(v, r.tests[k] || 0);
  r.best = Object.assign({}, o.best);
  for (const [k, v] of Object.entries(n.best || {})) {
    if (beats(k, v, r.best[k])) r.best[k] = v;
  }
  r.depart = n.depart || o.depart || ''; // choisi une fois, sur n'importe quel appareil
  // confusions : union ; paire connue des deux côtés → l'entrée la plus récente (une paire sortie reste à n = 0)
  r.mix = {};
  for (const m of [o.mix, n.mix])
    for (const [k, v] of Object.entries(m || {})) {
      if (!v || typeof v !== 'object') continue;
      const p = r.mix[k];
      if (!p || (v.at || 0) >= (p.at || 0)) r.mix[k] = v;
    }
  // confusions à l'oreille : même règle que mix
  r.earMix = {};
  for (const m of [o.earMix, n.earMix])
    for (const [k, v] of Object.entries(m || {})) {
      if (!v || typeof v !== 'object') continue;
      const p = r.earMix[k];
      if (!p || (v.at || 0) >= (p.at || 0)) r.earMix[k] = v;
    }
  // phrases du joueur : union ; kana connu des deux côtés → l'entrée la plus récente (un effacement, t = '', compris)
  r.memo = {};
  for (const m of [o.memo, n.memo])
    for (const [k, v] of Object.entries(m || {})) {
      if (!v || typeof v !== 'object' || typeof v.t !== 'string') continue;
      const p = r.memo[k];
      if (!p || (v.at || 0) >= (p.at || 0)) r.memo[k] = v;
    }
  // particules : union ; phrase connue des deux côtés → l'entrée la plus récente (comme les confusions)
  r.part = {};
  for (const m of [o.part, n.part])
    for (const [k, v] of Object.entries(m || {})) {
      if (!v || typeof v !== 'object') continue;
      const p = r.part[k];
      if (!p || (v.at || 0) >= (p.at || 0)) r.part[k] = v;
    }
  // dialogues : scène faite des deux côtés → le plus grand nombre de fois et la date la plus récente ; réplique ratée
  // connue des deux côtés → l'entrée la plus récente (comme les particules)
  r.scenes = {};
  for (const m of [o.scenes, n.scenes])
    for (const [k, v] of Object.entries(m || {})) {
      if (!v || typeof v !== 'object') continue;
      const p = r.scenes[k];
      r.scenes[k] = p ? { n: Math.max(p.n || 0, v.n || 0), at: Math.max(p.at || 0, v.at || 0) } : v;
    }
  r.dial = {};
  for (const m of [o.dial, n.dial])
    for (const [k, v] of Object.entries(m || {})) {
      if (!v || typeof v !== 'object') continue;
      const p = r.dial[k];
      if (!p || (v.at || 0) >= (p.at || 0)) r.dial[k] = v;
    }
  // objectif du jour : temps actif par jour au maximum (deux appareils le même jour : rien compté deux fois),
  // sceaux réunis (un sceau gagné ne se perd pas) ; l'objectif est un réglage (version la plus récente)
  r.days = {};
  for (const d of [o.days, n.days])
    for (const [k, v] of Object.entries(d || {}))
      if (typeof v === 'number' && Number.isFinite(v)) r.days[k] = Math.max(v, r.days[k] || 0);
  r.goal = n.goal ?? o.goal ?? null; // « jamais choisi » (null) n'efface pas un objectif choisi sur l'autre appareil
  r.stamps = {};
  for (const t of [o.stamps, n.stamps])
    for (const [k, v] of Object.entries(t || {})) if (v === true) r.stamps[k] = true;
  const sr = mergeRun(a, b);
  if (sr) Object.assign(r, sr);
  r.xp = Math.max(a.xp || 0, b.xp || 0);
  r.at = Math.max(a.at || 0, b.at || 0);
  return r;
}

export { merge };
