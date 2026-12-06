# Logo « La plaque de nuit »

Julien a eu l'idée le 2026-11-28 : un logo sur le principe des plaques d'égout japonaises. Le 2026-12-06, il a apporté une image de « La plaque de nuit » faite par une autre IA et a demandé de s'en inspirer. Il a ensuite validé le kit et la maquette dans l'appli (« Go »). Le guide d'usage est dans `docs/logo/guide.md`.

## Pourquoi

L'icône et le sceau de l'en-tête sont aujourd'hui un rond rouge avec Koï en réserve. Seul, ce rond rappelle le drapeau japonais et ressemble à beaucoup d'autres. La plaque de nuit garde Koï, l'élément que Julien préfère, et lui donne un caractère propre : Koï kohaku traverse l'eau de nuit d'une plaque d'égout rivetée, au milieu des ronds qu'elle fait dans l'eau.

## Ce qui change

1. **Icônes :**
   - **`icons/icon.svg`, `icon-512.png`, `icon-192.png` :** la plaque complète sur l'eau jade, à 69 % du carré (zone sûre des icônes masquables : le manifeste les déclare `any maskable`).
   - **`icons/apple-touch-icon.png` :** il vient du nouveau `icons/icon-ios.svg`, avec la plaque à 84 %, car iOS ne masque pas l'icône.
   - **`icons/favicon-32.png` :** la version des petites tailles (disque, bord épais, Koï seule) sur fond transparent.
2. **Sceau de l'en-tête (Accueil, 28 px) :**
   - la version des petites tailles, en SVG en ligne (`logoSeal()` dans `src/ui/logo.js`) ;
   - le disque prend l'eau de nuit `#102220` en clair et la couleur des cartes `#172d2a` en sombre, pour se détacher du fond ;
   - le bord et Koï sont blancs, les taches `#e0664a` ;
   - les couleurs passent par des classes et des variables CSS (`--logo-plaque`, `--logo-tache`).
3. **Inchangé :** le tampon de fin de leçon reste le sceau Koï rouge (`koiSeal`). C'est le hanko qu'on presse quand on réussit : un tampon reste un tampon.
4. **Le kit** entre dans le dépôt, dans `docs/logo/` :
   - le guide ;
   - les SVG maîtres ;
   - le générateur `source/kit.py` et les contours de « Hanko » (`source/glyphs.json`).

   Il n'est pas publié : `docs/` est hors de `PUBLISHED`.

## Non-objectifs

- Pas de changement de couleur de l'appli.
- Pas de nouveau favicon SVG ni de `favicon.ico`.
- Pas de nom « Hanko » dans les icônes.

## Tests

- **En-tête :**
  - le sceau est la plaque (disque `rgb(16, 34, 32)` en clair, `rgb(23, 45, 42)` en sombre) ;
  - Koï est blanche ;
  - il y a des taches `rgb(224, 102, 74)`.
- **Fin de leçon :** le tampon reste le sceau rouge (`.seal-c` `rgb(196, 65, 43)`).
- **Icônes :**
  - `icon.svg` a un fond `#d9e4df`, une plaque `#102220` et des taches `#e0664a` ;
  - `icon-ios.svg` est à 84 % ;
  - les PNG ont la bonne taille (512, 192, 180, 32).
- **Le reste ne bouge pas :** contraste, hors-ligne, build, golden.
