/* ---------- état de l'interface (non sauvegardé) ----------
   Un seul objet partagé par les modules d'interface : écran courant, session de quiz, Rafale, Pinceau, zone de dessin.
   Rien de tout cela n'est sauvegardé : la progression du joueur est dans S (src/core/state.js). */
const ui = {
  view: 'home', // écran courant : home (les onglets), depart (« Par où commencer ? »), cards, quiz, res, set, rush, rushres, brush, brushres
  tab: 'home', // onglet ouvert quand view === 'home' : home, path, sheet, words (Dialogues), train (l'appli s'ouvre sur Accueil)
  train: '', // onglet Entraîner : mode dont les réglages sont ouverts, rush (Rafale), brush (Pinceau) ou duel (Duels) ; '' aucun
  dep: null, // point de départ (src/modes/depart.js) : null, {} (rouvert depuis les Réglages) ou le bilan { choix, unites, lignes }
  duelFace: 'oeil', // face des Duels : oeil (kana qui se ressemblent) ou oreille (sons proches), non sauvegardée
  wface: 'scenes', // face de l'onglet Dialogues (id words) : scenes (les scènes) ou mots (les thèmes de mots), non sauvegardée
  theme: '', // thème de mots ouvert dans la face Mots (src/data/themes.js) ; '' : la liste des thèmes
  trad: true, // dialogues : romaji et français affichés sous les bulles (œil), visibles au départ, non sauvegardé
  scroll: {}, // position de défilement de chaque onglet, retrouvée au retour (non sauvegardée)
  ici: null, // leçon en cours quand le Parcours s'est ouvert : il se rouvre sur elle seulement si elle a changé (non sauvegardé)
  aide: {}, // aides repliées ouvertes (Tableau : sheet, Mots : wlong), gardées aux réaffichages (non sauvegardé)
  goalAutre: false, // Réglages : champ « Autre » de l'objectif du jour ouvert
  sceauNeuf: false, // objectif atteint pendant l'exercice : le sceau est pressé au prochain affichage de l'Accueil
  shot: null, // dernier écran affiché (src/ui/transition.js), pour choisir l'animation d'entrée du suivant
  ses: null, // leçon, quiz, test ou révision en cours
  armed: false,
  armedDel: false, // confirmations en attente : effacer la progression, supprimer le compte
  lastView: '',
  aidAnim: false,
  PAD: null, // aide animée au prochain affichage, zone de dessin montée
  card: null, // carte d'un kana (src/ui/kanacard.js) : { c, state: 'ready' | 'open' | 'closing' }, ou null
  ouvre: false, // ouverture animée en cours (src/ui/ouverture.js) : l'écran affiché est encore caché
  bs: null,
  rs: null, // partie de Pinceau, partie de Rafale
};

export { ui };
