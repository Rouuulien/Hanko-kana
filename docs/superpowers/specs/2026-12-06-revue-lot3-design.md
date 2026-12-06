# Revue de design, lot 3 : le haut des écrans, les boutons de lancement, les aides

Lot 3 de la revue de design du 2026-12-05 : points 4, 5 et 6, plus le repère visible du niveau (seconde moitié du point 2). Julien a validé la maquette le 2026-12-06 (« Go »). Les captures de la maquette sont dans le scratchpad `lot3/`.

## Pourquoi

- **Point 4 :** sur iPhone, il faut faire défiler pour lancer un jeu (« Lancer la rafale » à 757 px du haut, alors que les onglets commencent à 601 px), et « Suivant » est sous le bord dans une leçon. Selon Apple, les commandes principales doivent être faciles à atteindre, en bas de l'écran.
- **Point 5 :** l'en-tête « Hanko » se répète sur chaque onglet, au-dessus du grand titre. Apple déconseille de répéter le logo.
- **Point 6 :** cinq lignes d'aide passent avant la grille du Tableau, et deux blocs avant la liste de Mots. Apple recommande de dévoiler l'information au fil de l'usage.
- **Point 2, seconde moitié :** le niveau d'un kana ne se voit que par la teinte de sa case.

## Conception (telle que dans la maquette)

1. **En-tête :**
   - « Hanko » et le sceau restent sur l'Accueil ;
   - sur les autres onglets, le titre de l'onglet (`<h1 class="tabt">`) prend leur place dans l'en-tête, à côté de la série de jours et de la roue des Réglages ;
   - le titre disparaît du contenu de l'onglet ;
   - il reste un seul `h1` par écran.
   - le titre garde 24/32 SemiBold à toutes les tailles de texte (`--t-title`), comme le reste de l'en-tête depuis le lot 2. *Ajouté à la mise à jour sur le lot 2 : à 200 %, un titre de 48 px ne tenait plus à côté de la série de jours.*
2. **Boutons de lancement :**
   - « Lancer la rafale », « Prendre le pinceau » et « Lancer les duels » sont fixés juste au-dessus de la barre d'onglets, sur toute la largeur, centrés comme les onglets sur grand écran ;
   - le contenu d'Entraîner garde assez de marge en bas pour que la dernière option ne reste pas cachée ;
   - dans une leçon, la ligne « Précédent / Suivant » reste collée en bas de l'écran (`position: sticky`), sur le fond de l'eau, avec la zone sûre de l'iPhone.
3. **Aides repliées :**
   - **Tableau :**
     - la première phrase reste (« Plus la case est verte, mieux tu maîtrises le kana. ») ;
     - le reste passe sous « Comment ça marche ? » (`<details>`).
   - **Mots :** le paragraphe sur les voyelles longues passe sous « Lire les voyelles longues ».
   - **Repli :** les deux aides sont fermées à l'ouverture de l'appli. Leur état ouvert ou fermé est gardé dans `ui.aide`, jamais sauvegardé, pour qu'un réaffichage (Hiragana ↔ Katakana) ne les referme pas.
   - **Voile :** le texte de Mots posé sur l'eau garde le voile de la PR « Le bassin ».
   - **Textes :** ils sont dans `src/data/aide.js`.
4. **Points de niveau :**
   - sous le romaji de chaque kana appris, six petits points, dont autant de pleins que son niveau (boîte 1 à 6) ;
   - ils sont décoratifs pour VoiceOver (`aria-hidden`), puisque le libellé dit déjà le niveau (lot 1) ;
   - un kana pas encore appris n'a pas de points.

## Non-objectifs

- L'ouverture de la carte d'un simple toucher (point 3) : rien ne change, Julien n'a pas tranché.
- Le « 500 XP » de l'Accueil.
- La sauvegarde : aucun champ de `S` ne change.

## Tests

- **En-tête :**
  - « Hanko » sur l'Accueil seulement ;
  - ailleurs, le titre est dans l'en-tête ;
  - un seul `h1` par écran.
- **Boutons :**
  - à 390 × 664, la taille visible dans Safari, chaque bouton de lancement est entier à l'écran et au-dessus des onglets, sans défilement ;
  - en bas de page, la dernière option n'est pas sous le bouton ;
  - sur la fiche d'une leçon, « Suivant » est à l'écran sans défilement.
- **Aides :**
  - elles sont fermées par défaut ;
  - le premier paragraphe reste visible ;
  - « Comment ça marche ? » reste ouvert après Hiragana → Katakana.
- **Points :**
  - か (boîte 3) a six points, dont trois pleins ;
  - ん, pas encore appris, n'en a pas.
- **Tests existants :** ceux qui citent l'ancienne structure (titre dans le contenu, `.sheet > p.mut`) suivent.
