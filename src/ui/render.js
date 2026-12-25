/* ---------- affichage de l'écran courant, montage de la zone de dessin, focus, voix ---------- */
import { LES } from '../data/kana.js';
import { sonQ } from '../core/particules.js';
import { earKey, sonD } from '../core/sound.js';
import { nouveau } from '../core/depart.js';
import { precedente } from '../core/dialogues.js';
import { sceneDuTour } from '../core/chemin.js';
import { nextLesson } from '../core/progress.js';
import { S } from '../core/state.js';
import { KS, ksP, loadKS } from '../draw/strokes.js';
import { modelSVG } from '../draw/svg.js';
import { bClock, brushResV, brushV } from '../modes/brush.js';
import { cur } from '../modes/quiz.js';
import { rPaint, rushResV, rushV } from '../modes/rush.js';
import { chargement } from '../sync/cloud.js';
import { ui } from './app-state.js';
import { departV } from './depart-view.js';
import { mountPad } from './pad.js';
import { showPond } from './pond.js';
import { cardsV, homeV, quizV, resV, setV } from './views.js';
import { snapshot, transitionFor } from './transition.js';
import { say } from './voice.js';
import { insecables } from '../util.js';
const app = document.getElementById('app');
/** Pose la classe d'animation d'entrée (CSS) : l'écran est déjà affiché, seule son arrivée est animée. */
function enter(t) {
  if (t === 'fade' || t === 'rise') {
    app.classList.remove('tr-fade', 'tr-rise');
    void app.offsetWidth; // relance l'animation si la même classe vient d'être posée
    app.classList.add(`tr-${t}`);
    // ne se retire qu'à la fin de l'animation de #app : celle d'un enfant remonte aussi jusqu'ici
    const end = e => {
      if (e.target !== app) return;
      app.classList.remove(`tr-${t}`);
      app.removeEventListener('animationend', end);
    };
    app.addEventListener('animationend', end);
  }
  // Nouveaux éléments à chaque rendu : poser la classe suffit à lancer l'animation.
  // Changement d'onglet : seul le contenu fond, l'en-tête et la barre d'onglets restent nets (comme sur iOS).
  if (t === 'tab') app.querySelector('.tabv')?.classList.add('tr-fade');
  // dialogue : seule la réplique qui arrive bouge, celles d'avant restent en place
  if (t === 'next')
    (app.querySelector('.chat.suite .bl.now') || app.querySelector('.qz, .bstage'))?.classList.add('tr-next');
  if (t === 'panel') app.querySelector('.fb')?.classList.add('tr-up');
}
/** Sélecteur de l'élément actif, pour le retrouver après un réaffichage du même écran (null : rien d'actif). */
function reperer() {
  const e = document.activeElement;
  if (!(e instanceof HTMLElement) || !e.dataset.act || !app.contains(e)) return null;
  return ['act', 'id', 'k', 'v', 'i', 'n', 't']
    .filter(k => e.dataset[k] != null)
    .map(k => `[data-${k}="${CSS.escape(e.dataset[k])}"]`)
    .join('');
}
/**
 * Repère de lecture après un affichage (VoiceOver, clavier) : le titre d'un nouvel écran ou d'une nouvelle question est
 * annoncé ; sur le même écran, le bouton touché reste actif. Une zone déjà active (réponse à taper, Continuer) est gardée.
 * @param {string | null} touche @param {boolean} neuf
 */
function replacer(touche, neuf) {
  if (document.activeElement && document.activeElement !== document.body) return;
  const e = /** @type {HTMLElement | null} */ (
    neuf ? app.querySelector('h1, [role="heading"][aria-level="1"]') : touche && app.querySelector(touche)
  );
  if (!e) return;
  if (neuf) e.tabIndex = -1;
  e.focus({ preventScroll: true });
}
/** Parcours : le défilement qui place la leçon en cours, ou la scène dont c'est le tour, un peu au-dessus du milieu de
 *  l'écran (en haut quand tout est fait). */
function yLecon() {
  const c = app.querySelector('.stp.cur, .halte.cur button');
  return c ? Math.max(0, Math.round(c.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45)) : 0;
}
/** Défilement d'un onglet qui s'ouvre : où on l'avait laissé ; le Parcours, sur la leçon (ou la scène) en cours quand elle a changé. */
function yOnglet() {
  if (ui.tab === 'path') {
    const nx = sceneDuTour() || nextLesson(),
      id = nx ? nx.id : '';
    if (ui.ici !== id) {
      ui.ici = id;
      return yLecon();
    }
  }
  return ui.scroll[ui.tab] || 0; // le navigateur borne si l'onglet a raccourci
}
function render() {
  // L'écran affiché était un onglet : on retient sa position de défilement avant de le remplacer.
  if (ui.lastView.startsWith('home:')) ui.scroll[ui.lastView.split(':')[1]] = window.scrollY;
  const touche = reperer();
  // aucune progression ni choix fait : « Par où commencer ? » prend la place de l'Accueil ; une progression retrouvée
  // (compte, copie de l'iPhone) la lui rend
  if (ui.view === 'home' && ui.tab === 'home' && nouveau() && !chargement()) ui.view = 'depart';
  else if (ui.view === 'depart' && !ui.dep && !nouveau()) ui.view = 'home';
  app.innerHTML = insecables(
    {
      home: homeV,
      depart: departV,
      cards: cardsV,
      quiz: quizV,
      res: resV,
      set: setV,
      rush: rushV,
      rushres: rushResV,
      brush: brushV,
      brushres: brushResV,
    }[ui.view](),
  );
  if (!KS && !ksP && (ui.view === 'cards' || (ui.view === 'home' && ui.tab === 'train')))
    loadKS()
      .then(() => {
        if (ui.view === 'cards' || ui.view === 'home') render();
      })
      .catch(() => {});
  const pid = ['cp', 'qp', 'bp'].find(i => document.getElementById(i));
  if (!pid) ui.PAD = null;
  else {
    const P = mountPad(pid),
      mo = (c, ok) => P.over(modelSVG(c, { cls: ok ? 'okm' : 'badm', speed: 0.45 }));
    if (pid === 'qp' && ui.ses && ui.ses.ans) {
      P.locked = true;
      P.fade = true;
      P.redraw();
      mo(cur().c, ui.ses.ans.ok);
    }
    if (pid === 'cp' && ui.ses && ui.ses.tdone) mo(LES[ui.ses.id].items[ui.ses.ci], ui.ses.tok);
    if (pid === 'bp' && ui.bs) {
      P.onStroke = () => {
        if (!ui.bs.start) {
          ui.bs.start = Date.now();
          ui.bs.tid = setInterval(() => {
            const e = document.getElementById('bt');
            if (e) e.textContent = bClock();
          }, 500);
        }
      };
      if (ui.bs.state === 'done') mo(ui.bs.q[ui.bs.u], ui.bs.r.ok);
    }
  }
  // Panneau de réponse fixé en bas : le quiz réserve sa hauteur réelle (note sur plusieurs lignes, zone sûre comprise).
  const fb = app.querySelector('.fb'),
    qz = app.querySelector('.qz');
  if (fb && qz) qz.style.setProperty('--fb-h', `${fb.offsetHeight}px`);
  const shot = snapshot(ui),
    neuf = !!ui.shot && ['view', 'tab', 'step'].some(k => ui.shot[k] !== shot[k]);
  const ouvreReglages = !!ui.train && (!ui.shot || ui.shot.train !== ui.train || ui.shot.tab !== ui.tab);
  enter(transitionFor(ui.shot, shot));
  showPond(ui.view === 'home' || ui.ouvre); // Koï nage derrière les onglets, pas en leçon, en jeu ni en réglages
  ui.shot = shot;
  if (ui.view === 'rush') rPaint();
  const where = ui.view === 'home' ? `home:${ui.tab}` : ui.view;
  if (where !== ui.lastView) {
    window.scrollTo(0, ui.view === 'home' ? yOnglet() : 0);
    ui.lastView = where;
  }
  // réglages d'un mode qui viennent de s'ouvrir : sa carte remonte sous l'en-tête s'ils dépassent de l'écran
  if (ouvreReglages) {
    const p = app.querySelector('.ent-p');
    if (p && p.getBoundingClientRect().bottom > innerHeight - 80) p.closest('.ent').scrollIntoView({ block: 'start' });
  }
  // mode choisi (Entraîner, Dialogues) : visible même quand la barre défile, sur un petit écran
  for (const b of app.querySelectorAll('.seg [aria-pressed="true"]')) {
    const s = b.parentElement;
    s.scrollLeft = b.offsetLeft - s.offsetLeft - (s.clientWidth - b.offsetWidth) / 2;
  }
  if (ui.view === 'cards') say(ui.ses.items[ui.ses.ci]);
  if (ui.view === 'quiz') {
    const Q = cur();
    if (ui.ses.ans) {
      const b = document.getElementById('nb');
      b && b.focus({ preventScroll: true });
      // particules : la phrase entière est lue une fois après la réponse, si les sons sont activés
      if ((Q.type === 'part' || Q.type === 'pread') && !ui.ses.ans.lu && S.snd !== false) {
        ui.ses.ans.lu = true;
        say(sonQ(Q));
      }
      // dialogues : la réplique est relue après la réponse (ta réplique, pour « Que réponds-tu ? »)
      if (['dfill', 'dsens', 'drep', 'dprix'].includes(Q.type) && !ui.ses.ans.lu && S.snd !== false) {
        ui.ses.ans.lu = true;
        say(sonD(Q));
      }
      // mots : le mot est dit après la réponse, quand la question ne le faisait pas entendre
      if ((Q.type === 'vsens' || Q.type === 'vmot') && !ui.ses.ans.lu && S.snd !== false) {
        ui.ses.ans.lu = true;
        say(Q.c);
      }
    } else if (Q.type === 'type' || Q.type === 'wtype') {
      const i = document.getElementById('ti');
      i && i.focus({ preventScroll: true });
    } else if (Q.type === 'ear' || Q.type === 'vson') say(Q.c);
    else if (Q.type === 'wear') say(earKey(Q.c));
    else if (['dline', 'dkey', 'dfill', 'dsens', 'drep', 'dprix'].includes(Q.type) && ui.ses.dlu !== ui.ses.i) {
      // une réplique qui arrive est dite une fois (pas à chaque tuile touchée) ; « Que réponds-tu ? » fait entendre ce
      // que l'autre vient de dire
      ui.ses.dlu = ui.ses.i;
      const id = Q.type === 'drep' ? precedente(Q.c) : Q.c;
      if (id) say(sonD({ ...Q, c: id }));
    }
    // la conversation s'allonge : la dernière réplique reste à l'écran, au-dessus de « Continuer »
    if (Q.type === 'dline') window.scrollTo(0, document.documentElement.scrollHeight);
  }
  replacer(touche, neuf);
}

export { app, render, yLecon };
