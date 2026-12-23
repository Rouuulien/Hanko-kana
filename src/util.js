// @ts-check
/* Petits utilitaires : tirage au hasard, échappement HTML, conversion hiragana ↔ katakana. */
/** Copie mélangée (Fisher-Yates) avec le tirage `rnd` (reproductible en test). @template T @param {T[]} a @param {() => number} rnd @returns {T[]} */
const shuffleWith = (a, rnd) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** Copie mélangée (Fisher-Yates). @template T @param {T[]} a @returns {T[]} */
const shuffle = a => shuffleWith(a, Math.random);
/** Élément au hasard. @template T @param {T[]} a @returns {T} */
const pick = a => a[Math.floor(Math.random() * a.length)];
/** Échappe une valeur pour l'insérer dans du HTML. @param {unknown} s */
const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c =>
      /** @type {Record<string, string>} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
/**
 * Typographie française d'un HTML affiché : espace insécable après « et avant » : ; ! ? %, pour qu'un signe ne passe
 * jamais seul à la ligne. Les attributs et le contenu des champs de texte (code de secours) ne sont pas touchés.
 * @param {string} h
 */
const insecables = h =>
  h.replace(/(<textarea[^>]*)?(^|>)([^<]+)/g, (m, champ, d, t) =>
    champ ? m : d + t.replace(/« /g, '«\u00a0').replace(/ (?=[»:;!?%])/g, '\u00a0'),
  );
/** Japonais d'un texte de données balisé pour la police japonaise. @param {string} s */
const jaTxt = s => s.replace(/[\u3041-\u30ff]+(?: [\u3041-\u30ff]+)*/g, m => `<span lang="ja">${m}</span>`);
/** Hiragana → katakana (les autres caractères sont gardés). @param {string} s */
const H2K = s =>
  [...s]
    .map(c => {
      const n = c.charCodeAt(0);
      return n >= 0x3041 && n <= 0x3096 ? String.fromCharCode(n + 0x60) : c;
    })
    .join('');
/** Katakana → hiragana. @param {string} s */
const K2H = s =>
  [...s]
    .map(c => {
      const n = c.charCodeAt(0);
      return n >= 0x30a1 && n <= 0x30f6 ? String.fromCharCode(n - 0x60) : c;
    })
    .join('');

/** Valeur gardée sous `k` dans `m`, créée par `make` si absente ; au plus `max` entrées, la moins récemment
 *  demandée part en premier.
 *  @template V @param {Map<string, V>} m @param {string} k @param {() => V} make @param {number} max @returns {V} */
const remember = (m, k, make, max) => {
  const v = m.has(k) ? /** @type {V} */ (m.get(k)) : make();
  m.delete(k);
  m.set(k, v);
  while (m.size > max) m.delete(/** @type {string} */ (m.keys().next().value));
  return v;
};

export { shuffle, shuffleWith, pick, esc, insecables, jaTxt, H2K, K2H, remember };
