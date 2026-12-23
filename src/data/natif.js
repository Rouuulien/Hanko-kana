// @ts-check
/* ---------- textes propres à l'appli iPhone : réglages de l'appareil, rappels, partage ---------- */

import { TM } from './themes.js';

/** Texte des notifications (src/core/rappel.js). */
const RAPPEL = {
  titre: 'Hanko',
  /** @param {number} k kana à réviser @param {number} [m] mots à réviser */
  revoir: (k, m = 0) =>
    `${k && m ? TM.detail(k, m) : k ? `${k} kana` : `${m} mot${m > 1 ? 's' : ''}`} à réviser : c’est le bon moment pour ta mémoire.`,
  lecon: 'Rien à réviser : le bon moment pour une nouvelle leçon.',
  premiere: 'Ta première leçon t’attend : les cinq voyelles.',
  libre: 'Quelques minutes suffisent pour garder tes kana.',
};

/** Textes de l'écran Réglages. */
const TN = {
  titre: 'Sur cet iPhone',
  vib: 'Vibrations',
  vibAide: 'Une vibration légère à chaque réponse.',
  rappel: 'Rappel quotidien',
  rappelAide: 'Une notification par jour, sauf si tu as déjà joué. Elle s’arrête après une semaine sans ouvrir Hanko.',
  heure: 'Heure du rappel',
  refus: 'Les notifications sont coupées pour Hanko. Autorise-les dans Réglages → Apps → Hanko → Notifications.',
  partager: 'Partager le code',
  partageTitre: 'Ma progression Hanko',
  sauvegarde: 'Progression enregistrée sur cet iPhone, et comprise dans sa sauvegarde iCloud si elle est activée.',
};

export { RAPPEL, TN };
