# Se repérer dans sa progression

Conception du 24/12/2026. Maquette validée par Julien (« Go »).

## Intention

Ne jamais se sentir perdu. Relevé sur un iPhone 13 simulé, avant ce changement :

- le Parcours s'ouvrait toujours tout en haut, alors qu'il fait douze écrans de long : après les hiragana, la leçon en cours était six écrans plus bas ;
- l'Accueil disait « Leçon du jour » sans dire où elle se trouve dans le parcours ;
- la fin d'une leçon était toujours la même, y compris quand la dixième ouvrait les dialogues et les katakana ;
- « kana vus », « maîtrisés » et « mots lisibles » comptaient du travail, sans dire ce qu'on sait faire ni ce qui vient après.

Aucune entrée en plus : tout tient dans des écrans existants, et les quatre étapes remplacent les trois chiffres.

## Ce que voit le joueur

- **Parcours** : il s'ouvre sur la leçon en cours. L'en-tête de l'unité (nom, barre, « 3 / 10 ») reste collé sous l'en-tête de l'appli pendant qu'on défile.
- **Accueil, carte de la leçon** : « Hiragana · les bases » et « Leçon 6 sur 10 » à la place de « Leçon du jour ».
- **Fin d'une leçon** : une barre et ce qui attend (« Encore 4 leçons avant les dialogues », « 6 / 10 »).
- **Fin d'une étape** : « Étape terminée », ce qu'on sait faire, ce qui s'ouvre, et le bouton pour y aller.
- **Accueil, « Ta progression »** : quatre étapes dites en capacités. Sceau Koï quand elle est finie, anneau sauge quand elle est commencée, rond pointillé quand elle est à venir.

| Étape | Contenu |
| --- | --- |
| Lire les hiragana de base | les leçons de `h1` |
| Jouer des scènes au Japon | les scènes jouées (`S.scenes`) |
| Lire des phrases en hiragana | les autres unités de hiragana et les particules |
| Lire les katakana des menus | les unités de katakana |

## Règles

- **Aucun nouveau champ de sauvegarde** : les étapes se calculent à partir de `S.done` et `S.scenes` (`src/core/chemin.js`). Une progression existante a donc ses sceaux tout de suite.
- **Une étape finie ne se rouvre pas** : elle ne dépend que de leçons et de scènes déjà faites.
- **« Étape terminée » une seule fois** : refaire une leçon d'une étape finie affiche la fin de leçon ordinaire, sans barre.
- **Défilement du Parcours** : la position est retrouvée au retour, comme sur les autres onglets, sauf si la leçon en cours a changé entre-temps ; toucher l'onglet déjà ouvert ramène à la leçon en cours (en haut quand le parcours est fini).
- **Avec « Tout débloquer »**, les dialogues sont déjà ouverts : la fin de leçon dit « avant de finir les hiragana de base ».
- **Écran bas (téléphone couché)** : l'en-tête d'unité ne reste pas collé, il mangerait l'écran.

## Écarté

- Garder les trois chiffres en plus des étapes : deux mesures de la progression sur le même écran. Le niveau de chaque kana se voit dans le Tableau, les mots dans Dialogues.
- Un bouton flottant « revenir à ma leçon » : toucher l'onglet le fait déjà.
- Mettre les scènes dans le Parcours pour n'avoir qu'un seul chemin : possible ensuite, à condition qu'une unité finie ne paraisse jamais inachevée.
