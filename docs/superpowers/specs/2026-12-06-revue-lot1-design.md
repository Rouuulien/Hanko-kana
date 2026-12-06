# Revue de design, lot 1 : libellés et petits textes

Ce document suit la revue de design du 2026-12-05 (skill apple-design) : points 2, 7, 8 et 9. Julien a dit « Go » le 2026-12-06, pour l'ordre proposé dans la revue. Ce lot 1 n'apporte aucun changement de mise en page.

## Pourquoi

La revue a relevé quatre petits défauts. Chacun est contraire à une règle d'Apple, ou à une règle déjà posée pour Hanko :

- **VoiceOver ne dit pas le niveau d'un kana sur le Tableau.** Seule la teinte de la case le montre.
- **Les numéros des traits sont trop petits dans le modèle de la leçon** : environ 8 px, alors qu'Apple fixe le minimum à 11.
- **Une même action porte deux noms** : « Tracer » dans la carte, « M'entraîner à tracer » dans la leçon. Ce second nom est en plus à la première personne, ce que `CLAUDE.md` exclut (« Personne ne parle à la première personne »).
- **Les capitales espacées sont revenues dans la carte et dans la Rafale**, alors que Julien les a retirées de l'Accueil le 2026-11-25 (commit 407bf8b).

## Objectifs, non-objectifs

- **Objectifs :**
  - VoiceOver lit le niveau de chaque case du Tableau ;
  - aucun numéro de trait sous 11 px ;
  - un seul nom pour l'action de tracer ;
  - plus aucune capitale espacée.
- **Non-objectifs :**
  - le repère visible du niveau sur les cases (petits points), qui est un changement visuel et passe par une maquette avec le lot 3 ;
  - la taille du texte de l'iPhone (point 1, lot 2) ;
  - l'ouverture de la carte (point 3), qui attend la décision de Julien ;
  - le haut des écrans (points 4 à 6, lot 3).

## Conception

1. **Libellé des cases du Tableau :**
   - le libellé devient « sa, niveau 2 sur 6 » ;
   - un kana pas encore appris donne « sa, pas encore appris » ;
   - le texte du niveau est celui de la carte (`TXT.level` dans `src/data/carte.js`) ;
   - le romaji reste au début du libellé, même quand il est caché à l'écran, comme aujourd'hui.
2. **Numéros des traits :** on les cache dans le petit modèle de la fiche de leçon (`.tmodel`, 120 px).
   - L'ordre des traits reste visible de trois façons : l'animation du modèle, le bouton « Revoir » et la carte du kana, dont le grand modèle garde les numéros (environ 17 px).
   - *Mon choix :* les agrandir à 11 px dans un carré de 120 px les ferait chevaucher les traits.
3. **Nom de l'action :** « Tracer » partout (`TXT.trace`), y compris dans la leçon. Le bouton tient alors sur une ligne.
4. **Capitales :** on retire `text-transform: uppercase` de `.kc-top b`, `.kc-cap` et `.grec`. Les textes s'écrivent comme « Leçon du jour ».
   - *Mon choix :* la revue ne citait que la carte, mais `.grec` (« Nouveau record » de la Rafale) suit la même règle.

## Approches considérées

- **Pour les numéros :**
  - les cacher dans le petit modèle (retenu) ;
  - les agrandir à 11 px (chevauchement dans 120 px) ;
  - agrandir le modèle (change la mise en page de la fiche, donc hors du lot).
- **Pour le nom :**
  - « Tracer » (retenu : court, déjà dans la carte, à l'infinitif comme « Revoir ») ;
  - « T'entraîner à tracer » (long, sur deux lignes).

## Tests

- **Tableau :** le libellé d'une case vaut « ka, niveau 3 sur 6 » pour か dans la vraie sauvegarde, et un kana jamais vu dit « pas encore appris ». On met à jour les tests qui lisaient l'ancien libellé (`romaji.spec.js`, `onglets.spec.js`).
- **Leçon :** les numéros du petit modèle sont cachés, ceux du modèle de la carte restent visibles.
- **Leçon :** le bouton de tracé s'appelle « Tracer », comme dans la carte.
- **`styles.css` :** plus aucun `text-transform: uppercase`.
