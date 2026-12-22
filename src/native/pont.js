/* ---------- pont vers l'iPhone : présent seulement dans l'appli (natif/, Capacitor) ----------
   Le site et l'appli partagent tout le code. Dans l'appli, Capacitor pose `window.Capacitor` avant le jeu : aucune
   bibliothèque n'est importée ici, et le site ne change pas. */
const C = /** @type {any} */ (globalThis).Capacitor;
/** Vrai dans l'appli iPhone, faux sur le site et dans la version claude.ai. */
const natif = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
/**
 * Appelle une fonction de l'iPhone. Rejette hors de l'appli, ou si l'iPhone refuse.
 * @param {string} plugin @param {string} methode @param {object} [options] @returns {Promise<any>}
 */
const iphone = async (plugin, methode, options = {}) => {
  if (!natif) throw new Error('hors de l’appli iPhone');
  return C.nativePromise(plugin, methode, options);
};

export { natif, iphone };
