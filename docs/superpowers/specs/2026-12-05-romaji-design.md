# Romaji qui s'efface

Validée par Julien le 2026-12-05 (approche C, maquette https://claude.ai/artifact/Rk59jPj99kgdJF8zjaEkLU).

## Pourquoi

Quand la lecture est écrite à côté du kana, l'œil lit le romaji au lieu du kana. Le rapport (`reports/`) range « romaji masquable » en vague 1 ; une petite étude (Okuyama) n'a trouvé aucun gain du romaji ajouté pour retenir le vocabulaire. Le but : retirer la béquille au rythme de ce que le joueur sait.

## Objectifs, non-objectifs

- Le romaji s'efface des kana bien sus, et des mots dont tous les kana sont bien sus ; il revient tout seul après une erreur.
- Un toucher le montre un instant ; un réglage permet de le garder toujours.
- Non-objectifs : les questions de quiz (le romaji y est la question ou la réponse), les fiches de leçon (on y découvre le kana), les corrections après une erreur, la liste « À retravailler » des résultats. Anti-objectif : un réglage de plus à penser pour que ça marche.

## Approches considérées

- A. Interrupteur global « Afficher le romaji » : simple, mais tout ou rien (les kana tout juste appris perdent aussi leur aide).
- B. Effacement automatique kana par kana : progressif, sans réglage, mais il faut l'expliquer.
- **C. B par défaut + réglage « Toujours afficher le romaji » (choisie)** : l'aide s'en va au rythme de ce qu'on sait, avec une porte de sortie.

## Conception

### Règle

- Kana « bien su » : `S.learned[c].box >= 3` (deux révisions justes d'affilée ; boîtes de 1 à 6). Une erreur ramène en boîte 1 : le romaji revient.
- Mot : romaji caché quand chaque kana de `w.t` est bien su.
- Réglage allumé (`S.romaji === true`) : rien n'est caché.
- Logique pure dans `src/core/` (testée en unitaire) : `knowsWell(c)` et `hideRomaji(w)` (mot) ; le Tableau utilise `knowsWell` sur le kana.

### Où

- **Tableau** (`sheetV`) : le `<small>` du romaji d'un kana bien su reste en place mais invisible (la grille ne bouge pas). Phrase du haut : « Plus la case est verte, mieux tu maîtrises le kana. Le romaji s’efface quand tu le connais bien : touche-le pour l’entendre et revoir sa lecture. »
- **Mots** (`wordsV`) : même chose pour `.r` ; la traduction reste toujours.
- **Mots cités** (`wordHTML` : aides des quiz, fiches, fins de leçon) : « さくら (« cerisier ») » au lieu de « さくら (sakura, « cerisier ») » quand le mot est bien su.
- **Toucher** (Tableau et Mots) : le son comme aujourd'hui, et la lecture cachée apparaît 2 secondes, en vermillon texte (`--ac-ink`), puis disparaît. Un nouvel affichage de l'écran la cache de nouveau.
- **Réglages** : « Toujours afficher le romaji », sous-titre « Sinon, il s’efface des kana que tu connais bien (Tableau, Mots). », éteint par défaut, entre « Exercices de dessin » et « Sons du jeu ».
- Le `aria-label` des cases du Tableau garde la lecture (lecteur d'écran).

### Sauvegarde

Nouveau champ `S.romaji: boolean`, `false` dans `fresh()`, ajouté à l'interface `State`. Réglage comme les autres : il suit la version la plus récente à la fusion (rien à ajouter à `merge`). Aucun champ existant ne change.

## Tests

- Unitaires : `knowsWell` (boîtes 2 / 3, kana non appris), `hideRomaji` (tous les kana bien sus, un seul en boîte 2, réglage allumé) ; `fresh()` contient `romaji: false`.
- Parcours : Tableau avec un kana en boîte 3 (romaji invisible) et un en boîte 2 (visible) ; toucher → lecture visible puis cachée après 2 s ; Mots : mot bien su sans romaji, traduction visible ; réglage allumé → tout le romaji visible ; quiz et fiche de leçon inchangés.
- Tests qui figent l'état neuf (`tests/logique`, `tests/unit/etat.test.js`) : ajouter `romaji: false`.

## Laissé à l'implémentation

Animation d'apparition (fondu court, coupé avec « réduire les animations »), nom exact des fonctions, emplacement (`reading.js` ou nouveau module).
