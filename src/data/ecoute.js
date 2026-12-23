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

/** Le r japonais, battu, s'entend presque comme un d. @param {string} r @param {string} d */
const battu = (r, d) =>
  `${ja(r)} : la langue tape une fois derrière les dents, presque un d léger. ${ja(d)} appuie franchement.`;
/** Le h, qui n'existe pas en français, se perd facilement. @param {string} h @param {string} v */
const souffle = (h, v) =>
  `${ja(h)} commence par un souffle, comme quand tu embues une vitre. ${ja(v)} attaque directement la voyelle.`;

/** Kana qui sonnent proche sans se ressembler, avec ce qui les distingue à l'oreille. @type {{ k: [string, string], hint: string }[]} */
const SONS = [
  {
    k: ['す', 'つ'],
    hint: `${ja('つ')} commence par un petit t : « tsu », comme dans « tsar ». ${ja('す')} est un simple s.`,
  },
  { k: ['し', 'ち'], hint: `${ja('ち')} claque : « tchi », comme dans « tchèque ». ${ja('し')} reste doux, sans t.` },
  { k: ['ら', 'だ'], hint: battu('ら', 'だ') },
  { k: ['れ', 'で'], hint: battu('れ', 'で') },
  { k: ['ろ', 'ど'], hint: battu('ろ', 'ど') },
  {
    k: ['ふ', 'ほ'],
    hint: `${ja('ふ')} : on souffle entre les lèvres presque fermées. ${ja('ほ')} : un h ouvert, puis o.`,
  },
  { k: ['は', 'あ'], hint: souffle('は', 'あ') },
  { k: ['へ', 'え'], hint: souffle('へ', 'え') },
  { k: ['ほ', 'お'], hint: souffle('ほ', 'お') },
  { k: ['ほ', 'を'], hint: souffle('ほ', 'を') },
  {
    k: ['し', 'ひ'],
    hint: `${ja('ひ')} : un h soufflé, la langue haute près du palais. ${ja('し')} : un « ch » doux, comme dans « chips ».`,
  },
];

/** Sons de kana enregistrés par une personne (Lingua Libre, Fukujinzuke), en hiragana ; les autres sont de synthèse
 *  (audio/sources.json), que Kokoro dit mal : la voix de l'appareil les dit à sa place (parAppareil, src/core/sound.js), et
 *  ils sont hors des Duels à l'oreille. Deux adversaires sont toujours de la même voix. */
const ENREGISTRES = new Set([
  ...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん',
  ...'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ',
  'ちゃ',
]);

/** Mots sans enregistrement que la synthèse dit mal malgré tout (vérifié par transcription, audio/README.md) : la voix de
 *  l'appareil les dit d'abord, et ils ne sont jamais une question à l'oreille. */
const MOTS_DOUTEUX = new Set(['こんにゃく', 'みゃく', 'キウイ', 'ヒーター']);

/** Voyelles telles qu'un francophone les lit. */
const VOYELLE = { a: 'a', i: 'i', u: 'ou', e: 'é', o: 'o' };

/** Aide d'un Duel à l'oreille hors des groupes de SONS, selon ce qui sépare les deux kana. */
const AIDE = {
  /** @param {string} sourd @param {string} sonore */
  gorge: (sourd, sonore) =>
    `${ja(sonore)} : la gorge vibre, pose la main sur ton cou pour le sentir. ${ja(sourd)} : seulement de l’air.`,
  /** @param {string} h @param {string} b */
  levres: (h, b) =>
    `${ja(b)} : les lèvres se ferment, et la gorge vibre. ${ja(h)} : un simple souffle, sans fermer les lèvres.`,
  /** @param {string} u @param {string} o */
  uo: (u, o) => `${ja(u)} : les lèvres restent détendues, à peine arrondies. ${ja(o)} : la bouche s’arrondit bien.`,
  /** @param {string} i @param {string} e */
  ie: (i, e) =>
    `${ja(i)} : les lèvres s’étirent, comme pour sourire. ${ja(e)} : la bouche s’ouvre un peu plus, entre « é » et « è ».`,
  /** @param {string} n @param {string} m */
  nm: (n, m) =>
    `${ja(m)} : les lèvres se ferment. ${ja(n)} : la langue touche derrière les dents, les lèvres restent ouvertes.`,
  /** @param {string} y @param {string} w */
  yw: (y, w) => `${ja(y)} : un « y », comme dans « yaourt ». ${ja(w)} : un « ou », comme dans « ouate ».`,
  /** @param {string} n @param {string} mu */
  nmu: (n, mu) =>
    `${ja(n)} : un son du nez, tenu, sans voyelle après. ${ja(mu)} : les lèvres se ferment, puis un petit « ou ».`,
  /** @param {string} sh @param {string} ch */
  shch: (sh, ch) => `${ja(ch)} claque : « tch », comme dans « tchèque ». ${ja(sh)} reste doux, sans t.`,
  /** @param {string} a @param {string} b @param {string} va @param {string} vb */
  autre: (a, b, va, vb) => `${ja(a)} finit en « ${va} », ${ja(b)} en « ${vb} » : même début, écoute la voyelle.`,
};

/** Paires enregistrées par une même personne (Lingua Libre, voir scripts/audio/titres-ecoute.json). @type {Paire[]} */
const PAIRES = [
  { k: ['おと', 'おっと'], f: ['son, bruit', 'mari'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['あか', 'あっか'], f: ['rouge', 'aggravation'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['いしょう', 'いっしょう'], f: ['costume', 'toute la vie'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['いたい', 'いったい'], f: ['ça fait mal', 'mais enfin ?'], sorte: 'tsu', l: 'h-sokuon' },
  { k: ['おばさん', 'おばあさん'], f: ['tante', 'grand-mère'], sorte: 'long', l: 'h-long' },
  { k: ['ゆき', 'ゆうき'], f: ['neige', 'courage'], sorte: 'long', l: 'h-long' },
  { k: ['とり', 'とおり'], f: ['oiseau', 'rue'], sorte: 'long', l: 'h-long' },
  { k: ['いえ', 'いいえ'], f: ['maison', 'non'], sorte: 'long', l: 'h-long' },
  { k: ['ふくろ', 'ふくろう'], f: ['sac', 'hibou'], sorte: 'long', l: 'h-long' },
  { k: ['おかし', 'おかしい'], f: ['gâteaux, friandises', 'bizarre, drôle'], sorte: 'long', l: 'h-long' },
  { k: ['じゅう', 'じゆう'], f: ['dix', 'liberté'], sorte: 'yoon', l: 'h-long' },
  { k: ['かれ', 'カレー'], f: ['il, lui', 'curry'], sorte: 'bar', l: 'k-bar' },
  { k: ['さっか', 'サッカー'], f: ['écrivain', 'football'], sorte: 'bar', l: 'k-bar' },
  { k: ['かど', 'カード'], f: ['coin, angle', 'carte'], sorte: 'bar', l: 'k-bar' },
  { k: ['うる', 'ウール'], f: ['vendre', 'laine'], sorte: 'bar', l: 'k-bar' },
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
    k: ['おと', 'おっと'],
  },
  'h-long': {
    x: 'À l’oreille, une voyelle longue se tient deux temps, et le mot change de sens. Écoute la différence :',
    k: ['おばさん', 'おばあさん'],
  },
  'k-bar': {
    x: `À l’oreille, ${ja('ー')} tient la voyelle d’avant deux temps, et le mot change. Écoute la différence :`,
    k: ['かれ', 'カレー'],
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
  confAbord: 'Tes confusions d’abord',
  paires: (/** @type {boolean} */ puis) => (puis ? 'Puis tes paires' : 'Tes paires'),
  entendu: (/** @type {string} */ j, /** @type {string} */ f) => `Tu as entendu ${ja(j)}, « ${f} ».`,
  confondu: (/** @type {string} */ c) =>
    `Tu l’as confondu à l’oreille avec ${ja(c)} : ils iront dans tes duels à l’oreille.`,
  sansSon: 'Les sons ne sont pas disponibles sur cet appareil pour le moment.',
  sansReglage: 'Active les exercices d’écoute dans Réglages pour jouer à l’oreille.',
  sansPaire: `Apprends d’abord des kana qui sonnent proche, comme ${ja('す')} et ${ja('つ')}, ou fais la leçon « Le petit ${ja('っ')} ».`,
  finDuel: (/** @type {boolean} */ miss) =>
    miss ? 'Ces paires reviendront dans tes prochains duels à l’oreille.' : 'Sans faute : ton oreille est fine.',
};

export { SONS, ENREGISTRES, MOTS_DOUTEUX, VOYELLE, AIDE, PAIRES, MOT_E, SORTE, CARTE, TE };
