// @ts-check
/* ---------- données : les dialogues (docs/superpowers/specs/2026-12-07-dialogues-design.md et
   2026-12-23-dialogues-trois-temps-design.md) ----------
   Scènes du quotidien entre toi et une autre personne : répliques en kana (un espace entre les mots, katakana pour les
   mots étrangers), phrases clés à retenir avec le moment où les dire, exercices et textes des écrans. Dialogues écrits pour Hanko et relus par
   Claude ; un natif reste le meilleur relecteur. Identifiants de scènes et de répliques gardés dans la sauvegarde
   (S.scenes, S.dial) : ne jamais les renommer. */

/** @typedef {'toi' | 'autre'} Qui */
/** @typedef {{ id: string, qui: Qui, j: string, f: string }} Ligne */
/** @typedef {{ t: 'complete', l: string, mot: string } | { t: 'sens', l: string } | { t: 'reponse', l: string, pieges: [string, string], situation: string } | { t: 'prix', l: string }} Exo */
/** @typedef {{ id: string, t: string, cle: string, autre: string, voix: string, icone: string, lignes: Ligne[], exos: Exo[], sais: string[], quand: Record<string, string> }} Scene */

/** Voix de synthèse (Kokoro) de toi, dans toutes les scènes. */
const VOIX_TOI = 'jf_alpha';

/**
 * Une scène écrite à la main : répliques [qui, japonais, français] numérotées dans l'ordre (01, 02…), exercices et
 * phrases clés désignés par ces numéros. `sais` : chaque phrase clé et le moment où la dire.
 * @param {{ id: string, t: string, cle: string, autre: string, voix: string, icone: string,
 *   lignes: [Qui, string, string][],
 *   exos: ([number, 'complete', string] | [number, 'sens'] | [number, 'prix'] | [number, 'reponse', string, string, string])[],
 *   sais: [number, string][] }} s
 * @returns {Scene}
 */
function scene(s) {
  const id = (/** @type {number} */ n) => `${s.id}-${String(n).padStart(2, '0')}`;
  return {
    ...s,
    lignes: s.lignes.map(([qui, j, f], i) => ({ id: id(i + 1), qui, j, f })),
    exos: s.exos.map(e =>
      e[1] === 'complete'
        ? { t: 'complete', l: id(e[0]), mot: e[2] }
        : e[1] === 'sens' || e[1] === 'prix'
          ? { t: e[1], l: id(e[0]) }
          : { t: 'reponse', l: id(e[0]), pieges: [e[2], e[3]], situation: e[4] },
    ),
    sais: s.sais.map(([n]) => id(n)),
    quand: Object.fromEntries(s.sais.map(([n, t]) => [id(n), t])),
  };
}

/** Les scènes, dans l'ordre de la grille (tronc « Survivre » de « Prêt pour le Japon »). */
const SCENES = [
  scene({
    id: 'd-bonjour',
    t: 'Bonjour !',
    cle: 'おはよう ございます。',
    autre: 'Ton hôte',
    voix: 'jf_gongitsune',
    icone: 'soleil',
    lignes: [
      ['autre', 'おはよう ございます。', 'Bonjour (le matin) !'],
      ['toi', 'おはよう ございます。', 'Bonjour (le matin) !'],
      ['autre', 'いってらっしゃい。', 'Bonne journée !'],
      ['toi', 'いってきます。', 'J’y vais, à plus tard !'],
      ['autre', 'おかえりなさい。', 'Bon retour !'],
      ['toi', 'ただいま。', 'Me revoilà !'],
      ['toi', 'おやすみなさい。', 'Bonne nuit !'],
      ['autre', 'おやすみなさい。', 'Bonne nuit !'],
    ],
    exos: [
      [1, 'complete', 'おはよう'],
      [4, 'reponse', 'ただいま。', 'おやすみなさい。', 'Le matin, tu pars visiter la ville.'],
      [6, 'reponse', 'いってきます。', 'おはよう ございます。', 'Le soir, tu rentres chez ton hôte.'],
      [7, 'sens'],
    ],
    sais: [
      [2, 'Se dit le matin. Avec des amis, おはよう suffit.'],
      [4, 'Se dit en partant de chez soi, à quelqu’un qui reste.'],
      [6, 'Se dit en rentrant chez soi, ou là où tu loges.'],
      [7, 'Se dit avant d’aller dormir, jamais pour saluer en arrivant le soir.'],
    ],
  }),
  scene({
    id: 'd-connaitre',
    t: 'Faire connaissance',
    cle: 'はじめまして。',
    autre: 'Haruka',
    voix: 'jf_nezumi',
    icone: 'salut',
    lignes: [
      ['autre', 'はじめまして。', 'Enchantée !'],
      ['autre', 'ハルカ です。', 'Je m’appelle Haruka.'],
      ['toi', 'はじめまして。', 'Enchanté(e) !'],
      ['autre', 'どこ から きましたか。', 'Tu viens d’où ?'],
      ['toi', 'フランス から きました。', 'Je viens de France.'],
      ['autre', 'にほんご が じょうず です ね。', 'Tu parles bien japonais !'],
      ['toi', 'いいえ、まだまだ です。', 'Oh non, j’ai encore beaucoup à apprendre.'],
      ['toi', 'よろしく おねがいします。', 'Ravi(e) de faire ta connaissance.'],
      ['autre', 'こちらこそ、よろしく おねがいします。', 'Moi de même !'],
    ],
    exos: [
      [3, 'reponse', 'おやすみなさい。', 'ただいま。', 'Haruka vient de se présenter.'],
      [5, 'complete', 'フランス'],
      [7, 'reponse', 'はい、じょうず です。', 'こちらこそ。', 'Haruka te fait un compliment.'],
      [6, 'sens'],
    ],
    sais: [
      [3, 'Se dit une seule fois, à la première rencontre.'],
      [5, 'から veut dire « de », « depuis ». Remplace フランス par ta ville si tu veux.'],
      [7, 'La réponse modeste à un compliment. まだまだ : « pas encore ».'],
      [8, 'Se dit à la fin des présentations. Le français n’a pas de formule équivalente.'],
    ],
  }),
  scene({
    id: 'd-merci',
    t: 'Merci, pardon',
    cle: 'ありがとう ございます。',
    autre: 'Un passant',
    voix: 'jm_kumo',
    icone: 'merci',
    lignes: [
      ['autre', 'あの、これ、おとしましたよ。', 'Pardon, vous avez fait tomber ça.'],
      ['toi', 'あ、ありがとう ございます。', 'Oh, merci beaucoup !'],
      ['autre', 'いいえ、どういたしまして。', 'Je vous en prie.'],
      ['toi', 'すみません、だいじょうぶ ですか。', 'Pardon, ça va ?'],
      ['autre', 'はい、だいじょうぶ です。', 'Oui, ça va.'],
      ['toi', 'ほんとう に すみません。', 'Je suis vraiment désolé(e).'],
      ['autre', 'いえいえ、だいじょうぶ です よ。', 'Mais non, ce n’est rien.'],
    ],
    exos: [
      [2, 'reponse', 'いいえ、どういたしまして。', 'はじめまして。', 'Un passant te rend ce que tu as perdu.'],
      [5, 'complete', 'だいじょうぶ'],
      [6, 'reponse', 'どういたしまして。', 'いってきます。', 'Tu viens de bousculer quelqu’un.'],
      [1, 'sens'],
    ],
    sais: [
      [2, 'Un merci poli, avec tout le monde. Avec des amis, ありがとう suffit.'],
      [4, 'すみません sert à s’excuser, et aussi à appeler quelqu’un.'],
      [6, 'Pour s’excuser davantage : ほんとう に veut dire « vraiment ».'],
    ],
  }),
  scene({
    id: 'd-konbini',
    t: 'Au konbini',
    cle: 'いらっしゃいませ。',
    autre: 'L’employé',
    voix: 'jm_kumo',
    icone: 'konbini',
    lignes: [
      ['autre', 'いらっしゃいませ。', 'Bienvenue.'],
      ['autre', 'ふくろ は いりますか。', 'Il vous faut un sac ?'],
      ['toi', 'いいえ、だいじょうぶ です。', 'Non, ça ira.'],
      ['autre', 'おべんとう、あたためますか。', 'Je vous réchauffe le bento ?'],
      ['toi', 'はい、おねがいします。', 'Oui, s’il vous plaît.'],
      ['autre', 'ろっぴゃく はちじゅう えん です。', '680 yens.'],
      ['toi', 'カード で おねがいします。', 'Par carte, s’il vous plaît.'],
      ['autre', 'ありがとう ございました。', 'Merci beaucoup.'],
    ],
    exos: [
      [2, 'complete', 'ふくろ'],
      [3, 'reponse', 'ありがとう ございました。', 'いらっしゃいませ。', 'Tu n’as pas besoin de sac.'],
      [5, 'reponse', 'いらっしゃいませ。', 'はじめまして。', 'Tu veux manger ton repas chaud.'],
      [7, 'sens'],
      [6, 'prix'],
    ],
    sais: [
      [3, 'Pour refuser poliment : だいじょうぶ です veut dire ici « ça va comme ça ».'],
      [5, 'Pour accepter ce qu’on te propose : un sac, des baguettes, un repas réchauffé.'],
      [7, 'で indique le moyen. Pour payer en espèces : げんきん で おねがいします.'],
    ],
  }),
  scene({
    id: 'd-resto',
    t: 'Au restaurant',
    cle: 'なんめいさま ですか。',
    autre: 'La serveuse',
    voix: 'jf_tebukuro',
    icone: 'resto',
    lignes: [
      ['autre', 'いらっしゃいませ。', 'Bienvenue !'],
      ['autre', 'なんめいさま ですか。', 'Vous êtes combien ?'],
      ['toi', 'ふたり です。', 'Deux personnes.'],
      ['autre', 'こちら へ どうぞ。', 'Par ici, je vous prie.'],
      ['toi', 'すみません、メニュー を ください。', 'Pardon, la carte, s’il vous plaît.'],
      ['autre', 'はい、どうぞ。', 'Voilà.'],
      ['toi', 'これ を ください。', 'Ceci, s’il vous plaît.'],
      ['autre', 'かしこまりました。', 'Très bien, c’est noté.'],
      ['toi', 'おかいけい おねがいします。', 'L’addition, s’il vous plaît.'],
    ],
    exos: [
      [3, 'reponse', 'ひとつ です。', 'こちら へ どうぞ。', 'Tu viens dîner avec quelqu’un.'],
      [5, 'complete', 'メニュー'],
      [8, 'sens'],
      [9, 'sens'],
    ],
    sais: [
      [3, 'Pour une personne : ひとり です. Pour trois : さんにん です.'],
      [5, 'すみません pour appeler, puis ce que tu veux, puis を ください.'],
      [7, 'Se dit en montrant du doigt, sur la carte ou en vitrine.'],
      [9, 'Pour demander à payer. Souvent, on règle à la caisse, près de la sortie.'],
    ],
  }),
  scene({
    id: 'd-prix',
    t: 'Combien ça coûte ?',
    cle: 'これ は いくら ですか。',
    autre: 'La vendeuse',
    voix: 'jf_gongitsune',
    icone: 'prix',
    lignes: [
      ['toi', 'すみません、これ は いくら ですか。', 'Pardon, c’est combien ?'],
      ['autre', 'せん えん です。', '1 000 yens.'],
      ['toi', 'これ は？', 'Et ça ?'],
      ['autre', 'それ は ごひゃく えん です。', 'Ça, c’est 500 yens.'],
      ['toi', 'じゃあ、これ を ください。', 'Alors je prends ça.'],
      ['toi', 'カード は つかえますか。', 'Je peux payer par carte ?'],
      ['autre', 'はい、つかえます。', 'Oui, bien sûr.'],
      ['autre', 'ありがとう ございます。', 'Merci beaucoup !'],
    ],
    exos: [
      [1, 'complete', 'いくら'],
      [4, 'complete', 'ごひゃく'],
      [5, 'reponse', 'せん えん です。', 'いらっしゃいませ。', 'Ce prix te convient.'],
      [6, 'sens'],
      [2, 'prix'],
    ],
    sais: [
      [1, 'いくら veut dire « combien », pour un prix.'],
      [3, 'En montrant autre chose : pas besoin de répéter toute la question.'],
      [5, 'じゃあ veut dire « alors », « dans ce cas ».'],
      [6, 'つかえますか veut dire « est-ce que je peux utiliser… ? ».'],
    ],
  }),
];

/** Sens de ce qui n'est la réplique exacte d'aucune scène : mauvaises réponses (pour expliquer une erreur) et phrase clé.
 *  @type {Record<string, string>} */
const SENS = {
  'はじめまして。': 'Enchanté(e) !',
  'はい、じょうず です。': 'Oui, je suis doué(e).',
  'こちらこそ。': 'Moi de même.',
  'どういたしまして。': 'Je vous en prie.',
  'ひとつ です。': 'Un seul, pour un objet.',
  'これ は いくら ですか。': 'C’est combien ?',
};

/** @type {Record<string, Scene>} */
const SCENE = Object.fromEntries(SCENES.map(s => [s.id, s]));
/** Réplique → elle-même et sa scène. @type {Record<string, Ligne & { scene: string }>} */
const LIGNE = Object.fromEntries(SCENES.flatMap(s => s.lignes.map(l => [l.id, { ...l, scene: s.id }])));

/** Textes des écrans des dialogues. */
const TD = {
  onglet: 'Dialogues',
  scenes: 'Scènes',
  mots: 'Mots',
  lead: 'De vraies répliques du quotidien : découvre la scène, retiens les phrases clés, puis réponds.',
  ferme: 'Termine « Hiragana · les bases » dans le Parcours pour ouvrir les scènes.',
  askComplete: 'Complète ce que tu entends',
  askSens: 'Que veut dire cette réplique ?',
  askRep: 'Que réponds-tu ?',
  suite: 'Continuer',
  suivant: 'Suivant',
  questions: 'Passer aux questions',
  nomEtapes: 'Étapes de la scène',
  /** Les trois étapes d'une scène, dans l'ordre. */
  etapes: ['Découvre', 'Retiens', 'Réponds'],
  afficher: 'Afficher les traductions',
  masquer: 'Masquer les traductions',
  trou: 'mot à compléter',
  termine: 'Scène terminée',
  /** @param {string} x */
  bonne: x => `La bonne réponse : ${x}`,
  /** Erreur expliquée : ce que veut dire la réplique choisie, ou comment se dit le sens choisi. @param {string} j @param {string} f */
  veutDire: (j, f) => `${j} veut dire « ${f} ».`,
  /** @param {string} f @param {string} j */
  seDit: (f, j) => `« ${f} » se dit ${j}.`,
  /** @param {string} j @param {string} f */
  bonneRep: (j, f) => `Ici, on dit ${j} : « ${f} ».`,
  /** @param {string} f */
  bonSens: f => `Ici, la réplique veut dire « ${f} ».`,
  valider: 'Valider',
  effacer: 'Effacer',
  toi: 'Toi',
  sais: 'Tu sais dire',
  rejouer: 'Rejouer',
  autres: 'Autres scènes',
  /** @param {boolean} miss */
  fin: miss => (miss ? 'Les répliques ratées reviendront dans tes révisions.' : 'Sans faute, bravo !'),
  /** @param {number} n */
  faite: n => (n > 1 ? `Faite ${n} fois` : 'Faite'),
};

export { VOIX_TOI, SCENES, SCENE, LIGNE, SENS, TD };
