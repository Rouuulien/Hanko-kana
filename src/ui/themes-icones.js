/* ---------- icônes des thèmes de mots : trait à l'encre et un accent du rouge de Koï, comme celles des scènes ---------- */
/** @param {string} d */
const ic = d =>
  `<svg class="ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const AC = 'stroke="var(--ac)"';

/** Identifiant de thème (src/data/themes.js) → son icône. @type {Record<string, string>} */
const ICONES_THEMES = {
  saluer: ic(
    `<path d="M4 7h15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><path d="M24 12h4a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-1v4l-5-4h-6"/><path d="M8 12.5h7" ${AC}/>`,
  ),
  table: ic(`<path d="M4 16h24a12 10 0 0 1-24 0z"/><path d="M11 26h10"/><path d="M14 4l6 10M19 3l4 11" ${AC}/>`),
  boissons: ic(
    `<path d="M6 11h17v8a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7z"/><path d="M23 13h2a4 4 0 0 1 0 8h-2.5"/><path d="M11 7V4M17 7V4" ${AC}/>`,
  ),
  restaurant: ic(
    `<rect x="7" y="4" width="18" height="24" rx="2"/><path d="M12 15h8M12 19h8M12 23h5"/><path d="M12 10h8" ${AC}/>`,
  ),
  courses: ic(`<path d="M4 12h24l-3 14H7z"/><path d="M10 12l5-7M22 12l-5-7" ${AC}/>`),
  payer: ic(`<circle cx="16" cy="16" r="12"/><path d="M11.5 10l4.5 6 4.5-6M16 16v7M12.5 17.5h7M12.5 20.5h7" ${AC}/>`),
  deplacer: ic(
    `<rect x="7" y="4" width="18" height="19" rx="4"/><path d="M7 15h18M10 28l2.5-5M22 28l-2.5-5"/><path d="M12 9.5h8" ${AC}/>`,
  ),
  ville: ic(
    `<path d="M4 27V13h9v14M13 27V6h9v21M22 27V16h6v11M2 27h28"/><path d="M17.5 11v.1M17.5 16v.1M17.5 21v.1" ${AC} stroke-width="2.6"/>`,
  ),
  voyage: ic(
    `<rect x="5" y="10" width="22" height="16" rx="3"/><path d="M12 10V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3"/><path d="M11 15v6M21 15v6" ${AC}/>`,
  ),
  compter: ic(
    `<path d="M4 12.5L7.5 10v12M12.5 13a3 3 0 1 1 5.5 1.7L12.5 22H18"/><path d="M23 10h5.5L25.5 14.5a3.7 3.7 0 1 1-3 6" ${AC}/>`,
  ),
  gens: ic(
    `<circle cx="12" cy="11" r="4.5"/><path d="M3.5 26a8.5 8.5 0 0 1 17 0"/><path d="M21 7.5a4 4 0 0 1 0 7.5M24 19a8 8 0 0 1 4.5 7" ${AC}/>`,
  ),
  corps: ic(
    `<path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8-13-8-13-8z"/><circle cx="16" cy="16" r="3.6" fill="var(--ac)" stroke="none"/>`,
  ),
  maison: ic(`<path d="M4 15L16 5l12 10M7 13v14h18V13"/><path d="M13 27v-8h6v8" ${AC}/>`),
  habits: ic(`<path d="M11 5L4 9l3 6 3-1.5V27h12V13.5l3 1.5 3-6-7-4"/><path d="M11 5a5 5 0 0 0 10 0" ${AC}/>`),
  nature: ic(`<path d="M2 26L12 9l6 10 4-6 8 13z"/><circle cx="24" cy="7" r="2.6" fill="var(--ac)" stroke="none"/>`),
  animaux: ic(
    `<path d="M6 6l5 4a14 14 0 0 1 10 0l5-4v12a10 9 0 0 1-20 0z"/><path d="M12 16v.1M20 16v.1" stroke-width="2.6"/><path d="M14.5 21l1.5 1.5 1.5-1.5" ${AC}/>`,
  ),
  ciel: ic(
    `<path d="M9 26h13a5.5 5.5 0 0 0 .5-11A8 8 0 0 0 7.5 17 4.6 4.6 0 0 0 9 26z"/><path d="M21 6V3.5M27 9l1.8-1.8M28.5 15H31M24 10.5a5 5 0 0 1 2.5 4" ${AC}/>`,
  ),
  ecole: ic(
    `<path d="M16 9v17M16 9C13 6.5 8 6 3 6.5V24c5-.5 10 0 13 2 3-2 8-2.5 13-2V6.5C24 6 19 6.5 16 9z"/><path d="M7 12c2 0 3.5.3 5 1M7 17c2 0 3.5.3 5 1" ${AC}/>`,
  ),
  loisirs: ic(
    `<path d="M12 24V7l14-3v17"/><circle cx="8.5" cy="24" r="3.5"/><circle cx="22.5" cy="21" r="3.5" fill="var(--ac)" stroke="none"/>`,
  ),
  decrire: ic(
    `<path d="M16 4c7 0 12 4.5 12 10.5 0 4-3 5.5-6 5.5h-3c-3 0-2 3-1.5 4.5S17 28 15 28C9 28 4 23 4 16.5S9 4 16 4z"/><path d="M10 13v.1M16 9.5v.1M22 13v.1" ${AC} stroke-width="3"/>`,
  ),
  quotidien: ic(`<circle cx="16" cy="16" r="12"/><path d="M16 9v7l5 3" ${AC}/>`),
};

export { ICONES_THEMES };
