# Les particules : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** une unité « Les particules » dans le Parcours (fiches et phrases à trou) et un mode « Particules » dans Entraîner, pour は, が, を, も, へ, に, で, と, の et か.

**Architecture :**
- Le contenu est dans `src/data/particules.js`, la logique pure (tirage, choix, poids) dans `src/core/particules.js`.
- Les questions passent par le moteur des quiz (`src/modes/quiz.js`), avec deux nouveaux types :
  - `part` : la phrase à trou, où `c` est l'identifiant de la phrase et `o` les trois particules ;
  - `pread` : la lecture de は, où `c` est l'identifiant de la lecture et `o` vaut `['ha', 'wa']`.
- Leur écran est une fonction à part (`partQV`), appelée par `quizV`.
- Le mode d'Entraîner s'écrit `src/modes/particules.js`, sur le modèle des Duels.

**Tech Stack :** modules ES, `node:test`, Playwright, Kokoro (sons).

**Spec :** `docs/superpowers/specs/2026-12-06-particules-design.md`

## Global Constraints

- **Sauvegarde :** ajouts seulement.
  - `part: {}` dans `fresh()`, dans `OBJECT_FIELDS` et dans `types/hanko.d.ts` ;
  - fusion par l'entrée la plus récente (`at`), comme `mix` ;
  - leçons `p-wa-ga`, `p-o-mo`, `p-e-ni`, `p-de-to`, `p-no-ka` et unité `hp`, à ne jamais renommer.
- **Phrases :**
  - en hiragana seulement (l'unité vient avant les katakana), avec la ponctuation 。 et ？ ;
  - forme polie ;
  - une seule bonne réponse ;
  - le trou s'écrit `＿`.
- **Maquette d'abord :** les tâches 5 et 6 (écrans) attendent l'accord de Julien sur la maquette de la tâche 1.
- **Le reste :** textes en français, au tutoiement et sobres ; 4,5:1 ; échelle typographique ; zones tactiles ≥ 44 px ; références golden inchangées.

## Review Focus

1. Sentences hors de portée du joueur : une phrase avec un katakana ou un kanji. Test : Task 2, hiragana seulement.
2. Leçon 1 seule faite : Entraîner n'a vu que は et が, mais il faut trois choix. La troisième vient alors des particules de la leçon suivante. Test : Task 3.
3. Question ratée qui revient : mêmes trois choix, dans le même ordre. Test : Task 5.
4. Phrase dont le piège serait aussi juste (へ et に vers un lieu) : à exclure à la rédaction. Test : Task 2, le piège diffère de la bonne particule, et la liste des pièges interdits par particule est vérifiée. C'est surtout la relecture de Julien qui compte.
5. Lecture de は : la synthèse doit dire « wa » pour la particule. Test : Task 4, le texte prononcé remplace la particule は par わ (et へ par え, を par お) au trou seulement.

---

### Task 1 : maquette des écrans (porte d'entrée des tâches 5 et 6)

Captures de l'appli réelle avec surcharges, comme pour l'objectif du jour (scratchpad `particules/`). Elles montrent, en clair et en sombre :
- une fiche de leçon ;
- une question à trou, avant puis après la réponse (juste et fausse) ;
- une question de lecture de は ;
- l'écran de départ « Particules » d'Entraîner ;
- les résultats.

- [ ] Captures et planche envoyées à Julien.
- [ ] Ses retours appliqués à la spec. Les tâches 5 et 6 ne commencent qu'après son accord.

### Task 2 : le contenu

**Files :** Create `src/data/particules.js`, `tests/unit/particules-donnees.test.js`.

**Interfaces (Produces) :**
- `PARTICULES: { p: string, role: string, fr: string }[]` : les dix particules, dans l'ordre des leçons.
- `PLECONS: { id: string, t: string, g: string, ps: string[], cards: { x: string, ex: string[] }[] }[]` :
  - cinq leçons, avec les identifiants de la spec ;
  - `x` est du HTML, avec les kana en `lang="ja"` ;
  - `ex` contient des identifiants de phrases.
- `PHRASES: { id: string, j: string, p: string, f: string, why: string, piege: string }[]` : environ dix phrases par particule, avec un identifiant stable (`ni-03`).
- `PHRASE: Record<string, (élément de PHRASES)>`.

**Étapes :**
- [ ] **Tests :**
  - dix particules, dans l'ordre は が を も へ に で と の か ;
  - cinq leçons qui couvrent chacune deux particules, dans cet ordre ;
  - au moins huit phrases par particule ;
  - identifiants uniques ;
  - chaque `j` contient exactement un `＿` et seulement des hiragana, `ー`, `。`, `？` et des espaces ;
  - `p` est dans la liste, `piege` dans la liste et différent de `p` ;
  - `f` et `why` ne sont pas vides ;
  - chaque `ex` des fiches existe dans `PHRASE` et porte une particule de la leçon ;
  - pièges interdits : へ ne piège pas une phrase de に et inversement (destination ambiguë), et が ne piège pas は quand la phrase a un sujet contrasté. Pour ce dernier cas, on ne teste que la règle へ/に.
- [ ] **RED**, puis **rédiger** le contenu, en reprenant le vocabulaire de `words.js` autant que possible. **GREEN**.
- [ ] Lancer `npm run test:unit` (polices) ; si un caractère est nouveau, lancer `npm run fonts`.
- [ ] **Commit** « Particules : le contenu (fiches et phrases à relire par Julien) ».

### Task 3 : la logique et la sauvegarde

**Files :** Create `src/core/particules.js`, `tests/unit/particules.test.js`. Modify `src/core/state.js`, `src/core/merge.js`, `types/hanko.d.ts`, `tests/unit/etat.test.js`, `tests/unit/fusion.test.js`, `tests/logique/etat.spec.js`, `tests/logique/sauvegardes.spec.js`, `tests/parcours/synchro.spec.js` (valeurs attendues : `part: {}`).

**Interfaces (Produces) :**
- `vues(S): string[]` : les particules des leçons faites (`S.done`), dans l'ordre de `PARTICULES`.
- `choix(ph, vus: string[]): string[]` : trois particules dans un ordre mélangé, faites de `ph.p`, `ph.piege` et une troisième prise dans `vus`. Si `vus` ne suffit pas, elle vient des particules suivantes dans l'ordre de `PARTICULES`.
- `LECTURES: { id: string, j: string, i: number, r: 'ha' | 'wa', f: string }[]` :
  - lectures de は ;
  - `ha` dans des mots de `words.js` comme はな, はし, はっぱ, はなぢ ;
  - `wa` dans les phrases de は (`i` est l'indice du は à souligner, `j` la phrase avec le trou rempli).
- `partQueue(lecon: string): { c: string, type: 'part' | 'pread', o: string[] }[]` :
  - huit questions à trou tirées des phrases des particules de la leçon, sans les exemples des fiches si possible ;
  - plus trois questions de lecture pour `p-wa-ga`.
- `entQueue(S, n = 12)` :
  - `n` questions sur les particules vues ;
  - tirage pondéré par `1 + (S.part[id]?.n || 0)` ;
  - à peu près une question sur six est une lecture si は est vu ;
  - une liste vide si rien n'est vu.
- `notePart(S, id, ok)` : `S.part[id] = { n: max(0, n + (ok ? -1 : 1)), at: Date.now() }`.
- `pleine(ph): string` : la phrase avec la particule à la place du trou.
- `parlee(ph): string` : la même phrase, mais avec は, へ et を écrits わ, え et お au trou (texte donné à la synthèse).

**Étapes :**
- [ ] **Tests unitaires :**
  - `vues` sur `S.done` ;
  - `choix` : trois éléments distincts, qui contiennent `p` et `piege` ;
  - avec `vus = ['は', 'が']`, une troisième venue de を ;
  - `partQueue('p-wa-ga')` : huit `part` sur は et が, trois `pread` ;
  - `entQueue` vide sans leçon faite ;
  - poids : une phrase à `n = 5` sort plus souvent que les autres (tirage à graine fixe, avec un `hasard` de `_outils.js`) ;
  - `notePart` : monte, descend, ne passe jamais sous 0 ;
  - `pleine` et `parlee` sur une phrase de は et une de へ ;
  - `LECTURES` : au moins quatre `ha` et quatre `wa`, et `j[i] === 'は'` pour chacune.
- [ ] **Tests de sauvegarde :**
  - `fresh().part` vaut `{}` ;
  - `readSave` répare `part: null` ;
  - fusion : l'entrée la plus récente par phrase, dans les deux sens ;
  - les valeurs attendues existantes reçoivent `part: {}`.
- [ ] **RED**, puis implémenter. **GREEN** sur `npm run test:unit` et `npx playwright test --project=logique`.
- [ ] **Commit** « Particules : logique et sauvegarde ».

### Task 4 : les sons des phrases

**Files :** Modify `src/core/sound.js` (`soundList` gagne les phrases, `kind: 'phrase'`, `spoken: parlee(ph)`, `text: pleine(ph)`), `scripts/audio/fabriquer.mjs` (si besoin pour le type `phrase`), `audio/` (nouveaux fichiers), `audio/sources.json`, `src/data/credits.js` si besoin.

- [ ] **Test :** `son-fichiers.test.js` couvre déjà toute la `soundList` (fichier présent, source connue). Lancé avant la fabrication, il doit échouer : RED.
- [ ] Recréer l'environnement Kokoro (`audio/README.md`), puis `HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/fabriquer.mjs --seulement <clés des phrases>`.
- [ ] Écouter trois phrases (は, へ, を) pour vérifier « wa », « e » et « o ». **GREEN**.
- [ ] **Si Kokoro est impossible :** la voix de l'appareil sert de repli. On le note dans le registre, et le test des fichiers exclut alors les phrases.
- [ ] **Commit** « Particules : les sons des phrases ».

### Task 5 : l'unité du Parcours (après accord sur la maquette)

**Files :** Modify `src/data/kana.js` (unité `hp` après `h4`, leçons `{ id, t, items: [], notion: true, part: true, g }` depuis `PLECONS`), `src/modes/quiz.js` (`lessonQueue` → `partQueue` pour les leçons `part` ; `answer` : la bonne réponse vaut `PHRASE[c].p` pour `part`, et `LECTURES` pour `pread` ; `settle` : l'astuce vaut `why` pour `part` ; une question ratée revient avec ses `o`), `src/ui/views.js` (fiches des leçons `part` : particule en grand, rôle, exemples écoutables avec la traduction ; `partQV` pour `part` et `pread`), `styles.css`. Test : create `tests/parcours/particules.spec.js`.

- [ ] **Tests :**
  - l'unité « Les particules » suit « Hiragana · lire des mots » ;
  - `p-wa-ga` s'ouvre quand `h-long` est faite ;
  - les katakana restent ouverts dès la première unité, comme avant ;
  - fiches de `p-wa-ga` : は en grand, et un exemple avec traduction et bouton d'écoute ;
  - quiz :
    - huit `part` avec trois choix et la traduction visible ;
    - une réponse fausse montre ✗, la bonne particule et `why`, puis revient en fin de file avec les mêmes choix ;
    - trois `pread` : « ha » ou « wa », avec le は souligné ;
  - leçon finie : `S.done['p-wa-ga']` et l'écran de résultats ;
  - `typo.spec` et `contraste.spec` restent verts.
- [ ] **RED**, puis implémenter selon la maquette validée. **GREEN**.
- [ ] **Commit** « Particules : l'unité du Parcours ».

### Task 6 : le mode « Particules » d'Entraîner (après accord sur la maquette)

**Files :** Create `src/modes/particules.js` (`partSetupV()`, `startPart()`). Modify `src/ui/views.js` (`trainV` : 4e bouton `part`), `src/ui/events.js` (`pstart`), `src/modes/quiz.js` (`settle` : `notePart` si `ui.ses.kind === 'part'`), `src/ui/views.js` (`resV` : phrases ratées pour `kind === 'part'`), `src/core/objectif.js` (rien : la vue `quiz` compte déjà). Test : `tests/parcours/particules.spec.js`.

- [ ] **Tests :**
  - sans leçon faite : « Lancer les particules » désactivé, avec la phrase d'explication ;
  - `p-wa-ga` faite : douze questions sur は et が, et des lectures de は ;
  - une erreur augmente `S.part[id].n` ;
  - les résultats affichent les phrases ratées ;
  - le bouton de lancement est fixé au-dessus des onglets (`revue-lot3.spec.js`, liste des modes : on y ajoute `['part', 'pstart']`).
- [ ] **RED**, puis implémenter. **GREEN**.
- [ ] **Commit** « Particules : le mode d'Entraîner ».

### Task 7 : relecture, documentation, PR

- [ ] Préparer la liste à relire par Julien (fiches et phrases avec traduction et « pourquoi »), lisible sur iPhone.
- [ ] Mettre à jour `CLAUDE.md` :
  - `particules.js` dans `src/data/` et dans `src/core/` ;
  - le mode dans `src/modes/` ;
  - le champ `S.part`.
- [ ] `npm run format`, lint local, puis `npm test`.
- [ ] Captures, push et PR, en précisant que la relecture de Julien conditionne la mise en ligne.
