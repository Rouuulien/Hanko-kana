/* ---------- onglet Entraîner : état de chaque mode, mode conseillé, lancement d'un appui ----------
   Conception : docs/superpowers/specs/2026-12-23-entrainer-depart-design.md. */
import { conseil } from '../core/conseil.js';
import { MODES } from '../data/entrainer.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { earOK } from '../ui/voice.js';
import { brushEtat, startBrush } from './brush.js';
import { duelEtat, startDuel } from './duel.js';
import { partEtat, startPart } from './particules.js';
import { rushEtat, startRush } from './rush.js';

const ETAT = { rush: rushEtat, brush: brushEtat, duel: duelEtat, part: partEtat };
const LANCE = { rush: startRush, brush: startBrush, duel: startDuel, part: startPart };

/** État d'un mode : `ok` jouable tel quel, `ouvert` jouable avec d'autres réglages, `texte` rappel des réglages,
 *  `attente` ce qui manque encore.
 *  @param {keyof typeof ETAT} mode @returns {{ ok: boolean, ouvert: boolean, texte: string, attente?: string }} */
const etat = mode => ETAT[mode]();

/** Le mode conseillé aujourd'hui, parmi ceux qui se lancent tout de suite (null si aucun). */
function conseille() {
  const libres = /** @type {import('../core/conseil.js').Mode[]} */ (Object.keys(MODES)).filter(m => {
    const e = etat(m);
    return m === 'duel' ? e.ouvert : e.ok;
  });
  const d = new Date();
  return conseil(libres, earOK(), Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5));
}

/**
 * Lance un mode avec ses derniers réglages. S'ils ne donnent rien à jouer, ils s'ouvrent à la place.
 * @param {keyof typeof ETAT} mode @param {string} [face] face des Duels demandée par le conseil
 */
function jouer(mode, face) {
  if (mode === 'duel' && face) ui.duelFace = face;
  const e = etat(mode);
  if (e.ok) return LANCE[mode]();
  if (!e.ouvert) return;
  ui.tab = 'train';
  ui.train = mode;
  render();
}

export { etat, conseille, jouer };
