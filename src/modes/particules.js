/* ---------- Particules (onglet Entraîner) : une phrase, un trou, choisis la bonne particule ----------
   Les questions passent par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'part'). Voir
   docs/superpowers/specs/2026-12-06-particules-design.md. */
import { entQueue, vues } from '../core/particules.js';
import { S } from '../core/state.js';
import { TR } from '../data/entrainer.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { initQuiz } from './quiz.js';

/** Ligne des Particules dans Entraîner : jouable dès qu'une leçon de l'unité est faite ; aucun réglage. */
function partEtat() {
  const ok = vues(S).length > 0;
  return { ok, ouvert: ok, texte: TR.resume.part };
}

/** Lance une partie de douze questions (rien sans leçon de particules faite). */
function startPart() {
  const q = entQueue(S, 12);
  if (!q.length) return;
  ui.ses = { kind: 'part', set: new Set() };
  initQuiz(q);
  render();
}

export { partEtat, startPart };
