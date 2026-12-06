# Identité « Le bassin »

Direction B choisie par Julien le 2026-12-06 (maquette https://claude.ai/artifact/NvXdh2ArJ8AKthTL8nWq1Y), complétée par sa planche typographique du même jour (image fournie dans la conversation, non versionnée).

## Pourquoi

La revue de design du 2026-12-05 (skill apple-design) a relevé que le fond crème, les titres à empattements et l'accent rouge réunis forment le look le plus courant des interfaces générées. Julien ne veut pas que Hanko y ressemble. Ce qu'il préfère dans l'appli, c'est Koï qui nage en fond, et c'est la seule chose qui ne doit pas changer.

Les captures de la maquette ont montré que, sur iPhone, Koï se voit à peine : les cartes prennent presque tout l'écran et un voile opaque à 93 % couvre le reste de la colonne de contenu.

L'identité part donc de Koï : le fond devient son eau, et on doit la voir nager.

## Objectifs, non-objectifs, anti-objectifs

- **Objectifs :**
  - le fond devient l'eau du bassin, en clair et en sombre ;
  - Koï se voit nettement sur iPhone, partout où il n'y a ni carte ni texte ;
  - une typographie sur l'échelle de la planche de Julien : Inter pour l'interface et Noto Sans JP pour le japonais courant ; Klee One reste, mais seulement pour les kana à apprendre.
- **Non-objectifs :**
  - pas de nouvelle mise en page des écrans ;
  - pas de changement du dessin ni de la nage de Koï ;
  - pas de nouvelle animation (les ondes autour de Koï de la planche sont une idée pour plus tard) ;
  - pas de taille de texte réglée par iOS (`-apple-system-body`), qui est le point 1 de la revue et un chantier à part ;
  - pas de nouveau logo (l'idée de la plaque d'égout reste à part) ;
  - pas de republication de l'artifact claude.ai sans demande.
- **Anti-objectifs :**
  - un texte moins lisible qu'aujourd'hui : tout texte tient 4,5:1, y compris quand Koï passe dessous ;
  - une appli plus lourde à charger hors ligne : le poids total des polices ne doit pas augmenter.

## Approches considérées

- **A. Retouche :** mêmes couleurs, titres en Klee One, Koï un peu plus visible. Le chantier est petit, mais le crème et le rouge restent.
- **B. Le bassin (choisie) :** fond couleur d'eau, cartes qui flottent dessus, Koï kohaku bien visible, boutons du rouge de Koï. Toute l'identité vient de Koï.
- **C. Encre :** papier blanc, encre noire, boutons noirs, le rouge réservé à Koï et au sceau. Le noir et blanc est courant lui aussi.

Pour les kana, deux options :

1. **Noto Sans JP partout :** deux familles en tout, mais les kana s'affichent sous leur forme imprimée. Pour き, さ, そ, ふ ou り, elle diffère de la forme tracée dans Pinceau. Non retenue.
2. **Klee One gardée pour les kana à apprendre (choisie par Julien) :** l'apprenant voit la forme écrite à la main, la même que dans Pinceau. Les mots et le japonais courant sont en Noto Sans JP. On voit donc les deux formes, chacune à sa place. Cela fait une troisième famille, mais réservée à un seul usage.

## Conception

### Couleurs

Les valeurs de départ sont celles de la maquette B. On peut les ajuster pour passer les tests de contraste tout en restant au plus près des captures. Les cartes peuvent tirer un peu vers le blanc chaud, comme sur la planche. Les variables sont dans `:root` (`styles.css`) et restent en `light-dark()`.

| Rôle | Clair | Sombre |
| --- | --- | --- |
| `--bg` (eau) | `#d9e4df` jade pâle | `#102220` eau de nuit |
| `--card` | `#fbfcfa` | `#172d2a` |
| `--sand` (surfaces) | `#e7eeea` | `#1f3834` |
| `--ink` | `#1d2826` | `#e6eeeb` |
| `--mut` | `#4f5e5a` | `#9fb4ae` |
| `--line` | `#cbd8d2` | `#24403b` |
| `--ac` (boutons) | `#c4412b` | `#c4412b` |
| `--ac-ink` (texte rouge) | `#a83a26` | `#f08a70` |
| Koï : corps et nageoires | `#fffdf8` | `#e4e1d6` / `#cfcbbf` |
| Koï : taches | `#e0664a` | `#d0583d` |
| Koï : traits, œil, ombre | `#c9d3cc`, `#6f7a74`, `#1d282638` | `#8a9a92`, `#102220`, `#00000090` |

- **Sauge, or et couleurs de réponse (`--ok`, `--bad`) :** on les garde si les tests passent, sinon on les ajuste. Il faut vérifier que la barre de progression et les cases du Tableau se distinguent encore sur l'eau.
- **Sceau Koï :** Koï passe en blanc sur le rond rouge (`.seal-k`), dans les deux thèmes, comme sur la planche.
- **Icône de l'appli :** sceau sur fond d'eau jade (`icons/icon.svg`). Les PNG sont refaits à partir du SVG.
- **Couleurs de la barre du navigateur :** eau jade et eau de nuit dans `index.html`, `confidentialite.html` et `manifest.webmanifest` (`theme-color`, `background_color`).
- **Couleurs écrites en dur** dans `styles.css` (`#ffffff`, `#c64b3c` des modèles de traits) : à revoir pour qu'elles suivent la nouvelle palette.

### Koï visible : le voile passe sous les textes seulement

Aujourd'hui, le voile `--pond-veil` (93 %) couvre toute la colonne de contenu (`.tabv .wrap`), ce qui cache Koï sur iPhone.

- **Nouvelle règle :** plus de voile sur la colonne. Il n'y en a plus que sous les textes posés directement sur l'eau.
- **Couleur du voile :** celle de l'eau, avec des bords adoucis. Il est invisible tant que Koï n'est pas dessous, et ne l'estompe que sous le texte.
- **Opacité :** le voile garde un niveau qui fait tenir 4,5:1 à `--ink`, `--mut` et `--ac-ink` au-dessus de chaque couleur de Koï, comme le vérifie déjà `tests/unit/contraste.test.js`.

Relevé des textes posés sur l'eau (iPhone, sauvegarde de test) ; tous les autres sont dans des cartes :

- **Accueil :** le bloc « Ta progression » (titre, chiffres, libellés de 11,5 px).
- **Parcours :** le titre, les kana des étapes (`.sk`, dont le fond n'est pas opaque) et leurs noms (`.sl`).
- **Mots :** le titre, la phrase d'introduction (`.lead`) et le paragraphe sur les voyelles longues (`.wlong`).
- **Tableau et Entraîner :** le titre.

L'en-tête et la barre d'onglets restent opaques, couleur de l'eau. Koï passe dessous, comme aujourd'hui.

### Typographie

Il y a trois familles, hébergées dans `fonts/` pour le hors-ligne :

- **Inter :** interface, textes, boutons, marque « Hanko ».
- **Noto Sans JP :** le japonais courant, c'est-à-dire les mots, les phrases et les kana cités dans un texte.
- **Klee One :** seulement les kana à apprendre, là où elle sert déjà aujourd'hui (`--f-kana`). Ce sont les cases du Tableau, les grands kana de la leçon, les étapes du Parcours, les quiz, la Rafale, les Duels et la carte d'un kana. Rien n'y change, ni la police ni les tailles.

**Échelle (planche de Julien), écrite en rem :**

| Rôle | Police | Taille / interligne | Approche |
| --- | --- | --- | --- |
| H1 (titres d'onglet, grands titres) | Inter SemiBold | 24 / 32 | −0,5 px |
| H2 (sections, cartes) | Inter SemiBold | 18 / 24 | −0,5 px |
| Texte courant | Inter Regular | 16 / 24 | 0 |
| Libellé, bouton | Inter Medium | 14 / 20 | +0,25 px |
| Petit texte (onglets, libellés de chiffres) | Inter Regular | 12 / 16 | +0,25 px |
| Japonais dans le texte | Noto Sans JP Regular | 16 / 24 et 24 / 32 | — |

- **Tailles hors échelle :** les autres tailles sont ramenées au rôle le plus proche. Seuls les grands kana et les grands chiffres (score, compteurs, nombre de kana à réviser) gardent leur taille. Les textes de 11 et 11,5 px passent à 12 px.
- **Marque :** « Hanko » en Inter SemiBold, 20 px, à côté du sceau.
- **Jetons :**
  - `--f-ui` devient `'Inter', 'Noto Sans JP', system-ui, sans-serif`, ce qui fait passer les kana d'un texte en Noto Sans JP ;
  - un jeton `--f-jp` (Noto Sans JP) sert à `[lang='ja']` ;
  - `--f-kana` (Klee One) ne change pas ;
  - `--f-title` disparaît.
- **Zen Old Mincho est retirée :**
  - ses fichiers dans `fonts/` ;
  - son entrée dans `scripts/fonts.mjs` et dans `fonts/OFL.txt` ;
  - le 再 en Zen Old Mincho du tampon de fin de leçon (`src/ui/views.js`), qui passe en Klee One.
- **Préchargement :** `index.html` précharge aussi Inter, en plus de Klee One.
- **Fichier Inter :** il vient de google/fonts (`ofl/inter/`, SIL OFL 1.1), réduit aux caractères de `charset.txt` comme les autres. On ne garde que les graisses 400 à 700.

### Documentation

`CLAUDE.md` (section « Style et contenu ») décrit la nouvelle charte : eau jade et eau de nuit, rouge de Koï, Inter, Noto Sans JP, Klee One pour les kana à apprendre, voile sous les textes seulement. `fonts/README.md` suit.

## Découpage

1. **PR 1 « Le bassin » :**
   - couleurs des deux thèmes et couleurs de Koï ;
   - voile sous les textes seulement ;
   - sceau, icône, couleurs du navigateur et du manifeste ;
   - tests de contraste.

   Les polices ne changent pas.
2. **PR 2 « Typographie » :**
   - Inter ;
   - Noto Sans JP pour le japonais courant ;
   - retrait de Zen Old Mincho ;
   - échelle en rem ;
   - documentation.

Chaque PR montre des captures avant et après, en iPhone clair et sombre, pour que Julien valide l'effet. Seul Julien fusionne.

## Tests

- **`tests/unit/contraste.test.js` :**
  - les couples existants avec les nouvelles valeurs ;
  - le texte sur le voile au-dessus de chaque couleur de Koï, en clair et en sombre ;
  - `--ink` sur `--card` et sur `--sand` ;
  - l'ancienne charte (`#f7f5ef`, `#1b1a17`, `Zen Old Mincho`) ajoutée à la liste des traces interdites, une fois chaque PR faite pour ce qui la concerne.
- **Parcours (Playwright) :**
  - sur iPhone, la colonne de contenu n'a plus de fond ;
  - les textes du relevé ci-dessus ont un voile.
- **Polices :**
  - `tests/unit/polices.test.js` et `tests/unit/build.test.js` connaissent Inter et ne connaissent plus Zen Old Mincho ;
  - `tests/parcours/hors-ligne.spec.js` vérifie qu'Inter, Noto Sans JP et Klee One se chargent hors ligne ;
  - poids total de `fonts/` relevé avant et après, sans hausse.
- **Les références `tests/golden/` ne bougent pas :** aucun comportement ne change.

## Laissé à l'implémentation

- La façon de poser le voile sous les textes : classe commune ou sélecteurs existants, bords adoucis par ombre portée ou par masque.
- Le fond des étapes du Parcours : disque opaque ou voile.
- L'approche convertie en em.
- Le traitement de l'axe de taille optique d'Inter : figé ou gardé.
- La méthode pour refaire les PNG de l'icône.
- Les petits ajustements de couleur nécessaires aux tests.
