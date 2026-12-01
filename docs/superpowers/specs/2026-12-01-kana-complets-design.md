# Kana complets : petit っ, particules, voyelles longues, katakana étendus

Date : 01/12/2026. Statut : approche B choisie par Julien le 01/12 (« Oui, la réponse B »), document à valider.

## Intention

Vague 1 du plan (rapport `reports/`, non publié), premier des trois chantiers validés par Julien : 1. kana complets, 2. le son, 3. l'anglais. Le Parcours N5 (vocabulaire, grammaire, kanji) vient après.

Aujourd'hui, un débutant qui termine le Parcours ne sait pas lire des mots qu'il croise dès son premier jour au Japon :

- **petit っ** : l'appli le lit et le tape déjà (`romaji`, `typingTokens`), mais aucun des 175 mots n'en contient et rien ne l'explique (きっぷ, がっこう) ;
- **particules** : は, へ et を se lisent « wa », « e » et « o » quand ils sont particules. Seul を est lu correctement : こんにちは serait transcrit « konnichiha » ;
- **voyelles longues** : expliquées depuis la PR #48 sur les fiches de う et ア et dans Mots, mais ni enseignées ni vérifiées ;
- **katakana étendus** : ファ, ティ, シェ… n'existent pas, donc ファイル ne se débloque jamais ;
- **mots essentiels absents** : ありがとう, すみません, いくら, どこ, でぐち, コンビニ…

Règle de Julien : « La pédagogie avant tout ». Ces notions doivent être enseignées et vérifiées, pas seulement mentionnées.

## Objectifs

- Trois **leçons de notions** dans le Parcours, chacune faite de fiches d'explication puis d'un quiz de lecture de vrais mots : « Le petit っ », « Les particules は, へ, を », « Les voyelles longues ».
- Une leçon de notion « Le trait ー » côté katakana.
- Des **leçons de katakana étendus**, comme les lignes existantes (fiches, tracé, quiz, révisions).
- Le **quiz sait interroger sur des mots** : lire un mot et choisir sa lecture parmi quatre, ou taper sa lecture.
- La **bonne lecture des particules** dans les mots (こんにちは → « konnichiwa »).
- Des **mots nouveaux** : avec っ, avec particules, mots essentiels du voyage, mots en katakana étendus.

## Hors sujet

- Le rôle grammatical des particules et les autres particules (が, に, で…) : Parcours N5.
- Le sens des mots en question de quiz (« que veut dire… ? ») et une carte de progression des mots (`S.vocab`) : Parcours N5, comme le prévoit le rapport.
- L'audio : chantier 2. L'anglais : chantier 3 (les textes ajoutés ici seront traduits avec le reste).

## Anti-objectifs

- Faire perdre ou fausser une progression : un joueur qui a fini le Parcours le garde fini, ses tampons et ses kana ne changent pas.
- Bloquer un joueur avancé : les nouvelles leçons s'ajoutent, elles ne réordonnent rien de ce qui est fait.

## Contraintes

- Sauvegarde : uniquement additive (CLAUDE.md). Nouvelles leçons = nouvelles clés dans `S.done`, jamais de renommage ; nouveaux kana = nouvelles clés dans `S.learned`.
- Les tampons existants (`S.tests` par unité) gardent leur sens : on n'ajoute aucune leçon dans une unité existante, sinon un joueur ayant fini l'unité h1 la verrait de nouveau incomplète.
- Polices : tout nouveau caractère passe par `npm run fonts` (test `polices`).
- Tracés : les katakana étendus sont des combinaisons de deux kana existants. On ne les dessine pas, comme les combinaisons actuelles (ひゃ…).

## Approches envisagées

- **A. Astuces et mots** : une astuce sur les fiches, des mots qui contiennent les notions. Quelques jours, mais un débutant qui ne lit pas les astuces passe à côté, et rien ne vérifie qu'il a compris.
- **B. Leçons dédiées dans le Parcours (retenue par Julien)** : fiches d'explication puis quiz de lecture de mots. Une à deux semaines : il faut un nouveau type de leçon et des questions sur des mots.

## Conception

1. **Deux nouvelles unités**, en fin de chaque écriture :
   - `h4` « Hiragana · lire des mots » : leçons `h-sokuon` (Le petit っ), `h-part` (Les particules は, へ, を), `h-long` (Les voyelles longues) ;
   - `k4` « Katakana · sons étrangers » : lignes de katakana étendus, puis la leçon de notion `k-bar` (Le trait ー).

   Elles suivent le déblocage actuel (leçon après leçon, dans l'ordre de `SL`). Un joueur qui a tout fini voit simplement de nouvelles leçons à faire.
2. **Leçon de notion** : une leçon sans nouveau kana (`items` vide) et avec des fiches d'explication (texte et exemples), puis un quiz de mots choisis pour elle. Les fiches suivent le style des fiches de kana : grand exemple en japonais, lecture, explication courte. Terminer la leçon la marque faite (`S.done`), sans rien ajouter à `S.learned`.
3. **Questions sur des mots** (nouveaux types de question du quiz) :
   - « Comment se lit ce mot ? » : un mot en kana, quatre lectures proposées. Les mauvaises lectures sont des pièges plausibles : っ oublié (« kipu » pour きっぷ), particule lue à la lettre (« konnichiha »), voyelle courte (« biru » pour ビール) ;
   - « Écris sa lecture » : taper la lecture d'un mot, avec les mêmes variantes acceptées que la Rafale (`typingTokens`).
   Ces réponses ne notent aucun kana dans les révisions (pas de `grade`) : le sens et la révision des mots viendront avec `S.vocab` (N5).
4. **Lecture des particules** : un mot peut porter sa lecture quand elle diffère de la lecture kana par kana (format des mots `kana|sens|lecture`, troisième champ facultatif). こんにちは|bonjour|konnichiwa. La Rafale, l'onglet Mots et le quiz utilisent cette lecture.
5. **Katakana étendus**, environ 13 à 15 : ファ, フィ, フェ, フォ, ティ, ディ, ウィ, ウェ, ウォ, シェ, ジェ, チェ, ヴ (liste exacte laissée au constructeur, ordre des lignes compris). Ils s'ajoutent à `ITEMS` (écriture k) et suivent les règles des combinaisons (pas de tracé, lecture tapée en Rafale). Le total de kana (« kana vus x / TOTAL ») augmente d'autant.
6. **Mots ajoutés** (sens en français, rédigés par nous, sans reprendre de dictionnaire sous licence) : au moins 5 mots avec っ (きって, きっぷ, がっこう, ざっし, ちょっと), 4 avec particules (こんにちは, こんばんは, わたしは…), les essentiels (ありがとう, すみません, いくら, どこ, でぐち, いりぐち, コンビニ), et des mots en katakana étendus (カフェ, フォーク, パーティー, シェフ…).
7. **Tampons** : `k4` a son test comme les autres unités (sur ses kana). `h4` n'a que des notions : pas de test d'unité (le Parcours ne montre pas de tampon pour elle).

## Tests

- Unitaires :
  - lecture des mots (っ, particules avec lecture fournie, voyelles longues) ;
  - nouveaux kana dans `ITEMS` ;
  - déblocage : `h4` après `h3`, et une sauvegarde qui avait tout fini reste valide (tampons, kana) ;
  - fusion des nouvelles clés `S.done`.
- Navigateur :
  - parcours d'une leçon de notion (fiches puis quiz de mots, leçon marquée faite, aucun kana ajouté aux révisions) ;
  - question « Comment se lit ce mot ? » et question tapée ;
  - Rafale sur un mot à particule ;
  - vraie sauvegarde (`tests/fixtures/vraie-sauvegarde.json`) : rien de perdu, nouvelles leçons proposées au bon endroit.

## Laissé au constructeur

- Les textes des fiches d'explication et la liste finale des mots, relus par Julien avant fusion.
- La liste et l'ordre exacts des katakana étendus.
- La mise en forme des fiches de notion, dans le style des fiches de kana existantes (une capture avant fusion).
- Le nombre de questions par quiz de notion (de l'ordre de 8 à 12, comme une leçon actuelle).
