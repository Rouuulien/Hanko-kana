/* ---------- Particules (onglet Entraîner) : une phrase, un trou, choisis la bonne particule ----------
   Les questions passent par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'part'). Voir
   docs/superpowers/specs/2026-12-06-particules-design.md. */
import { entQueue, vues } from '../core/particules.js';
import { S } from '../core/state.js';
import { TP } from '../data/particules.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { initQuiz } from './quiz.js';

/** Écran de départ : les particules vues ; désactivé tant qu'aucune leçon de l'unité n'est faite. */
function partSetupV() {
  const ps = vues(S),
    ok = ps.length > 0;
  return `<div class="rset"><p class="lead">${TP.lead}</p>
  ${ok ? `<p class="mut">${TP.vues} <span lang="ja">${ps.join(', ')}</span></p><p class="rbest">${TP.duree}</p>` : `<p class="mut">${TP.ferme}</p>`}
  <button class="btn ac launch" data-act="pstart" ${ok ? '' : 'disabled'}>${TP.lancer}</button></div>`;
}

/** Lance une partie de douze questions (rien sans leçon de particules faite). */
function startPart() {
  const q = entQueue(S, 12);
  if (!q.length) return;
  ui.ses = { kind: 'part', set: new Set() };
  initQuiz(q);
  render();
}

export { partSetupV, startPart };
