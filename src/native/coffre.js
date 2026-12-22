/* ---------- coffre : copie de la progression dans les préférences de l'iPhone ----------
   iOS peut vider le stockage d'une page web quand la place manque ; les préférences de l'appli, jamais, et elles sont
   comprises dans la sauvegarde iCloud de l'iPhone. Chaque sauvegarde y est recopiée ; à l'ouverture, la copie est
   réunie avec le stockage de la page, sans rien perdre. */
import { merge } from '../core/merge.js';
import { KEY, S, readSave, replaceState, saveLocal, surSauvegarde } from '../core/state.js';
import { iphone } from './pont.js';

/** Au-delà, le jeu s'ouvre sans attendre la copie (ms) ; elle est réunie dès qu'elle arrive. */
const ATTENTE = 1500;
/** Lit la copie et la réunit avec la progression d'ici. Vrai si elle a apporté quelque chose. */
async function reunir() {
  const { value } = await iphone('Preferences', 'get', { key: KEY });
  // La copie est lue : à partir d'ici seulement, chaque sauvegarde peut la remplacer. Avant, ou si la lecture échoue,
  // on ne l'écrase jamais : elle est peut-être la seule trace de la progression.
  surSauvegarde(texte => {
    iphone('Preferences', 'set', { key: KEY, value: texte }).catch(() => {});
  });
  let v = null;
  try {
    v = value ? readSave(JSON.parse(value)) : null;
  } catch (e) {} // copie illisible : la prochaine sauvegarde la remplace
  if (v) replaceState(merge(S, v));
  if (v || S.at) saveLocal();
  return !!v;
}
/**
 * À appeler une fois, avant le premier affichage : rend la main quand la copie est réunie, ou après ATTENTE.
 * @param {() => void} enRetard appelée si la copie n'arrive qu'après, pour réafficher la progression retrouvée
 */
async function ouvrirCoffre(enRetard) {
  let ouvert = false;
  const lecture = reunir().then(
    neuf => ouvert && neuf && enRetard(),
    () => {}, // préférences indisponibles : la page garde sa progression, la copie reste intacte
  );
  await Promise.race([lecture, new Promise(ok => setTimeout(ok, ATTENTE))]);
  ouvert = true;
}

export { ouvrirCoffre };
