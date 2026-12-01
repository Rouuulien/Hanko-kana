/* ---------- Reconnaissance du tracé ----------
   Le tracé est normalisé (centré, mis à l'échelle), rééchantillonné, puis comparé à tous les kana de la même écriture :
   distance entre nuages de points (forme globale) pour retenir les plus proches, puis trait par trait : chaque trait du
   joueur est associé au trait du modèle le plus proche (ordre et sens libres, traits liés acceptés). Le tracé est jugé
   sur sa forme ; l'ordre et le sens donnent des conseils. Un sosie ou un autre signe (か/が) qui colle mieux est refusé. */
import { ITEMS } from '../data/kana.js';
import { adviceKo, adviceOk, baseOf } from './advice.js';
import { KS } from './strokes.js';
const DR = {};
const dLen = s => {
  let L = 0;
  for (let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  return L;
};
function dRes(s, n) {
  if (s.length < 2) return Array.from({ length: n }, () => [s[0][0], s[0][1]]);
  const L = dLen(s),
    I = L / (n - 1) || 1,
    o = [[s[0][0], s[0][1]]],
    p = s.map(q => [q[0], q[1]]);
  let D = 0;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (D + d >= I && d > 0) {
      const t = (I - D) / d,
        q = [p[i - 1][0] + t * (p[i][0] - p[i - 1][0]), p[i - 1][1] + t * (p[i][1] - p[i - 1][1])];
      o.push(q);
      p.splice(i, 0, q);
      D = 0;
    } else D += d;
  }
  while (o.length < n) o.push([p[p.length - 1][0], p[p.length - 1][1]]);
  return o.slice(0, n);
}
function dNorm(strokes) {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const s of strokes)
    for (const [x, y] of s) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  const sc = Math.max(x1 - x0, y1 - y0) || 1,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    Ls = strokes.map(dLen),
    T = Ls.reduce((a, b) => a + b, 0) || 1,
    cloud = [],
    per = [];
  strokes.forEach((s, i) => {
    const f = q => [(q[0] - cx) / sc, (q[1] - cy) / sc];
    cloud.push(...dRes(s, Math.max(3, Math.round((48 * Ls[i]) / T))).map(f));
    per.push(dRes(s, 10).map(f));
  });
  return { cloud, per };
}
function dCloud(a, b) {
  const g = (A, B, st) => {
    const used = new Uint8Array(B.length);
    let sum = 0,
      i = st;
    do {
      let mi = 0,
        md = 1e9;
      for (let j = 0; j < B.length; j++) {
        if (used[j] && B.length >= A.length) continue;
        const d = Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1]);
        if (d < md) {
          md = d;
          mi = j;
        }
      }
      used[mi] = 1;
      sum += (1 - ((i - st + A.length) % A.length) / A.length) * md;
      i = (i + 1) % A.length;
    } while (i !== st);
    return sum / A.length;
  };
  let ab = 1e9,
    ba = 1e9;
  for (let s = 0; s < a.length; s += Math.max(1, Math.floor(Math.sqrt(a.length)))) ab = Math.min(ab, g(a, b, s));
  for (let s = 0; s < b.length; s += Math.max(1, Math.floor(Math.sqrt(b.length)))) ba = Math.min(ba, g(b, a, s));
  return (ab + ba) / 2;
}
function dTpl(c) {
  if (!DR[c]) {
    const p = KS[c].p.map(a => {
      const o = [];
      for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]);
      return o;
    });
    DR[c] = dNorm(p);
  }
  return DR[c];
}
const dSt = (a, b) => {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]);
  return d / a.length;
};
/** Toutes les permutations de 0..n-1 (6 traits au plus : 720), mises en cache. */
const PERMS = {};
function perms(n) {
  if (PERMS[n]) return PERMS[n];
  const out = [],
    a = [...Array(n).keys()];
  const rec = k => {
    if (k === n) out.push(a.slice());
    for (let i = k; i < n; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      rec(k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  };
  rec(0);
  return (PERMS[n] = out);
}
/** Associe chaque trait du joueur au trait du modèle le plus proche, ordre et sens libres. */
function match(U, t) {
  const n = t.per.length,
    F = [],
    B = [];
  for (let i = 0; i < n; i++) {
    F.push([]);
    B.push([]);
    for (let j = 0; j < n; j++) {
      F[i][j] = dSt(U.per[i], t.per[j]);
      B[i][j] = dSt(U.per[i], [...t.per[j]].reverse());
    }
  }
  let best = { s: Infinity, w: 0, p: [] };
  for (const p of perms(n)) {
    let s = 0,
      w = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.min(F[i][p[i]], B[i][p[i]]);
      s += v;
      w = Math.max(w, v);
    }
    if (s < best.s) best = { s, w, p };
  }
  const rev = [];
  best.p.forEach((j, i) => B[i][j] < F[i][j] * 0.7 && rev.push(j));
  rev.sort((a, b) => a - b);
  const i0 = best.p.findIndex((j, i) => j !== i);
  return { sd: best.s / n, wd: best.w, rev, firstMove: i0 < 0 ? null : [i0, best.p[i0]] };
}
/**
 * Fusions de traits consécutifs ramenant `strokes` à k traits. `bothWays` (modèle) : dans un groupe, chaque morceau
 * dans un sens ou l'autre ; côté joueur, ses traits gardent le sens où il les a tracés.
 */
function merges(strokes, k, bothWays) {
  const n = strokes.length,
    out = [],
    cuts = [];
  const pick = (from, left, acc) => {
    if (!left) return void cuts.push(acc.slice());
    for (let i = from; i <= n - 1 - left; i++) pick(i + 1, left - 1, [...acc, i]);
  };
  pick(0, k - 1, []);
  for (const c of cuts) {
    const groups = [];
    let s = 0;
    for (const e of [...c, n - 1]) {
      groups.push(strokes.slice(s, e + 1));
      s = e + 1;
    }
    const opts = groups.map(g => {
      if (g.length === 1 || !bothWays) return [g.flat()];
      const o = [];
      for (let m = 0; m < 1 << g.length; m++) o.push(g.flatMap((t, i) => ((m >> i) & 1 ? [...t].reverse() : t)));
      return o;
    });
    const rec = (i, acc) => {
      if (i === opts.length) return void out.push(acc.slice());
      for (const v of opts[i]) rec(i + 1, [...acc, v]);
    };
    rec(0, []);
  }
  return out;
}
const tplStrokes = c =>
  KS[c].p.map(a => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]);
    return o;
  });
const TM = {};
const tplMerged = (c, k) => TM[c + k] || (TM[c + k] = merges(tplStrokes(c), k, true).map(dNorm));
const MAX_GAP = 2;
/**
 * Compare le tracé à un kana : même nombre de traits, ou traits liés (fusion du côté qui en a le plus, 2 traits
 * d'écart au plus pour borner le calcul). En traits liés, l'ordre et le sens portent sur des groupes de traits :
 * pas de conseil, il nommerait le mauvais trait.
 */
function evalCand(user, U, c, d) {
  const t = dTpl(c),
    n = t.per.length,
    m = user.length;
  if (n === m) {
    const r = match(U, t);
    return { c, d, ...r, linked: false, s: 0.5 * d + 0.3 * r.sd };
  }
  if (Math.abs(n - m) > MAX_GAP)
    return { c, d, sd: Infinity, wd: Infinity, rev: [], firstMove: null, linked: true, s: Infinity };
  let r;
  const pairs = m < n ? tplMerged(c, m).map(tm => [U, tm]) : merges(user, n, false).map(um => [dNorm(um), t]);
  for (const [a, b] of pairs) {
    const x = match(a, b);
    if (!r || x.sd < r.sd) r = x;
  }
  return { c, d, ...r, rev: [], firstMove: null, linked: true, s: 0.5 * d + 0.3 * r.sd + 0.012 * Math.abs(n - m) };
}
const SHORTLIST = 12,
  MAX_SD = 0.16,
  WORSE = 1.2;
function judgeDraw(user, target) {
  const U = dNorm(user),
    tg = dTpl(target),
    base = baseOf(target);
  const near = Object.keys(ITEMS)
    .filter(c => KS[c] && ITEMS[c].s === ITEMS[target].s)
    .map(c => ({ c, d: dCloud(U.cloud, dTpl(c).cloud) }))
    .sort((a, b) => a.d - b.d);
  const pool = near.filter((x, i) => i < SHORTLIST || x.c === target || baseOf(x.c) === base);
  const sc = pool.map(x => evalCand(user, U, x.c, x.d)).sort((a, b) => a.s - b.s);
  const rank = sc.findIndex(x => x.c === target),
    me = sc[rank];
  // même kana de base, autre signe (か/が, は/ば/ぱ), qui ressemble vraiment au tracé : le signe décide
  const famBeat = sc.find(
    x => x.c !== target && baseOf(x.c) === base && x.s < me.s && x.sd < MAX_SD && !(x.linked && !me.linked),
  );
  // sosie : un autre kana colle mieux, et son pire trait est nettement meilleur
  const beat = sc.find(x => x.c !== target && x.s < me.s && me.wd > WORSE * x.wd && !(x.linked && !me.linked));
  const r = {
    need: tg.per.length,
    got: user.length,
    sd: me.sd,
    dir: !me.rev.length,
    order: !me.firstMove,
    rev: me.rev,
    rank,
    like: (famBeat || beat || sc[0]).c,
  };
  r.ok = me.sd < MAX_SD && !famBeat && !beat;
  r.tip = r.ok
    ? adviceOk({ c: target, ...r, firstMove: me.firstMove, tplDir: j => tplDir(target, j) })
    : adviceKo({ c: target, need: r.need, got: r.got, like: r.like, fam: !!famBeat });
  return r;
}
/** [dx, dy] du trait j du modèle (départ → arrivée). */
function tplDir(c, j) {
  const a = KS[c].p[j];
  return [a[a.length - 2] - a[0], a[a.length - 1] - a[1]];
}

export { judgeDraw, dNorm };
