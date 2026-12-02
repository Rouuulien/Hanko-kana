// @ts-check
/* ---------- sources des sons et des tracés, affichées dans Réglages → Sources ----------
   Tout auteur de `audio/sources.json` doit figurer dans un `who` (test `son-fichiers`). */

/** @type {{ what: string, who: string, licence: string, url: string }[]} */
const CREDITS = [
  {
    what: 'Voix des kana',
    who: 'Fukujinzuke, Lingua Libre (sons recoupés, volume harmonisé)',
    licence: 'CC BY 4.0',
    url: 'https://lingualibre.org',
  },
  {
    what: 'Voix des mots',
    who: 'Fukujinzuke, I JethroBT, Higa4, 葵心 et CKali, Lingua Libre (mêmes retouches)',
    licence: 'CC BY 4.0 (Fukujinzuke), CC BY-SA 4.0 (I JethroBT), CC0 (les autres)',
    url: 'https://lingualibre.org',
  },
  {
    what: 'Voix de synthèse',
    who: 'Kokoro-82M (きゃ, ファ… et autres mots)',
    licence: 'Apache 2.0',
    url: 'https://huggingface.co/hexgrad/Kokoro-82M',
  },
  { what: 'Tracés des kana', who: 'KanjiVG', licence: 'CC BY-SA 3.0', url: 'https://kanjivg.tagaini.net' },
];

export { CREDITS };
