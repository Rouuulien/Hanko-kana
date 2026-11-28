/* ---------- Koï vue du dessus : le dessin du bassin (src/ui/pond.js) et le sceau Koï ----------
   Le dessin de référence est posé tête en haut, dans un repère [u, s] : u = écart latéral (droite +), s = distance au
   museau, en unités de dessin (corps de B = 150). À chaque image, koiPaths() le déforme le long de la colonne de nage
   (src/ui/swim.js) et renvoie les chemins SVG. Aplats, trait vectoriel propre, pas de dégradé ; couleurs : variables
   --pond-* de styles.css. La Koï de profil, mascotte qui parlait dans des bulles, a été retirée le 26/11/2026. */
import { KW, bend } from './swim.js';

/** Côté (px) de la boîte qui suit Koï dans le bassin. */
const KOI_BOX = 300;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Interpolation de Hermite (tangentes de Catmull-Rom) dans une table [[s, v], …]. */
function table(t) {
  const n = t.length - 1;
  return s => {
    if (s <= t[0][0]) return t[0][1];
    if (s >= t[n][0]) return t[n][1];
    let i = 0;
    while (t[i + 1][0] < s) i++;
    const [p0, p1, p2, p3] = [t[Math.max(i - 1, 0)], t[i], t[i + 1], t[Math.min(i + 2, n)]];
    const h = p2[0] - p1[0],
      x = (s - p1[0]) / h;
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0])) * h,
      m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0])) * h;
    return (
      (2 * x ** 3 - 3 * x ** 2 + 1) * p1[1] +
      (x ** 3 - 2 * x ** 2 + x) * m1 +
      (-2 * x ** 3 + 3 * x ** 2) * p2[1] +
      (x ** 3 - x ** 2) * m2
    );
  };
}
/** Symétrie gauche/droite ; l'ordre est inversé pour garder le sens de parcours (l'ombre réunit les formes). */
const mirror = pts => pts.map(([u, s]) => [-u, s]).reverse();
const flip = pts => pts.map(([u, s]) => [-u, s]);
/** Rotation de points autour d'un pivot (angle + : vers l'arrière pour la droite de Koï). */
const rot = (pts, [cu, cs], a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return pts.map(([u, v]) => [cu + (u - cu) * c - (v - cs) * s, cs + (u - cu) * s + (v - cs) * c]);
};
const ellipse = (cu, cs, ru, rs, n = 10) =>
  Array.from({ length: n }, (_, i) => [
    cu + ru * Math.cos((i / n) * 2 * Math.PI),
    cs + rs * Math.sin((i / n) * 2 * Math.PI),
  ]);

// ---------- Le dessin de référence

// Demi-largeur du corps : museau arrondi, épaules pleines, pédoncule fin ; l'œil bombe un peu la silhouette.
const W0 = table([
  [0, 0],
  [0.6, 4.5],
  [1.8, 7.6],
  [4, 10.4],
  [7.5, 12.8],
  [12, 14.8],
  [18, 16.3],
  [26, 17.8],
  [36, 19.6],
  [48, 20.8],
  [60, 20.9],
  [72, 19.8],
  [86, 17.6],
  [100, 14.4],
  [113, 11],
  [124, 8.4],
  [133, 7],
  [141, 6.2],
  [147, 5.6],
  [152, 4.6],
  [155.5, 2.8],
  [157.5, 0],
]);
const width = s => W0(s) + 0.7 * Math.exp(-(((s - 18.6) / 2.6) ** 2));
const BODY_S = [0.6, 1.8, 4, 7.5, 12, 18.6, 26, 36, 48, 60, 72, 86, 100, 113, 124, 133, 141, 147, 152, 155.5];
/** Contour du corps, sens horaire à l'écran (tête en haut). */
const BODY = [[0, 0], ...BODY_S.map(s => [width(s), s]), [0, 157.5], ...[...BODY_S].reverse().map(s => [-width(s), s])];

// Taches kohaku : tête, grande tache d'épaule qui enveloppe le flanc gauche, tache arrière décalée à droite.
// Les points hors du corps sont coupés par son contour : la tache semble faire le tour du flanc.
const PATCHES = [
  [
    [-2.4, 10.6],
    [2.2, 9.8],
    [6.2, 11.2],
    [9, 14.6],
    [10.8, 19],
    [11.4, 24],
    [10.6, 28.8],
    [8.2, 33.4],
    [4.6, 36.8],
    [0.8, 37.4],
    [-2.6, 34.6],
    [-6.4, 33.6],
    [-9.6, 30.2],
    [-11.2, 25.2],
    [-11, 19.8],
    [-9.2, 15.4],
    [-6, 12],
  ],
  [
    [-30, 47],
    [-14, 44.8],
    [-5, 43.2],
    [3.6, 44],
    [10.8, 46.8],
    [16.4, 51.2],
    [30, 55],
    [30, 68],
    [17.4, 72.4],
    [12.6, 76.6],
    [10.8, 82.6],
    [12.6, 88.4],
    [9.4, 94.6],
    [3.6, 97.8],
    [-2.2, 96.4],
    [-7.2, 99.8],
    [-13, 99.4],
    [-30, 96],
  ],
  [
    [-6.4, 111.8],
    [-1.6, 108.4],
    [4.6, 108.2],
    [11, 110.4],
    [26, 114],
    [26, 125],
    [9.6, 130.4],
    [4.2, 133.4],
    [-0.8, 132.2],
    [-4.4, 128],
    [-6.6, 122.2],
    [-7.4, 116.4],
  ],
];

// Écailles : on voit le bord arrière de chacune, en quinconce ; une courbe quadratique par écaille
// [début, point de contrôle, fin], légère à redessiner à chaque image.
const SCALES = [];
for (let s = 38, row = 0; s < 138; s += 4.6 * 0.82, row++)
  for (let u = -width(s) + 1.2 + (row % 2) * 2.3; u <= width(s) - 1.2; u += 4.6)
    SCALES.push([u - 2.4, s - 0.4], [u, s + 2.63], [u + 2.4, s - 0.4]);

// Nageoire pectorale droite, à demi ouverte au repos, son pivot et ses rayons (du pivot vers le bord extérieur).
const PEC = [
  [15.6, 40.4],
  [21, 39.2],
  [27.6, 40.8],
  [33.4, 44.6],
  [37.4, 50],
  [38.6, 56.4],
  [36.4, 61.6],
  [31.4, 63.4],
  [25.6, 61.6],
  [20.6, 57.4],
  [17, 52.2],
  [15.2, 47.6],
];
const PEC_PIVOT = [16, 44];
const PEC_RAYS = [0.12, 0.27, 0.42, 0.57, 0.72, 0.87].map(f => {
  const i = 1 + f * 8,
    a = PEC[Math.floor(i)],
    b = PEC[Math.floor(i) + 1],
    t = i - Math.floor(i);
  const [eu, es] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const at = (g, ds = 0) => [PEC_PIVOT[0] + (eu - PEC_PIVOT[0]) * g, PEC_PIVOT[1] + (es - PEC_PIVOT[1]) * g + ds];
  return [at(0.12), at(0.5, -0.6), at(0.93)];
});

// Nageoire pelvienne droite et son pivot.
const PEL = [
  [11.6, 93.4],
  [15.4, 95],
  [18.6, 99.6],
  [19.6, 105.6],
  [17.6, 108.6],
  [14.4, 106.2],
  [12.2, 101.6],
  [11.2, 97.4],
];
const PEL_PIVOT = [12.4, 96];

// Queue : deux lobes souples, fourche peu marquée (point anguleux), attachée sous le pédoncule.
const TAIL_R = [
  [6.6, 134],
  [7.4, 140],
  [10, 148],
  [14.5, 157],
  [19.5, 166],
  [23.5, 175],
  [25.6, 183],
  [25.4, 189.6],
  [22.2, 192.6],
  [16.8, 191.6],
  [11, 188.2],
  [5.4, 184.6],
];
const TAIL = [...TAIL_R, [0, 181.2], ...mirror(TAIL_R)];
const TAIL_CORNER = new Set([TAIL_R.length]);
const TAIL_TIPS = [
  [23, 189],
  [17, 188.6],
  [11, 185.6],
  [5.4, 182],
];
const TAIL_RAYS = [...TAIL_TIPS, ...flip(TAIL_TIPS)].map(([u, s]) =>
  [0.05, 0.35, 0.68, 1].map(f => [u * f ** 1.2, 141 + (s - 141) * f]),
);

// Tête : yeux, opercules, barbillons.
const EYE = ellipse(14.4, 18.6, 2.2, 2.8);
const GILL = [
  [17.4, 27.5],
  [15.6, 31.6],
  [14.4, 36],
  [14.6, 39.6],
];
const BARBEL = [
  [8.4, 4.4],
  [11.4, 3.2],
  [13.8, 4.2],
  [15.2, 6.4],
];
const HEAD = { eyes: [EYE, mirror(EYE)], gills: [GILL, flip(GILL)], barbels: [BARBEL, flip(BARBEL)] };

// Dorsale vue de dessus : une fine lame sur l'arête du dos, qui flotte en retard sur l'onde de nage.
const DORSAL_S = [52, 58, 66, 74, 82, 90, 98, 106, 112];
const DORSAL_W = table([
  [52, 0],
  [58, 0.8],
  [70, 1.3],
  [86, 1.2],
  [100, 0.8],
  [112, 0],
]);

// Ombre au fond du bassin : des disques au dégradé radial le long de la colonne (station s, rayon en unités). Pas de
// flou CSS : sur iPhone, un flou sur un SVG redessiné à chaque image sort en basse résolution, coupé net à son cadre.
const SHADE = [
  [10, 21],
  [28, 25],
  [46, 27.5],
  [64, 27.5],
  [82, 25],
  [100, 21.5],
  [118, 17],
  [136, 14],
  [154, 13],
  [172, 20],
  [188, 18],
];
// Opacité du dégradé, du centre au bord du disque : là où les disques se chevauchent, la somme ne dépasse pas 1.
const SHADE_STOPS = [
  [0, 0.42],
  [0.5, 0.3],
  [1, 0],
];

// ---------- Chemins SVG

const f = v => Math.round(v * 10) / 10;
/** Courbe fermée lisse (Catmull-Rom → Bézier) par n points [x0, y0, x1, y1, …] ; `corners` : points anguleux. */
function closed(p, n, corners) {
  let d = 'M' + f(p[0]) + ' ' + f(p[1]);
  for (let i = 0; i < n; i++) {
    const a = ((i + n - 1) % n) * 2,
      b = i * 2,
      c = ((i + 1) % n) * 2,
      e = ((i + 2) % n) * 2;
    const sharp1 = corners && corners.has(i),
      sharp2 = corners && corners.has((i + 1) % n);
    const c1x = sharp1 ? p[b] : p[b] + (p[c] - p[a]) / 6,
      c1y = sharp1 ? p[b + 1] : p[b + 1] + (p[c + 1] - p[a + 1]) / 6,
      c2x = sharp2 ? p[c] : p[c] - (p[e] - p[b]) / 6,
      c2y = sharp2 ? p[c + 1] : p[c + 1] - (p[e + 1] - p[b + 1]) / 6;
    d += 'C' + f(c1x) + ' ' + f(c1y) + ' ' + f(c2x) + ' ' + f(c2y) + ' ' + f(p[c]) + ' ' + f(p[c + 1]);
  }
  return d + 'Z';
}
/** Courbe ouverte lisse par n points. */
function open(p, n) {
  let d = 'M' + f(p[0]) + ' ' + f(p[1]);
  for (let i = 0; i < n - 1; i++) {
    const a = Math.max(i - 1, 0) * 2,
      b = i * 2,
      c = (i + 1) * 2,
      e = Math.min(i + 2, n - 1) * 2;
    d +=
      'C' +
      f(p[b] + (p[c] - p[a]) / 6) +
      ' ' +
      f(p[b + 1] + (p[c + 1] - p[a + 1]) / 6) +
      ' ' +
      f(p[c] - (p[e] - p[b]) / 6) +
      ' ' +
      f(p[c + 1] - (p[e + 1] - p[b + 1]) / 6) +
      ' ' +
      f(p[c]) +
      ' ' +
      f(p[c + 1]);
  }
  return d;
}
/** Arcs quadratiques indépendants, points par trois [début, contrôle, fin]. */
function quads(p, n) {
  let d = '';
  for (let i = 0; i < n * 2; i += 6)
    d +=
      'M' + f(p[i]) + ' ' + f(p[i + 1]) + 'Q' + f(p[i + 2]) + ' ' + f(p[i + 3]) + ' ' + f(p[i + 4]) + ' ' + f(p[i + 5]);
  return d;
}

const buf = new Float64Array(2 * SCALES.length);

/**
 * Chemins SVG de Koï, déformée le long de la colonne de nage, en px relatifs à la boîte (origine ox, oy).
 * Chaque clé est le suffixe de la classe du chemin dans koiTop() : `kt-<clé>`. L'ombre : koiShadow().
 * @param {{ k: number, t: number, w: number, phase: number, beat: number, spread: number }} st état de la nage
 * @param {import('./swim.js').Spine} sp colonne rendue (spineOf)
 */
function koiPaths(st, sp, ox, oy) {
  const k = st.k;
  const C = (pts, corners) => closed(bend(sp, k, pts, buf, ox, oy), pts.length, corners);
  const O = pts => open(bend(sp, k, pts, buf, ox, oy), pts.length);
  // Pectorales et pelviennes : plaquées vers l'arrière quand Koï file, ouvertes et qui godillent quand elle ralentit,
  // la nageoire intérieure plus ouverte dans un virage.
  const scull = 0.14 * Math.sin(st.t * 2 * Math.PI * 0.85) * st.spread;
  const turn = clamp(st.w * 0.7, -0.35, 0.35);
  const fold = (0.45 - st.spread) * 0.95;
  const aR = fold + scull - turn,
    aL = fold - scull * 0.8 + turn;
  const pec = C(rot(PEC, PEC_PIVOT, aR)) + C(mirror(rot(PEC, PEC_PIVOT, aL)));
  const pel = C(rot(PEL, PEL_PIVOT, aR * 0.5 - 0.05)) + C(mirror(rot(PEL, PEL_PIVOT, aL * 0.5 - 0.05)));
  const rays = [
    ...PEC_RAYS.map(r => rot(r, PEC_PIVOT, aR)),
    ...PEC_RAYS.map(r => flip(rot(r, PEC_PIVOT, aL))),
    ...TAIL_RAYS,
  ];
  const flop = s => 1.1 * Math.sin(st.phase - KW * s - 1.2) * (0.3 + st.beat);
  const dorsal = [
    ...DORSAL_S.map(s => [DORSAL_W(s) + flop(s), s]),
    ...[...DORSAL_S].reverse().map(s => [-DORSAL_W(s) + flop(s), s]),
  ];
  return {
    body: C(BODY),
    tail: C(TAIL, TAIL_CORNER),
    pec,
    pel,
    ray: rays.map(O).join(''),
    patch: PATCHES.map(p => C(p)).join(''),
    scale: quads(bend(sp, k, SCALES, buf, ox, oy), SCALES.length),
    gill: HEAD.gills.map(O).join(''),
    dorsal: C(dorsal),
    eye: HEAD.eyes.map(e => C(e)).join(''),
    barbel: HEAD.barbels.map(O).join(''),
  };
}

/** Disques de l'ombre [cx, cy, r] en px relatifs à la boîte, le long de la colonne de nage.
 *  @param {{ k: number }} st @param {import('./swim.js').Spine} sp */
function koiShadow(st, sp, ox, oy) {
  const c = bend(
    sp,
    st.k,
    SHADE.map(([s]) => [0, s]),
    buf,
    ox,
    oy,
  );
  return SHADE.map(([, r], i) => [f(c[2 * i]), f(c[2 * i + 1]), f(r * st.k)]);
}

/** Koï du bassin : l'ombre au fond, puis la carpe. Formes vides, placées à chaque image par koiShadow() et koiPaths(). */
function koiTop() {
  const svg = (cls, inner) =>
    `<svg class="${cls}" viewBox="0 0 ${KOI_BOX} ${KOI_BOX}" width="${KOI_BOX}" height="${KOI_BOX}" aria-hidden="true">${inner}</svg>`;
  return (
    svg(
      'kt-shadow',
      '<defs><radialGradient id="kt-shade" class="kt-shade">' +
        SHADE_STOPS.map(([o, a]) => `<stop offset="${o}" stop-opacity="${a}"/>`).join('') +
        '</radialGradient></defs>' +
        '<circle class="kt-sh" fill="url(#kt-shade)"/>'.repeat(SHADE.length),
    ) +
    svg(
      'koi-top',
      '<defs><clipPath id="kt-clip"><path class="kt-clip"/></clipPath></defs>' +
        '<path class="kt-fin kt-tail"/><path class="kt-fin kt-pel"/><path class="kt-fin kt-pec"/><path class="kt-ray"/>' +
        '<path class="kt-body"/><g clip-path="url(#kt-clip)"><path class="kt-patch"/><path class="kt-scale"/></g>' +
        '<path class="kt-gill"/><path class="kt-fin kt-dorsal"/><path class="kt-eye"/><path class="kt-barbel"/>',
    )
  );
}

// Corps du sceau : la silhouette d'origine de Koï vue du dessus, plus ronde, gravée en réserve.
const SEAL_BODY = 'M60 10 C79 10 87 40 86 70 C85 104 75 134 60 158 C45 134 35 104 34 70 C33 40 41 10 60 10 Z';

/** Sceau Koï : la carpe vue du dessus, gravée en réserve dans un sceau rond. Signature de l'appli (en-tête, fin de leçon).
 *  Couleurs : .seal-c (Vermillon) et .seal-k (couleur du fond) dans styles.css.
 *  @param {number} size côté en px */
function koiSeal(size) {
  return `<svg class="seal" viewBox="0 0 256 256" width="${size}" height="${size}" aria-hidden="true"><circle class="seal-c" cx="128" cy="128" r="120"/><g class="seal-k" transform="translate(128 128) rotate(35) scale(0.92) translate(-60 -104)"><path d="M60 148 C50 164 37 178 32 197 C45 191 54 184 60 175 C66 184 75 191 88 197 C83 178 70 164 60 148 Z"/><path d="M39 60 C21 57 9 74 13 94 C24 85 33 79 42 76 Z"/><path d="M81 60 C99 57 111 74 107 94 C96 85 87 79 78 76 Z"/><path d="${SEAL_BODY}"/></g></svg>`;
}

export { KOI_BOX, koiPaths, koiSeal, koiShadow, koiTop };
