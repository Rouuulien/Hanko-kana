# Dialogues : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** des scènes du quotidien à trous (répliques en bulles avec leur son, *Complète ce que tu entends* avec des tuiles de kana, *Que veut dire… ?*, *Que réponds-tu ?*, récapitulatif « Tu sais dire »), dans l'onglet Mots devenu « Dialogues », et deux questions de dialogue en fin de révisions.

**Architecture:** contenu dans `src/data/dialogues.js` ; logique pure dans `src/core/dialogues.js` (tuiles, files, poids des répliques ratées `S.dial`, scènes finies `S.scenes`). Une scène passe par le moteur des quiz (`src/modes/quiz.js`, `ui.ses.kind = 'scene'`) avec quatre types : `dline` (une réplique qui arrive), `dfill`, `dsens`, `drep`. Les écrans sont dans `src/ui/dialogues-view.js`, le lancement dans `src/modes/dialogues.js`. Les sons sont faits par Kokoro, une voix par personne, à partir d'une version avec kanji, sous la clé `@<idRéplique>`.

**Tech Stack:** modules ES natifs sans build, node:test, Playwright, ffmpeg, Kokoro et misaki dans `~/kokoro-venv`.

**Spec:** `docs/superpowers/specs/2026-12-07-dialogues-design.md`

## Global Constraints

- **Sauvegarde additive seulement.** Deux nouveaux champs : `scenes: {}` et `dial: {}`. Ils entrent dans `fresh()`, `OBJECT_FIELDS`, `merge()` et l'interface `State`.
  - `scenes` : le plus grand `n`, l'`at` le plus récent.
  - `dial` : l'entrée la plus récente, comme `part`.
  - La clé `hanko-kana-v1` ne change jamais.
- **Identifiants stables :** scènes `d-bonjour`, `d-connaitre`, `d-merci`, `d-konbini`, `d-resto`, `d-prix`. Répliques `<scène>-01`, `-02`… Ne jamais les renommer.
- **Japonais :**
  - en kana seulement, avec un espace entre les mots, comme `わたし は がくせい です。` ;
  - katakana pour les mots étrangers ;
  - formules polies réelles ;
  - aucune reprise de Mochikana ;
  - relu par Claude (pas de relecture demandée à Julien).
- **Textes :** tous dans `src/data/dialogues.js`, en français, avec « tu », personne ne parle à la première personne dans l'interface. Ils tiennent 4,5:1.
- **Sons :**
  - synthèse Kokoro à partir de `scripts/audio/voix-dialogues.json` (version avec kanji, clé = id de réplique) ;
  - une voix fixe par personne (`VOIX_TOI` pour toi, `scene.voix` pour l'autre) ;
  - vérifiés par `verifie-voix.mjs` (mêmes phonèmes que la réplique en kana, particules は/へ/を lues わ/え/お) ;
  - voix de l'appareil en secours, qui lit la réplique en kana sans `@`.
- **Onglet :**
  - l'id `words` est gardé (état d'interface) et seul le libellé devient « Dialogues » ;
  - la face « Mots » montre la liste actuelle, inchangée ;
  - la face choisie (`ui.wface`) n'est pas sauvegardée.
- **Ouverture :** les scènes s'ouvrent quand les dix leçons de l'unité h1 sont dans `S.done` (`h-a`, `h-ka`, `h-sa`, `h-ta`, `h-na`, `h-ha`, `h-ma`, `h-ya`, `h-ra`, `h-wa`).
- **Pas de réponse soufflée :** une réplique qui porte un exercice ne montre ni son français ni son romaji avant la réponse.
- **Pas de reprise dans une scène :** une erreur montre la bonne réponse, relit la réplique, et on continue. Les répliques ne notent jamais un kana.
- **Maquette d'abord :** aucun code d'écran (tâches 5 à 7) avant le « Go » de Julien sur la maquette (tâche 4).
- **Avant chaque commit :**
  - lancer `npm run format`, puis `npx eslint . --ignore-pattern '.claude/**' && npx tsc -p jsconfig.json && npx prettier --check "src/**/*.js" sw.js styles.css "scripts/**/*.mjs" "tests/**/*.{js,mjs}" "*.config.js" "types/**/*.ts"` ;
  - commit en français, terminé par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` et `Claude-Session: https://claude.ai/code/session_01SYEvvvHibYVbH7KGHTwGNX`.
- **Ne jamais committer** `reports/`, `research_notes/`, `.claude/skills/`, `skills-lock.json`.

## Review Focus

1. **Un mot à compléter avec っ, ー ou une combinaison** (ろっぴゃく, カード, しゃしん) : les tuiles doivent couvrir chaque caractère, et la bonne suite doit reconstituer exactement le mot. Test dans la tâche 2.
2. **Une tuile piège qui se lit comme un kana du mot** (お et を, じ et ぢ) rendrait deux réponses justes. Les pièges ne partagent jamais une lecture avec une tuile du mot. Test dans la tâche 2.
3. **Le joueur quitte une scène en cours :** aucune entrée dans `S.scenes`, mais les erreurs déjà notées dans `S.dial` restent. Test dans la tâche 6.
4. **Son introuvable** (hors ligne sans le fichier, ou pas de Web Audio) : la voix de l'appareil dit la réplique en kana, pas « arobase d tiret… ». Test dans la tâche 3.
5. **Une ancienne sauvegarde ou une version en ligne sans `scenes` ni `dial`** :
   - `readSave()` répare ;
   - `merge()` garde l'autre côté ;
   - les révisions ne plantent pas sans scène faite.

   Tests dans la tâche 2 et la tâche 7.

---

### Task 1: Le contenu des scènes

**Files:**
- Create: `src/data/dialogues.js`
- Test: `tests/unit/dialogues-donnees.test.js`

**Interfaces:**
- Produces :
  - `Ligne = { id: string, qui: 'toi' | 'autre', j: string, f: string }` ;
  - `Exo = { t: 'complete', l: string, mot: string } | { t: 'sens', l: string } | { t: 'reponse', l: string, pieges: [string, string] }` ;
  - `Scene = { id: string, t: string, cle: string, autre: string, voix: string, icone: string, lignes: Ligne[], exos: Exo[], sais: string[] }` ;
  - `SCENES: Scene[]` dans l'ordre de la grille ;
  - `SCENE: Record<string, Scene>` ;
  - `LIGNE: Record<string, Ligne & { scene: string }>` ;
  - `VOIX_TOI: string` ;
  - `TD`, les textes des écrans : `onglet`, `scenes`, `mots`, `lead`, `ferme`, `askComplete`, `askSens`, `askRep`, `valider`, `effacer`, `sais`, `rejouer`, `autres`, `fin(miss: boolean)`, `faite(n: number)`.

- [ ] **Step 1: Write the failing test** `tests/unit/dialogues-donnees.test.js`, with these tests:
  - `scènes : les six identifiants attendus, dans l'ordre`. `SCENES.map(s => s.id)` vaut `['d-bonjour','d-connaitre','d-merci','d-konbini','d-resto','d-prix']`.
  - `répliques : identifiants <scène>-NN uniques, 4 à 10 par scène, qui toi ou autre, au moins une de chaque`.
  - `japonais : kana, espaces simples entre les mots, ponctuation 。、？ seulement, pas de kanji ni de romaji`. Chaque `j` correspond à `/^[ぁ-ゖァ-ーー]+( [ぁ-ゖァ-ーー]+)*[。？]?$/` une fois `、` remplacé par un espace.
  - `français : non vide, majuscule au début, ponctuation finale`.
  - `exercices : au moins un complete, un sens et un reponse par scène, sur des répliques de la scène`. Pour `complete`, `mot` est un des mots (séparés par des espaces) de la réplique `l`, ponctuation retirée. Pour `reponse`, la réplique `l` est à `toi` et suit une réplique de `autre` ; ses deux `pieges` sont en kana, différents entre eux et de la réplique.
  - `récapitulatif : sais liste 2 à 5 répliques de la scène`.
  - `au konbini : la scène de la conception`. `SCENE['d-konbini'].lignes.map(l => l.j)` commence par `['いらっしゃいませ。', 'ふくろ は いりますか。', 'いいえ、だいじょうぶ です。']`.
  - `textes : TD complet, fin(true) ≠ fin(false)`.

- [ ] **Step 2: Run test to verify it fails**

Run: `TZ=Europe/Paris node --test tests/unit/dialogues-donnees.test.js`
Expected: FAIL, because the module `src/data/dialogues.js` cannot be found.

- [ ] **Step 3: Write `src/data/dialogues.js`**
  - Les six scènes de la conception. *Au konbini* reprend exactement le tableau de la conception.
  - Chaque autre scène compte 6 à 8 répliques naturelles et polies, avec trois ou quatre exercices.
  - Les `pieges` de *Que réponds-tu ?* sont plausibles mais faux en situation (une autre formule de la série, jamais une absurdité).
  - `VOIX_TOI = 'jf_alpha'`. Voix de l'autre : `jm_kumo`, `jf_gongitsune`, `jf_nezumi` ou `jf_tebukuro`, à départager à l'écoute dans la tâche 3.
  - `icone` : un nom parmi `soleil`, `salut`, `merci`, `konbini`, `resto`, `prix`. Les dessins viennent dans la tâche 5.
  - Relecture linguistique de chaque réplique par Claude avant le commit.

- [ ] **Step 4: Run test to verify it passes**

Run: `TZ=Europe/Paris node --test tests/unit/dialogues-donnees.test.js`
Expected: PASS

- [ ] **Step 5: Commit** — `git add src/data/dialogues.js tests/unit/dialogues-donnees.test.js` then `git commit` with the message « Dialogues : le contenu des six premières scènes ».

### Task 2: La logique des scènes et la sauvegarde

**Files:**
- Create: `src/core/dialogues.js`
- Modify: `src/core/state.js` (`fresh()`, `OBJECT_FIELDS`), `src/core/merge.js`, `types/hanko.d.ts`
- Test: `tests/unit/dialogues.test.js`, `tests/unit/etat.test.js`, `tests/unit/fusion.test.js`

**Interfaces:**
- Consumes : `SCENES`, `SCENE`, `LIGNE` (tâche 1) ; `adversaires(c)` et `memeLecture(a, b)` (`src/core/ecoute.js`) ; `S` (`src/core/state.js`).
- Produces :
  - `QD = { c: string, type: 'dline' | 'dfill' | 'dsens' | 'drep', o?: string[] }`, où `c` est un id de réplique ;
  - `ouvertes(): boolean` ;
  - `decoupe(mot: string): string[]` : combinaisons d'abord (`ITEMS[2 caractères]`), sinon un caractère, っ et ー compris ;
  - `tuiles(mot: string, rnd?: () => number): string[]` : la découpe plus deux pièges, mélangés ;
  - `trou(id: string): string` : la réplique avec `mot` remplacé par `＿＿` ;
  - `exo(id: string): Exo | undefined` ;
  - `sceneQueue(id: string, rnd?): QD[]` ;
  - `bonneD(Q: QD): string` : `mot` pour `dfill`, `f` pour `dsens`, `j` pour `drep` ;
  - `romajiLigne(j: string): string` : は, へ, を seuls lus wa, e, o ;
  - `noteDial(id: string, ok: boolean): void` ;
  - `finScene(id: string): void` ;
  - `dialRevue(n?: number, rnd?): QD[]`.

- [ ] **Step 1: Write the failing tests**
  - `tests/unit/dialogues.test.js` :
    - `ouvertes : faux tant qu'une des dix leçons h1 manque, vrai ensuite`.
    - `decoupe : ろっぴゃく → ['ろ','っ','ぴゃ','く'] ; カード → ['カ','ー','ド'] ; おねがいします → 7 tuiles`.
    - `tuiles : la découpe + 2 pièges de la même écriture, aucun piège de même lecture qu'une tuile du mot (ふくろ : pas de ふ ni de 不), 50 tirages`.
    - `trou : 'ふくろ は いりますか。' → '＿＿ は いりますか。'`.
    - `sceneQueue : une entrée par réplique dans l'ordre ; dline sauf sur les répliques d'exercice (dfill / dsens / drep) ; o à 3 choix distincts dont la bonne pour dsens et drep ; o = tuiles(mot) pour dfill`.
    - `dsens : les deux mauvais sens viennent d'autres répliques de la scène, différents du bon`.
    - `romajiLigne : 'わたし は がくせい です。' → 'watashi wa gakusei desu.'`.
    - `noteDial : erreur n+1, réussite n-1 jamais sous 0, at daté`.
    - `finScene : n compte les fois, at daté`.
    - `dialRevue : vide sans scène faite ; sinon n questions dfill ou drep des scènes faites, les répliques ratées d'abord`.
  - `tests/unit/etat.test.js` : `fresh()` a `scenes: {}` et `dial: {}` ; `readSave` répare `scenes: null` et `dial: []` en `{}`.
  - `tests/unit/fusion.test.js` :
    - `scenes` : le plus grand `n` et l'`at` le plus récent, entrée par entrée ;
    - `dial` : l'entrée la plus récente ;
    - un côté sans ces champs garde l'autre.

- [ ] **Step 2: Run tests to verify they fail**

Run: `TZ=Europe/Paris node --test tests/unit/dialogues.test.js tests/unit/etat.test.js tests/unit/fusion.test.js`
Expected: FAIL, because `src/core/dialogues.js` does not exist and the `scenes` and `dial` fields are missing.

- [ ] **Step 3: Implement the core module and the save fields**
  - Use `shuffleWith` (`src/util.js`).
  - Pièges de `tuiles` : `adversaires` des tuiles du mot, sans doublon, hors tuiles du mot et hors lecture partagée. À défaut, des kana au hasard de la même écriture.
  - `dialRevue` ne garde que les exercices `complete` et `reponse` des scènes présentes dans `S.scenes`, triés par `S.dial[l].n` décroissant puis au hasard.
  - Mettre à jour les fixtures des tests de logique et de synchro qui listent les champs de `S` (comme pour `earMix` : `tests/logique/*`, `tests/parcours/synchro.spec.js`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test:unit`
Expected: PASS (all unit tests)

- [ ] **Step 5: Commit** — « Dialogues : logique des scènes, scènes faites et répliques ratées dans la sauvegarde ».

### Task 3: Les sons des répliques

**Files:**
- Create: `scripts/audio/voix-dialogues.json`
- Modify:
  - `src/core/sound.js` : `dialKey(id) = '@' + id`, `soundKey('@id')`, `soundList` kind `'dialogue'` avec `voice` ;
  - `src/ui/voice.js` : texte de secours ;
  - `scripts/audio/synthese.py` : `voice` par entrée, `jf_alpha` par défaut ;
  - `scripts/audio/fabriquer.mjs` : la voix de chaque entrée dans `sources.json` ;
  - `scripts/audio/verifie-voix.mjs` : les répliques ;
  - `audio/` : nouveaux MP3 et `sources.json` ;
  - `audio/README.md`.
- Test: `tests/unit/son.test.js`, `tests/parcours/dialogues.spec.js` (créé ici avec le seul test du son de secours)

**Interfaces:**
- Consumes : `LIGNE`, `SCENE`, `VOIX_TOI` (tâche 1).
- Produces :
  - `dialKey(id: string): string` ;
  - `sayText(key: string): string`, qui remplace `earText` dans `voice.js` : `~mot` → mot, `@id` → `LIGNE[id].j` sans espaces, sinon la clé ;
  - `soundList()` : entrées `{ kind: 'dialogue', voice }`, où `spoken` est la réplique sans espaces, avec は/へ/を seuls lus わ/え/お.

- [ ] **Step 1: Write the failing tests**
  - `son.test.js` :
    - `soundKey('@d-konbini-01')` vaut `'@d-konbini-01'`, et `soundKey('@inconnu')` vaut `null` ;
    - `sayText('@d-konbini-02')` vaut `'ふくろはいりますか。'` ;
    - `soundList` a une entrée `dialogue` par réplique, avec `voice === VOIX_TOI` pour `toi` et `scene.voix` sinon ;
    - chaque fichier listé existe dans `audio/`.
  - `dialogues.spec.js` : `son de secours : une réplique sans fichier est dite par la voix de l'appareil, sans « @ »`, sur le modèle du test de `ecoute.spec.js`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `TZ=Europe/Paris node --test tests/unit/son.test.js`
Expected: FAIL, because `dialKey`, `sayText` and the dialogue entries are missing.

- [ ] **Step 3: Implement the sound key and list, then make the sounds**
  - Écrire `voix-dialogues.json` (id → réplique avec kanji, par exemple `"d-konbini-02": "袋はいりますか。"`).
  - Écouter deux ou trois voix de l'autre sur *Au konbini* et en garder une par scène (Ruling au registre).
  - Lancer `HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/fabriquer.mjs --seulement <clés @…>` puis `HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/verifie-voix.mjs`.
  - Écouter un échantillon par scène. Une réplique mal lue est corrigée dans sa version avec kanji, puis refaite.

- [ ] **Step 4: Run tests to verify they pass**
  - Run: `npm run test:unit && npx playwright test tests/parcours/dialogues.spec.js --project=parcours-chromium`. Expected: PASS.
  - Run: `HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/verifie-voix.mjs`. Expected: `0 écart(s)`.

- [ ] **Step 5: Commit** — « Dialogues : les sons des répliques (Kokoro, une voix par personne) ».

### Task 4: La maquette (ARRÊT : attendre le « Go » de Julien)

**Files:**
- Create : script de maquette dans le scratchpad, hors dépôt. Il ouvre le vrai jeu (`tests/server.mjs`, `?hook`) et greffe le HTML des écrans dans le DOM, comme la maquette de l'écoute.

- [ ] **Step 1: Captures à 390 px, en clair et en sombre :**
  - (a) onglet « Dialogues », face Scènes, grille de six cartes, dont une faite (sceau) ;
  - (b) une scène en cours : bulles de l'autre à gauche, les tiennes à droite, bouton réécouter, Continuer ;
  - (c) *Complète ce que tu entends* : réplique à trou, tuiles avec romaji sous les kana pas sus, Effacer, Valider ;
  - (d) *Que réponds-tu ?* après une réponse fausse, avec la bonne réplique ;
  - (e) le récapitulatif « Tu sais dire ».

  Icônes de scène au trait, dans l'esprit du « bassin » : rouge de Koï pour les accents seulement, aucune mascotte.
- [ ] **Step 2:** Vérifier les contrastes (4,5:1) des bulles et des tuiles sur les captures. Envoyer les captures à Julien (SendUserFile) avec deux ou trois lignes d'explication.
- [ ] **Step 3: ARRÊT.** Rien des tâches 5 à 7 avant son « Go ». Ses retours sont notés au registre, puis appliqués dans les tâches 5 à 7.

### Task 5: L'onglet Dialogues et la grille de scènes

**Files:**
- Create: `src/ui/dialogues-view.js` (`scenesV()`, icônes de scène), `src/modes/dialogues.js` (`startScene(id)`)
- Modify:
  - `src/ui/views.js` : libellé de l'onglet, faces dans `wordsV` ;
  - `src/ui/app-state.js` : `wface: 'scenes'` ;
  - `src/ui/events.js` : `case 'wface'`, `case 'scene'` ;
  - `src/ui/icons.js` : icône d'onglet si la maquette en change ;
  - `styles.css`.
- Test: `tests/parcours/dialogues.spec.js`, `tests/parcours/*` qui cherchent le libellé « Mots »

**Interfaces:**
- Consumes : `SCENES`, `TD` (tâche 1) ; `ouvertes()` et `S.scenes` (tâche 2).
- Produces :
  - `scenesV(): string` ;
  - `startScene(id: string): void`, qui pose `ui.ses = { kind: 'scene', id, set: new Set() }` puis `initQuiz(sceneQueue(id))`.

- [ ] **Step 1: Write the failing Playwright tests** in `dialogues.spec.js`:
  - `onglet Dialogues : faces Scènes (par défaut) et Mots ; Mots montre la liste de mots inchangée` ;
  - `scènes fermées avant la fin de h1, avec TD.ferme ; ouvertes ensuite, six cartes` ;
  - `une scène faite porte le sceau et « faite n fois »` ;
  - `toucher une carte lance la scène (vue quiz, kind scene)`.
- [ ] **Step 2: Run** `npx playwright test tests/parcours/dialogues.spec.js --project=parcours-chromium`. Expected: FAIL.
- [ ] **Step 3: Implement** according to the validated mockup. Keep the tab id `words`; carry over the existing tests of the Mots tab (only the label changes).
- [ ] **Step 4: Run** `npm test`. Expected: PASS. If a golden reference changes because of the label, regenerate it with `npm run golden` only for that intended change, and say so in the commit.
- [ ] **Step 5: Commit** — « Dialogues : l'onglet et la grille de scènes ».

### Task 6: Jouer une scène

**Files:**
- Modify:
  - `src/modes/quiz.js` : `answer`, `settle` et `finish` pour `kind === 'scene'` et les types `d*`, plus `answerTiles(v: string)` ;
  - `src/ui/views.js` : `quizV` passe les types `d*` à `sceneQV` ;
  - `src/ui/dialogues-view.js` : `sceneQV(Q, top)` (bulles, exercices, tuiles) ;
  - `src/ui/render.js` : lecture automatique de la réplique qui arrive ;
  - `src/ui/events.js` : `dsuite`, `tuile`, `teff`, `tval` ;
  - `src/ui/app-state.js` : `ui.ses.tuiles` ;
  - `styles.css`.
- Test: `tests/parcours/dialogues.spec.js`

**Interfaces:**
- Consumes : `sceneQueue`, `bonneD`, `trou`, `romajiLigne`, `noteDial`, `finScene` (tâche 2) ; `dialKey` (tâche 3).
- Produces :
  - `lineNext(): void` (action `dsuite`), qui avance une `dline` sans noter ;
  - `answerTiles(): void`, qui compare `ui.ses.tuiles.join('')` à `bonneD(Q)` ;
  - `sceneQV(Q: QD, top: string): string`.

- [ ] **Step 1: Write the failing Playwright tests** in `dialogues.spec.js`, with h1 done and the real save:
  - `scène Au konbini jouée jusqu'au bout sans faute : les répliques arrivent en bulles (toi à droite), chaque son est joué (@id), le récapitulatif liste sais, S.scenes['d-konbini'].n = 1` ;
  - `Complète : toucher les tuiles dans l'ordre, Effacer retire la dernière, Valider juste` ;
  - `erreur sur Que réponds-tu ? : la bonne réplique s'affiche et est relue, S.dial noté, pas de question reprise en fin de scène` ;
  - `pas de réponse soufflée : la bulle d'une réplique d'exercice ne montre ni français ni romaji avant la réponse` ;
  - `quitter au milieu : pas d'entrée dans S.scenes, S.dial gardé` ;
  - `le temps passé dans une scène compte pour l'objectif du jour` (vue `quiz`, comme `tests/parcours/objectif.spec.js`) ;
  - `aucune entrée nouvelle dans S.learned après une scène`.
- [ ] **Step 2: Run** `npx playwright test tests/parcours/dialogues.spec.js --project=parcours-chromium`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `dline` n'appelle pas `settle` : ni `n` ni `ok` ne changent.
  - Les exercices passent par `settle` sans reprise pour les types `d*`.
  - `finish` appelle `finScene` pour `kind === 'scene'`.
  - Romaji d'une bulle (`romajiLigne`) : caché quand `hideRomaji` cache tous ses kana, ou selon le réglage `S.romaji`. Romaji sous une tuile tant que son kana n'est pas bien su.
  - Une couleur nouvelle (bulles, tuiles) entre dans `tests/unit/contraste.test.js`. Zones tactiles de 44 px.
  - `resV` ajoute « Tu sais dire » (répliques `sais`, avec leur son), puis « Rejouer » et « Autres scènes ».
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** — « Dialogues : jouer une scène ».

### Task 7: Les répliques dans les révisions

**Files:**
- Modify:
  - `src/modes/quiz.js` : `startReview` ajoute `dialRevue(2)` ;
  - `src/ui/views.js` : `missV` pour un id de réplique ;
  - `src/ui/dialogues-view.js` : une `drep` hors scène montre la réplique de l'autre au-dessus.
- Test: `tests/parcours/dialogues.spec.js`, `tests/parcours/notions.spec.js` (fin des révisions)

**Interfaces:**
- Consumes : `dialRevue` (tâche 2), `sceneQV` (tâche 6).

- [ ] **Step 1: Write the failing tests:**
  - `révisions : deux questions de dialogue en fin de séance après une scène faite, la réplique ratée d'abord ; aucune sans scène faite` ;
  - `une réplique ratée apparaît dans « À retravailler » avec son français et son son` ;
  - `aucun kana noté par une question de dialogue`.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Ordre en fin de révision : les questions de kana, puis `wearRevue(2)`, puis `dialRevue(2)`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** — « Dialogues : les répliques dans les révisions ».

### Task 8: Documentation et vérifications finales

**Files:**
- Modify: `CLAUDE.md` (données, logique, écrans, `S.scenes`, `S.dial`, `ui.wface`, sons `@id`), `audio/README.md`, `docs/superpowers/specs/2026-12-07-dialogues-design.md` (révisions faites à l'exécution)

- [ ] **Step 1:** Mettre la documentation à jour.
- [ ] **Step 2: Run** `npm test`, `npm run build` (`dist/` contient les nouveaux modules et sons) et `npm run build:claude`. Expected: all green.
- [ ] **Step 3: Commit** — « Dialogues : documentation ».
