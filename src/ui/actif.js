/* ---------- temps actif de l'objectif du jour (src/core/objectif.js) ----------
   Toutes les 5 s, si le joueur est sur un écran d'exercice, que la page est visible et qu'il a touché l'écran ou une
   touche dans les 30 dernières secondes, 5 s sont ajoutées au jour. Enregistrement au plus une fois par minute, et en
   quittant l'exercice. Un objectif atteint pose le sceau du jour ; l'Accueil l'anime au prochain affichage. */
import { EXERCICE, compte, credit } from '../core/objectif.js';
import { ld } from '../core/progress.js';
import { S } from '../core/state.js';
import { save } from '../sync/cloud.js';
import { ui } from './app-state.js';

const PAS_S = 5,
  SAUVE_MS = 60000;
let geste = -Infinity,
  sauve = 0,
  enAttente = false,
  minuterie = 0;

/** Un pas de temps (appelé par la minuterie ; les tests l'appellent à la main). */
function pas() {
  const t = Date.now();
  if (compte(ui.view, document.visibilityState === 'visible', t, geste)) {
    if (credit(S, ld(), PAS_S)) ui.sceauNeuf = true;
    enAttente = true;
    if (t - sauve >= SAUVE_MS) {
      sauve = t;
      enAttente = false;
      save();
    }
  } else if (enAttente && !EXERCICE.includes(ui.view)) {
    enAttente = false; // exercice quitté : le temps compté est enregistré
    save();
  }
}
const noteGeste = () => {
  geste = Date.now();
};
/** Démarre le décompte (une seule fois, après le premier affichage). */
function startActif() {
  document.addEventListener('pointerdown', noteGeste, true);
  document.addEventListener('keydown', noteGeste, true);
  minuterie = setInterval(pas, PAS_S * 1000);
}
/** Arrête la minuterie (tests). */
function stop() {
  clearInterval(minuterie);
}

export { pas, startActif, stop };
