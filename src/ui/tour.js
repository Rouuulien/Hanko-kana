/* ---------- Le tour d'ouverture : Koï quitte la plaque du logo et longe les bords de l'écran ----------
   Calcul pur, sans DOM (l'écran : src/ui/ouverture.js ; la boucle d'images : src/ui/pond.js). Le museau suit un trajet
   tracé d'avance, le corps le suit comme dans la nage libre (src/ui/swim.js), et la même Koï reprend sa flânerie à la
   fin. Conception : docs/superpowers/specs/2026-12-25-ouverture-design.md. */
import { B, K, N, createSwim, lay, suivre } from './swim.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Durée du tour (s), après une courte pause sur la plaque. */
const DUREE = 3.3;
const PAUSE = 0.25;
/**
 * Temps (ms) entre le départ de Koï et l'arrivée de l'Accueil. `charge` : ce que l'appli a déjà mis à s'ouvrir ; au-delà
 * d'une seconde et demie (réseau lent), l'attente est déduite, et Koï finit son tour sous l'Accueil.
 * @param {number} charge
 */
const attente = charge => clamp(2150 - (charge - 1500), 900, 2150);
/** Koï dans le logo (docs/logo/source/kit.py, plaque de 256) : cap, distance du museau au milieu, longueur. */
const CAP = (-58 * Math.PI) / 180;
const MUSEAU = 86 / 256;
const LONGUEUR = 183 / 256;
/** Longueur du dessin de Koï, du museau au bout de la queue, en unités. */
const DESSIN = 192;
/** Cadre du tour sur un grand écran (px) : plus large, Koï filerait trop vite. */
const LARGE = 560;
const HAUT = 860;

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Passage doux de 0 à 1. */
const doux = x => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const vers = (v, cible, dt, tau) => v + (cible - v) * (1 - Math.exp(-dt / tau));

/** Trajet du museau : Koï monte de la plaque, tourne vers la gauche, son élan naturel, et longe les quatre bords.
 *  Points serrés et distance parcourue en chacun. */
function trajet(W, H, x, y, d) {
  const pts = [];
  const ligne = (a, b) => {
    for (let i = 1; i <= 60; i++) pts.push([0, 1].map(j => a[j] + ((b[j] - a[j]) * i) / 60));
  };
  /** Virage vers la gauche de Koï autour de (cx, cy), de l'angle a0 à l'angle a1. */
  const virage = (cx, cy, r, a0, a1) => {
    for (let i = 1; i <= 90; i++) {
      const a = a0 + ((a1 - a0) * i) / 90;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  const w = Math.min(W, LARGE),
    h = Math.min(H, HAUT);
  const g = (W - w) / 2 + 56, // bords du trajet : gauche, droite, haut (sous l'en-tête), bas (au-dessus des onglets)
    dr = (W + w) / 2 - 56,
    ht = (H - h) / 2 + 82,
    b = (H + h) / 2 - 96;
  const pi = Math.PI,
    x0 = x + d * Math.cos(CAP),
    y0 = y + d * Math.sin(CAP);
  // départ : tout droit, puis un seul virage régulier jusqu'au bord du haut, le plus large possible
  // (et qui laisse la place de tourner dans le coin suivant, sur un petit écran)
  const R = Math.min(130, (y0 - ht) / (1 + Math.cos(CAP)), (x0 + 0.62 * (y0 - ht) - g) / 2.8),
    droit = (y0 - ht - R * (1 + Math.cos(CAP))) / -Math.sin(CAP);
  const x1 = x0 + droit * Math.cos(CAP),
    y1 = y0 + droit * Math.sin(CAP),
    cx = x1 + R * Math.sin(CAP);
  const r = Math.min(112, (dr - g) / 2 - 10, (b - ht) / 2 - 6, cx - g);
  pts.push([x0, y0]);
  if (droit > 1) ligne([x0, y0], [x1, y1]);
  virage(cx, y1 - R * Math.cos(CAP), R, CAP + pi / 2, -pi / 2);
  ligne([cx, ht], [g + r, ht]);
  virage(g + r, ht + r, r, -pi / 2, -pi);
  ligne([g, ht + r], [g, b - r]);
  virage(g + r, b - r, r, pi, pi / 2);
  ligne([g + r, b], [dr - r, b]);
  virage(dr - r, b - r, r, pi / 2, 0);
  const y2 = Math.min(ht + 0.1 * h + r, b - r); // le tour se referme un peu sous le bord du haut
  ligne([dr, b - r], [dr, y2]);
  virage(dr - r, y2, r, 0, -pi / 2);
  ligne([dr - r, y2 - r], [dr - r - 0.12 * w, y2 - r]);
  const s = [0];
  for (let i = 1; i < pts.length; i++)
    s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, s, L: s[s.length - 1] };
}
/** Point du trajet à la distance `l` du départ. */
function point({ pts, s, L }, l) {
  const v = clamp(l, 0, L);
  let i = 0,
    j = s.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (s[m] <= v) i = m;
    else j = m;
  }
  const t = (v - s[i]) / (s[j] - s[i] || 1);
  return [pts[i][0] + (pts[j][0] - pts[i][0]) * t, pts[i][1] + (pts[j][1] - pts[i][1]) * t];
}

// Allure du tour : Koï s'ébroue, file, puis glisse. Vitesse relative, et distance parcourue (0 à 1) tabulée.
const allure = u => doux(u / 0.26) * (0.1 + 0.9 * (1 - doux((u - 0.55) / 0.45)));
const PAS = 400;
const CUMUL = [0];
for (let i = 1; i <= PAS; i++) CUMUL.push(CUMUL[i - 1] + allure((i - 0.5) / PAS) / PAS);
const avance = u => {
  const x = clamp(u, 0, 1) * PAS,
    i = Math.min(PAS - 1, Math.floor(x));
  return (CUMUL[i] + (CUMUL[i + 1] - CUMUL[i]) * (x - i)) / CUMUL[PAS];
};

/**
 * @typedef {object} Tour
 * @property {import('./swim.js').Swim} st Koï, à dessiner à chaque image
 * @property {number} t temps écoulé (s)
 * @property {boolean} parti Koï a quitté sa place sur la plaque
 * @property {{ x: number, y: number, r: number } | null} rond rond dans l'eau né à cette image
 */

/** Koï posée sur la plaque de côté `cote` centrée en (x, y), prête à partir. @returns {Tour & Record<string, any>} */
function createTour({ W, H, x, y, cote, seed = 1 }) {
  const petit = (LONGUEUR * cote) / DESSIN,
    d = MUSEAU * cote;
  const st = createSwim({ W, H, seed, k: petit });
  st.x = x + d * Math.cos(CAP);
  st.y = y + d * Math.sin(CAP);
  st.a = CAP;
  st.v = 0;
  st.beat = 0.1;
  st.spread = 0.6;
  st.ombre = 0;
  lay(st);
  return { st, petit, trajet: trajet(W, H, x, y, d), t: 0, parti: false, rond: null, prochain: 60, n: 0 };
}

/** Avance le tour de dt secondes. Faux quand il est fini. @param {Tour & Record<string, any>} T */
function stepTour(T, dt) {
  const { st, trajet: c } = T;
  T.t += dt;
  T.rond = null;
  const u = (T.t - PAUSE) / DUREE;
  if (u <= 0) return true;
  const l = c.L * avance(u),
    monte = doux(l / 260); // Koï remonte de la plaque vers la surface : elle grandit et son ombre apparaît
  const [x, y] = point(c, l),
    p = point(c, l - 3),
    q = point(c, l + 3);
  const cap = Math.atan2(q[1] - p[1], q[0] - p[0]);
  st.k = T.petit + (K - T.petit) * monte;
  st.ombre = monte;
  st.v = (c.L * allure(clamp(u, 0, 1))) / CUMUL[PAS] / DUREE;
  st.t += dt;
  const bl = B * st.k;
  st.w = vers(st.w, dt ? clamp(wrap(cap - st.a) / dt, -1.5, 1.5) : 0, dt, 0.12);
  st.beat = vers(st.beat, clamp(0.25 + st.v / (3.4 * bl), 0, 1), dt, 0.15);
  st.phase += 2 * Math.PI * Math.min(4.2, 0.7 + st.v / (1.25 * bl)) * dt;
  st.spread = vers(st.spread, clamp(1.1 - st.v / (2.2 * bl), 0.05, 1), dt, 0.25);
  // hauteur dans l'eau : haute pendant le tour, puis celle de la nage libre
  const libre = 0.5 + 0.5 * st.depth(st.t),
    fin = doux((u - 0.6) / 0.4);
  st.deep = (0.5 + 0.45 * monte) * (1 - fin) + libre * fin;
  st.x = x;
  st.y = y;
  st.a = cap;
  suivre(st);
  T.parti = l > 20;
  if (l > T.prochain && u < 0.86) {
    // un rond naît sous la queue, un petit puis un grand
    T.rond = { x: st.chain[2 * (N - 10)], y: st.chain[2 * (N - 10) + 1], r: T.n % 2 ? 72 : 46 };
    T.n++;
    T.prochain += c.L / 9;
  }
  return u < 1;
}

/** Rend Koï à la nage libre, à la fin du tour ou en plein milieu (stepSwim la fait grandir et freiner sans à-coup).
 *  @param {import('./swim.js').Swim} st */
function relacher(st, W, H) {
  Object.assign(st, { W, H, mode: 'cruise', left: 6, turn: 0 });
  st.w = clamp(st.w, -0.6, 0.6);
}

export { DUREE, PAUSE, attente, createTour, relacher, stepTour };
