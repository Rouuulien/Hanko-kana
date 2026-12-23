// @ts-check
/* ---------- état : l'objet de progression S et sa sauvegarde locale ----------
   Règles (voir CLAUDE.md) : clé hanko-kana-v1 immuable ; évolutions de S uniquement additives (nouveau champ = valeur par défaut dans fresh()).
   S est un objet unique, jamais réaffecté : pour le remplacer entièrement, passer par replaceState(). */
/** @typedef {import('../../types/hanko').State} State @typedef {import('../../types/hanko').SavedState} SavedState */
/** Clé de la sauvegarde locale : ne jamais la changer. */
const KEY = 'hanko-kana-v1';
/** Copie d'une sauvegarde que le jeu n'a pas su lire, mise de côté avant que la clé du jeu ne soit réécrite. */
const ILLISIBLE = 'hanko-kana-v1-illisible';
/** État neuf : valeur par défaut de chaque champ. @returns {State} */
const fresh = () => ({
  learned: {},
  done: {},
  tests: {},
  xp: 0,
  streak: 0,
  last: '',
  today: '',
  todayXp: 0,
  unlock: false,
  ear: true,
  tab: 'h',
  page: 'path', // plus utilisé depuis l'étape 2 des onglets (onglet = état d'interface), gardé pour compatibilité
  rsc: 'h',
  rct: 'kana',
  rdu: 60,
  rfmt: 'deck',
  best: {},
  snd: true,
  draw: true,
  bsc: 'h',
  bn: 10,
  bl: 2,
  mix: {}, // confusions entre kana qui se ressemblent (src/core/duels.js)
  romaji: false, // true : toujours afficher le romaji (sinon il s'efface des kana bien sus)
  memo: {}, // phrases du joueur pour retenir les kana, une par kana (src/core/memo.js)
  goal: null, // objectif du jour en minutes : null jamais choisi, 0 pas d'objectif (src/core/objectif.js)
  days: {}, // secondes actives par jour « AAAA-MM-JJ » (60 derniers jours)
  stamps: {}, // jours où l'objectif a été atteint : true, figé une fois gagné
  part: {}, // poids des phrases de particules ratées : { n, at } par phrase (src/core/particules.js)
  earMix: {}, // confusions à l'oreille (kana qui sonnent proche, paires de mots) : comme mix (src/core/ecoute.js)
  scenes: {}, // scènes de dialogue finies : { n, at } par scène (src/core/dialogues.js)
  dial: {}, // poids des répliques de dialogue ratées : { n, at } par réplique, comme part (src/core/dialogues.js)
  depart: '', // point de départ choisi à la première ouverture : '' (pas encore), 'zero', 'h' ou 'hk' (src/core/depart.js)
  vocab: {}, // mots appris avec leur sens, par écriture en kana : comme learned (src/core/vocab.js)
});
/** La progression du joueur (objet unique). @type {State} */
const S = fresh();
/** Remplace tout le contenu de S en gardant le même objet (les modules qui l'importent voient le changement). */
/** @param {SavedState} v */
function replaceState(v) {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, v);
}
/** Champs de S qui doivent être des objets : null ou un tableau ferait planter le jeu au premier affichage. */
const OBJECT_FIELDS = [
  'learned',
  'done',
  'tests',
  'best',
  'mix',
  'memo',
  'days',
  'stamps',
  'part',
  'earMix',
  'scenes',
  'dial',
  'vocab',
];
/** Champs simples de S et leur type : une valeur d'un autre type est retirée (valeur par défaut au chargement). */
const NOMBRES = ['xp', 'streak', 'todayXp', 'rdu', 'bn', 'bl', 'at', 'goal'];
const TEXTES = ['last', 'today', 'tab', 'page', 'rsc', 'rct', 'rfmt', 'bsc', 'depart'];
const OPTIONS = ['unlock', 'ear', 'snd', 'draw', 'romaji'];
/** Nombre lisible (ou écrit en chiffres dans du texte), sinon null. @param {unknown} v @returns {number | null} */
const nombre = v => {
  const n = typeof v === 'string' && v.trim() ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};
/** Entrées de `o` réparées par `f`, qui rend null pour celles à retirer. @param {any} o @param {(v: any) => unknown} f */
const chaque = (o, f) => {
  /** @type {Record<string, any>} */
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    const w = f(v);
    if (w != null) r[k] = w;
  }
  return r;
};
const objet = (/** @type {unknown} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Un kana ou un mot appris : niveau entre 1 et 6, échéance (à revoir maintenant si elle est illisible). @param {any} L */
function kanaLu(L) {
  const box = objet(L) ? nombre(L.box) : null;
  if (box == null) return null;
  const { lapse, ...r } = L,
    l = nombre(lapse);
  return {
    ...r,
    box: Math.min(6, Math.max(1, Math.round(box))),
    due: nombre(L.due) ?? 0,
    ...(l == null ? {} : { lapse: l }),
  };
}
/** Une entrée comptée { n, at, … } : retirée si un de ses nombres est illisible. @param {any} v */
const compteLu = v => {
  if (!objet(v)) return null;
  const r = chaque(v, nombre);
  return Object.keys(r).length === Object.keys(v).length ? r : null;
};
/** Réparation des entrées, champ par champ. Les nombres sont affichés tels quels : du texte n'y entre jamais. */
const ENTREES = /** @type {Record<string, (v: any) => unknown>} */ ({
  learned: kanaLu,
  vocab: kanaLu,
  tests: nombre,
  days: nombre,
  best: compteLu,
  mix: compteLu,
  earMix: compteLu,
  part: compteLu,
  scenes: compteLu,
  dial: compteLu,
});
/**
 * Lit une sauvegarde venue d'ailleurs (localStorage, code de secours, version en ligne).
 * Refusée (null) si ce n'est pas un objet dont `learned` est de type objet, comme avant.
 * Sinon réparée sans rien perdre de lisible : un champ objet invalide (null, tableau, valeur simple) devient {},
 * une entrée ou un réglage illisible est retiré ; les champs inconnus (version plus récente) sont gardés tels quels.
 * @param {unknown} v
 * @returns {SavedState | null}
 */
function readSave(v) {
  if (!v || typeof v !== 'object' || typeof (/** @type {SavedState} */ (v).learned) !== 'object') return null;
  const r = { .../** @type {SavedState} */ (v) };
  for (const k of OBJECT_FIELDS) if (k in r) r[k] = !objet(r[k]) ? {} : ENTREES[k] ? chaque(r[k], ENTREES[k]) : r[k];
  for (const k of NOMBRES)
    if (k in r && !(k === 'goal' && r[k] === null)) {
      const n = nombre(r[k]);
      if (n == null) delete r[k];
      else r[k] = n;
    }
  for (const k of TEXTES) if (k in r && typeof r[k] !== 'string') delete r[k];
  for (const k of OPTIONS) if (k in r && typeof r[k] !== 'boolean') delete r[k];
  return r;
}
/** Charge la sauvegarde locale si elle est lisible ; sinon S reste à l'état neuf et le texte illisible est mis de côté. */
function loadLocal() {
  let brut = null;
  try {
    brut = localStorage.getItem(KEY);
    const v = readSave(JSON.parse(/** @type {string} */ (brut)));
    if (v) return replaceState(Object.assign(fresh(), v));
  } catch (e) {} // texte coupé ou abîmé : traité comme une sauvegarde illisible
  try {
    if (brut) localStorage.setItem(ILLISIBLE, brut);
  } catch (e) {} // plus de place pour la copie : rien de plus à faire
}
/** L'appareil accepte-t-il les sauvegardes ? Faux après une écriture refusée (stockage plein ou interdit). */
const stockage = { ok: true };
/** Copies de la sauvegarde tenues ailleurs sur l'appareil (appli iPhone : src/native/coffre.js). @type {((texte: string) => void)[]} */
const copies = [];
/** @param {(texte: string) => void} f appelée à chaque sauvegarde, avec son texte */
const surSauvegarde = f => void copies.push(f);
const saveLocal = () => {
  const texte = JSON.stringify(S);
  try {
    localStorage.setItem(KEY, texte);
    stockage.ok = true;
  } catch (e) {
    stockage.ok = false;
  }
  for (const f of copies) f(texte);
};

export { KEY, ILLISIBLE, fresh, S, replaceState, readSave, loadLocal, saveLocal, surSauvegarde, stockage };
