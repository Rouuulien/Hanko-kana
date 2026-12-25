# Hanko : « La plaque de nuit », guide d'usage

## L'idée

Koï, une carpe koï kohaku, traverse l'eau de nuit d'une plaque d'égout japonaise rivetée, au milieu des ronds qu'elle fait dans l'eau. C'est le principe des plaques des villes japonaises, des couvercles en fonte qui portent un motif local, appliqué au motif de Hanko : sa Koï.

## Construction (carré de 256)

| Élément | Construction |
| --- | --- |
| Plaque | disque de rayon 127 |
| Bord | anneau de rayon 106 (épaisseur 5), 24 rivets de rayon 4,2 sur un cercle de rayon 117 |
| Ondes | cinq ondes ouvertes de rayon 30, 46, 62, 78 et 94 (épaisseur 4), chacune en deux arcs à bouts ronds, décalés de 37° d'une onde à l'autre |
| Koï | le dessin de Koï de l'appli (`src/ui/koi.js`), à 0,86, tourné de 32° : corps et nageoires affinés (largeur 0,78), queue agrandie (1,3), quatre taches kohaku découpées sur le corps |
| Écart | ondes, bord et rivets s'arrêtent à 7,5 de Koï, sans miette d'onde de moins de 16 |

Tout est en formes pleines : aucun trait, aucun masque, aucun texte vivant. Les fichiers sont produits par `docs/logo/source/kit.py`.

## Couleurs

| Rôle | Couleur |
| --- | --- |
| Plaque, eau de nuit | `#102220` |
| Plaque sur fond sombre | `#172d2a` (couleur des cartes en sombre), pour la détacher du fond `#102220` |
| Bord, rivets, ondes, Koï | `#ffffff` |
| Taches kohaku | `#e0664a` |
| Fond de l'icône, eau jade | `#d9e4df` |
| Nom « Hanko » | encre `#1d2826` sur fond clair, blanc sur fond sombre |

## Versions

- **Couleur :** plaque de nuit, Koï kohaku. C'est la version principale.
- **Couleur sur nuit :** plaque `#172d2a`, pour les fonds sombres (en-tête en thème sombre).
- **Noir :** plaque noire, détails blancs, Koï toute blanche (pas de taches : en noir, elles feraient une vache).
- **Blanc :** plaque blanche, détails en eau de nuit.
- **Petites tailles :** disque, bord épais (rayon 104, épaisseur 11) et Koï seule, sans rivets ni ondes. On l'utilise sous 48 px : favicon, sceau de l'en-tête (28 px).
- **Nom :** « Hanko » en Inter SemiBold vectorisé, à droite du symbole (horizontal) ou dessous (empilé).

## Tailles

- **Plaque complète :** 48 px au moins.
- **Version petites tailles :** de 16 à 48 px.
- **Icône d'appli :**
  - fond jade ;
  - plaque à 69 % du carré pour les icônes masquables (Android, `icon-512`, `icon-192`) ;
  - plaque à 84 % pour iOS (`apple-touch-icon`), qui ne masque pas.

## Espace libre

Autour du symbole, garder au moins la largeur du bord, rivets compris : 22 sur 256, soit 9 %. Entre le symbole et le nom : 44 sur 256.

## À ne pas faire

- Recolorer Koï ou les taches, ou passer la plaque en rouge (un disque rouge rappelle le drapeau japonais).
- Utiliser la plaque complète sous 48 px.
- Poser la plaque sur une photo chargée sans fond uni.
- Déformer, faire tourner ou ajouter une ombre ou un dégradé.
- Remplacer Koï par un autre poisson.

## Fichiers

- **`docs/logo/svg/` :** les versions de la plaque, les lockups, `icon.svg`, `icon-ios.svg` et `favicon.svg`. `sceau.txt` contient le sceau de l'en-tête (`src/ui/logo.js`), avec des classes à la place des couleurs.
- **`docs/logo/source/` :** le générateur `kit.py` et `glyphs.json`, les contours de « Hanko » en Inter SemiBold.
- **`icons/` (publié) :**
  - `icon.svg`, avec `icon-512.png` et `icon-192.png` (manifeste, `any maskable`) ;
  - `icon-ios.svg`, avec `apple-touch-icon.png` (180) ;
  - `favicon-32.png`.

  Les PNG sont les SVG rendus par Chromium. Les icônes d'appli sont opaques (RGB), car iOS remplit la transparence en noir.

## Où le logo apparaît dans l'appli

- **Icône d'appli, favicon et sceau de l'en-tête (Accueil) :** la plaque de nuit.
- **Ouverture de l'appli :** la plaque de nuit complète, 128 px au centre, comme l'écran de lancement de l'appli iPhone. À la première ouverture de la journée, Koï la quitte et les ondes se referment (`ouverture.txt` : la plaque avec Koï pour `index.html`, puis sans elle pour `src/ui/logo.js`).
- **Tampon de fin de leçon :** le sceau Koï rouge (`koiSeal`, `src/ui/koi.js`). C'est le hanko qu'on presse quand on réussit, donc il reste un tampon.

## Limites

- **Marque :** je ne peux pas garantir que la marque est libre. Une recherche d'antériorité (INPI, EUIPO) est à faire avant une sortie sur les stores.
- **Inter :** sous licence SIL OFL 1.1, elle peut servir dans un logo.
