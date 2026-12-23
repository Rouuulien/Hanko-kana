/* ---------- point de départ : choix à la première ouverture, vérification, bilan ----------
   La vérification passe par l'écran des quiz (ui.ses.kind = 'depart') mais enchaîne seule, sans correction : c'est un
   repérage. Le bilan (ui.dep) n'est appliqué que quand le joueur l'accepte.
   Conception : docs/superpowers/specs/2026-12-23-entrainer-depart-design.md. */
import { bilan, prochaine, questions, valider } from '../core/depart.js';
import { S } from '../core/state.js';
import { DEP } from '../data/depart.js';
import { unitItems, UN } from '../data/kana.js';
import { save } from '../sync/cloud.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { sfx } from '../ui/sounds.js';
import { initQuiz, startLesson } from './quiz.js';

/** Unités vérifiées en plus quand toutes les bases d'une écriture sont connues. */
const SUITE = /** @type {Record<string, string[]>} */ ({ h1: ['h2', 'h3'], k1: ['k2', 'k3'] });
/** Temps d'affichage d'une réponse avant la question suivante (ms). */
const PAUSE = { juste: 350, faux: 700 };

/** Lance la vérification de ces unités. @param {string[]} unites @param {string} choix valeur pour S.depart */
function verifier(unites, choix) {
  const q = questions(unites);
  ui.dep = null;
  ui.ses = { kind: 'depart', unites, choix, rates: new Set(), set: new Set(unites.flatMap(u => unitItems(UN[u]))) };
  initQuiz(q);
  ui.ses.repondre = repondre;
  render();
}
/** Réponse à une question : la ligne est ratée si elle est fausse, puis la question suivante arrive seule.
 *  @param {number} i choix touché, -1 pour « Je ne sais pas » */
function repondre(i) {
  const ses = ui.ses,
    Q = ses.queue[ses.i];
  if (ses.ans) return;
  const ok = i >= 0 && Q.o[i] === Q.c;
  if (!ok) ses.rates.add(Q.l);
  ses.ans = { ok, i };
  sfx(ok ? 'ok' : 'bad');
  render();
  setTimeout(
    () => {
      if (ui.ses !== ses || ui.view !== 'quiz') return; // vérification quittée entre-temps
      ses.ans = null;
      ses.i++;
      if (ses.i >= ses.queue.length) {
        ui.dep = { choix: ses.choix, unites: ses.unites, lignes: bilan(ses.unites, ses.rates) };
        ui.ses = null;
        ui.view = 'depart';
      }
      render();
    },
    ok ? PAUSE.juste : PAUSE.faux,
  );
}

/** Choix de l'écran « Par où commencer ? ». @param {string} v */
function choisir(v) {
  const c = DEP.choix.find(x => x.v === v);
  if (!c) return;
  if (c.unites.length) return verifier(c.unites, v);
  S.depart = v;
  save();
  ui.dep = null;
  startLesson('h-a');
}
/** Leçons connues du bilan. */
const connues = () => ui.dep.lignes.filter(l => l.ok).map(l => l.id);
/** Unités à vérifier ensuite : seulement si tout le bilan est connu. @returns {string[]} */
const suite = () => (ui.dep.lignes.every(l => l.ok) ? ui.dep.unites.flatMap(u => SUITE[u] || []) : []);

/** Le joueur accepte le bilan : les lignes connues sont validées, puis la prochaine leçon s'ouvre (ou la suite de la
 *  vérification, avec `plus`). @param {boolean} [plus] */
function accepter(plus) {
  const u = suite(),
    ids = connues(),
    l = prochaine(ids);
  valider(ids, Date.now());
  S.depart = ui.dep.choix;
  save();
  if (plus && u.length) return verifier(u, S.depart);
  ui.dep = null;
  if (l) return startLesson(l.id);
  ui.view = 'home';
  render();
}
/** « Tout reprendre depuis le début » : rien n'est validé. */
function reprendreAZero() {
  if (!S.depart) S.depart = 'zero';
  save();
  ui.dep = null;
  ui.view = 'home';
  render();
}

export { verifier, choisir, connues, suite, accepter, reprendreAZero };
