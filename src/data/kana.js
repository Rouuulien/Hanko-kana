// @ts-check
/* ---------- données : les 224 kana, unités et leçons ----------
   Les identifiants d'unités (h1…k3) et de leçons (h-a, k-y0…) servent de clés dans la sauvegarde : ne jamais les renommer. */
import { H2K } from '../util.js';
import { NOTIONS } from './notions.js';
import { PLECONS, TP } from './particules.js';
const ROWS = [
  ['a', 'あいうえお', 'a i u e o'],
  ['ka', 'かきくけこ', 'ka ki ku ke ko'],
  ['sa', 'さしすせそ', 'sa shi su se so'],
  ['ta', 'たちつてと', 'ta chi tsu te to'],
  ['na', 'なにぬねの', 'na ni nu ne no'],
  ['ha', 'はひふへほ', 'ha hi fu he ho'],
  ['ma', 'まみむめも', 'ma mi mu me mo'],
  ['ya', 'やゆよ', 'ya yu yo'],
  ['ra', 'らりるれろ', 'ra ri ru re ro'],
  ['wa', 'わをん', 'wa wo n'],
];
const DAK = [
  ['ga', 'がぎぐげご', 'ga gi gu ge go'],
  ['za', 'ざじずぜぞ', 'za ji zu ze zo'],
  ['da', 'だぢづでど', 'da ji zu de do'],
  ['ba', 'ばびぶべぼ', 'ba bi bu be bo'],
  ['pa', 'ぱぴぷぺぽ', 'pa pi pu pe po'],
];
const YB = [
  ['き', 'ky'],
  ['し', 'sh'],
  ['ち', 'ch'],
  ['に', 'ny'],
  ['ひ', 'hy'],
  ['み', 'my'],
  ['り', 'ry'],
  ['ぎ', 'gy'],
  ['じ', 'j'],
  ['び', 'by'],
  ['ぴ', 'py'],
];
/** Katakana étendus (sons étrangers), écrits ici en hiragana puis convertis. Pas de ウォ : il se lirait comme ヲ. */
const EXT = [
  ['fa', 'ふぁ ふぃ ふぇ ふぉ', 'fa fi fe fo', 'F · fa fi fe fo'],
  ['ti', 'てぃ でぃ', 'ti di', 'Ti · di'],
  ['wi', 'うぃ うぇ', 'wi we', 'W · wi we'],
  ['she', 'しぇ じぇ ちぇ', 'she je che', 'Sh · j · ch'],
  ['va', 'ゔぁ ゔぃ ゔ ゔぇ ゔぉ', 'va vi vu ve vo', 'V'],
];
const YS = [
  ['ゃ', 'a'],
  ['ゅ', 'u'],
  ['ょ', 'o'],
];
const YG = [
  [0, 1, 2],
  [3, 4, 5, 6],
  [7, 8],
  [9, 10],
];
const ALT = { shi: ['si'], chi: ['ti'], tsu: ['tu'], fu: ['hu'], ji: ['zi', 'di'], zu: ['du'], wo: ['o'], n: ['nn'] };

/** @typedef {import('../../types/hanko').Item} Item @typedef {import('../../types/hanko').Unit} Unit @typedef {import('../../types/hanko').Lesson} Lesson */
/** @type {Record<string, Item>} */
const ITEMS = {},
  UNITS = [],
  LES = {},
  SL = { h: [], k: [] };
/** Enregistre un kana (converti en katakana si s = 'k') et renvoie son caractère. @type {(s: import('../../types/hanko').Script, ch: string, r: string, al?: string[]) => string} */
const mk = (s, ch, r, al) => {
  const c = s === 'k' ? H2K(ch) : ch;
  ITEMS[c] = { c, r, al: al || ALT[r] || [], s };
  return c;
};
const rowName = id => (id === 'a' ? 'Voyelles' : id === 'wa' ? 'W et N' : 'Ligne ' + id[0].toUpperCase());
for (const s of /** @type {const} */ (['h', 'k'])) {
  const nm = s === 'h' ? 'Hiragana' : 'Katakana';
  const row = (id, ks, rs) => {
    const R = rs.split(' ');
    return { id: s + '-' + id, t: rowName(id), items: [...ks].map((k, i) => mk(s, k, R[i])) };
  };
  const us = [
    { id: s + '1', t: nm + ' · les bases', lessons: ROWS.map(r => row(...r)) },
    { id: s + '2', t: nm + ' · sons voisés', lessons: DAK.map(r => row(...r)) },
    {
      id: s + '3',
      t: nm + ' · combinaisons',
      lessons: YG.map((g, gi) => ({
        id: s + '-y' + gi,
        t: g.map(i => YB[i][1] + 'a').join(' · '),
        items: g.flatMap(i =>
          YS.map(([sm, v]) => {
            const b = YB[i][1],
              al = b === 'sh' ? ['sy' + v] : b === 'ch' ? ['ty' + v, 'cy' + v] : b === 'j' ? ['zy' + v, 'jy' + v] : [];
            return mk(s, YB[i][0] + sm, b + v, al);
          }),
        ),
      })),
    },
  ];
  /** Leçon de notion : aucun kana, ses fiches et ses mots sont dans NOTIONS. @param {string} id @returns {Lesson} */
  const notion = id => ({ id, t: NOTIONS[id].t, items: [], notion: true, g: NOTIONS[id].g });
  if (s === 'h') {
    us.push({ id: 'h4', t: 'Hiragana · lire des mots', lessons: ['h-sokuon', 'h-part', 'h-long'].map(notion) });
    // particules : leur sens (fiches et phrases à trou, src/data/particules.js) ; identifiants gardés dans S.done
    us.push({
      id: 'hp',
      t: TP.unite,
      lessons: PLECONS.map(l => ({ id: l.id, t: TP.lecon(l.t), items: [], notion: true, part: true, g: l.g })),
    });
  }
  if (s === 'k')
    us.push({
      id: 'k4',
      t: 'Katakana · sons étrangers',
      lessons: EXT.map(([id, ks, rs, t]) => {
        const R = rs.split(' ');
        return { id: 'k-' + id, t, items: ks.split(' ').map((k, i) => mk(s, k, R[i])) };
      }).concat(notion('k-bar')),
    });
  for (const u of us) {
    u.s = s;
    for (const l of u.lessons) {
      l.u = u;
      l.s = s;
      l.idx = SL[s].length;
      SL[s].push(l);
      LES[l.id] = l;
    }
    UNITS.push(u);
  }
}
const UN = Object.fromEntries(UNITS.map(u => [u.id, u]));
/** @param {Unit} u */
const unitItems = u => u.lessons.flatMap(l => l.items);
const TOTAL = Object.keys(ITEMS).length;
/** Kana qui se lisent comme un autre de la même écriture (じ/ぢ, ず/づ) → leur ligne : « ligne Z », « ligne D ». */
const CUE = /** @type {Record<string, string>} */ ({});
for (const l of Object.values(LES))
  for (const c of l.items)
    if (Object.values(ITEMS).some(x => x.c !== c && x.s === ITEMS[c].s && x.r === ITEMS[c].r))
      CUE[c] = 'l' + l.t.slice(1);
/** Précision à ajouter à la lecture pour savoir quel kana tracer ('' si la lecture suffit). @param {string} c */
const lineCue = c => CUE[c] || '';

export { ROWS, DAK, EXT, YB, YS, YG, ALT, ITEMS, UNITS, LES, SL, UN, unitItems, TOTAL, lineCue };
