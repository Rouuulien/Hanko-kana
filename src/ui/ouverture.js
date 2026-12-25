/* ---------- L'ouverture : à la première ouverture de la journée, Koï quitte la plaque du logo ----------
   La plaque est dans index.html, affichée avant le code. Koï s'en détache, fait le tour de l'écran (src/ui/tour.js) et
   devient la Koï du bassin ; l'Accueil, déjà affiché dessous, est découvert par une minuterie : il n'attend jamais
   l'animation. Un appui ou une touche le montre tout de suite. src/ouverture.js décide si c'est la première fois du
   jour. Conception : docs/superpowers/specs/2026-12-25-ouverture-design.md. */
import { ui } from './app-state.js';
import { PLAQUE_VIDE } from './logo.js';
import { confier, showPond } from './pond.js';
import { attente, createTour, stepTour } from './tour.js';

const page = document.documentElement;

/** Élément décoratif posé sur la page. @param {string} cls */
function poser(cls) {
  const e = document.createElement('div');
  e.className = cls;
  e.setAttribute('aria-hidden', 'true');
  document.body.append(e);
  return e;
}

/** Joue l'ouverture, ou retire simplement la plaque le reste de la journée. À appeler après le premier affichage. */
function ouvrir() {
  const plaque = document.getElementById('plaque');
  if (!plaque) return;
  if (!page.classList.contains('premiere')) return plaque.remove();
  ui.ouvre = true; // Koï nage pendant l'ouverture, même quand l'écran qui suit la masque (« Par où commencer ? »)
  showPond(true);
  const r = plaque.getBoundingClientRect(),
    ronds = poser('ronds'),
    voile = poser('passer'); // reçoit l'appui : il ne touche pas le bouton caché dessous
  plaque.firstElementChild.insertAdjacentHTML('beforeend', `<g class="plaque-v">${PLAQUE_VIDE}</g>`);

  const T = createTour({
    W: innerWidth,
    H: innerHeight,
    x: r.x + r.width / 2,
    y: r.y + r.height / 2,
    cote: r.width,
    seed: (Math.random() * 2 ** 31) | 0,
  });
  confier(T.st, dt => {
    const suite = stepTour(T, dt);
    if (T.parti) plaque.classList.add('vide'); // les ondes se referment derrière elle
    if (T.rond) {
      const o = document.createElement('i');
      o.style.cssText = `left:${T.rond.x}px;top:${T.rond.y}px;--r:${T.rond.r}px`;
      ronds.append(o);
    }
    return suite;
  });
  requestAnimationFrame(() => plaque.classList.add('part')); // Koï du logo s'efface sous la vraie

  /** Découvre l'écran ; plus vite quand le joueur le demande. @param {Event} [geste] */
  const montrer = geste => {
    if (!ui.ouvre) return;
    ui.ouvre = false;
    clearTimeout(minuterie);
    for (const t of ['click', 'keydown']) removeEventListener(t, montrer, true);
    voile.remove();
    // la plaque va se ranger à la place du petit logo de l'écran
    const l = document.querySelector('.brand svg, .dep-l svg')?.getBoundingClientRect();
    if (l) {
      plaque.style.setProperty('--x', `${l.x + l.width / 2 - r.x - r.width / 2}px`);
      plaque.style.setProperty('--y', `${l.y + l.height / 2 - r.y - r.height / 2}px`);
      plaque.style.setProperty('--e', String(l.width / r.width));
    }
    page.classList.replace('premiere', 'eveil');
    page.classList.toggle('vite', !!geste);
    showPond(ui.view === 'home');
    setTimeout(() => {
      page.classList.remove('eveil', 'vite');
      plaque.remove();
    }, 900);
    setTimeout(() => ronds.remove(), 1700); // les derniers ronds finissent de s'effacer
  };
  const minuterie = setTimeout(() => montrer(), attente(performance.now()));
  for (const t of ['click', 'keydown']) addEventListener(t, montrer, true);
  voile.addEventListener('click', montrer); // Safari sur iPhone n'envoie l'appui qu'à un élément qui l'écoute lui-même
}

export { ouvrir };
