/* ---------- mots : lancer une séance ----------
   Des fiches, puis des questions par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'mots') ; à la fin, les mots
   entrent dans les révisions (S.vocab). Conception : docs/superpowers/specs/2026-12-23-mots-avec-sens-design.md. */
import { SEANCE, aApprendre } from '../core/vocab.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';

/** Lance les prochains mots d'un thème (rien s'il n'y en a pas à apprendre). @param {string} id */
function startMots(id) {
  const items = aApprendre(id).slice(0, SEANCE);
  if (!items.length) return;
  ui.ses = { kind: 'mots', id, items, set: new Set(), ci: 0 };
  ui.view = 'cards';
  render();
}

export { startMots };
