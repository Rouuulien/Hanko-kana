/* ---------- chrono de Rafale et du Pinceau : en pause quand l'appli n'est plus à l'écran ----------
   Une partie `j` (ui.rs, ui.bs) garde l'heure de départ `start` ; `pause` est l'heure du passage en arrière-plan. */

/** Appli en arrière-plan : le chrono en route attend. @param {{ start: number, pause?: number } | null} j */
function suspendre(j) {
  if (j && j.start && !j.pause) j.pause = Date.now();
}
/** Retour à l'écran : le départ est décalé du temps d'absence. @param {{ start: number, pause?: number } | null} j */
function relancer(j) {
  if (!j || !j.pause) return;
  j.start += Date.now() - j.pause;
  j.pause = 0;
}

export { suspendre, relancer };
