# Dialogues : de vraies répliques du quotidien, à trous

Conception du 07/12/2026, à valider par Julien.

## Intention

Il manque à Hanko un exercice où l'on apprend **de vraies phrases et des échanges du quotidien** : saluer, se présenter, payer au konbini, commander au restaurant. Julien veut « faire la meilleure application possible », en s'inspirant au maximum de Mochikana (onglet Conversation : scènes, réplique écoutée, « Listen & fill in the blank » avec des tuiles de kana, « Choose the meaning of », récapitulatif des phrases apprises), **sans rien en copier** : ni personnages, ni visuels, ni dialogues.

Les dialogues sont le tronc de « Prêt pour le Japon » (rapport du 29/11 : scènes de voyage, « Tu entendras », « Tu pourras dire »). La part gratuite ou payante se décidera plus tard (Julien, 07/12) : pour l'instant, tout est dans le dépôt et gratuit.

## Objectifs

- Des **scènes courtes** (6 à 8 répliques, environ 2 minutes) entre deux personnes, dont **toi**, jouées réplique après réplique, chacune avec son son.
- Trois exercices glissés dans la scène :
  - **Complète ce que tu entends** : un mot manque dans la réplique, tu le reconstruis avec des tuiles de kana ;
  - **Que veut dire… ?** : le sens d'une réplique parmi trois ;
  - **Que réponds-tu ?** : l'autre parle, tu choisis ta réplique parmi trois.
- Un **récapitulatif** « Tu sais dire » à la fin, et les répliques reviennent dans les révisions.
- Une **grille de scènes** à choisir et à rejouer, dans l'onglet Mots (approche A).

## Non-objectifs

- Pas de kanji (le jeu enseigne les kana) ; pas de saisie libre ni de reconnaissance vocale.
- Pas de répartition gratuit / payant, pas de compte à rebours de voyage, pas de carte d'allergies (sujet de sécurité, relecture native exigée).
- Pas d'anglais pour l'instant (textes dans `src/data/`, comme le reste).

## Anti-objectifs

- **Ressembler à Mochikana** au point qu'on reconnaisse leur appli : mascotte qui parle, illustrations chargées, couleurs, scènes ou répliques reprises.
- **Du japonais faux ou guindé.** Les répliques doivent être celles qu'on entend vraiment (formules polies du personnel, réponses simples du voyageur). Pas de traduction automatique : je relis tout moi-même ; un natif reste le meilleur relecteur.
- **Une voix qui trahit la réponse** ou qui lit mal (accent, découpage) : chaque son est vérifié.
- **Faire perdre la progression** : nouveaux champs seulement, fusionnés sans perte.

## Approches considérées

- **A. Un espace « Dialogues » dans l'onglet Mots (choisie par Julien).** Grille de scènes à choisir et à rejouer, les mots ensuite. Le plus proche de Mochikana, la maison naturelle de « Prêt pour le Japon », sans sixième onglet (Apple en déconseille plus de cinq sur iPhone). Prix : l'onglet change de rôle et de nom.
- B. Une unité du Parcours, une leçon par scène : guidé, mais pas de libre choix et l'unité arrive après les katakana.
- C. Un mode d'Entraîner : le moins de travail, mais Entraîner sert à réviser, pas à découvrir, et sa barre est pleine.

## Ce que Julien a décidé

- Approche A (07/12).
- S'inspirer au maximum de Mochikana sans copier (07/12).
- Gratuit / payant : plus tard (07/12).

## Conception (propositions, à corriger)

### Onglet

- L'onglet **Mots** devient **Dialogues**, avec en haut deux faces (même bouton à deux faces que les Duels) : **Scènes** (par défaut) et **Mots** (la liste actuelle, inchangée). La face choisie n'est pas sauvegardée.
- **Grille de scènes** : une carte par scène, son titre français, sa phrase clé en kana (いらっしゃいませ), une petite icône sobre au trait (dessinée pour Hanko, une par lieu). Une scène faite porte le sceau de fin de leçon en petit.
- **Ouverture** : les scènes s'ouvrent quand l'unité « Hiragana · les bases » (h1) est faite ; avant, la face Scènes dit pourquoi. Une scène avec des katakana (コンビニ, カード) s'ouvre aussi : le romaji reste sous les kana pas encore sus.

### Une scène

- **Déroulé façon messagerie** : les répliques arrivent l'une après l'autre en bulles, l'autre à gauche, toi à droite, chacune lue à son arrivée (bouton pour réécouter). Toucher une bulle montre le français et le romaji.
- **Japonais en kana avec espaces entre les mots**, comme les phrases de particules (`わたし は がくせい です。`) ; katakana pour les mots étrangers. Romaji caché pour ce qui est bien su, selon la règle de `hideRomaji` et le réglage `S.romaji`.
- **Exercices** (3 à 4 par scène, à des répliques choisies dans les données) :
  - *Complète ce que tu entends* : la réplique s'écrit avec un trou `＿＿＿` ; dessous, des tuiles de kana : ceux du mot, mélangés, plus **un ou deux pièges qui sonnent proche** (`adversaires`, src/core/ecoute.js). On touche les tuiles dans l'ordre ; effacer est possible ; « Valider ». Romaji sous une tuile tant que le kana n'est pas su.
  - *Que veut dire… ?* : trois sens en français (deux pris dans les autres répliques de la scène).
  - *Que réponds-tu ?* : après la réplique de l'autre, trois répliques possibles en japonais ; la bonne est fixée dans les données, les deux autres aussi (choisies pour être plausibles mais fausses, comme les pièges des particules).
- **Pas de réponse soufflée** : une réplique qui porte un exercice ne montre ni son français ni son romaji avant la réponse.
- **Une erreur** : la bonne réponse s'affiche, la réplique est relue, on continue (pas de vies) ; la réplique ratée est notée pour revenir plus souvent.
- **Fin** : « Tu sais dire » liste les répliques clés de la scène (japonais, français, son), puis « Rejouer » ou « Autres scènes ». Le temps passé compte pour l'objectif du jour, comme tout exercice.

### Révisions

- À la fin des **révisions du jour**, deux questions de dialogue (*Que réponds-tu ?* ou *Complète*) prises dans les scènes faites, les répliques ratées d'abord, comme les deux « Quel mot entends-tu ? ». Elles ne notent aucun kana.

### Première série de scènes (tronc « Survivre »)

1. **Bonjour** : salutations du matin, de l'après-midi, du soir, au revoir.
2. **Faire connaissance** : はじめまして, わたし は … です, フランス から きました, よろしく おねがいします.
3. **Merci, pardon** : ありがとう ございます, すみません, だいじょうぶ です, どういたしまして.
4. **Au konbini** : いらっしゃいませ, sac, réchauffer, payer par carte.
5. **Au restaurant** : combien de personnes, la carte, commander « ceci », l'addition.
6. **Combien ça coûte ?** : これ は いくら ですか, prix en yens, はい / いいえ.

Ensuite : demander son chemin, à la gare, à l'hôtel. Exemple du niveau visé, *Au konbini* :

| Qui | Réplique | Français |
| --- | --- | --- |
| Employé | いらっしゃいませ。 | Bienvenue. |
| Employé | ふくろ は いりますか。 | Il vous faut un sac ? |
| Toi | いいえ、だいじょうぶ です。 | Non, ça ira. |
| Employé | おべんとう、あたためますか。 | Je vous réchauffe le bento ? |
| Toi | はい、おねがいします。 | Oui, s'il vous plaît. |
| Employé | ろっぴゃく はちじゅう えん です。 | 680 yens. |
| Toi | カード で おねがいします。 | Par carte, s'il vous plaît. |
| Employé | ありがとう ございました。 | Merci beaucoup. |

Exercices : *Complète* sur ふくろ (pièges ぶ, ほ) ; *Que réponds-tu ?* après おべんとう、あたためますか (はい、おねがいします / いらっしゃいませ / はじめまして) ; *Que veut dire* カード で おねがいします.

### Sons

- **Synthèse Kokoro**, comme les phrases de particules, **à partir d'une version avec kanji** (`scripts/audio/voix-dialogues.json`) pour l'accent et le découpage ; le japonais affiché reste en kana.
- **Deux voix par scène**, une par personne, toujours les mêmes rôles (par exemple `jf_alpha` pour toi, `jm_kumo` ou une autre voix pour l'autre), pour qu'on suive qui parle.
- Vérifiés comme les sons de particules (`verifie-voix.mjs` : la transcription Whisper retombe sur la réplique) ; source et licence dans `audio/sources.json`. Voix de l'appareil en secours, comme partout.

### Sauvegarde (additive)

- `S.scenes` : `{ [id]: { n, at } }`, scènes finies (nombre de fois, dernière fois) ; fusion : le plus grand `n`, le plus récent `at`.
- `S.dial` : `{ [repliqueId]: { n, at } }`, poids des répliques ratées, même forme et même fusion que `S.part`.
- Les deux dans `fresh()`, `OBJECT_FIELDS`, `merge()` et l'interface `State`. Identifiants de scènes et de répliques stables (`d-konbini`, `d-konbini-04`), jamais renommés.

### Code (par analogie avec l'écoute et les particules)

- `src/data/dialogues.js` : scènes, répliques, exercices, textes des écrans (`TD`).
- `src/core/dialogues.js` : files d'exercices d'une scène, tuiles, choix, révisions, notes dans `S.dial` ; testé en unitaire.
- `src/ui/dialogues-view.js` : grille, bulles, exercices, récapitulatif ; `src/modes/dialogues.js` : lancement par le moteur des quiz ou un moteur de scène.
- Tests : données (kana seulement, espaces, traductions, pièges différents de la réponse, son pour chaque réplique), logique, parcours Playwright (jouer une scène, une erreur, le récapitulatif, les révisions, la face Mots inchangée), fusion des nouveaux champs.

## Méthode

- **Maquette d'abord** (règle du projet) : grille de scènes, une scène en cours, *Complète* avec tuiles, *Que réponds-tu ?*, récapitulatif, clair et sombre, à 390 px. Rien de l'écran n'est codé avant le « Go » de Julien ; contenu, logique et sons peuvent avancer avant.
- Contrastes 4,5:1, zones tactiles de 44 px, polices sans poids en plus (`npm run fonts` si un caractère est nouveau).

## Laissé à qui construit

- Le détail des icônes de scène et des bulles (dans l'esprit sobre du « bassin »), validé par la maquette.
- Le moteur : réutiliser `initQuiz` avec de nouveaux types, ou un petit moteur de scène, selon ce qui reste le plus simple.
- Le choix exact des voix Kokoro après écoute.

## Révisions à l'exécution (07/12)

- **L'œil des traductions** (demande de Julien sur la maquette) : sur l'écran de scène, un bouton œil à droite du titre affiche ou cache, sous chaque bulle, le romaji et le français. Cachés au départ ; état d'interface non sauvegardé (`ui.trad`). Le récapitulatif « Tu sais dire » garde toujours son français. Toucher une bulle ne montre plus rien : l'œil remplace ce geste.
- **Onglet** : icône de bulle à la place du livre de Mots ; l'id `words` reste.
- **Voix** : choisies par transcription Whisper medium (Claude ne peut pas écouter). La voix masculine `jm_kumo` lisait 千円 « 声援 » et いえいえ « やや » : la vendeuse de *Combien ça coûte ?* est une voix de femme (`jf_gongitsune`), et deux répliques s'allongent, おべんとう、あたためますか (au lieu de あたためますか) et いえいえ、だいじょうぶ です よ (au lieu de いえいえ).
- **Registre des traductions** : « vous » avec le personnel et les inconnus, « tu » avec Haruka.
- **Fin de scène** : pas de bloc « À retravailler » (le récapitulatif et la phrase de fin le remplacent) ; « Rejouer » et « Autres scènes ».
- **Révisions** : les deux questions de dialogue viennent même sans son ; « Que réponds-tu ? » y montre la réplique de l'autre qui précède.

