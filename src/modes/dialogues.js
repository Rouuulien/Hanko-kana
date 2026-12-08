/* ---------- dialogues : lancer une scène ----------
   Une scène passe par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'scene') : une entrée par réplique.
   Conception : docs/superpowers/specs/2026-12-07-dialogues-design.md. */
import { ouvertes, sceneQueue } from '../core/dialogues.js';
import { SCENE } from '../data/dialogues.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { initQuiz } from './quiz.js';

/** Lance une scène (rien tant que les scènes sont fermées). @param {string} id */
function startScene(id) {
  if (!ouvertes() || !SCENE[id]) return;
  ui.ses = { kind: 'scene', id, set: new Set(), tuiles: [] };
  initQuiz(sceneQueue(id));
  render();
}

export { startScene };
