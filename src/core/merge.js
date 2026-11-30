// @ts-check
/* ---------- fusion de deux progressions (cet appareil / en ligne) ----------
   Rien ne doit être perdu : union des kana, des leçons, meilleurs scores et records, XP maximale.
   Kana connu des deux côtés : un échec que l'autre version ne connaît pas l'emporte, sinon la meilleure boîte.
   Réglages et série de jours : ceux de la version la plus récente (champ at). */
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
/**
 * @param {import('../../types/hanko').SavedState} a
 * @param {import('../../types/hanko').SavedState} b
 * @returns {import('../../types/hanko').State}
 */
function merge(a, b) {
  const n = (a.at || 0) >= (b.at || 0) ? a : b,
    o = n === a ? b : a,
    r = Object.assign(fresh(), o, n);
  r.learned = Object.assign({}, o.learned);
  for (const [c, L] of Object.entries(n.learned || {})) {
    const p = r.learned[c];
    r.learned[c] = p ? pickLearned(p, L) : L;
  }
  r.done = Object.assign({}, o.done, n.done);
  r.tests = Object.assign({}, o.tests);
  for (const [k, v] of Object.entries(n.tests || {})) r.tests[k] = Math.max(v, r.tests[k] || 0);
  r.best = Object.assign({}, o.best);
  for (const [k, v] of Object.entries(n.best || {})) {
    const p = r.best[k];
    if (!p || (v.ms != null ? p.n !== v.n || v.ms < p.ms : v.kpm > p.kpm)) r.best[k] = v;
  }
  r.xp = Math.max(a.xp || 0, b.xp || 0);
  r.at = Math.max(a.at || 0, b.at || 0);
  return r;
}

export { merge };
