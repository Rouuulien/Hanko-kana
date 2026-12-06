// @ts-check
/* ---------- objectif du jour : temps actif par jour, sceau du jour atteint, semaine ----------
   Voir docs/superpowers/specs/2026-12-06-objectif-du-jour-design.md. Le temps est compté par src/ui/actif.js.
   S.goal : minutes par jour (null : jamais choisi, 0 : pas d'objectif) ; S.days : secondes actives par jour
   (60 derniers jours) ; S.stamps : jours où l'objectif a été atteint, figés une fois gagnés. */

/** Écrans d'exercice : fiche de leçon, quiz (leçon, test, révision, Duels), partie de Rafale, partie de Pinceau. */
const EXERCICE = ['cards', 'quiz', 'rush', 'brush'];
/** Un geste (toucher, touche) compte pendant 30 s : une appli laissée ouverte sur une question ne remplit rien. */
const GESTE_MS = 30000;
/**
 * Vrai si un pas de temps compte : écran d'exercice, page visible, dernier geste il y a 30 s au plus.
 * @param {string} vue @param {boolean} visible @param {number} maintenant @param {number} geste
 */
const compte = (vue, visible, maintenant, geste) => EXERCICE.includes(vue) && visible && maintenant - geste <= GESTE_MS;

/** Nombre de jours de temps actif gardés dans S.days (les sceaux, eux, restent tous). */
const GARDE_JOURS = 60;
const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const NOMS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

/** Numéro du jour d'une date « AAAA-MM-JJ » (calcul en UTC : pas de décalage d'heure d'été). @param {string} d */
const num = d => Date.parse(d + 'T00:00:00Z') / 864e5;
/** Date « AAAA-MM-JJ » d'un numéro de jour. @param {number} n */
const date = n => new Date(n * 864e5).toISOString().slice(0, 10);

/**
 * Ajoute `s` secondes actives au jour `jour`, élague les jours trop anciens et pose le sceau du jour si l'objectif
 * est atteint. Renvoie vrai seulement quand le sceau vient d'être posé.
 * @param {import('../../types/hanko').State} S @param {string} jour @param {number} s
 */
function credit(S, jour, s) {
  S.days[jour] = (S.days[jour] || 0) + s;
  const n = num(jour);
  for (const k of Object.keys(S.days)) if (!(n - num(k) <= GARDE_JOURS)) delete S.days[k];
  if (S.goal && S.goal > 0 && !S.stamps[jour] && S.days[jour] >= S.goal * 60) {
    S.stamps[jour] = true;
    return true;
  }
  return false;
}

/** Minutes actives entières du jour. @param {import('../../types/hanko').State} S @param {string} jour */
const minutes = (S, jour) => Math.floor((S.days[jour] || 0) / 60);

/**
 * Semaine du lundi au dimanche qui contient `jour`.
 * @param {import('../../types/hanko').State} S @param {string} jour
 * @returns {{ jour: string, lettre: string, nom: string, sceau: boolean, auj: boolean, futur: boolean }[]}
 */
function semaine(S, jour) {
  const n = num(jour),
    lundi = n - ((new Date(n * 864e5).getUTCDay() + 6) % 7);
  return LETTRES.map((lettre, i) => {
    const d = date(lundi + i);
    return { jour: d, lettre, nom: NOMS[i], sceau: S.stamps[d] === true, auj: d === jour, futur: d > jour };
  });
}

export { EXERCICE, GARDE_JOURS, GESTE_MS, compte, credit, minutes, semaine };
