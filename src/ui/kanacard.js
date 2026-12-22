/* ---------- carte d'un kana : appui long sur une case du Tableau ----------
   La carte sort de sa case (même taille, même kana), grandit à échelle égale en prenant sa forme de carte et se
   retourne pendant le vol ; elle se feuillette (« Le kana », « Mémo ») et revient dans sa case à la fermeture.
   Elle vit hors de #app : un réaffichage de l'écran (synchronisation reçue) ne la ferme pas. Sa case reste vide
   grâce à ui.card, que le Tableau lit (src/ui/views.js). Valeurs du mouvement : maquette validée par Julien,
   voir docs/superpowers/specs/2026-12-05-carte-kana-design.md. */
import { MEMO_MAX, setMemo } from '../core/memo.js';
import { TXT } from '../data/carte.js';
import { KS, loadKS } from '../draw/strokes.js';
import { save } from '../sync/cloud.js';
import { ui } from './app-state.js';
import { cardHTML, memoHTML, strokeTools, strokesHTML } from './kanacard-view.js';
import { say } from './voice.js';
import { insecables } from '../util.js';

const HOLD = 450, // appui long (ms)
  PREP = 120, // la carte est construite pendant l'appui, jamais au moment de partir
  SLOP = 10; // déplacement (px) au-delà duquel l'appui est un défilement
const RM = matchMedia('(prefers-reduced-motion: reduce)');
/** Éléments de la carte en cours : { kc, veil, inn, front, recto }, ou null. */
let D = null;
/** Actions des boutons de la carte (`data-ka`), complétées par les pages. @type {Record<string, (b: HTMLElement) => void>} */
const ACTS = {};

/** Ressort amorti (z < 1 : léger dépassement), échantillonné pour `linear()` ; courbe de repli sinon. */
function spring(z, fallback) {
  if (!window.CSS?.supports?.('transition-timing-function', 'linear(0, 1)')) return fallback;
  const w = 5.5 / z,
    wd = w * Math.sqrt(1 - z * z),
    pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    pts.push(
      i === 60 ? 1 : +(1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))).toFixed(4),
    );
  }
  return `linear(${pts.join(',')})`;
}
const E_FLY = spring(0.86, 'cubic-bezier(.2,.9,.3,1)'),
  E_FLIP = spring(0.78, 'cubic-bezier(.5,0,.25,1)'),
  E_BACK = 'cubic-bezier(.45,0,.2,1)';
const FULL = 'inset(0px 0px 0px 0px round 22px)';
/** Retournement avec soulèvement à mi-course. @param {number[]} d angles de départ, milieu, arrivée */
const FLIP = d => [
  { transform: `translateZ(0px) rotateY(${d[0]}deg)` },
  { transform: `translateZ(60px) rotateY(${d[1]}deg)` },
  { transform: `translateZ(0px) rotateY(${d[2]}deg)` },
];

/** Case du Tableau affichée pour ce kana (l'élément change à chaque réaffichage). @param {string} c */
const cellOf = c => /** @type {HTMLElement | null} */ (document.querySelector(`#app .cell[data-t="${c}"]`));

/** Carte posée exactement sur la case : transformation de départ (ou d'arrivée), découpe du recto, échelle du recto.
 *  @param {HTMLElement} cell @param {HTMLElement} kc */
function onCell(cell, kc) {
  const keep = kc.style.transform;
  kc.style.transform = 'none';
  const R = kc.getBoundingClientRect();
  kc.style.transform = keep;
  const r = cell.getBoundingClientRect(),
    s = r.width / R.width,
    k = r.width / cell.offsetWidth,
    rad = parseFloat(getComputedStyle(cell).borderTopLeftRadius) || 12,
    cut = (R.height - r.height / s) / 2;
  return {
    tf: `translate(${r.left + r.width / 2 - (R.left + R.width / 2)}px,${r.top + r.height / 2 - (R.top + R.height / 2)}px) scale(${s})`,
    clip: `inset(${cut}px 0px ${cut}px 0px round ${(rad * k) / s}px)`,
    recto: `scale(${k / s})`,
  };
}

/** Construit la carte, invisible, pendant l'appui. @param {string} c @param {HTMLElement} cell */
function prepare(c, cell) {
  if (ui.card) return;
  const kc = document.createElement('div');
  kc.className = 'kc';
  kc.style.visibility = 'hidden';
  kc.setAttribute('role', 'dialog');
  kc.setAttribute('aria-modal', 'true');
  kc.setAttribute('aria-label', TXT.title(c));
  const w = cell.offsetWidth,
    h = cell.offsetHeight,
    box = (cell.className.match(/\bb(\d)\b/) || [])[1] || '0';
  kc.innerHTML = `<div class="kc-in"><div class="kc-face kc-front" style="background:${getComputedStyle(cell).backgroundColor}"><div class="recto cell b${box}" aria-hidden="true" style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px">${cell.innerHTML}</div></div><div class="kc-face kc-back">${insecables(cardHTML(c))}</div></div>`;
  document.body.append(kc);
  D = {
    kc,
    veil: null,
    inn: kc.querySelector('.kc-in'),
    front: kc.querySelector('.kc-front'),
    recto: kc.querySelector('.recto'),
  };
  ui.card = { c, state: 'ready' };
  wire(kc);
  // tracés pas encore chargés : ils apparaissent dès qu'ils arrivent, si la carte est toujours là
  if (!KS)
    loadKS()
      .then(() => ui.card?.c === c && strokes(false))
      .catch(() => {});
}
/** Jette une carte préparée qui n'est pas sortie (doigt relâché ou parti). */
function discard() {
  if (ui.card?.state !== 'ready') return;
  D.kc.remove();
  D = null;
  ui.card = null;
}

/** Écouteurs de la carte : boutons, pages, barre du haut à glisser vers le bas. @param {HTMLElement} kc */
function wire(kc) {
  kc.addEventListener('click', e => {
    const b = /** @type {HTMLElement | null} */ (e.target.closest('[data-ka]'));
    if (b && ACTS[b.dataset.ka]) ACTS[b.dataset.ka](b);
  });
  kc.addEventListener('focusin', e => e.target.id === 'kc-mt' && showSave());
  kc.addEventListener('input', e => e.target.id === 'kc-mt' && showSave());
  const pg = kc.querySelector('.kc-pages'),
    tabs = kc.querySelectorAll('.kc-pager button');
  pg.addEventListener(
    'scroll',
    () => {
      const i = Math.round(pg.scrollLeft / pg.clientWidth);
      tabs.forEach((t, j) => t.classList.toggle('on', i === j));
    },
    { passive: true },
  );
  // barre du haut glissée vers le bas : la carte suit le doigt ; au-delà de 90 px elle se ferme
  const top = kc.querySelector('.kc-top');
  let y0 = null;
  top.addEventListener('pointerdown', e => {
    if (e.target.closest('.x')) return;
    y0 = e.clientY;
    top.setPointerCapture(e.pointerId);
  });
  top.addEventListener('pointermove', e => {
    if (y0 != null) kc.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`;
  });
  const up = e => {
    if (y0 == null) return;
    const dy = e.clientY - y0;
    y0 = null;
    if (dy > 90) return closeCard();
    const f = kc.style.transform;
    kc.style.transform = '';
    if (f && !RM.matches) kc.animate([{ transform: f }, { transform: 'none' }], { duration: 260, easing: E_FLY });
  };
  top.addEventListener('pointerup', up);
  top.addEventListener('pointercancel', up);
}
/** Zone des traits de la page « Le kana » : modèle animé, ou dessin libre. @param {boolean} draw */
function strokes(draw) {
  const tr = D?.kc.querySelector('#kc-tr'),
    ctl = D?.kc.querySelector('#kc-ctl'),
    c = ui.card?.c;
  if (!tr || !c) return;
  tr.innerHTML = strokesHTML(c, draw);
  ctl.innerHTML = strokeTools(c, draw);
  if (draw) D.clear = freePad(/** @type {HTMLElement} */ (tr.querySelector('.kc-pad')));
}
/** Dessin libre au doigt sur un canevas (aucune vérification, rien n'est noté). Renvoie la fonction qui l'efface.
 *  @param {HTMLElement} box */
function freePad(box) {
  const cv = box.querySelector('canvas'),
    r = cv.getBoundingClientRect(),
    dpr = window.devicePixelRatio || 1,
    x = cv.getContext('2d');
  cv.width = Math.round(r.width * dpr);
  cv.height = Math.round(r.height * dpr);
  x.scale(dpr, dpr);
  x.lineWidth = Math.max(5, r.width / 30);
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = getComputedStyle(box).color;
  let on = false;
  const pt = e => {
    const b = cv.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  cv.addEventListener('pointerdown', e => {
    on = true;
    cv.setPointerCapture(e.pointerId);
    x.beginPath();
    x.moveTo(...pt(e));
  });
  cv.addEventListener('pointermove', e => {
    if (!on) return;
    x.lineTo(...pt(e));
    x.stroke();
  });
  const up = () => (on = false);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  return () => x.clearRect(0, 0, r.width, r.height);
}
/** Réaffiche les phrases de la page « Mémo » (seules les actions de la carte le font : une synchronisation
 *  ne remplace pas une phrase en cours d'écriture). @param {boolean} edit */
function memo(edit) {
  const box = D?.kc.querySelector('#kc-mn');
  if (!box) return;
  box.innerHTML = insecables(memoHTML(ui.card.c, edit));
  if (edit) /** @type {HTMLTextAreaElement} */ (box.querySelector('#kc-mt')).focus({ preventScroll: true });
}
/** Champ de phrase touché ou modifié : Enregistrer et le compteur apparaissent. */
function showSave() {
  const t = /** @type {HTMLTextAreaElement | null} */ (D?.kc.querySelector('#kc-mt')),
    row = D?.kc.querySelector('#kc-mrow');
  if (!t || !row) return;
  row.hidden = false;
  D.kc.querySelector('#kc-mc').textContent = TXT.count(t.value.length, MEMO_MAX);
}
/** Enregistre la phrase du joueur (vide : effacée) et le dit dans la carte. @param {string} text */
function keep(text) {
  const t = setMemo(ui.card.c, text);
  save();
  memo(false);
  D.kc.querySelector('#kc-msg').textContent = t ? TXT.saved : TXT.deleted;
}
ACTS.medit = () => memo(true);
ACTS.mcancel = () => memo(false);
ACTS.msave = () => keep(/** @type {HTMLTextAreaElement} */ (D.kc.querySelector('#kc-mt')).value);
ACTS.mdel = () => keep('');
ACTS.close = () => closeCard();
ACTS.say = () => say(ui.card.c);
ACTS.replay = () => strokes(false);
ACTS.model = () => strokes(false);
ACTS.trace = () => strokes(true);
ACTS.erase = () => D?.clear?.();
ACTS.page = b => {
  const pg = D.kc.querySelector('.kc-pages');
  pg.scrollTo({ left: +b.dataset.p * pg.clientWidth, behavior: RM.matches ? 'auto' : 'smooth' });
};

/** Clavier pendant que la carte est ouverte : Échap ferme, Tab reste dans la carte. @param {KeyboardEvent} e */
function onKey(e) {
  if (!D) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeCard();
  } else if (e.key === 'Tab') {
    const f = [...D.kc.querySelectorAll('button, textarea, canvas[tabindex]')].filter(x => x.offsetParent);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement),
      n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i < 0 || i === f.length - 1 ? 0 : i + 1;
    e.preventDefault();
    f[n].focus();
  }
}

/** Ouvre la carte d'un kana affiché dans le Tableau. Sans effet si une autre carte est ouverte ou se ferme.
 *  @param {string} c */
function openCard(c) {
  if (ui.card && (ui.card.c !== c || ui.card.state !== 'ready')) return;
  const cell = cellOf(c);
  if (!cell) return discard();
  if (!ui.card) prepare(c, cell);
  ui.card.state = 'open';
  const { kc, inn, front, recto } = D;
  const veil = document.createElement('div');
  veil.className = 'veil';
  // champ de phrase actif : ce toucher ferme le clavier (sur iPhone, on touche à côté pour ça), pas la carte.
  // Noté à l'appui : un clic de souris retire le focus du champ avant l'évènement click.
  const editing = () => document.activeElement?.id === 'kc-mt' && kc.contains(document.activeElement);
  let wasEditing = false;
  veil.addEventListener('pointerdown', () => (wasEditing = editing()));
  veil.addEventListener('click', () => {
    if (wasEditing || editing()) {
      wasEditing = false;
      return /** @type {HTMLElement} */ (document.activeElement)?.blur();
    }
    closeCard();
  });
  // le Tableau ne défile pas derrière la carte (molette ou pavé sur le voile et hors des pages)
  const still = e => !e.target.closest('.kc-pg') && e.preventDefault();
  veil.addEventListener('wheel', still, { passive: false });
  kc.addEventListener('wheel', still, { passive: false });
  kc.before(veil);
  D.veil = veil;
  const g = RM.matches ? null : onCell(cell, kc);
  kc.style.visibility = '';
  cell.classList.add('out');
  cell.classList.remove('hold');
  document.getElementById('app').inert = true;
  inn.style.transform = 'rotateY(180deg)';
  requestAnimationFrame(() => veil.classList.add('on'));
  if (RM.matches) kc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  else {
    recto.style.transform = g.recto;
    kc.animate([{ transform: g.tf }, { transform: 'none' }], { duration: 620, easing: E_FLY });
    front.animate([{ clipPath: g.clip }, { clipPath: FULL }], { duration: 320, easing: 'cubic-bezier(.3,.7,.3,1)' });
    inn.animate(FLIP([0, 90, 180]), { duration: 720, delay: 80, easing: E_FLIP, fill: 'backwards' });
  }
  // le modèle des traits commence à se tracer quand la carte est retournée
  setTimeout(() => D?.kc === kc && kc.classList.add('live'), RM.matches ? 0 : 480);
  setTimeout(() => D?.kc === kc && kc.querySelector('.x').focus({ preventScroll: true }), RM.matches ? 0 : 700);
  document.addEventListener('keydown', onKey);
}

/** Referme la carte : elle se retourne et revient dans sa case (fondu si la case n'est plus là). */
function closeCard() {
  if (ui.card?.state !== 'open') return;
  ui.card.state = 'closing';
  const { kc, veil, inn, front, recto } = D,
    c = ui.card.c;
  document.removeEventListener('keydown', onKey);
  document.getElementById('app').inert = false;
  veil.classList.remove('on');
  const done = () => {
    kc.remove();
    veil.remove();
    D = null;
    ui.card = null;
    const cell = cellOf(c);
    if (!cell) return;
    cell.classList.remove('out');
    cell.focus({ preventScroll: true });
  };
  const cell = cellOf(c),
    r = cell && cell.getBoundingClientRect(),
    seen = r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  if (RM.matches || !seen)
    return kc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(done);
  const g = onCell(cell, kc);
  recto.style.transform = g.recto;
  inn.animate(FLIP([180, 90, 0]), { duration: 400, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
  front.animate([{ clipPath: FULL }, { clipPath: FULL, offset: 0.45 }, { clipPath: g.clip }], {
    duration: 500,
    easing: E_BACK,
    fill: 'forwards',
  });
  kc.animate([{ transform: kc.style.transform || 'none' }, { transform: g.tf }], {
    duration: 500,
    easing: E_BACK,
    fill: 'forwards',
  }).finished.then(done);
}

/** Après une ouverture par appui long, le clic qui suit le relâchement est avalé, où qu'il tombe : sur la case
 *  (son), sur le voile (fermeture) ou sur un bouton de la carte. Désarmé peu après le relâchement s'il ne vient pas
 *  (Safari n'en envoie pas toujours). */
function swallowRelease() {
  let tm = 0;
  const off = () => {
    clearTimeout(tm);
    window.removeEventListener('click', kill, true);
    window.removeEventListener('pointerup', later, true);
    window.removeEventListener('pointercancel', later, true);
  };
  const kill = e => {
    e.stopPropagation();
    e.preventDefault();
    off();
  };
  const later = () => {
    clearTimeout(tm);
    tm = setTimeout(off, 350);
  };
  window.addEventListener('click', kill, true);
  window.addEventListener('pointerup', later, true);
  window.addEventListener('pointercancel', later, true);
}

/** Gestes sur les cases du Tableau (écouteurs délégués : les cases sont recréées à chaque affichage).
 *  @param {HTMLElement} app */
function bindCard(app) {
  let t = 0,
    tp = 0,
    sx = 0,
    sy = 0,
    /** @type {HTMLElement | null} */ held = null;
  const stop = () => {
    clearTimeout(t);
    clearTimeout(tp);
    t = tp = 0;
    held?.classList.remove('hold');
    held = null;
  };
  app.addEventListener('pointerdown', e => {
    // un deuxième doigt (pincement, défilement à deux doigts) annule l'appui en cours
    if (!e.isPrimary) {
      if (t) {
        stop();
        discard();
      }
      return;
    }
    const b = /** @type {HTMLElement | null} */ (e.target.closest?.('.cell[data-t]'));
    if (!b || e.button !== 0 || ui.card) return;
    stop();
    const c = b.dataset.t;
    held = b;
    sx = e.clientX;
    sy = e.clientY;
    b.classList.add('hold');
    tp = setTimeout(() => {
      const cell = cellOf(c);
      if (cell) prepare(c, cell);
    }, PREP);
    t = setTimeout(() => {
      t = 0;
      held = null;
      swallowRelease();
      openCard(c);
    }, HOLD);
  });
  app.addEventListener('pointermove', e => {
    if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > SLOP) {
      stop();
      discard();
    }
  });
  const end = () => {
    if (!t) return;
    stop();
    discard();
  };
  app.addEventListener('pointerup', end);
  app.addEventListener('pointercancel', end);
  app.addEventListener('contextmenu', e => {
    const b = /** @type {HTMLElement | null} */ (e.target.closest?.('.cell[data-t]'));
    if (!b) return;
    e.preventDefault();
    stop();
    if (ui.card?.state === 'ready' && ui.card.c !== b.dataset.t) discard(); // carte préparée pour une autre case
    openCard(b.dataset.t);
  });
}

export { ACTS, bindCard, closeCard, openCard };
