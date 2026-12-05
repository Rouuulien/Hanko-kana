// @ts-check
/* ---------- données : textes de la carte d'un kana (appui long sur une case du Tableau) ---------- */
const TXT = {
  /** Ajout à la phrase du haut du Tableau : comment ouvrir la carte. */
  hint: 'Appuie longuement sur un kana pour ouvrir sa carte.',
  /** Titres des deux pages (boutons du bas de la carte). */
  pages: ['Le kana', 'Mémo'],
  close: 'Fermer',
  /** Nom de la carte pour le lecteur d'écran. @param {string} c */
  title: c => `Carte de ${c}`,
  /** Niveau du kana (boîte 1 à 6), dans la barre du haut. @param {number} box */
  level: box => (box ? `niveau ${box} sur 6` : 'pas encore appris'),
  listen: 'Écouter',
  /** Prononciation à la française, à côté de la lecture. @param {string} s */
  says: s => `se dit « ${s} »`,
  /** @param {number} n */
  strokes: n => `${n} trait${n > 1 ? 's' : ''}`,
  replay: 'Revoir',
  trace: 'Tracer',
  erase: 'Effacer',
  model: 'Modèle',
  canvas: 'Zone de dessin',
  suggestion: 'La suggestion',
  mine: 'Ta phrase',
  placeholder: 'Écris ce que ce kana t’évoque…',
  save: 'Enregistrer',
  cancel: 'Annuler',
  edit: 'Modifier',
  del: 'Effacer',
  saved: 'Ta phrase est enregistrée.',
  deleted: 'Ta phrase est effacée.',
  lookalike: 'Pour ne pas confondre',
  /** Compteur du champ de phrase. @param {number} n @param {number} max */
  count: (n, max) => `${n} / ${max}`,
};

export { TXT };
