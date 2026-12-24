# Un seul chemin : les scènes de dialogue dans le Parcours

Conception du 24/12/2026. Maquette validée par Julien (« Go »). Suite de `2026-12-24-se-reperer-design.md`.

## Intention

Les scènes de dialogue vivaient à côté du Parcours : après les hiragana de base, il fallait penser à changer d'onglet pour les jouer. Il n'y a plus qu'un chemin à suivre, et les scènes y sont à leur place.

## Ce que voit le joueur

Une scène après chacune des six premières unités, dans l'ordre des Dialogues. À cette place, il a déjà vu au moins 89 % des kana de la scène.

| Après l'unité | Scène | Kana déjà vus |
| --- | --- | --- |
| Hiragana · les bases | Bonjour ! | 89 % |
| Hiragana · sons voisés | Faire connaissance | 90 % |
| Hiragana · combinaisons | Merci, pardon | 100 % |
| Hiragana · lire des mots | Au konbini | 97 % |
| Les particules | Au restaurant | 97 % |
| Katakana · les bases | Combien ça coûte ? | 99 % |

- **Parcours** : une carte entre deux unités. Pointillés tant que les scènes sont fermées, contour rouge et « Commencer » quand c'est son tour, sceau Koï quand elle est jouée. Il s'ouvre dessus quand c'est son tour.
- **Accueil** : la scène prend la place de la leçon, avec « Jouer la scène » et « Leçon suivante ».
- **Fin de la dernière leçon d'une unité** : « La suite : une scène », les deux mêmes boutons.
- **Fin de la scène** : « Leçon suivante », puis « Rejouer ». Jouée ailleurs que devant la prochaine leçon, elle garde « Rejouer » et « Autres scènes ».
- **« Ta progression »** : les scènes passent en troisième, dans l'ordre où les étapes se finissent. L'étape en cours reste celle de la prochaine leçon.

## Règles

- **Une unité finie ne paraît jamais inachevée** : la scène est une carte à part, jamais comptée dans « 10 / 10 ».
- **Une scène ne bloque rien.** C'est son tour tant que l'unité de la prochaine leçon n'est pas commencée ; finir cette leçon la saute. Elle reste ouverte à sa place, sans être proposée de nouveau. Qui a déjà avancé sans jouer les scènes n'est donc jamais ramené en arrière.
- **Parcours fini** : la première scène pas encore jouée est proposée, à l'Accueil (comme avant) et dans le Parcours.
- **Aucun nouveau champ de sauvegarde** : tout se calcule à partir de `S.done` et `S.scenes` (`sceneDuTour`, `suiteScene` dans `src/core/chemin.js`). La place des scènes est dans `HALTES` (`src/data/chemin.js`).
- **L'onglet Dialogues ne change pas** : toutes les scènes s'y ouvrent après les hiragana de base.

## Écarté

- Les six scènes en bloc après les bases : six scènes de suite avant les sons voisés, avec des kana encore inconnus.
- Une scène comptée comme une leçon de l'unité : une unité finie serait passée de 10 / 10 à 10 / 11.
- Retenir dans la sauvegarde qu'une scène a été sautée : la prochaine leçon le dit déjà.
