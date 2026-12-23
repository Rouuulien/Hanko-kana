# Dialogues en trois temps : apprendre, puis répondre

Conception du 23/12/2026. Maquette validée par Julien (« Go »).

## Intention

Audit des fonctionnalités du 23/12 : les dialogues sont la partie la plus difficile du jeu. À leur ouverture (fin de « Hiragana · les bases »), 10 répliques sur 49 sont lisibles en entier ; la première question arrive avant tout apprentissage ; le français est caché derrière l'œil. Une scène doit **enseigner avant d'interroger**, et rester lisible pour qui ne connaît que les hiragana de base.

## Une scène

1. **Découvre** : la scène entière, réplique après réplique, chacune dite, avec romaji et français sous la bulle. Aucune question.
2. **Retiens** : une carte par phrase clé (`sais`) : japonais, romaji, français, quand la dire, Écouter.
3. **Réponds** : les exercices de la scène, chacun avec son contexte, du plus simple au plus difficile : *Que veut dire*, puis *Que réponds-tu*, puis *Complète*.

Les trois étapes sont des boutons : on peut passer de l'une à l'autre à tout moment. Revenir à Réponds remet son score à zéro. « Rejouer » relance Réponds ; ouvrir la scène depuis la grille commence à Découvre.

## Ce que montre une question

- *Que veut dire* : la réplique et son romaji, jamais son français avant la réponse.
- *Que réponds-tu* : une phrase de **situation**, ce que l'autre vient de dire (traduit), trois répliques avec leur romaji.
- *Complète* : la réplique à trou et son français, jamais son romaji (il donnerait la réponse).
- **Une erreur explique le choix fait** : ce que veut dire la réplique choisie, ou comment se dit le sens choisi.
- Les questions de dialogue des révisions ont le même contexte.

## L'œil

Demandé par Julien le 07/12, il reste, dans la barre du haut : **ouvert au départ**, le fermer cache romaji et français pour se tester. Toujours non sauvegardé. Le romaji d'une réplique dont tous les kana sont bien sus reste caché (règle de `hideRomaji`).

## Contenu ajouté

- `scene.quand` : une note par phrase clé ; `exo.situation` : une phrase par *Que réponds-tu* ; `SENS` : le français des mauvaises réponses qui ne sont dans aucune scène.
- *Que veut dire* change de réplique dans deux scènes, où deux sens se ressemblaient trop : « Tu parles bien japonais ! » (Faire connaissance), « vous avez fait tomber ça » (Merci, pardon).

## Inchangé

Identifiants de scènes et de répliques, `S.scenes`, `S.dial`, sons, grille, « Tu sais dire », ouverture après h1. Aucun nouveau champ de sauvegarde.

## Écarté

- Rejouer la scène entière avec les trous à leur place (l'ancienne version) : une deuxième façon de jouer la même scène compliquerait l'écran.
- Un carnet des phrases apprises : prévu dans un chantier suivant.
