/* ---------- La nage de Koï, vue du dessus (bassin : src/ui/pond.js ; dessin : src/ui/koi.js) ----------
   Simulation pure, sans DOM, réglée par une graine. La carpe est une colonne souple de N segments :
   - le museau suit une trajectoire : flânerie lente, allures qui s'enchaînent, demi-tour avant les bords ;
   - la colonne de base suit le museau, chaque articulation tirée par la précédente : le corps épouse la trajectoire,
     la tête et les épaules restent raides ;
   - la colonne rendue ajoute l'onde de nage qui court de la tête à la queue, plus ample quand Koï bat de la queue.
   Unités de dessin : B = longueur du corps (museau → base de la queue). k = px par unité. */

/** Longueur du corps, en unités de dessin. */
const B = 150;
/** Nombre de segments de la colonne et longueur d'un segment : la colonne couvre 216 unités, queue comprise. */
const N = 36;
const SEG = 6;

const AMAX = 0.07 * B; // amplitude latérale à la base de la queue, battement plein
/** Nombre d'onde de la nage (rad par unité) : une onde d'environ une longueur de corps. */
const KW = (2 * Math.PI) / (1.08 * B);

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Raideur : angle maximal entre deux segments voisins. La tête et les épaules ne plient presque pas, le corps plie
// de plus en plus vers la queue.
const STIFF = Array.from({ length: N }, (_, i) => {
  const x = clamp(((i + 0.5) * SEG) / B / 0.55 - 0.22 / 0.55, 0, 1);
  return 0.025 + 0.2 * x * x * (3 - 2 * x);
});

// Allures : vitesse (longueurs de corps par seconde), battement de queue (0-1), durée (s).
const MODES = {
  cruise: { v: 0.3, b: 0.42, d: [5, 10] },
  lazy: { v: 0.17, b: 0.24, d: [4, 8] },
  burst: { v: 0.52, b: 0.9, d: [1.3, 2.1] },
  glide: { v: 0.08, b: 0.04, d: [2.6, 4.6] },
  hover: { v: 0.045, b: 0.08, d: [3, 6] },
};
// Allure suivante et sa probabilité : une accélération finit toujours en glissade.
const NEXT = {
  cruise: [
    ['burst', 0.22],
    ['glide', 0.22],
    ['lazy', 0.24],
    ['hover', 0.08],
    ['cruise', 0.24],
  ],
  lazy: [
    ['cruise', 0.5],
    ['hover', 0.2],
    ['burst', 0.3],
  ],
  burst: [['glide', 1]],
  glide: [
    ['cruise', 0.6],
    ['lazy', 0.4],
  ],
  hover: [
    ['burst', 0.45],
    ['lazy', 0.55],
  ],
};

/** Générateur pseudo-aléatoire (mulberry32) : tout le hasard de la nage vient de la graine. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Bruit lisse dans [-1, 1] : somme de trois sinusoïdes lentes, de fréquences tirées entre fmin et fmax (Hz). */
function noise(r, fmin, fmax) {
  const w = [0, 1, 2].map(() => [fmin + (fmax - fmin) * r(), r() * 2 * Math.PI, 0.5 + r()]);
  const tot = w.reduce((s, x) => s + x[2], 0);
  return t => w.reduce((s, [f, p, m]) => s + m * Math.sin(2 * Math.PI * f * t + p), 0) / tot;
}

/**
 * @typedef {{ x: Float64Array, y: Float64Array, nx: Float64Array, ny: Float64Array }} Spine
 *   Colonne rendue (px) : N + 1 articulations du museau à la queue, et normale vers la droite de Koï en chacune.
 * @typedef {object} Swim
 * @property {number} k px par unité de dessin
 * @property {number} t temps écoulé (s)
 * @property {number} x museau (px)
 * @property {number} y
 * @property {number} a cap (rad)
 * @property {number} v vitesse (px/s)
 * @property {number} w vitesse de virage (rad/s)
 * @property {number} phase phase de l'onde de nage (rad)
 * @property {number} beat battement de queue (0-1)
 * @property {number} spread ouverture des nageoires pectorales (0 plaquées, 1 ouvertes)
 * @property {number} deep hauteur dans l'eau (0 près du fond, 1 près de la surface)
 * @property {number} ombre force de l'ombre au fond (1, sauf quand Koï quitte la plaque : src/ui/tour.js)
 * @property {string} mode allure : cruise, lazy, burst, glide ou hover
 * @property {Float64Array} chain colonne de base (px), articulations [x0, y0, x1, y1, …] ; milieu en chain[N]
 */

/** Taille de Koï dans le bassin (px par unité de dessin). */
const K = 0.88;

/** Nouvelle Koï, quelque part vers le milieu d'une fenêtre W × H. @returns {Swim} */
function createSwim({ W, H, seed = 1, k = K }) {
  const r = rng(seed);
  const st = {
    k,
    r,
    W,
    H,
    t: 0,
    x: W * (0.35 + 0.3 * r()),
    y: H * (0.4 + 0.3 * r()),
    a: r() * 2 * Math.PI,
    v: 0.3 * B * k,
    w: 0,
    phase: 0,
    beat: 0.4,
    spread: 0.5,
    deep: 0.5,
    ombre: 1,
    turn: 0,
    mode: 'cruise',
    left: 4,
    wander: noise(r, 0.018, 0.07),
    aimx: noise(r, 0.006, 0.02),
    aimy: noise(r, 0.006, 0.02),
    depth: noise(r, 0.01, 0.03),
    chain: new Float64Array(2 * (N + 1)),
    th: new Float64Array(N),
    rth: new Float64Array(N),
    sp: {
      x: new Float64Array(N + 1),
      y: new Float64Array(N + 1),
      nx: new Float64Array(N + 1),
      ny: new Float64Array(N + 1),
    },
  };
  lay(st);
  return st;
}

/** Colonne de base droite derrière le museau. */
function lay(st) {
  const seg = SEG * st.k;
  for (let i = 0; i <= N; i++) {
    st.chain[2 * i] = st.x - Math.cos(st.a) * seg * i;
    st.chain[2 * i + 1] = st.y - Math.sin(st.a) * seg * i;
    if (i < N) st.th[i] = st.a;
  }
}

function pick(st, list) {
  let x = st.r();
  for (const [m, p] of list) if ((x -= p) <= 0) return m;
  return list[list.length - 1][0];
}

/** Avance la nage de dt secondes dans une fenêtre W × H. @param {Swim} st */
function stepSwim(st, dt, W, H) {
  if (!(W > 0 && H > 0)) return;
  if (st.W !== W || st.H !== H) {
    // fenêtre redimensionnée (rotation, fenêtre réduite) : Koï garde sa place relative
    if (st.W > 0 && st.H > 0) {
      const dx = (st.x * W) / st.W - st.x,
        dy = (st.y * H) / st.H - st.y;
      for (let i = 0; i <= N; i++) ((st.chain[2 * i] += dx), (st.chain[2 * i + 1] += dy));
      st.x += dx;
      st.y += dy;
    }
    st.W = W;
    st.H = H;
  }
  // Koï sort du tour d'ouverture (src/ui/tour.js), parfois en plein élan : elle finit de grandir et freine.
  if (st.k < K) st.k = Math.min(K, st.k + dt);
  if (st.ombre < 1) st.ombre = Math.min(1, st.ombre + 2 * dt);
  const BL = B * st.k;
  if (st.v > 0.75 * BL) st.v = Math.max(0.75 * BL, st.v * Math.exp(-dt / 0.08));
  st.t += dt;
  if ((st.left -= dt) <= 0) {
    st.mode = pick(st, NEXT[st.mode]);
    const d = MODES[st.mode].d;
    st.left = d[0] + (d[1] - d[0]) * st.r();
  }
  const M = MODES[st.mode];

  // Bords : Koï regarde devant elle. Plus le point regardé (ou le museau) sort de la zone de nage, plus c'est pressant.
  const look = Math.max(st.v * 2.6, 0.55 * BL);
  const qx = st.x + Math.cos(st.a) * look,
    qy = st.y + Math.sin(st.a) * look;
  const mx = Math.max(0.12 * W, 0.45 * BL),
    my = Math.max(0.1 * H, 0.45 * BL),
    soft = 0.4 * BL;
  const out = (lo, hi, v) => clamp((lo - v) / soft, 0, 2) - clamp((v - hi) / soft, 0, 2);
  const ix = out(mx, W - mx, qx) + out(mx * 0.6, W - mx * 0.6, st.x),
    iy = out(my, H - my, qy) + out(my * 0.6, H - my * 0.6, st.y);
  const urg = clamp(Math.hypot(ix, iy), 0, 1);

  // Vitesse et battement suivent l'allure ; Koï ralentit un peu pour virer serré.
  const vT = M.v * BL * (1 - 0.5 * urg);
  st.v += (vT - st.v) * (1 - Math.exp(-dt / (vT > st.v ? 1.4 : st.mode === 'glide' ? 4.2 : 2.4)));
  st.beat += (M.b - st.beat) * (1 - Math.exp(-dt / (M.b > st.beat ? 0.45 : 1.1)));
  st.phase += 2 * Math.PI * (0.5 + 1.25 * st.beat) * dt;

  // Cap : flânerie lente ; près d'un bord, demi-tour vers le milieu du bassin. Le sens du virage est choisi une fois,
  // du côté où le cercle de virage tient le mieux dans la fenêtre, puis gardé jusqu'à la fin de la manœuvre :
  // sinon Koï hésite entre gauche et droite et file droit vers le bord.
  const tx = W / 2 + (W / 2 - mx) * 0.25 * st.aimx(st.t),
    ty = H / 2 + (H / 2 - my) * 0.25 * st.aimy(st.t);
  let diff = wrap(Math.atan2(ty - st.y, tx - st.x) - st.a);
  const wMax = 0.16 + st.v / (0.5 * BL);
  if (urg > 0) {
    if (!st.turn) {
      const R = st.v / wMax + 0.15 * BL;
      const room = sg => {
        const cx = st.x - Math.sin(st.a) * R * sg,
          cy = st.y + Math.cos(st.a) * R * sg;
        return Math.min(cx - R, W - cx - R, cy - R, H - cy - R);
      };
      const rp = room(1),
        rm = room(-1);
      st.turn = Math.abs(rp - rm) > 0.12 * BL ? (rp > rm ? 1 : -1) : Math.sign(diff) || 1;
    }
    if (Math.sign(diff) !== st.turn && Math.abs(diff) > 0.6) diff = st.turn * (2 * Math.PI - Math.abs(diff));
  } else st.turn = 0;
  const calm = st.mode === 'hover' ? 0.5 : st.mode === 'glide' ? 0.6 : 1;
  const wD = 0.26 * calm * st.wander(st.t) * (1 - urg) + clamp(diff * 1.8, -1, 1) * wMax * Math.min(1, urg * 1.5);
  st.w += clamp(clamp(wD, -wMax, wMax) - st.w, -1.1 * dt, 1.1 * dt);
  st.a = wrap(st.a + st.w * dt);
  st.x += Math.cos(st.a) * st.v * dt;
  st.y += Math.sin(st.a) * st.v * dt;

  // Nageoires pectorales ouvertes quand Koï ralentit, plaquées quand elle file. Hauteur dans l'eau : lente dérive.
  st.spread += (clamp(1.15 - st.v / (0.42 * BL), 0.05, 1) - st.spread) * (1 - Math.exp(-dt / 0.8));
  st.deep = 0.5 + 0.5 * st.depth(st.t);

  suivre(st);
}

/** Colonne de base : le museau est en (x, y), cap a ; chaque articulation suit la précédente, dans la limite de la
 *  raideur. @param {Swim} st */
function suivre(st) {
  const seg = SEG * st.k;
  const c = st.chain;
  c[0] = st.x;
  c[1] = st.y;
  let prev = st.a;
  for (let i = 1; i <= N; i++) {
    const ang =
      prev +
      clamp(wrap(Math.atan2(c[2 * i - 1] - c[2 * i + 1], c[2 * i - 2] - c[2 * i]) - prev), -STIFF[i - 1], STIFF[i - 1]);
    c[2 * i] = c[2 * i - 2] - Math.cos(ang) * seg;
    c[2 * i + 1] = c[2 * i - 1] - Math.sin(ang) * seg;
    st.th[i - 1] = ang;
    prev = ang;
  }
}

/** Colonne rendue : la colonne de base plus l'onde de nage et la courbure de virage. Angles intégrés depuis le
 *  museau : la longueur du corps ne change jamais. @param {Swim} st @returns {Spine} */
function spineOf(st) {
  const seg = SEG * st.k,
    sp = st.sp,
    th = st.rth;
  const amp = (0.1 + 0.9 * st.beat) * AMAX;
  sp.x[0] = st.x;
  sp.y[0] = st.y;
  for (let i = 0; i < N; i++) {
    const s = (i + 0.5) * SEG,
      q = s / B;
    const A = amp * (0.07 - 0.22 * q + 1.15 * q * q),
      dA = (amp * (-0.22 + 2.3 * q)) / B;
    const ph = KW * s - st.phase;
    th[i] = st.th[i] + Math.atan(dA * Math.sin(ph) + A * KW * Math.cos(ph)) - st.w * 0.15 * q;
    sp.x[i + 1] = sp.x[i] - Math.cos(th[i]) * seg;
    sp.y[i + 1] = sp.y[i] - Math.sin(th[i]) * seg;
  }
  for (let i = 0; i <= N; i++) {
    const a =
      i === 0
        ? th[0]
        : i === N
          ? th[N - 1]
          : Math.atan2(Math.sin(th[i - 1]) + Math.sin(th[i]), Math.cos(th[i - 1]) + Math.cos(th[i]));
    sp.nx[i] = -Math.sin(a);
    sp.ny[i] = Math.cos(a);
  }
  return sp;
}

/** Pose immobile (« Réduire les animations ») : Koï au repos dans le bas de la fenêtre, tête vers le haut à gauche,
 *  corps à peine courbé, nageoires ouvertes. @returns {Swim} */
function restSwim(W, H, k = K) {
  const st = createSwim({ W, H, seed: 1, k });
  st.x = 0.6 * W;
  st.y = 0.68 * H;
  st.a = -2.35;
  st.beat = 0;
  st.w = 0.2;
  st.spread = 0.8;
  lay(st);
  return st;
}

/** Place des points de dessin [u, s] (u : écart à droite, s : distance au museau, en unités) le long de la colonne.
 *  Écrit dans `out` les coordonnées en px, moins (ox, oy). @param {Spine} sp @returns {Float64Array} out */
function bend(sp, k, pts, out, ox, oy) {
  for (let j = 0; j < pts.length; j++) {
    const u = pts[j][0],
      f = pts[j][1] / SEG;
    const i = f < 0 ? 0 : f > N - 1 ? N - 1 : Math.floor(f);
    const t = f - i,
      tc = t < 0 ? 0 : t > 1 ? 1 : t;
    const nx = sp.nx[i] + (sp.nx[i + 1] - sp.nx[i]) * tc,
      ny = sp.ny[i] + (sp.ny[i + 1] - sp.ny[i]) * tc,
      l = Math.hypot(nx, ny) || 1;
    out[2 * j] = sp.x[i] + (sp.x[i + 1] - sp.x[i]) * t + (nx / l) * u * k - ox;
    out[2 * j + 1] = sp.y[i] + (sp.y[i + 1] - sp.y[i]) * t + (ny / l) * u * k - oy;
  }
  return out;
}

export { B, K, KW, N, SEG, bend, createSwim, lay, restSwim, spineOf, stepSwim, suivre };
