# Duels de kana qui se ressemblent

Validée par Julien le 2026-12-04 (approche C, maquette https://claude.ai/artifact/4UUCt3xiYX6czFEPD8qw9t).

## Pourquoi

Les débutants confondent des kana proches (シ/ツ, ソ/ン, ぬ/め, わ/ね/れ…). Aujourd'hui les mauvaises réponses d'un quiz sont tirées au hasard, et une erreur ne dit pas avec quel kana on s'est trompé : rien n'entraîne la distinction elle-même. Le rapport (`reports/`) le place en vague 1 : « un duel qui retient le mauvais choix ».

## Objectifs

- Faire apparaître les confusions dans les quiz habituels (pièges), et les retenir.
- Les travailler en priorité dans un mode court, « Duels », puis les paires classiques parmi les kana connus.
- Dire à chaque erreur ce qui distingue les deux formes.

Non-objectifs : confusions d'écoute ou de lecture tapée (Rafale), kana combinés (きゃ…), paires inventées hors de la liste. Anti-objectif : polluer la liste avec des erreurs de devinette sur des kana sans rapport.

## Approches considérées

- A. Pièges seuls dans les quiz : rien de nouveau à l'écran, mais aucun entraînement ciblé.
- B. Mode Duels seul : entraîne, mais ne sait pas quelles paires te posent problème.
- **C. Les deux (choisie)** : les pièges révèlent les confusions, les duels les travaillent.

## Conception

### Paires (données)

`src/data/lookalike.js` : liste de groupes de kana qui se ressemblent, chacun avec une aide courte qui dit ce qui les distingue (texte français, HTML avec `lang="ja"` pour les kana, comme `notes.js`). Un groupe de trois (わ/ね/れ) donne trois paires. Liste de départ (à affiner à la rédaction) :

- Hiragana : あ/お, ぬ/め, わ/ね/れ, る/ろ, い/り, さ/ち, き/さ, は/ほ, こ/に.
- Katakana : シ/ツ, ソ/ン, ク/タ, ク/ケ, ウ/ワ, コ/ユ, チ/テ, ス/ヌ, ナ/メ, マ/ア, マ/ム.
- Sons voisés de la ligne H : ば/ぱ (et ses voisins び/ぴ…, バ/パ…), une aide commune (deux traits = b, petit rond = p).

Deux kana d'une paire n'ont jamais la même lecture (sinon pas de duel possible).

### Logique (pure, testée en unitaire)

`src/core/duels.js` :

- `pairKey(a, b)` : clé stable et triée (`"シ|ツ"`).
- `lookalikes(c)` : kana qui ressemblent à `c` (de la liste).
- `noteMix(a, b, ok)` : met à jour `S.mix[pairKey]` après une question où `a` était la bonne réponse et `b` le piège. Faux : `n + 1`, `w = 0`. Juste en duel : `w + 1` ; à 3 victoires d'affilée, la paire sort de la liste (`n = 0`, `w = 0`). Toujours `at = Date.now()`.
- `confusions()` : paires avec `n > 0`, de la plus fréquente à la moins fréquente (puis la plus récente).
- `duelQueue(size = 12)` : file de questions. D'abord les confusions, puis les paires classiques dont les deux kana sont appris (`S.learned`), au hasard. Chaque paire donne au moins deux questions (chaque kana à son tour), dans les deux sens : lecture → deux kana (`r2k`), ou kana → deux lectures (`k2r`). Vide s'il n'y a aucune paire disponible.

### Sauvegarde

Nouveau champ `S.mix` : `{ [pairKey]: { n: number, w: number, at: number } }`.

- `fresh()` : `mix: {}` ; ajouté à `OBJECT_FIELDS` (`readSave`) et à l'interface `State` (`types/hanko.d.ts`).
- `merge()` : union des clés ; pour une clé présente des deux côtés, l'entrée au `at` le plus récent l'emporte. Une paire sortie de la liste garde son entrée à `n = 0` (pas de suppression), sinon l'autre appareil la ferait revenir à la fusion.
- Aucun champ existant ne change ; la clé `hanko-kana-v1` non plus.

### Pièges dans les quiz habituels

`opts(c)` (`src/modes/quiz.js`) : quand `c` a un sosie de même écriture et de lecture différente, l'une des trois mauvaises réponses est ce sosie (de préférence un kana appris ou de la session). Les deux autres restent tirées comme aujourd'hui.

À une réponse fausse en `r2k` ou `k2r` (hors duels), si le kana choisi est un sosie du bon : `noteMix(bon, choisi, false)` et une ligne s'ajoute au message : « Tu l'as confondu avec X : ils iront dans tes duels. » Une erreur sur un kana sans rapport n'est pas notée.

### Mode Duels

- Onglet Entraîner : troisième bouton « Duels » dans la barre (`ui.train = 'duel'`), après Rafale et Pinceau.
- Écran d'accueil du mode (maquette, écran 1) : phrase d'explication, « Tes confusions d'abord » (jusqu'à 3 paires avec leur nombre d'erreurs), « Puis les paires classiques parmi tes kana : … », « 12 duels, environ 1 min », bouton « Lancer les duels ». Sans paire disponible : bouton désactivé et une phrase qui dit d'apprendre d'abord des kana qui se ressemblent (exemple tiré de la liste).
- Une session de duels réutilise le moteur des quiz (`ui.ses.kind = 'duel'`) : mêmes écrans de question et de réponse, avec deux options au lieu de quatre (maquette, écrans 2 et 3). Intitulé : « Duel · lequel se lit ainsi ? » (`r2k`) ou « Duel · comment se lit-il ? » (`k2r`).
- Après chaque réponse : `noteMix(bon, autre, ok)`. Faux : message avec les deux lectures puis l'aide de la paire ; la question revient plus loin, toujours en duel avec la même paire.
- Pas de note de révision (`grade`) : les duels ne changent pas le planning des révisions. XP comme un entraînement libre (2 par bonne réponse, ajoutée en fin de session).
- Fin : écran de résultats habituel, avec « Rejouer ».

## Tests

- Unitaires : `duels.js` (clés, `noteMix` erreurs / victoires / sortie à 3, ordre des confusions, file : confusions d'abord, paires classiques seulement si les deux kana sont appris, file vide sans paire) ; `merge` de `mix` (union, `at` le plus récent l'emporte, paire sortie non ressuscitée) ; `readSave` répare `mix` invalide ; données : chaque paire a une aide, deux lectures différentes, kana existants.
- Parcours : un piège apparaît pour シ ; une erreur sur un sosie est notée et annoncée, une erreur sans rapport ne l'est pas ; Entraîner → Duels lance une session à deux options, sans toucher aux révisions ; sans paire disponible, le bouton est désactivé.
- Polices : nouveaux caractères éventuels (`npm run fonts`).

## Laissé à l'implémentation

Formulation exacte des aides (relues par Julien dans la PR), choix au hasard entre `r2k` et `k2r`, nombre de paires classiques par session, style des lignes de confusions (maquette).
