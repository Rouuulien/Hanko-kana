/* ---------- dialogues : lancer une scène, passer d'une étape à l'autre ----------
   Une scène passe par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'scene') : Découvre, Retiens, Réponds.
   Conception : docs/superpowers/specs/2026-12-23-dialogues-trois-temps-design.md. */
import { etapes, ouvertes, sceneQueue } from '../core/dialogues.js';
import { SCENE } from '../data/dialogues.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { earOK } from '../ui/voice.js';
import { initQuiz } from './quiz.js';

/** Lance une scène à l'étape `n` (rien tant que les scènes sont fermées). @param {string} id @param {number} [n] */
function startScene(id, n = 0) {
  if (!ouvertes() || !SCENE[id]) return;
  ui.ses = { kind: 'scene', id, set: new Set(), tuiles: [] };
  initQuiz(sceneQueue(id, Math.random, earOK()));
  ui.ses.i = etapes(id)[n] || 0;
  render();
}
/** Va à une étape de la scène en cours ; Réponds repart de zéro, avec de nouveaux tirages. @param {number} n */
function goEtape(n) {
  if (ui.view === 'quiz' && ui.ses && ui.ses.kind === 'scene') startScene(ui.ses.id, n);
}

export { startScene, goEtape };
