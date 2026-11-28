/* ---------- Le bassin : Koï, vue du dessus, nage derrière les onglets ----------
   Posé une seule fois hors de #app (que render() remplace à chaque affichage) : la nage ne repart jamais de zéro.
   La nage est simulée (src/ui/swim.js), le dessin déformé à chaque image (src/ui/koi.js). La boucle s'arrête quand
   le bassin est masqué et reprend là où Koï en était. « Réduire les animations » : Koï posée, immobile. */
import { KOI_BOX, koiPaths, koiShadow, koiTop } from './koi.js';
import { N, createSwim, restSwim, spineOf, stepSwim } from './swim.js';

let pond = null,
  box = null, // boîte qui suit Koï
  shade = null, // calque de l'ombre au fond
  clip = null, // découpe des taches et des écailles : le contour du corps
  discs = [], // disques de l'ombre
  swim = null,
  on = true,
  timer = 0,
  last = 0,
  fadeEnd = 0; // la nage continue pendant le fondu de sortie
/** Chemins SVG de Koï, par clé de koiPaths(). */
const paths = {};
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** Dessine Koï dans l'état de nage `st`. */
function draw(st) {
  const ox = Math.round(st.chain[N]) - KOI_BOX / 2,
    oy = Math.round(st.chain[N + 1]) - KOI_BOX / 2;
  const sp = spineOf(st),
    P = koiPaths(st, sp, ox, oy);
  for (const key in P) paths[key].setAttribute('d', P[key]);
  clip.setAttribute('d', P.body);
  koiShadow(st, sp, ox, oy).forEach(([x, y, r], i) => {
    discs[i].setAttribute('cx', x);
    discs[i].setAttribute('cy', y);
    discs[i].setAttribute('r', r);
  });
  box.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
  // profondeur : plus Koï remonte, plus son ombre au fond s'écarte et pâlit
  shade.style.transform = `translate(${(5 + 9 * st.deep).toFixed(1)}px, ${(9 + 11 * st.deep).toFixed(1)}px)`;
  shade.style.opacity = (1 - 0.35 * st.deep).toFixed(2);
}
function tick(now) {
  timer = 0;
  if (still.matches) {
    last = 0;
    return draw((swim = restSwim(innerWidth, innerHeight))); // immobile ; la nage reprendra de cette pose
  }
  const gap = now - last;
  // Écran à 90-144 Hz : une image sur deux suffit à un décor qui avance de moins d'un pixel par image (batterie).
  if (last && gap >= 0 && gap < 12) {
    timer = requestAnimationFrame(tick);
    return;
  }
  const dt = last && gap > 0 ? Math.min(gap / 1000, 0.05) : 0; // retour d'arrière-plan : pas de bond
  last = now;
  stepSwim(swim, dt, innerWidth, innerHeight);
  draw(swim);
  // Bassin masqué (leçon, jeu, réglages) : on attend sans redessiner ; requestAnimationFrame s'arrête seul en arrière-plan.
  if (on || now < fadeEnd) timer = requestAnimationFrame(tick);
  else last = 0;
}
function mount() {
  pond = document.createElement('div');
  pond.className = 'pond';
  pond.setAttribute('aria-hidden', 'true');
  pond.innerHTML = `<div class="pond-k">${koiTop()}</div>`;
  box = /** @type {HTMLElement} */ (pond.firstElementChild);
  shade = /** @type {HTMLElement} */ (box.querySelector('.kt-shadow'));
  clip = box.querySelector('.kt-clip');
  discs = [...box.querySelectorAll('.kt-sh')];
  swim = createSwim({ W: innerWidth, H: innerHeight, seed: (Math.random() * 2 ** 31) | 0 });
  for (let t = 0; t < 1; t += 1 / 60) stepSwim(swim, 1 / 60, innerWidth, innerHeight); // corps déjà en mouvement
  for (const key in koiPaths(swim, spineOf(swim), 0, 0)) paths[key] = box.querySelector('.kt-' + key);
  document.body.prepend(pond);
  still.addEventListener('change', () => {
    cancelAnimationFrame(timer);
    last = 0;
    tick(performance.now());
  });
  addEventListener('resize', () => still.matches && tick(performance.now()));
}
/** Affiche ou masque le bassin (fondu CSS), en le créant au premier appel. */
function showPond(show) {
  if (!pond) mount();
  if (show === on && timer) return;
  on = show;
  if (!show) fadeEnd = performance.now() + 700;
  document.body.classList.toggle('pond-off', !show);
  if (show && !timer) tick(performance.now());
}

export { showPond };
