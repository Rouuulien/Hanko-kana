// @ts-check
/* ---------- records (Pinceau, Rafale) : quel résultat remplace le record en place ---------- */
/**
 * `v` bat-il le record `p` de la clé `k` ? Un autre nombre de kana remplace toujours (réglages changés).
 * Pinceau : la justesse passe avant la vitesse (un tracé faux ne fait pas gagner de temps). Rafale paquet : le
 * temps (une erreur oblige à refaire le kana) ; Rafale chrono : les kana justes par minute.
 * @param {string} k @param {import('../../types/hanko').Best} v @param {import('../../types/hanko').Best | undefined} p
 * @returns {boolean}
 */
function beats(k, v, p) {
  if (!p) return true;
  if (v.ms == null) return (v.kpm || 0) > (p.kpm || 0);
  if (p.n !== v.n || p.ms == null) return true;
  if (k.startsWith('brush-') && v.acc !== p.acc) return (v.acc || 0) > (p.acc || 0);
  return v.ms < p.ms;
}
export { beats };
