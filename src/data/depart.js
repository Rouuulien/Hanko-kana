// @ts-check
/* ---------- textes du point de départ : « Par où commencer ? », vérification, bilan ---------- */
const DEP = {
  titre: 'Par où commencer ?',
  aide: 'Tu pourras refaire ce choix dans Réglages.',
  /** Choix : valeur gardée dans S.depart, unités à vérifier. @type {{ v: string, t: string, x: string, unites: string[] }[]} */
  choix: [
    { v: 'zero', t: 'Je débute', x: 'On part de zéro, avec les voyelles.', unites: [] },
    { v: 'h', t: 'Je connais les hiragana', x: '20 questions pour vérifier, environ 1 min.', unites: ['h1'] },
    {
      v: 'hk',
      t: 'Je connais aussi les katakana',
      x: '40 questions pour vérifier, environ 2 min.',
      unites: ['h1', 'k1'],
    },
  ],
  retrouver: 'Déjà une progression ailleurs ? Retrouve-la dans Réglages.',
  nspa: 'Je ne sais pas',
  /** @param {number} n lignes connues @param {number} total */
  bilan: (n, total) =>
    n === total
      ? 'Tu connais tout ça !'
      : n
        ? `Tu connais déjà ${n} ligne${n > 1 ? 's' : ''} sur ${total}`
        : 'On part du début',
  /** @param {number} n */
  bilanAide: n =>
    n
      ? 'Leurs leçons seront validées, et ces kana reviendront dans tes révisions.'
      : 'Les premières leçons sont courtes, et tu iras vite sur ce que tu reconnais.',
  hiragana: 'Hiragana',
  katakana: 'Katakana',
  su: 'déjà connue',
  aVoir: 'à apprendre',
  /** @param {string} t nom de la leçon */
  commencer: t => `Commencer · ${t}`,
  /** Toutes les bases connues : la suite peut être vérifiée aussi. @param {number} n questions */
  plus: n => `Vérifier aussi les sons voisés et les combinaisons (${n} questions)`,
  terminer: 'Continuer',
  zero: 'Tout reprendre depuis le début',
  annuler: 'Ne rien changer',
  /** Réglages. */
  reglage: 'Point de départ',
  reglageAide: 'Tu connais déjà des kana ? Quelques questions valident leurs leçons, sans rien effacer.',
  refaire: 'Vérifier ce que je connais',
};

export { DEP };
