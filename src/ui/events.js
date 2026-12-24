/* ---------- événements : un seul écouteur de clics délégué (data-act), formulaires, clavier ---------- */
import { merge } from '../core/merge.js';
import { S, replaceState, readSave } from '../core/state.js';
import { LES } from '../data/kana.js';
import { judgeDraw } from '../draw/recognize.js';
import { modelSVG } from '../draw/svg.js';
import { bCheck, bClock, bNext, startBrush, stopBrush } from '../modes/brush.js';
import {
  answer,
  answerTiles,
  answerTyped,
  lineNext,
  commitGrade,
  ungrade,
  cur,
  initQuiz,
  lessonQueue,
  next,
  settle,
  startLesson,
  startReview,
  startTest,
} from '../modes/quiz.js';
import { rKey, startRush, stopRush } from '../modes/rush.js';
import { startDuel } from '../modes/duel.js';
import { startPart } from '../modes/particules.js';
import { accepter, choisir, reprendreAZero } from '../modes/depart.js';
import { goEtape, startScene } from '../modes/dialogues.js';
import { startMots } from '../modes/mots.js';
import { jouer } from '../modes/entrainer.js';
import { cloud, resetProgress, save, sbDelete, sbLogin, sbLogout, sbSetPw } from '../sync/cloud.js';
import { deleteLabel } from './account.js';
import { TN } from '../data/natif.js';
import { reglerHeure, reglerRappel, reglerVibrations } from '../native/appareil.js';
import { iphone } from '../native/pont.js';
import { ui } from './app-state.js';
import { BASE_AID, strokesOf } from './pad.js';
import { app, render, yLecon } from './render.js';
import { resetLabel } from './views.js';
import { muteBtn, sfx } from './sounds.js';
import { say } from './voice.js';
/** Minuteurs des lectures montrées au toucher (romaji caché). @type {WeakMap<Element, number>} */
const peeks = new WeakMap();
/** Met à jour les libellés des boutons à confirmation présents à l'écran (armement et désarmement),
 *  sans réafficher la page, ce qui effacerait une saisie en cours (code de secours, mot de passe). */
function relabel() {
  const r = document.querySelector('[data-act="reset"]'),
    d = document.querySelector('[data-act="delacc"]');
  if (r) r.textContent = resetLabel();
  if (d) d.textContent = deleteLabel();
}
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const a = b.dataset.act,
    id = b.dataset.id;
  // Toute autre action désarme les confirmations en attente ; on remet aussitôt leur libellé
  // (sans réafficher la page, qui effacerait par exemple une saisie en cours).
  const disarm = (a !== 'reset' && ui.armed) || (a !== 'delacc' && ui.armedDel);
  if (a !== 'reset') ui.armed = false;
  if (a !== 'delacc') ui.armedDel = false;
  if (disarm) relabel();
  switch (a) {
    case 'lesson':
      startLesson(id);
      break;
    case 'test':
      startTest(id);
      break;
    case 'review':
      startReview(false);
      break;
    case 'practice':
      startReview(true);
      break;
    case 'say': {
      say(b.dataset.t);
      // romaji caché (kana bien su) : la lecture apparaît 2 s après le dernier toucher
      const rh = b.querySelector('.rh');
      if (rh) {
        rh.classList.add('peek');
        clearTimeout(peeks.get(rh));
        peeks.set(
          rh,
          setTimeout(() => rh.classList.remove('peek'), 2000),
        );
      }
      break;
    }
    case 'tab':
      S.tab = id;
      save();
      render();
      break;
    case 'page': // onglet de la barre, ou mode de l'onglet Entraîner ; état d'interface, non sauvegardé
      if (id === 'rush' || id === 'brush' || id === 'duel' || id === 'part') {
        // réglages d'un mode : ouverts, ou refermés s'ils l'étaient déjà
        ui.train = ui.tab === 'train' && ui.train === id ? '' : id;
        ui.tab = 'train';
      } else {
        if (id === ui.tab && ui.view === 'home') {
          // toucher l'onglet déjà ouvert remonte en haut (Parcours : à la leçon en cours), et referme un thème de mots
          ui.scroll[id] = id === 'path' ? yLecon() : 0;
          if (id === 'words') ui.theme = '';
          window.scrollTo(0, ui.scroll[id]);
        }
        ui.tab = id;
      }
      render();
      break;
    case 'cnext':
      ui.ses.ci++;
      ui.ses.tr = false;
      ui.ses.tdone = false;
      ui.ses.tmsg = '';
      render();
      break;
    case 'prev':
      ui.ses.ci--;
      ui.ses.tr = false;
      ui.ses.tdone = false;
      ui.ses.tmsg = '';
      render();
      break;
    case 'go':
      initQuiz(lessonQueue());
      render();
      break;
    case 'opt':
      answer(+b.dataset.i);
      break;
    case 'next':
      next();
      break;
    case 'rset': {
      const k = b.dataset.k;
      if (k === 'rduree') {
        // Rafale : « Tout le paquet » ou un temps, un seul réglage pour deux champs
        S.rfmt = b.dataset.v === 'deck' ? 'deck' : 'time';
        if (S.rfmt === 'time') S.rdu = +b.dataset.v;
      } else S[k] = ['rdu', 'bl', 'bn'].includes(k) ? +b.dataset.v : b.dataset.v;
      save();
      render();
      break;
    }
    case 'dface': // Duels à l'œil ou à l'oreille : état d'interface, non sauvegardé
      ui.duelFace = b.dataset.v === 'oreille' ? 'oreille' : 'oeil';
      render();
      break;
    case 'jouer': // Entraîner : lance le mode avec ses derniers réglages
      jouer(id, b.dataset.v);
      break;
    case 'depart':
      choisir(b.dataset.v);
      break;
    case 'depok':
      accepter();
      break;
    case 'depplus':
      accepter(true);
      break;
    case 'depzero':
      reprendreAZero();
      break;
    case 'refaire': // Réglages : vérifier ce qui est déjà su
      ui.dep = {};
      ui.view = 'depart';
      render();
      break;
    case 'dstart':
      startDuel();
      break;
    case 'wface': // onglet Dialogues : Scènes ou Mots ; état d'interface, non sauvegardé
      ui.wface = b.dataset.v === 'mots' ? 'mots' : 'scenes';
      ui.theme = '';
      render();
      break;
    case 'theme': // face Mots : un thème s'ouvre en haut de l'écran ; son titre est annoncé
      ui.theme = /** @type {string} */ (id);
      ui.scroll.themes = window.scrollY;
      render();
      window.scrollTo(0, 0);
      app.querySelector('.th-h h2')?.focus({ preventScroll: true });
      break;
    case 'themes': {
      // retour aux thèmes, là où on les avait laissés
      const t = ui.theme;
      ui.theme = '';
      render();
      window.scrollTo(0, ui.scroll.themes || 0);
      app.querySelector(`[data-act="theme"][data-id="${t}"]`)?.focus({ preventScroll: true });
      break;
    }
    case 'mots':
      startMots(/** @type {string} */ (id));
      break;
    case 'scene':
      startScene(/** @type {string} */ (b.dataset.id), Number(b.dataset.n || 0));
      break;
    case 'etape': // dialogue : Découvre, Retiens ou Réponds
      goEtape(Number(b.dataset.n));
      break;
    case 'dsuite': // dialogue : réplique ou phrase clé suivante
      lineNext();
      break;
    case 'tuile': // « Complète » : une tuile de plus, une seule fois chacune
      if (ui.ses && !ui.ses.ans) {
        const t = (ui.ses.tuiles ||= []),
          i = Number(b.dataset.i);
        if (!t.includes(i)) t.push(i);
        render();
      }
      break;
    case 'teff': // « Complète » : retire la dernière tuile
      if (ui.ses && !ui.ses.ans && ui.ses.tuiles) {
        ui.ses.tuiles.pop();
        render();
      }
      break;
    case 'tval':
      answerTiles();
      break;
    case 'trad': // œil des dialogues : romaji et français sous les bulles ; état d'interface, non sauvegardé
      ui.trad = !ui.trad;
      render();
      break;
    case 'dautres': // fin de scène : retour à la grille des scènes
      ui.ses = null;
      ui.view = 'home';
      ui.tab = 'words';
      ui.wface = 'scenes';
      render();
      break;
    case 'pstart':
      startPart();
      break;
    case 'rstart':
      startRush();
      break;
    case 'replay': {
      const tm = document.getElementById('tm');
      if (tm) tm.innerHTML = modelSVG(LES[ui.ses.id].items[ui.ses.ci]);
      break;
    }
    case 'ctrace':
      ui.ses.tr = true;
      ui.ses.tmsg = '';
      ui.ses.tdone = false;
      render();
      break;
    case 'ccheck': {
      const c = LES[ui.ses.id].items[ui.ses.ci],
        st = strokesOf(ui.PAD);
      if (!st.length) break;
      const r = judgeDraw(st, c);
      ui.ses.tok = r.ok;
      ui.ses.tmsg = (r.ok ? 'Bien tracé ! ' : '') + r.tip;
      ui.ses.tdone = true;
      ui.PAD.locked = true;
      ui.PAD.fade = true;
      sfx(r.ok ? 'ok' : 'bad');
      render();
      break;
    }
    case 'cagain':
      ui.ses.tdone = false;
      ui.ses.tmsg = '';
      ui.PAD && ui.PAD.reset();
      render();
      break;
    case 'pundo':
      ui.PAD && ui.PAD.undo();
      break;
    case 'pclear':
      ui.PAD && ui.PAD.clear();
      break;
    case 'qcheck': {
      const Q = cur(),
        st = strokesOf(ui.PAD);
      if (!st.length || ui.ses.ans) break;
      const r = judgeDraw(st, Q.c);
      ui.PAD.locked = true;
      ui.PAD.fade = true;
      settle(r.ok, { tip: r.tip, draw: true });
      break;
    }
    case 'qself': {
      const Q = cur(),
        A = ui.ses.ans;
      if (!A || A.ok || A.self) break;
      A.self = true;
      A.ok = true;
      ungrade(); // échec déjà noté (appli mise en arrière-plan) : repris
      A.msg = 'Compté juste.';
      A.tip = '';
      if (!Q.retry) {
        ui.ses.ok++;
        ui.ses.xp += 2;
        ui.ses.miss.delete(Q.c);
      }
      const lq = ui.ses.queue[ui.ses.queue.length - 1];
      if (lq && lq.retry && lq.c === Q.c) ui.ses.queue.pop();
      sfx('ok');
      render();
      break;
    }
    case 'bstart':
      startBrush();
      break;
    case 'bhint': {
      if (!ui.bs || ui.bs.state === 'done') break;
      const base = BASE_AID[ui.bs.lvl];
      ui.bs.h = Math.min(3, Math.max(base, ui.bs.h) + 1);
      ui.aidAnim = ui.bs.h === 3;
      sfx('tick');
      render();
      break;
    }
    case 'qhint': {
      const Q = cur();
      if (!Q || ui.ses.ans) break;
      Q.h = Math.min(3, (Q.h || 0) + 1);
      ui.aidAnim = Q.h === 3;
      sfx('tick');
      render();
      break;
    }
    case 'bcheck':
      bCheck();
      break;
    case 'bnext':
      bNext();
      break;
    case 'bretry':
      ui.bs.state = 'draw';
      ui.bs.r = null;
      ui.PAD && ui.PAD.reset();
      render();
      break;
    case 'bskip': {
      if (ui.bs.state === 'done') break;
      if (!ui.bs.start) {
        ui.bs.start = Date.now();
        ui.bs.tid = setInterval(() => {
          const e = document.getElementById('bt');
          if (e) e.textContent = bClock();
        }, 500);
      }
      ui.bs.r = { ok: false, tip: 'Voici comment le tracer : observe l’ordre des traits.', self: true };
      ui.bs.state = 'done';
      if (ui.bs.res[ui.bs.u] == null) {
        ui.bs.res[ui.bs.u] = false;
        ui.bs.err++;
        ui.bs.miss.add(ui.bs.q[ui.bs.u]);
      }
      if (ui.PAD) {
        ui.PAD.locked = true;
        ui.PAD.fade = true;
      }
      sfx('bad');
      render();
      break;
    }
    case 'bself': {
      if (ui.bs.res[ui.bs.u] === false) {
        ui.bs.res[ui.bs.u] = true;
        ui.bs.ok++;
        ui.bs.err--;
        ui.bs.miss.delete(ui.bs.q[ui.bs.u]);
      }
      ui.bs.r.ok = true;
      ui.bs.r.self = true;
      ui.bs.r.tip = 'Compté juste.';
      sfx('ok');
      render();
      break;
    }
    case 'bquit':
      stopBrush();
      ui.bs = null;
      ui.PAD = null;
      ui.view = 'home';
      render();
      break;
    case 'lreset':
      cloud.step = '';
      cloud.msg = '';
      render();
      break;
    case 'atab':
      cloud.tab = id;
      cloud.msg = '';
      cloud.step = '';
      render();
      break;
    case 'pwopen':
      cloud.pwOpen = true;
      cloud.msg = '';
      render();
      break;
    case 'logout':
      sbLogout();
      cloud.msg = '';
      break;
    case 'delacc':
      if (!ui.armedDel) {
        ui.armedDel = true;
        relabel(); // sans réafficher la page : une saisie en cours est gardée
      } else {
        ui.armedDel = false;
        sbDelete();
      }
      break;
    case 'mute':
      S.snd = S.snd === false;
      save();
      if (S.snd) sfx('ok');
      {
        const n = document.createElement('div');
        n.innerHTML = muteBtn();
        b.replaceWith(n.firstChild);
      }
      break;
    case 'rk':
      rKey(b.dataset.k);
      break;
    case 'rquit':
      stopRush();
      ui.rs = null;
      ui.view = 'home';
      render();
      break;
    case 'quit':
    case 'home':
      commitGrade(); // quitter sur un tracé refusé le note
      stopRush();
      stopBrush();
      ui.ses = null;
      ui.view = 'home';
      render();
      break;
    case 'settings':
      ui.dep = null;
      ui.view = 'set';
      render();
      break;
    case 'goal': // objectif du jour (src/core/objectif.js) : minutes par jour, 0 = pas d'objectif
      S.goal = Number(b.dataset.n);
      ui.goalAutre = false;
      save();
      render();
      break;
    case 'goalautre': // « Autre » : le champ en minutes, dans les Réglages
      ui.goalAutre = true;
      ui.view = 'set';
      render();
      document.querySelector('#goalf input')?.focus();
      break;
    case 'tog':
      S[b.dataset.k] = b.checked;
      save();
      break;
    case 'nvib': // appli iPhone (src/native/appareil.js)
      reglerVibrations(b.checked);
      break;
    case 'nrappel':
      reglerRappel(b.checked).then(() => ui.view === 'set' && render());
      break;
    case 'partager':
      iphone('Share', 'share', { title: TN.partageTitre, text: JSON.stringify(S) }).catch(() => {}); // feuille refermée
      break;
    case 'copy': {
      const t = document.getElementById('exp');
      try {
        navigator.clipboard.writeText(t.value).then(
          () => {
            b.textContent = 'Copié';
          },
          () => t.select(),
        );
      } catch (err) {
        t.select();
      }
      break;
    }
    case 'reset':
      if (!ui.armed) {
        ui.armed = true;
        relabel(); // sans réafficher la page : une saisie en cours est gardée
      } else {
        ui.armed = false;
        resetProgress();
        ui.view = 'home';
        ui.tab = 'home';
        render();
      }
      break;
  }
});
app.addEventListener('change', e => {
  if (e.target instanceof HTMLInputElement && e.target.id === 'rheure') reglerHeure(e.target.value);
});
// Aide repliée ouverte ou fermée (details[data-aide]) : retenue pour qu'un réaffichage ne la referme pas.
// « toggle » ne remonte pas : écoute en capture.
app.addEventListener(
  'toggle',
  e => {
    const d = e.target;
    if (d instanceof HTMLDetailsElement && d.dataset.aide) ui.aide[d.dataset.aide] = d.open;
  },
  true,
);
app.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'login') return sbLogin(e.target, e.submitter && e.submitter.dataset.sub);
  if (e.target.id === 'setpw') return sbSetPw(e.target);
  if (e.target.id === 'tf') answerTyped(document.getElementById('ti').value);
  if (e.target.id === 'goalf') {
    const n = Math.round(Number(new FormData(e.target).get('m')));
    if (n >= 1 && n <= 120) {
      S.goal = n;
      save();
      render();
    }
  }
  if (e.target.id === 'imp') {
    const m = document.getElementById('impm');
    try {
      const v = readSave(JSON.parse(document.getElementById('impt').value));
      if (!v) throw 0;
      replaceState(merge(S, v)); // réunie avec la progression d'ici : un vieux code n'enlève rien
      save();
      render();
      document.getElementById('impm').textContent = 'Progression importée.';
    } catch (err) {
      m.textContent = 'Ce code n’est pas valide.';
    }
  }
});
document.addEventListener('keydown', e => {
  if (ui.view === 'brush' && ui.bs) {
    if (e.target.tagName === 'BUTTON') return;
    if (e.key === 'Enter') {
      e.preventDefault();
      ui.bs.state === 'done' ? bNext() : bCheck();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      ui.PAD && ui.PAD.undo();
    } else if (e.key === 'Escape') ui.PAD && ui.PAD.clear();
    return;
  }
  if (ui.view === 'rush') {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    const m = /^[a-zA-Z-]$/.test(k)
      ? k.toLowerCase()
      : k === 'Backspace'
        ? 'back'
        : k === 'Escape'
          ? 'clear'
          : k === 'ArrowRight'
            ? 'skip'
            : null;
    if (m) {
      e.preventDefault();
      rKey(m);
    }
    return;
  }
  if (ui.view !== 'quiz' || !ui.ses) return;
  if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
  if (!ui.ses.ans && ['dline', 'dkey'].includes(cur().type) && e.key === 'Enter') {
    e.preventDefault();
    lineNext();
    return;
  }
  if (ui.ses.ans) {
    if (e.key === 'Enter') {
      e.preventDefault();
      next();
    }
    return;
  }
  if (cur().o && /^[1-4]$/.test(e.key) && +e.key <= cur().o.length) answer(+e.key - 1); // questions à choix seulement
});
