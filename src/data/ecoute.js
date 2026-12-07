// @ts-check
/* ---------- données : l'écoute (docs/superpowers/specs/2026-12-07-ecoute-design.md) ----------
   Kana qui sonnent proche (piège de « Quel kana entends-tu ? »), paires de mots qui ne diffèrent qu'à l'oreille
   (« Quel mot entends-tu ? », Duels à l'oreille), fiche « À l'oreille » des leçons de notion et textes des écrans.
   Les mots des paires ne vont pas dans words.js : leurs sons ont leur propre clé ('~' + mot), tous d'une seule voix. */
const ja = (/** @type {string} */ s) => `<span lang="ja">${s}</span>`;

/** @typedef {'tsu' | 'long' | 'yoon' | 'bar'} Sorte */
/** @typedef {'h-sokuon' | 'h-long' | 'k-bar'} LeconE */
/** Une paire de mots : `k[0]` le mot court, `k[1]` le long (un temps de plus), `f` leurs sens. */
/** @typedef {{ k: [string, string], f: [string, string], sorte: Sorte, l: LeconE }} Paire */

/** Kana qui sonnent proche sans se ressembler, avec ce qui les distingue à l'oreille. @type {{ k: [string, string], hint: string }[]} */
const SONS = [
  {
    k: ['す', 'つ'],
    hint: `${ja('つ')} commence par un petit t : « tsu », comme dans « tsar ». ${ja('す')} est un simple s.`,
  },
  { k: ['し', 'ち'], hint: `${ja('ち')} claque : « tchi », comme dans « tchèque ». ${ja('し')} reste doux, sans t.` },
  {
    k: ['ら', 'だ'],
    hint: `${ja('ら')} : la langue tape une fois derrière les dents, presque un d léger. ${ja('だ')} appuie franchement.`,
  },
  {
    k: ['ふ', 'ほ'],
    hint: `${ja('ふ')} : on souffle entre les lèvres presque fermées. ${ja('ほ')} : un h ouvert, puis o.`,
  },
  {
    k: ['し', 'ひ'],
    hint: `${ja('ひ')} : un h soufflé, la langue haute près du palais. ${ja('し')} : un « ch » doux, comme dans « chips ».`,
  },
];

/** @type {Paire[]} */
const PAIRES = [
  { k: ['きて', 'きって'], f: ['viens', 'timbre'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['おと', 'おっと'], f: ['son, bruit', 'mari'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['さか', 'さっか'], f: ['pente', 'écrivain'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['ねこ', 'ねっこ'], f: ['chat', 'racine'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['かこ', 'かっこ'], f: ['passé', 'parenthèses'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['おばさん', 'おばあさん'], f: ['tante', 'grand-mère'], sorte: 'long', l: 'h-long' },
  { k: ['おじさん', 'おじいさん'], f: ['oncle', 'grand-père'], sorte: 'long', l: 'h-long' },
  { k: ['ゆき', 'ゆうき'], f: ['neige', 'courage'], sorte: 'long', l: 'h-long' },
  { k: ['とり', 'とおり'], f: ['oiseau', 'rue'], sorte: 'long', l: 'h-long' },
  { k: ['いえ', 'いいえ'], f: ['maison', 'non'], sorte: 'long', l: 'h-long' },
  { k: ['へや', 'へいや'], f: ['chambre', 'plaine'], sorte: 'long', l: 'h-long' },
  { k: ['くき', 'くうき'], f: ['tige', 'air'], sorte: 'long', l: 'h-long' },
  { k: ['びょういん', 'びよういん'], f: ['hôpital', 'salon de coiffure'], sorte: 'yoon', l: 'h-long' },
  { k: ['じゅう', 'じゆう'], f: ['dix', 'liberté'], sorte: 'yoon', l: 'h-long' },
  { k: ['きょう', 'きよう'], f: ['aujourd’hui', 'adroit'], sorte: 'yoon', l: 'h-long' },
  { k: ['ビル', 'ビール'], f: ['immeuble', 'bière'], sorte: 'bar', l: 'k-bar' },
  { k: ['ハト', 'ハート'], f: ['pigeon', 'cœur'], sorte: 'bar', l: 'k-bar' },
  { k: ['セル', 'セール'], f: ['cellule', 'soldes'], sorte: 'bar', l: 'k-bar' },
];

/** Mot d'une paire → son sens et sa paire. @type {Record<string, { j: string, f: string, p: Paire }>} */
const MOT_E = {};
for (const p of PAIRES) p.k.forEach((j, i) => (MOT_E[j] = { j, f: p.f[i], p }));

/** Ce qui change à l'oreille, par sorte de paire. @type {Record<Sorte, string>} */
const SORTE = {
  tsu: `${ja('っ')} : un petit silence avant la consonne, comme un temps retenu.`,
  long: 'Voyelle longue : le son est tenu deux temps au lieu d’un.',
  yoon: `Petit ${ja('ゃ ゅ ょ')} : il se fond dans le kana d’avant en un seul temps ; en grand, il compte un temps de plus.`,
  bar: `${ja('ー')} : la voyelle d’avant est tenue deux temps.`,
};

/** Fiche « À l'oreille » ajoutée aux leçons de notion : texte et paire à écouter. @type {Record<LeconE, { x: string, k: [string, string] }>} */
const CARTE = {
  'h-sokuon': {
    x: `À l’oreille, ${ja('っ')} s’entend comme un petit silence : le mot prend un temps de plus. Écoute la différence :`,
    k: ['きて', 'きって'],
  },
  'h-long': {
    x: 'À l’oreille, une voyelle longue se tient deux temps, et le mot change de sens. Écoute la différence :',
    k: ['おばさん', 'おばあさん'],
  },
  'k-bar': {
    x: `À l’oreille, ${ja('ー')} tient la voyelle d’avant deux temps, et le mot change. Écoute la différence :`,
    k: ['ビル', 'ビール'],
  },
};

/** Textes des écrans de l'écoute. */
const TE = {
  oeil: 'À l’œil',
  oreille: 'À l’oreille',
  leadOreille: 'Un son, deux écritures : touche ce que tu entends.',
  askMot: 'Quel mot entends-tu ?',
  askDuel: 'Duel · qu’entends-tu ?',
  diff: 'Écoute la différence',
  entendu: (/** @type {string} */ j, /** @type {string} */ f) => `Tu as entendu ${ja(j)}, « ${f} ».`,
  confondu: (/** @type {string} */ c) =>
    `Tu l’as confondu à l’oreille avec ${ja(c)} : ils iront dans tes duels à l’oreille.`,
  sansSon: 'Les sons ne sont pas disponibles sur cet appareil pour le moment.',
  sansReglage: 'Active les exercices d’écoute dans Réglages pour jouer à l’oreille.',
  sansPaire: `Apprends d’abord des kana qui sonnent proche, comme ${ja('す')} et ${ja('つ')}, ou fais la leçon « Le petit ${ja('っ')} ».`,
  finDuel: (/** @type {boolean} */ miss) =>
    miss ? 'Ces paires reviendront dans tes prochains duels à l’oreille.' : 'Sans faute : ton oreille est fine.',
};

export { SONS, PAIRES, MOT_E, SORTE, CARTE, TE };
