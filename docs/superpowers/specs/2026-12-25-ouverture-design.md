# L'ouverture : Koï quitte la plaque

Conception du 25/12/2026. Essai animé validé par Julien (« Go »).

## Intention

À la première ouverture de la journée, Hanko s'ouvre sur la plaque du logo. Koï s'en détache, fait le tour de l'écran en laissant des ronds dans l'eau, puis l'Accueil apparaît et elle continue à nager derrière. C'est la même Koï du début à la fin : rien n'est coupé, rien n'est une vidéo.

## Ce que voit le joueur

- **Première ouverture de la journée** : la plaque au centre, Koï part au bout de 0,25 s et fait son tour en 3,3 s. L'Accueil commence à apparaître à 2,15 s ; Koï finit son tour dessous. La plaque va se ranger à la place du petit logo de l'en-tête.
- **Un appui ou une touche** : l'Accueil apparaît tout de suite. Cet appui ne touche aucun bouton.
- **Le reste de la journée** : l'appli s'ouvre directement (0,3 s environ), comme avant.
- **Réseau lent, toute première visite** : la plaque est dans la page elle-même, elle s'affiche avant le code. Les autres jours, elle n'apparaît que si l'appli met plus de 0,7 s à s'ouvrir.
- **Chargement déjà long** (plus de 1,5 s) : l'attente est déduite, l'Accueil arrive jusqu'à 0,9 s après le départ de Koï, qui finit son tour dessous.
- **Appli iPhone** : la plaque a la taille et la place de l'écran de lancement, et reste affichée jusqu'au jeu, à chaque ouverture.
- **« Réduire les animations »** : pas d'ouverture animée.
- **Lien reçu par e-mail** (connexion, mot de passe) : pas d'ouverture animée, l'écran demandé arrive tout de suite.

## Règles

- **Rien dans la sauvegarde** : le jour de la dernière ouverture est gardé à part (`hanko-kana-ouverture`), propre à l'appareil. Stockage refusé : pas d'ouverture animée.
- **L'Accueil n'attend jamais l'animation** : il est déjà affiché dessous, et une minuterie le découvre même si l'appareil est trop lent pour animer Koï.
- **Le trajet est un calcul pur** (`src/ui/tour.js`), testé sans écran. Sur un grand écran, le tour reste dans un cadre de 560 × 860 au milieu.
- La marque est posée par `src/ouverture.js`, un petit script chargé avant l'affichage : sinon l'Accueil ou la plaque clignoteraient.

## Écarté

- Une vidéo ou une bibliothèque d'animation : plus lourd, flou sur certains écrans, et une autre Koï que celle du bassin.
- L'animation à chaque ouverture : l'appli s'ouvre en 0,3 à 0,9 s, elle ne ferait qu'ajouter de l'attente.
- Le tour de la plaque seule : plus court, mais moins beau.
