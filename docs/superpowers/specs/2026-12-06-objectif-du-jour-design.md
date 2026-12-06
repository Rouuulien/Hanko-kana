# Objectif du jour

Julien a validé la maquette le 2026-12-06 (« So cool! ») et a tranché trois points :
- la carte va sous les révisions ;
- la série de jours ne change pas : toute pratique compte ;
- les textes sont plus sobres.

Il avait choisi plus tôt de compter l'objectif en minutes (choix 1).

## Pourquoi

Le « 500 XP » de l'Accueil ne veut rien dire pour le joueur : l'XP ne se compte pas pareil en leçon, en Rafale ou en Pinceau. La revue de design proposait de le retirer ou d'en faire un objectif. Julien veut que le joueur fixe lui-même son objectif quotidien et le suive sur l'Accueil, sans flamme, sans pénalité et sans notification.

Il n'existe pas de durée quotidienne officielle (voir la conversation du 2026-12-06 : FSI, Cambridge et l'effet d'espacement de Cepeda et al., 2006). On propose donc 5, 10, 15 ou 20 min, ou une valeur libre, avec 10 min comme repère et l'idée qu'un peu chaque jour vaut mieux qu'une longue séance.

## Ce que voit le joueur

1. **Sur l'Accueil, sous les révisions,** une carte « Objectif du jour ». Elle a trois états :
   - **Jamais choisi :**
     - « Un objectif pour chaque jour ? » ;
     - « Un peu chaque jour vaut mieux qu'une longue séance. » ;
     - les choix 5, 10, 15 et 20 min, et « Autre », qui ouvre les Réglages ;
     - un lien « Pas d'objectif » met l'objectif à zéro et la carte disparaît.
   - **En cours :** un anneau Sauge qui se remplit, « Objectif du jour » et « 6 min sur 10 ».
   - **Atteint :** le sceau Koï rouge à la place de l'anneau, « Objectif atteint » et « 12 min aujourd'hui ».
   - **La semaine :** sous l'anneau ou le sceau, du lundi au dimanche (L M M J V S D).
     - Un jour atteint porte un petit sceau Koï, un jour manqué est un cercle vide, sans reproche.
     - Aujourd'hui est entouré, et les jours à venir sont en pointillé.
     - Pour VoiceOver, chaque jour a un libellé (« lundi, objectif atteint », « mercredi »).
2. **Dans les Réglages,** une section « Objectif du jour » :
   - les choix 5, 10, 15, 20 min, « Autre » (un champ de 1 à 120 min) et « Aucun » ;
   - une phrase dit ce qui compte.
3. **Sur l'Accueil,** « Ta progression » perd « XP » et garde trois chiffres. `S.xp` reste dans la sauvegarde.
4. **Inchangé :** la série « n jours de suite » de l'en-tête. Toute pratique compte, comme aujourd'hui.

## Ce qui compte : le temps actif

- **Où :** sur un écran d'exercice, c'est-à-dire la fiche de leçon, un quiz (leçon, test, révision, Duels), une partie de Rafale ou de Pinceau. Les écrans de résultats, l'Accueil, les onglets et les Réglages ne comptent pas.
- **Quand :** la page doit être visible, et le joueur doit avoir touché l'écran ou une touche dans les 30 dernières secondes. Une appli laissée ouverte sur une question ne remplit donc pas l'objectif.
- **Comment :** un pas de 5 s ajoute 5 s au jour courant (date locale, `ld()`).
- **Le sceau :** dès que le temps du jour atteint l'objectif, le jour reçoit son sceau. Il est figé : baisser ou monter l'objectif ensuite ne le retire pas.

## Sauvegarde (ajouts seulement)

| Champ | Valeur par défaut | Sens | Fusion |
| --- | --- | --- | --- |
| `goal` | `null` | minutes par jour ; `null` = jamais choisi, `0` = pas d'objectif | réglage : la version la plus récente (`at`), sauf `null` (jamais choisi), qui n'efface pas un objectif choisi sur l'autre appareil |
| `days` | `{}` | secondes actives par jour (`AAAA-MM-JJ`) | par jour, le maximum (deux appareils le même jour : on ne compte rien deux fois) |
| `stamps` | `{}` | jours où l'objectif a été atteint (`true`) | union |

- **Réparation :** `days` et `stamps` entrent dans `OBJECT_FIELDS`, donc `readSave` les répare.
- **Types :** ils sont ajoutés à `types/hanko.d.ts`.
- **Taille :** `days` ne garde que les 60 derniers jours, élagués à l'écriture. Les sceaux restent tous, car c'est l'historique du joueur.
- **Écritures :** la sauvegarde se fait au plus une fois par minute pendant l'exercice, et à la sortie de l'écran d'exercice.

## Approches considérées

- **Compter le temps dans chaque mode :** trop de points d'accroche, et les modes futurs seraient oubliés.
- **Une horloge commune, avec écran d'exercice, page visible et geste récent (retenu) :** un seul endroit, et la même règle pour tous les modes.
- **Recalculer les sceaux avec l'objectif du moment :** baisser l'objectif tamponnerait des jours passés. Non retenu : le sceau est figé quand il est gagné.

## Textes

Tous les textes sont dans `src/data/objectif.js`.

## Non-objectifs

- Pas de notification ni de rappel.
- Pas de flamme ni de pénalité.
- Pas de calendrier au-delà de la semaine en cours.
- Pas de changement de la série de jours ni de l'XP gagnée.

## Tests

- **Logique (`src/core/objectif.js`, unitaires) :**
  - crédit de temps, sceau au seuil puis figé ;
  - pas de sceau sans objectif ;
  - semaine du lundi au dimanche (aujourd'hui, jours à venir, jours tamponnés) ;
  - élagage à 60 jours.
- **Fusion :** maximum par jour, union des sceaux, objectif de la version la plus récente, rien de perdu quel que soit l'ordre des arguments.
- **État :** valeurs par défaut, et réparation de `days` et `stamps` abîmés.
- **Parcours (Playwright, horloge simulée) :**
  - invitation sur une sauvegarde neuve ;
  - choix de 10 min, puis « 0 min sur 10 » ;
  - « Pas d'objectif » cache la carte, « Aucun » et « Autre » fonctionnent dans les Réglages ;
  - une leçon avec des gestes réguliers donne « 6 min sur 10 » ;
  - sans geste, rien ne compte ;
  - l'objectif atteint donne le sceau et « Objectif atteint » ;
  - l'Accueil n'affiche plus d'XP, et la série de l'en-tête est inchangée.
