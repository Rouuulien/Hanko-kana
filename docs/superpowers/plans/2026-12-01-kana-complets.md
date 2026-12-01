# Kana complets : plan d'exécution

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** enseigner et vérifier le petit っ, les particules は/へ/を, les voyelles longues et les katakana étendus, avec des leçons de notions dans le Parcours et des questions sur des mots.

**Architecture :** données pures (`src/data/notions.js`, mots à lecture fournie, nouveaux kana dans `kana.js`), logique pure testée en unitaire (`src/core/romaji.js`, nouveau `src/core/wordquiz.js`), puis branchement dans le quiz (`src/modes/quiz.js`), les vues (`src/ui/views.js`) et la Rafale (`src/modes/rush.js`).

**Tech Stack :** modules ES natifs sans build, `node --test`, Playwright (projets `logique` et `parcours-chromium`).

**Spec :** `docs/superpowers/specs/2026-12-01-kana-complets-design.md`

## Global Constraints

- Sauvegarde additive : nouvelles clés dans `S.done` et `S.learned` seulement, aucune clé renommée, `hanko-kana-v1` intact.
- Aucune leçon ajoutée à une unité existante (h1 à h3, k1 à k3) : nouvelles unités `h4` et `k4` uniquement.
- Identifiants figés (clés de sauvegarde) : unités `h4`, `k4` ; leçons `h-sokuon`, `h-part`, `h-long`, `k-fa`, `k-ti`, `k-wi`, `k-she`, `k-va`, `k-bar`.
- Les questions sur des mots ne notent aucun kana (pas de `grade`) et rien n'entre dans `S.learned` à la fin d'une leçon de notion.
- Nouveau caractère dans `src/` → `npm run fonts` (test `polices`).
- Références `tests/golden/` régénérées (`npm run golden`) seulement là où la tâche le dit, changement justifié dans la PR.
- `npm run format`, `npm run lint`, `npm test` verts à chaque commit ; messages de commit en français avec les deux lignes de fin de session.

## Review Focus

1. Vraie sauvegarde qui a fini h1 à k3 : rien n'est perdu (tampons, kana, mots lisibles) et la prochaine leçon proposée est `h-sokuon` (test en tâche 3).
2. Question de mot ratée : elle revient en « Comment se lit ce mot ? », et l'écran de résultats liste le mot sans planter (`ITEMS[c]` indéfini pour un mot) (tâche 4).
3. Rafale sur こんにちは : « wa » est accepté, « ha » est une faute (tâche 5).
4. Lecture tapée : espaces et variantes acceptés (« watashiwa » comme « watashi wa », « shi »/« si ») (tâche 1).
5. Un mot de leçon de notion ne contient que des kana enseignés avant cette leçon (tâche 3).

---

### Task 1 : lectures des mots (particules, jetons de frappe, réponses tapées, pièges)

**Files :**
- Modify : `src/data/words.js` (format `kana|sens|lecture`, troisième champ facultatif ; carte `WORD`)
- Modify : `src/core/romaji.js` (`wordTokens`)
- Create : `src/core/wordquiz.js`
- Modify : `types/hanko.d.ts` (rien de nouveau dans `Word` : `r` existe déjà)
- Test : `tests/unit/mots.test.js` (nouveau), `tests/golden/` si les lectures de mots y figurent

**Interfaces :**
- Produces : `WORD: Record<string, Word>` (par `w.j`) exporté de `words.js` ; `wordTokens(w: Word): {c,r,al}[]` dans `romaji.js` (comme `typingTokens(w.j)`, mais aligné sur `w.r` : un は lu « wa » donne `{c:'は', r:'wa', al:[]}`, un へ lu « e » donne `{c:'へ', r:'e', al:[]}`) ; `readingOk(w: Word, typed: string): boolean` et `readingChoices(w: Word, pool: Word[], rnd?: () => number): string[]` dans `wordquiz.js`.

- [ ] **Step 1 : tests qui échouent** (`tests/unit/mots.test.js`)
  - `WORD['こんにちは'].r === 'konnichiwa'`, `WORD['わたしは'].r === 'watashi wa'`, `WORD['きって'].r === 'kitte'` ;
  - `wordTokens(WORD['こんにちは'])` : dernier jeton `{c:'は', r:'wa', al:[]}` ; `wordTokens(WORD['えきへいく'])` contient `{c:'へ', r:'e', al:[]}` ; un mot sans troisième champ donne exactement `typingTokens(w.j)` ;
  - `readingOk` : vrai pour « konnichiwa », « Konnichiwa », « watashiwa », « watashi wa », « kitte » ; faux pour « konnichiha », « kite », « watashi ha » ; vrai avec une variante de kana (« susi » pour すし) ;
  - `readingChoices` : 4 lectures distinctes, dont `w.r` ; pour きっぷ, contient « kipu » ; pour こんにちは, contient « konnichiha » ; pour ビール, contient « biru » ; aucune ne vaut `w.r` sans ses espaces.
- [ ] **Step 2 :** `node --test tests/unit/mots.test.js` → échec (exports absents).
- [ ] **Step 3 : implémenter.**
  - `words.js` : `w.r = r3 || romaji(w.j)`, puis ajouter les mots ci-dessous.
  - `wordTokens` : parcourt `typingTokens(w.j)` en consommant `w.r` sans espaces ; quand la lecture du jeton ne correspond pas et que le jeton est は (« wa ») ou へ (« e »), il prend cette lecture, sans variante.
  - `readingOk` : minuscules, espaces retirés, puis découpe la saisie jeton par jeton sur `wordTokens(w)` (lecture ou variante, retour arrière si besoin).
  - `readingChoices` : candidats-pièges, dans l'ordre :
    1. lecture littérale (は → « ha », へ → « he ») ;
    2. lecture sans consonne doublée par っ ;
    3. voyelles raccourcies (jeton ー retiré ; « ou », « uu », « ii », « ee », « aa » réduits) ;
    4. puis lectures d'autres mots de `pool`.
    Dédoublonner en ignorant les espaces, mélanger avec `rnd` (par défaut `Math.random`).
  - Mots ajoutés (`kana|sens|lecture`, la lecture seulement quand elle diffère) :
    - petit っ : `きって|timbre`, `きっぷ|billet`, `がっこう|école`, `ざっし|magazine`, `ちょっと|un peu`, `みっつ|trois (objets)`, `いっぱい|plein` ;
    - particules : `こんにちは|bonjour|konnichiwa`, `こんばんは|bonsoir|konbanwa`, `わたしは|moi (thème)|watashi wa`, `えきへいく|aller à la gare|eki e iku` ;
    - voyelles longues : `おかあさん|maman`, `おにいさん|grand frère`, `せんせい|professeur`, `とけい|montre` ;
    - essentiels : `ありがとう|merci`, `すみません|excusez-moi`, `いくら|combien ?`, `どこ|où ?`, `でぐち|sortie`, `いりぐち|entrée`, `おねがいします|s’il te plaît`, `コンビニ|supérette` ;
    - katakana étendus (lisibles après la tâche 2) : `カフェ|café (le lieu)`, `フォーク|fourchette`, `パーティー|fête`, `シェフ|chef cuisinier`, `ファイル|fichier`, `チェック|vérification`.
    Vérifier qu'aucun n'existe déjà dans `WORDS`.
- [ ] **Step 4 :** `node --test tests/unit/mots.test.js tests/unit/romaji.test.js` → vert. `npm run golden`, puis lire le diff : seuls des mots ajoutés et des lectures de particules changent. `npm run fonts` si le test `polices` le demande.
- [ ] **Step 5 :** commit « Mots : lecture des particules, mots avec っ et essentiels, réponses tapées et pièges ».

### Task 2 : katakana étendus (unité k4, Tableau)

**Files :**
- Modify : `src/data/kana.js` (unité `k4` « Katakana · sons étrangers »)
- Modify : `src/ui/views.js` (`sheetV` : section « Sons étrangers » en katakana)
- Test : `tests/unit/romaji.test.js` (et autres tests qui codent « 208 »), `tests/unit/consignes.test.js`, `tests/golden/`

**Interfaces :**
- Produces : `ITEMS` enrichi de 16 kana (écriture `k`) ; `UNITS` contient `k4` après `k3`, avec les leçons `k-fa` (ファ フィ フェ フォ : fa fi fe fo), `k-ti` (ティ ディ : ti di), `k-wi` (ウィ ウェ : wi we), `k-she` (シェ ジェ チェ : she je che), `k-va` (ヴァ ヴィ ヴ ヴェ ヴォ : va vi vu ve vo). `TOTAL` passe de 208 à 224. Pas de ウォ, qui se lirait comme ヲ.

- [ ] **Step 1 : tests qui échouent.**
  - `ITEMS['ファ'].r === 'fa'`, `ITEMS['ヴ'].r === 'vu'`, `TOTAL === 224` ;
  - `UNITS.map(u => u.id)` se termine par `'k3', 'k4'` ;
  - `SL.k` se termine par les leçons `k-fa` … `k-va` (puis `k-bar`, ajoutée en tâche 3) ;
  - le test `consignes` reste vert : aucun nouveau kana ne partage la lecture d'un autre ;
  - les tests qui écrivent « 208 » écrivent « 224 ».
- [ ] **Step 2 :** `npm run test:unit` → échec sur ces assertions.
- [ ] **Step 3 : implémenter.**
  - Les kana s'ajoutent avec `mk('k', …)` à partir de leur forme hiragana (ふぁ → ファ, ゔ → ヴ).
  - Titres des leçons : « F · fa fi fe fo », « Ti · di », « W · wi we », « Sh · j · ch », « V ».
  - `sheetV` affiche `unitItems(us[3])` sous un sous-titre « Sons étrangers » quand l'unité existe et a des kana.
  - Pas de tracé pour ces combinaisons : `canDraw` doit déjà renvoyer faux, à vérifier par un test.
- [ ] **Step 4 :** `npm run fonts` (petits ァ ィ ゥ ェ ォ et ヴ), `npm run golden` (lectures des 224 kana), `npm test` → vert.
- [ ] **Step 5 :** commit « Katakana étendus : unité « sons étrangers » (ファ, ティ, シェ, ヴ…) ».

### Task 3 : leçons de notions (données, unité h4, Parcours, déblocage)

**Files :**
- Create : `src/data/notions.js`
- Modify : `src/data/kana.js` (unité `h4` ; leçon `k-bar` en fin de `k4`), `types/hanko.d.ts` (`Lesson.g?: string`, `Lesson.notion?: boolean`, interface `Notion`)
- Modify : `src/ui/views.js` (`unitV` : glyphe `l.g || l.items[0]`, pas de nœud de test quand `unitItems(u)` est vide ; héros de l'Accueil : glyphe de notion quand `items` est vide)
- Test : `tests/unit/notions.test.js` (nouveau), `tests/logique/sauvegardes.spec.js`

**Interfaces :**
- Produces :
  - `NOTIONS: Record<string, Notion>`, avec `Notion = { t: string, g: string, cards: { x: string, ex: string[] }[], words: string[] }`. `x` est une explication courte en HTML, `ex` des mots de `WORD` montrés en exemple, `words` les mots du quiz (8 à 12).
  - Leçons `{ id, t, items: [], notion: true, g }` dans `LES` et `SL`.
  - Unité `h4` « Hiragana · lire des mots » = `h-sokuon` (g « っ »), `h-part` (g « は »), `h-long` (g « う ») ; `k-bar` (g « ー ») en dernière leçon de `k4`.

- [ ] **Step 1 : tests qui échouent.**
  - chaque leçon de notion a une entrée `NOTIONS`, au moins 2 fiches et 8 mots, tous présents dans `WORD` ;
  - **chaque mot d'une notion n'utilise que des kana enseignés dans les leçons qui la précèdent** dans `SL` de son écriture (et, pour `k-bar`, des hiragana éventuels) ;
  - `h-part` ne contient que des mots avec particule, `h-sokuon` que des mots avec っ, `k-bar` que des mots avec ー ;
  - `unlocked(LES['h-sokuon'])` est faux tant que la dernière leçon de h3 n'est pas faite, vrai ensuite ;
  - avec la vraie sauvegarde et toutes les leçons h1 à k3 faites : `nextLesson().id === 'h-sokuon'`, `S.tests` inchangé, `allDone()` faux.
- [ ] **Step 2 :** `npm run test:unit` → échec.
- [ ] **Step 3 : implémenter les données et l'affichage du Parcours.**
  - Textes des fiches : courts, tutoiement, une idée par fiche, comme les astuces existantes. Ils sont repris de la spec et des notes de la PR #48 (`NOTE_L`) pour les voyelles longues. Mots japonais en `<span lang="ja">`.
  - Exemples de fiches :
    - っ : « Le petit っ ne se prononce pas : il marque une courte pause et double la consonne qui suit. きって se lit « kitte ». » ;
    - particules : « Quand は sert de particule, il se lit « wa » » ;
    - へ : « Quand へ sert de particule, il se lit « e » » ;
    - を : « を se lit toujours « o » ».
  - Pas de tampon pour `h4`.
- [ ] **Step 4 :** `npm test` → vert ; `npm run fonts` si besoin.
- [ ] **Step 5 :** commit « Parcours : leçons de notions (petit っ, particules, voyelles longues, trait ー) ».

### Task 4 : déroulé d'une leçon de notion (fiches, quiz de mots, résultats)

**Files :**
- Modify : `src/modes/quiz.js` (`startLesson`, `lessonQueue`, `answer`, `answerTyped`, `settle`, `finish`), `src/ui/views.js` (`cardsV` → branche notion, `quizV` → types `w2r` et `wtype`, `resV` → mots dans « À retravailler »), `src/ui/events.js` si un geste change
- Test : `tests/parcours/notions.spec.js` (nouveau)

**Interfaces :**
- Consumes : `NOTIONS`, `WORD`, `readingOk`, `readingChoices` (tâches 1 et 3).
- Produces : types de question `w2r` (« Comment se lit ce mot ? », 4 lectures dans `Q.o`) et `wtype` (« Écris sa lecture »), avec `Q.c` = le mot. Une question de mot ratée revient en `w2r` (`retry`).

- [ ] **Step 1 : tests navigateur qui échouent** (`notions.spec.js`, vraie sauvegarde avec h1 à h3 faites)
  - la leçon `h-sokuon` montre ses fiches (points de progression = nombre de fiches), puis « Passer au quiz » ;
  - question `w2r` sur きっぷ : 4 boutons, choisir la bonne lecture → « juste » ; choisir « kipu » → « Réponse : きっぷ = kippu », et la question revient en fin de file ;
  - question `wtype` : « watashiwa » accepté pour わたしは ;
  - fin de leçon : `S.done['h-sokuon'] === true`, `S.learned` identique à avant, résultats affichés, mots ratés listés avec leur lecture, sans erreur dans la console ;
  - une révision lancée ensuite ne contient aucun mot.
- [ ] **Step 2 :** `npx playwright test tests/parcours/notions.spec.js --project=parcours-chromium` → échec.
- [ ] **Step 3 : implémenter.**
  - File de questions d'une notion : chaque mot de `words` en `w2r`, puis la moitié en `wtype`, mélangés comme `lessonQueue`.
  - Les questions de mots n'entrent jamais dans `pickType` ni dans les révisions.
  - `finish` d'une notion : `S.done[id] = true`, XP de leçon comme une leçon de kana, aucun ajout à `S.learned`.
  - Prompt d'un mot : grand mot en kana (style `.pk`, taille adaptée à la longueur), bouton Écouter (après la réponse, comme aujourd'hui).
- [ ] **Step 4 :** `npm test` → vert.
- [ ] **Step 5 :** commit « Quiz : questions de lecture de mots et déroulé des leçons de notions ».

### Task 5 : Rafale et onglet Mots avec les lectures fournies

**Files :**
- Modify : `src/modes/rush.js` (`unitW` utilise `wordTokens(w)`)
- Test : `tests/parcours/jeux.spec.js`

**Interfaces :**
- Consumes : `wordTokens` (tâche 1).

- [ ] **Step 1 : test qui échoue.** Rafale en mots, la file forcée sur こんにちは : taper « konnichi » puis « wa » termine le mot sans faute ; taper « ha » à la place de « wa » compte une faute.
- [ ] **Step 2 :** `npx playwright test tests/parcours/jeux.spec.js -g "particule" --project=parcours-chromium` → échec.
- [ ] **Step 3 :** `unitW = w => ({ j: w.j, f: w.f, t: wordTokens(w) })`. L'onglet Mots affiche déjà `w.r`, à vérifier dans le même test (« konnichiwa » visible sur la carte du mot quand il est lisible).
- [ ] **Step 4 :** `npm test` → vert.
- [ ] **Step 5 :** commit « Rafale : particules tapées comme elles se lisent ».

### Task 6 : vérification finale et captures

- [ ] **Step 1 :** `npm run format && npm run lint && npm test` → vert.
- [ ] **Step 2 :** captures à 390 px : une fiche de notion, une question `w2r`, la section « Sons étrangers » du Tableau, le Parcours avec `h4`, à envoyer à Julien avec la liste des textes de fiches et des mots, pour relecture avant fusion.
- [ ] **Step 3 :** PR vers `main` (corps : changements, régénération des références justifiée, captures), puis attendre le « Fusionne » de Julien.
