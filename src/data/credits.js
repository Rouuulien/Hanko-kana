// @ts-check
/* ---------- sources des sons et des tracés, affichées dans Réglages → Sources ----------
   Tout auteur de `audio/sources.json` doit figurer dans un `who`, avec la licence de ses fichiers (test `son-fichiers`). */

/** Détail fichier par fichier : auteur, licence, page d'origine. */
const SOURCES = 'https://github.com/Rouuulien/Hanko-kana/blob/main/audio/sources.json';
const CC = /** @param {string} name @param {string} path */ (name, path) => ({
  name,
  url: `https://creativecommons.org/${path}/deed.fr`,
});
const BY4 = CC('CC BY 4.0', 'licenses/by/4.0'),
  BYSA4 = CC('CC BY-SA 4.0', 'licenses/by-sa/4.0'),
  CC0 = CC('CC0', 'publicdomain/zero/1.0'),
  BYSA3 = CC('CC BY-SA 3.0', 'licenses/by-sa/3.0');

/** @type {{ what: string, who: string, licences: { name: string, url: string, note?: string }[], url: string }[]} */
const CREDITS = [
  {
    what: 'Voix des kana',
    who: 'Fukujinzuke, Lingua Libre (sons recoupés, volume harmonisé)',
    licences: [BY4],
    url: SOURCES,
  },
  {
    what: 'Voix des mots',
    who: 'Fukujinzuke, I JethroBT, Higa4, 葵心 et CKali, Lingua Libre (mêmes retouches)',
    licences: [
      { ...BY4, note: 'Fukujinzuke' },
      { ...BYSA4, note: 'I JethroBT' },
      { ...CC0, note: 'les autres' },
    ],
    url: SOURCES,
  },
  {
    what: 'Voix de synthèse',
    who: 'Kokoro-82M (mots sans enregistrement ; きゃ, ファ… sur un appareil sans voix japonaise)',
    licences: [{ name: 'Apache 2.0', url: 'https://www.apache.org/licenses/LICENSE-2.0' }],
    url: 'https://huggingface.co/hexgrad/Kokoro-82M',
  },
  { what: 'Tracés des kana', who: 'KanjiVG', licences: [BYSA3], url: 'https://kanjivg.tagaini.net' },
];

export { CREDITS };
