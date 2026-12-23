// @ts-check
/* ---------- données : les prix de « Quel prix entends-tu ? » ----------
   Par réplique qui donne un prix : les nombres que sa scène fait entendre (`dits`, connus sans les avoir appris dans
   « Compter ») et les prix qu'elle peut annoncer. Un prix a son fichier de son, dit par la voix de la scène : en ajouter
   un demande de le fabriquer (audio/README.md). Les prix sont ronds ; 3 000 et 8 000, irréguliers, n'y sont pas.
   Conception : docs/superpowers/specs/2026-12-23-nombres-et-prix-design.md. */

/** @type {Record<string, { dits: string[], prix: number[] }>} */
const PRIX = {
  'd-konbini-06': {
    dits: ['ろっぴゃく', 'はちじゅう'],
    prix: [
      120, 150, 180, 240, 290, 320, 360, 450, 480, 540, 580, 600, 680, 730, 750, 860, 890, 920, 980, 1080, 1200, 1350,
    ],
  },
  'd-prix-02': {
    dits: ['せん', 'ごひゃく'],
    prix: [
      500, 800, 900, 1000, 1200, 1500, 1600, 1800, 2000, 2400, 2500, 2800, 4500, 5000, 5600, 7200, 9800, 10000, 12000,
      15000,
    ],
  },
};

/** Textes de la question. */
const TX = {
  ask: 'Quel prix entends-tu ?',
  /** @param {string} n prix en chiffres */
  yens: n => `${n} yens.`,
  /** Le prix découpé en ses nombres. @param {{ j: string, n: string }[]} ms @param {string} n */
  decoupe: (ms, n) => {
    const xs = ms.map(m => (ms.length > 1 ? `${m.j} (${m.n})` : m.j));
    return `${xs.length > 1 ? `${xs.slice(0, -1).join(', ')} et ${xs[xs.length - 1]}` : xs[0]} : ${n} yens.`;
  },
  /** Le prix choisi à tort. @param {string} n @param {string} j */
  seDit: (n, j) => `${n} se dit ${j}.`,
};

export { PRIX, TX };
