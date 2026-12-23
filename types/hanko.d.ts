// Types de Hanko, utilisés par les annotations JSDoc et vérifiés par `npm run typecheck` (tsc, sans compilation).
// Le format de sauvegarde (State) ne peut évoluer que par ajout de champs : voir CLAUDE.md.

/** Un kana ou un mot appris : boîte de Leitner (1 à 6) et prochaine révision (horodatage en ms). */
export interface Learned {
  box: number;
  due: number;
  /** Date du dernier échec (ms) : sert à la fusion entre appareils. Absente si jamais raté depuis son ajout. */
  lapse?: number;
}

/** Record d'une partie : paquet (temps `ms` pour `n` cartes) ou contre la montre (`kpm` kana par minute). */
export interface Best {
  acc: number;
  ms?: number;
  n?: number;
  kpm?: number;
}

/** Une paire de kana confondus : erreurs `n`, victoires en duel d'affilée `w`, dernière mise à jour `at`. */
export interface Mix {
  n: number;
  w: number;
  at: number;
}

/** Phrase du joueur pour retenir un kana : texte `t` ('' : effacée) et date `at` de la dernière modification. */
export interface Memo {
  t: string;
  at: number;
}

/** La progression sauvegardée (localStorage `hanko-kana-v1`, Supabase `progress.data`, compte Claude). */
export interface State {
  learned: Record<string, Learned>;
  done: Record<string, boolean>;
  tests: Record<string, number>;
  xp: number;
  streak: number;
  last: string;
  today: string;
  todayXp: number;
  unlock: boolean;
  ear: boolean;
  tab: string;
  /** Plus utilisé depuis l'étape 2 des onglets (onglet = état d'interface), gardé pour compatibilité. */
  page: string;
  rsc: string;
  rct: string;
  rdu: number;
  rfmt: string;
  best: Record<string, Best>;
  snd: boolean;
  draw: boolean;
  bsc: string;
  bn: number;
  bl: number;
  /** Confusions entre kana qui se ressemblent, par paire (`pairKey`, ex. « シ|ツ »). */
  mix: Record<string, Mix>;
  /** Toujours afficher le romaji ; sinon il s'efface des kana bien sus (niveau 3 ou plus). */
  romaji: boolean;
  /** Phrases du joueur pour retenir les kana, par kana (carte du Tableau). */
  memo: Record<string, Memo>;
  /** Objectif du jour en minutes : null jamais choisi, 0 pas d'objectif. */
  goal: number | null;
  /** Secondes actives par jour « AAAA-MM-JJ » (60 derniers jours). */
  days: Record<string, number>;
  /** Jours où l'objectif a été atteint (figés une fois gagnés). */
  stamps: Record<string, boolean>;
  /** Poids des phrases de particules ratées, par identifiant de phrase (src/core/particules.js). */
  part: Record<string, { n: number; at: number }>;
  /** Confusions à l'oreille (kana qui sonnent proche, paires de mots de src/data/ecoute.js), comme `mix`. */
  earMix: Record<string, Mix>;
  scenes: Record<string, { n: number; at: number }>;
  dial: Record<string, { n: number; at: number }>;
  /** Point de départ choisi à la première ouverture : '' (pas encore), 'zero', 'h' ou 'hk' (src/core/depart.js). */
  depart: string;
  /** Mots appris avec leur sens, par écriture en kana (src/core/vocab.js), notés comme `learned`. */
  vocab: Record<string, Learned>;
  /** Horodatage de la dernière sauvegarde (absent sur un appareil qui n'a jamais rien enregistré). */
  at?: number;
  /** Champs d'une version plus récente du jeu : conservés tels quels. */
  [champ: string]: unknown;
}

/** Une sauvegarde lue ailleurs (autre appareil, ancien format) : n'importe quel champ peut manquer. */
export type SavedState = Partial<State>;

export type Script = 'h' | 'k';

export interface Item {
  c: string;
  r: string;
  al: string[];
  s: Script;
}

export interface Lesson {
  id: string;
  t: string;
  items: string[];
  /** Leçon de notion (petit っ, particules…) : pas de kana à apprendre, des fiches puis un quiz de mots. */
  notion?: boolean;
  /** Leçon de particules (unité « Les particules ») : fiches et phrases à trou de src/data/particules.js. */
  part?: boolean;
  /** Glyphe affiché pour une leçon de notion (っ, は…). */
  g?: string;
  u?: Unit;
  s?: Script;
  idx?: number;
}

export interface Unit {
  id: string;
  t: string;
  lessons: Lesson[];
  s?: Script;
}

export interface Word {
  j: string;
  f: string;
  t?: string[];
  r?: string;
  s?: Script;
}

/** Leçon de notion : fiches d'explication (`x` en HTML, `ex` mots montrés en exemple) et mots du quiz. */
export interface Notion {
  t: string;
  g: string;
  cards: { x: string; ex: string[] }[];
  words: string[];
}
