// @ts-check
/* ---------- textes de l'onglet Entraîner : liste des modes, mode conseillé, réglages ---------- */
/** @typedef {import('../core/conseil.js').Conseil} Conseil @typedef {import('../core/conseil.js').Mode} Mode */

/** @param {number} n @param {string} un @param {string} [des] */
const pl = (n, un, des = un + 's') => `${n} ${n > 1 ? des : un}`;

/** Les modes, dans l'ordre de l'écran : nom, ce qu'on y fait, kana qui le représente, ce qui l'ouvre.
 *  @type {Record<Mode, { nom: string, quoi: string, g: string, ferme: string }>} */
const MODES = {
  rush: { nom: 'Rafale', quoi: 'Lire vite', g: 'あ', ferme: 'S’ouvre avec 5 kana appris' },
  brush: { nom: 'Pinceau', quoi: 'Écrire au doigt', g: 'ふ', ferme: 'S’ouvre avec 3 kana appris' },
  duel: { nom: 'Duels', quoi: 'Distinguer', g: 'さ', ferme: 'S’ouvre avec deux kana qui se ressemblent' },
  part: { nom: 'Particules', quoi: 'Choisir la bonne', g: 'は', ferme: 'S’ouvre avec leur première leçon' },
};

const TR = {
  conseil: 'Conseillé aujourd’hui',
  tous: 'Tous les entraînements',
  vide: 'Termine ta première leçon pour ouvrir les entraînements.',
  jouer: 'Jouer',
  /** @param {string} nom */
  lancer: nom => `Lancer ${nom}`,
  /** @param {string} nom */
  regler: nom => `Régler ${nom}`,
  /** Pinceau : les tracés ne sont pas encore chargés. */
  attente: 'Préparation des pinceaux…',
  /** Ses réglages empêchent de le lancer (katakana choisis, aucun appris). */
  aRegler: 'Rien à jouer avec ces réglages',
  /** Résumé d'un mode : ce qu'on y fait, puis ses réglages. */
  resume: {
    /** @param {number} n @param {'kana' | 'mots'} quoi @param {string} sc @param {number | null} s durée en secondes, null : tout le paquet */
    rush: (n, quoi, sc, s) => {
      const nom = quoi === 'mots' ? pl(n, 'mot') : `${n} ${{ h: 'hiragana', k: 'katakana' }[sc] || 'kana'}`;
      return s == null ? nom : `${nom}, ${s < 60 ? `${s} s` : `${s / 60} min`}`;
    },
    /** @param {number} n @param {string} niveau */
    brush: (n, niveau) => `${n} kana, ${niveau.toLowerCase()}`,
    oeil: 'à l’œil',
    oreille: 'à l’oreille',
    part: '12 phrases',
  },
  /** Pourquoi ce mode est conseillé. @param {Conseil} c */
  raison: c => {
    if (c.raison === 'sosies') return `Tu ${(c.n || 0) > 1 ? 'confonds souvent' : 'as confondu'} ${c.a} et ${c.b}.`;
    if (c.raison === 'sons')
      return `À l’oreille, tu ${(c.n || 0) > 1 ? 'confonds souvent' : 'as confondu'} ${c.a} et ${c.b}.`;
    if (c.raison === 'phrases') return `Tu as ${pl(c.n || 0, 'phrase')} à revoir.`;
    if (c.raison === 'essai') return 'Tu n’as pas encore essayé.';
    return {
      rush: 'Lis le plus vite possible.',
      brush: 'Écris les kana de mémoire.',
      duel: 'Départage les kana qui se ressemblent.',
      part: 'Trouve la particule qui manque.',
    }[c.mode];
  },
  /** Ce qui attend le joueur. @type {Record<Mode, string>} */
  duree: {
    rush: 'Tape la lecture de chaque carte.',
    brush: 'On te donne un son, tu dessines le kana.',
    duel: '12 duels, environ 1 min.',
    part: '12 phrases, environ 2 min.',
  },
  /** Après le parcours, sur l'Accueil. */
  fini: (/** @type {number} */ n) => `Parcours terminé · ${n} kana vus`,
  suite: 'La suite : les dialogues',
  /** @param {number} n scènes pas encore jouées @param {number} total @param {string} t la prochaine */
  scenes: (n, total, t) =>
    n === total
      ? `${total} scènes du quotidien t’attendent. La première : « ${t} ».`
      : n > 1
        ? `Il te reste ${n} scènes à jouer. La prochaine : « ${t} ».`
        : `Il te reste une scène à jouer : « ${t} ».`,
  scene: 'Jouer la scène',
};

export { MODES, TR };
