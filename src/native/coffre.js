/* ---------- coffre : copie de la progression dans les préférences de l'iPhone ----------
   iOS peut vider le stockage d'une page web quand la place manque ; les préférences de l'appli, jamais, et elles sont
   comprises dans la sauvegarde iCloud de l'iPhone. Chaque sauvegarde y est recopiée ; à l'ouverture, la copie est
   réunie avec le stockage de la page, sans rien perdre. */
import { merge } from '../core/merge.js';
import { KEY, S, readSave, replaceState, saveLocal, surSauvegarde } from '../core/state.js';
import { iphone } from './pont.js';

/** Au-delà, le jeu s'ouvre sans attendre la copie (ms). */
const ATTENTE = 1500;
/** À appeler une fois, avant le premier affichage. */
async function ouvrirCoffre() {
  try {
    const { value } = await Promise.race([
      iphone('Preferences', 'get', { key: KEY }),
      new Promise((_, ko) => setTimeout(ko, ATTENTE, new Error('préférences trop lentes'))),
    ]);
    const v = value ? readSave(JSON.parse(value)) : null;
    if (v) {
      replaceState(merge(S, v));
      saveLocal();
    }
  } catch (e) {} // copie absente ou illisible : la page garde la sienne
  surSauvegarde(texte => {
    iphone('Preferences', 'set', { key: KEY, value: texte }).catch(() => {});
  });
}

export { ouvrirCoffre };
