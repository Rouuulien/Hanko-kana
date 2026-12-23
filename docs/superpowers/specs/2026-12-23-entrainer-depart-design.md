# Entraîner en un geste, point de départ, suite après le parcours

Conception du 23/12/2026. Maquette validée par Julien (« Go »).

## Intention

Audit des fonctionnalités du 23/12, chantier « Simplifier ». Trois endroits où le joueur doit réfléchir avant de jouer, ou n'a plus rien à faire :

- **Entraîner** : quatre modes, jusqu'à quatre réglages avant de lancer, un bouton « Lancer » qui cachait une partie des réglages dans Safari.
- **Première ouverture** : rien pour qui connaît déjà les hiragana (« Tout débloquer » est au fond des Réglages).
- **Parcours terminé** : l'Accueil ne propose plus rien.

## Entraîner

- **Une liste de modes.** Toucher un mode le lance avec les derniers réglages, rappelés sous son nom. Les réglages sont derrière une icône, dans la même carte.
- **Un mode conseillé** en haut (`src/core/conseil.js`), avec sa raison : la confusion la plus fréquente (à l'œil ou à l'oreille), sinon des phrases de particules ratées, sinon un mode jamais essayé, sinon un mode différent chaque jour.
- Un mode pas encore jouable dit ce qui l'ouvre. Si seuls ses réglages l'empêchent (katakana choisis, aucun appris), le toucher ouvre ses réglages.
- Rafale : « Format » et « Durée » deviennent un seul réglage, « Durée » (tout le paquet, 30 s, 1 min, 2 min). Champs de sauvegarde inchangés.

## Point de départ

- **« Par où commencer ? »** s'affiche tant qu'il n'y a aucune progression et qu'aucun choix n'est fait. « Je débute » ouvre la première leçon. « Je connais les hiragana » : 20 questions, deux par ligne. « Je connais aussi les katakana » : 40.
- **Une vérification, pas une déclaration** : un kana à lire et un kana à reconnaître par ligne ; une ligne est connue si les deux sont justes. « Je ne sais pas » évite de deviner. Pas de correction entre deux questions : c'est un repérage.
- **Le résultat est appliqué quand le joueur l'accepte** : leçons des lignes connues validées, leurs kana au niveau 3, leurs révisions étalées sur trois jours (jamais quarante d'un coup). Rien n'est retiré ni abaissé : refaire la vérification depuis les Réglages ne peut qu'ajouter.
- Toutes les lignes connues : on propose de vérifier aussi les sons voisés et les combinaisons.
- Une progression retrouvée (compte, copie de l'iPhone) fait disparaître l'écran.
- Champ ajouté : `S.depart` (`''`, `'zero'`, `'h'`, `'hk'`).

## Parcours terminé

L'Accueil propose la première scène de dialogue pas encore jouée ; quand elles le sont toutes, l'entraînement conseillé.

## Écarté

- Un cinquième mode, ou un écran « programme du jour » : un écran de plus à comprendre.
- Croire le joueur sur parole : une ligne mal connue ne serait jamais enseignée.
