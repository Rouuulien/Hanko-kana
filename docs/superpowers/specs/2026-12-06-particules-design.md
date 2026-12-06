# Les particules : un cours dans le Parcours et un entraînement « phrase à trou »

Chantier 5 de l'ordre validé le 2026-12-04 (quiz de particules A et B). Le 2026-12-06, Julien a dit « Go pour les particules ! Il faut trouver un moyen de mettre un cours pour les introduire quand même ». Il a ensuite choisi « les deux » : des leçons dans le Parcours et un entraînement dans Entraîner, où l'on choisit la bonne particule dans une phrase à trou. Il a validé l'écran esquissé et l'ajout de が (« It's good »).

## Pourquoi

Le N5 évalue la lecture et la grammaire, et les particules en sont le cœur. Aujourd'hui, Hanko n'enseigne que leur lecture : la leçon « Les particules は, へ, を » (unité « Hiragana · lire des mots ») apprend qu'on lit wa, e et o, puis fait lire neuf expressions. Rien n'enseigne leur sens.

Le rapport de recherche (`reports/`) recommande trois étapes pour la grammaire :
1. une courte explication ;
2. un exercice qui oblige à traiter la particule pour comprendre ;
3. une correction expliquée (0,49 contre 0,32 pour la seule bonne réponse).

## Ce que voit le joueur

### 1. Une unité « Les particules » dans le Parcours

- **Place :** juste après « Hiragana · lire des mots ». C'est une unité des hiragana : sa première leçon s'ouvre quand « Les voyelles longues » est faite. Elle ne bloque pas les katakana, qui s'ouvrent après la première unité des hiragana.
- **Cinq leçons de deux particules,** dans cet ordre :
  1. **は et が :** de quoi on parle, qui fait l'action ou ce qui existe ;
  2. **を et も :** l'objet de l'action, « aussi » ;
  3. **へ et に :** la direction, la destination, le moment, l'endroit où l'on est ;
  4. **で et と :** l'endroit où l'action se passe, le moyen, « avec » et « et » ;
  5. **の et か :** l'appartenance, la question.
- **Chaque leçon commence par des fiches,** comme les leçons de notion actuelles. Il y en a deux par particule :
  - la particule en grand ;
  - son rôle en une phrase, avec un équivalent français ;
  - deux exemples qu'on écoute, la particule mise en valeur et la traduction dessous.
- **Puis vient le quiz de la leçon :**
  - huit phrases à trou sur les particules de la leçon ;
  - les mauvaises réponses viennent des particules déjà vues ;
  - la leçon 1 ajoute trois questions de lecture (« Dans cette phrase, は se lit… ha / wa »), c'est le quiz A.
- **La fin de leçon** est celle des autres leçons : le tampon, la leçon marquée faite, la suivante ouverte.
- **L'unité n'a pas de test d'unité.** La pratique se fait dans Entraîner.
- **La leçon de lecture existante** (« Les particules は, へ, を ») ne change pas. Elle enseigne la lecture, la nouvelle unité le sens.

### 2. Un quatrième mode « Particules » dans Entraîner

À côté de Rafale, Pinceau et Duels.

- **Écran de départ :**
  - une phrase d'explication ;
  - le bouton « Lancer les particules », fixé au-dessus des onglets comme les autres boutons de lancement ;
  - tant qu'aucune leçon de l'unité n'est faite, il est désactivé, avec « Termine la première leçon de l'unité Les particules pour t'entraîner ».
- **Une partie compte douze questions,** tirées parmi les particules des leçons faites :
  - **la phrase** en kana, avec un trou (＿) à la place de la particule ;
  - **la traduction française** dessous, en plus discret, visible avant de répondre ;
  - **trois choix :** la bonne particule et deux mauvais choix fixés pour chaque phrase, le premier étant le piège le plus proche (は contre が, で contre に…). Ils sont choisis faux à coup sûr : une particule tirée au hasard pouvait être juste aussi (おかね は / が ありません) ;
  - **la réponse :** ✓ ou ✗, la ligne « pourquoi » (« へ : la direction, « vers » »), la phrase entière écoutable (lue tout de suite si les sons sont activés), puis « Continuer » ;
  - **environ une question sur six** est une question de lecture de は (quiz A).
- **Fin de partie :** l'écran de résultats des Duels (score, phrases à retravailler, rejouer).
- **Les erreurs reviennent plus souvent :**
  - une phrase ratée gagne du poids ;
  - une phrase réussie en perd ;
  - le tirage en tient compte.
- **Le temps passé compte** pour l'objectif du jour : la vue `quiz` est déjà un écran d'exercice.

```
┌──────────────────────────────┐
│  Particules        3 / 12    │
│   えき ＿ いきます。          │
│   (Je vais à la gare.)       │
│   [ を ]   [ へ ]   [ で ]    │
├──────────────────────────────┤
│ ✓ へ : la direction, « vers » │
│   🔊 えきへいきます           │
│            [ Continuer ]     │
└──────────────────────────────┘
```

## Contenu

- **Données :** `src/data/particules.js` contient :
  - les dix particules (nom, rôle, équivalent français) ;
  - les fiches des cinq leçons ;
  - environ dix phrases par particule, soit une centaine.
- **Chaque phrase porte :**
  - un identifiant stable ;
  - le japonais avec le trou ;
  - la particule attendue ;
  - le français ;
  - la ligne « pourquoi » ;
  - le piège.
- **Langue :** les phrases sont en hiragana, sans kanji, à la forme polie (です, ます), avec les mots séparés par des espaces, comme dans les manuels pour débutants (le trou s'écrit « _ »). Le vocabulaire est pris le plus possible dans `words.js`. Un mot nouveau reste possible, puisque la traduction est donnée.
- **Une seule bonne réponse par phrase.** Les phrases où deux particules seraient justes (へ et に pour une destination, は et が selon le contexte) sont écartées, ou bien le piège n'est pas la particule acceptable.
- **Des mauvais choix faux à coup sûr** (revue du 2026-12-06, Julien découvrant lui-même les particules) : un mauvais choix doit donner une phrase fautive, pas seulement une autre phrase correcte que la traduction exclurait. Règles tirées de la revue :
  - pas de で devant un adjectif ou です : で est aussi la forme de liaison de です (せんせい で にほんじん です, « il est professeur et japonais »), et で あります, で います sont corrects ;
  - pas de が quand il fait de l'objet un sujet possible (せんせい が てがみ を かきます, « le professeur écrit ») ;
  - pas de を devant un verbe de mouvement vers un lieu traversable (やま を いく, « parcourir la montagne ») ;
  - attention aux homophones en hiragana (うち を かえります, « je change de maison ») ;
  - pas de で après une heure (ろくじ で かえります, « je pars à six heures, c'est la fin »).
- **Relecture :** Julien relit les phrases et les fiches avant la mise en ligne, comme les aides des Duels. La PR fournit la liste à relire.

## Sons

- **Phrases complètes :** chaque phrase entière, avec sa particule, a son fichier dans `audio/`.
- **Fabrication :** les fichiers sont produits par `scripts/audio/fabriquer.mjs`, avec la voix Kokoro (le modèle est déjà sur la machine, l'environnement Python est à recréer selon `audio/README.md`). Les crédits suivent.
- **Lecture des particules :** la synthèse reçoit une version avec kanji de chaque phrase (`scripts/audio/voix-particules.json`), pour de bonnes coupures de mots et un bon accent. Chaque version est vérifiée : mêmes phonèmes que la phrase en kana, は, へ, を lus わ, え, お (`scripts/audio/verifie-voix.mjs`).
- **Repli :** si la synthèse est impossible, la voix de l'appareil prend le relais (`voice.js` le fait déjà).

## Sauvegarde (ajouts seulement)

| Champ | Défaut | Sens | Fusion |
| --- | --- | --- | --- |
| `part` | `{}` | poids des phrases de particules : `{ n, at }` par identifiant de phrase | par phrase, l'entrée la plus récente (comme `mix`) |

- **Leçons :** les leçons faites vont dans `S.done` sous de nouveaux identifiants (`p-wa-ga`, `p-o-mo`, `p-e-ni`, `p-de-to`, `p-no-ka`), à ne jamais renommer.
- **Unité :** son identifiant est `hp`.
- **Réparation et types :** `part` entre dans `OBJECT_FIELDS` et dans `types/hanko.d.ts`.

## Approches considérées

- **Le cours :**
  - des leçons dans le Parcours seulement ;
  - un guide à part et un mode d'entraînement, sans ordre ;
  - **les deux (retenu par Julien) :** les leçons enseignent, Entraîner fait pratiquer.
- **L'exercice :**
  - **choisir la particule (retenu) :** de la compréhension qui oblige à traiter la particule ;
  - taper la particule (production) : plus tard.
- **La traduction :**
  - **affichée avant la réponse (mon choix) :** le débutant cherche quelle particule donne ce sens ;
  - affichée après : trop dur avec un vocabulaire encore maigre.

## Non-objectifs

- Pas de kanji.
- Pas de production écrite de la particule, ni de conjugaison.
- Les phrases de particules n'entrent pas dans les révisions espacées des kana.
- Pas de nuances avancées entre は et が au-delà des emplois de base (thème, sujet, « il y a », « aimer »).

## Laissé à l'implémentation

- La rédaction exacte des fiches et des phrases (Julien relit).
- Le dessin des écrans, qui reprend celui des Duels et des leçons de notion.
- Le poids exact des phrases ratées.

## Tests

- **Données :**
  - dix particules ;
  - au moins huit phrases par particule ;
  - chaque phrase a un seul trou, une particule de la liste, un piège différent de la bonne réponse et du français ;
  - identifiants uniques ;
  - tous les caractères sont couverts par les polices (`polices.test.js`) ;
  - un son existe pour chaque phrase.
- **Parcours :**
  - l'unité est placée après « Hiragana · lire des mots », dans le bon ordre de déblocage ;
  - les katakana ne sont pas bloqués ;
  - fiches, quiz à trou, questions de lecture de は dans la leçon 1, tampon de fin.
- **Entraîner :**
  - le mode est désactivé sans leçon faite ;
  - douze questions, trois choix dont le piège, la correction expliquée, la traduction visible ;
  - une erreur augmente le poids de la phrase ;
  - les résultats.
- **Sauvegarde :** défaut et réparation de `part`, fusion par l'entrée la plus récente.
- **Références golden :** inchangées.
