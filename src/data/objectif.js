// @ts-check
/* ---------- données : textes de l'objectif du jour (carte de l'Accueil, Réglages) ---------- */
const OBJ = {
  /** Choix proposés, en minutes par jour (10 min sert de repère). */
  choix: [5, 10, 15, 20],
  invite: 'Un objectif pour chaque jour ?',
  conseil: 'Un peu chaque jour vaut mieux qu’une longue séance.',
  autre: 'Autre',
  /** Lien de l'invitation sur l'Accueil ; « Aucun » dans les Réglages. */
  pasDObjectif: 'Pas d’objectif',
  aucun: 'Aucun',
  titre: 'Objectif du jour',
  atteint: 'Objectif atteint',
  /** @param {number} n */
  min: n => `${n} min`,
  /** @param {number} m @param {number} g */
  enCours: (m, g) => `${m} min sur ${g}`,
  /** @param {number} m */
  fait: m => `${m} min aujourd’hui`,
  semaine: 'Cette semaine',
  /** Libellé d'un jour pour le lecteur d'écran. @param {string} nom @param {boolean} sceau */
  jour: (nom, sceau) => (sceau ? `${nom}, objectif atteint` : nom),
  minutesParJour: 'Minutes par jour',
  valider: 'Valider',
  explique: 'Le temps passé à t’entraîner compte : leçons, révisions, Rafale, Pinceau et Duels.',
};

export { OBJ };
