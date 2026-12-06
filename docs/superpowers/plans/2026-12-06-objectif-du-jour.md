# Objectif du jour : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** remplacer « 500 XP » de l'Accueil par un objectif quotidien en minutes, choisi par le joueur, avec la semaine en sceaux.

**Architecture :**
- `src/core/objectif.js`, logique pure : crédit de temps, sceau, semaine, élagage ;
- trois champs ajoutés à `S` (`goal`, `days`, `stamps`), fusionnés dans `merge()` ;
- `src/ui/actif.js` : une horloge commune qui crédite le temps actif sur les écrans d'exercice ;
- la carte de l'Accueil et la section des Réglages sont dans `views.js`, les textes dans `src/data/objectif.js`.

**Tech Stack :** modules ES, `node:test`, Playwright (`page.clock`).

**Spec :** `docs/superpowers/specs/2026-12-06-objectif-du-jour-design.md`

## Global Constraints

- **Sauvegarde :** ajouts seulement. Il faut les valeurs dans `fresh()`, `OBJECT_FIELDS` pour `days` et `stamps`, `types/hanko.d.ts`, et une fusion sans perte. On ne touche ni la clé ni les champs existants (`xp`, `streak`, `today`, `todayXp` restent).
- **Textes :** en français et au tutoiement, sobres, regroupés dans `src/data/objectif.js`.
- **Accessibilité :** zones tactiles ≥ 44 px, 4,5:1, échelle typographique (`--t-*`) et voile sous les textes posés sur l'eau.
- **Références golden :** inchangées.

## Review Focus

1. Deux appareils le même jour : la fusion garde le maximum, jamais la somme. Test : Task 1, fusion.
2. Changer d'objectif après l'avoir atteint ne retire pas le sceau du jour. Test : Task 1.
3. Changement de jour pendant une séance (minuit) : le temps passe au nouveau jour. Test : Task 1, deux dates.
4. Onglet en arrière-plan ou appli mise de côté sur une question : rien ne compte. Test : Task 2, `visibilitychange` simulé et absence de geste.

---

### Task 1 : logique, sauvegarde, fusion

**Files :**
- Create : `src/core/objectif.js`, `tests/unit/objectif.test.js`
- Modify : `src/core/state.js` (`fresh`, `OBJECT_FIELDS`), `src/core/merge.js`, `types/hanko.d.ts`, `tests/unit/fusion.test.js`, `tests/unit/etat.test.js`

**Interfaces (Produces) :**
- `credit(S: State, jour: string, s: number): boolean`. Il ajoute `s` secondes à `S.days[jour]`, élague les jours de plus de 60 jours et, si `S.goal > 0` et que le total atteint `goal * 60`, pose `S.stamps[jour] = true`. Il renvoie `true` seulement quand le sceau vient d'être posé.
- `minutes(S, jour): number` : `Math.floor((S.days[jour] || 0) / 60)`.
- `semaine(S, jour): { jour: string, lettre: string, nom: string, sceau: boolean, auj: boolean, futur: boolean }[]` : du lundi au dimanche de la semaine de `jour`.
- `GARDE_JOURS = 60`.

**Étapes :**
- [ ] **Tests :**
  - `objectif.test.js` :
    - crédit cumulé ;
    - sceau au seuil, renvoyé une seule fois ;
    - pas de sceau avec un objectif `null` ou `0` ;
    - sceau figé quand l'objectif monte ensuite ;
    - deux dates distinctes ;
    - élagage (un jour de plus de 60 jours disparaît, les sceaux restent) ;
    - semaine du dimanche 2026-12-06 : lundi 30/11 à dimanche 06/12, `auj` seulement le 06, `futur` aucun ;
    - semaine du mercredi 2026-12-02 : jeudi à dimanche `futur` ;
    - lettres L M M J V S D.
  - `fusion.test.js` :
    - `days` : maximum par jour ;
    - `stamps` : union ;
    - `goal` : celui de la version la plus récente, `0` compris ;
    - `days` ou `stamps` absents d'un côté : l'autre est gardé ;
    - l'ordre des arguments est indifférent.
  - `etat.test.js` :
    - `fresh()` a `goal: null`, `days: {}` et `stamps: {}` ;
    - `readSave` répare `days: null` et `stamps: []` en `{}`.
- [ ] **RED :** `npm run test:unit`.
- [ ] **Implémenter :**
  - `fresh()` reçoit `goal: null`, `days: {}` et `stamps: {}` ;
  - `OBJECT_FIELDS` reçoit `days` et `stamps` ;
  - `merge()` : `days` au maximum par jour, en ignorant les valeurs non numériques ; `stamps` en union des clés `true` ;
  - types : `goal: number | null`, `days: Record<string, number>`, `stamps: Record<string, boolean>`.
- [ ] **GREEN**, puis lint et tsc.
- [ ] **Commit** « Objectif du jour : logique, sauvegarde et fusion ».

### Task 2 : l'horloge du temps actif

**Files :**
- Create : `src/ui/actif.js`
- Modify : `src/main.js` (démarrage)
- Test : `tests/parcours/objectif.spec.js`

**Interfaces :**
- `startActif({ now, visible, view, save })`, avec des dépendances injectables pour les tests et, par défaut :
  - `Date.now` ;
  - `document.visibilityState === 'visible'` ;
  - `ui.view` ;
  - `save` de cloud.js.
- **Écrans d'exercice :** `EXERCICE = ['cards', 'quiz', 'rush', 'brush']`.
- **Fonctionnement :**
  - `pointerdown` et `keydown` en capture sur `document` enregistrent le dernier geste ;
  - toutes les 5 s, si l'écran est un exercice, que la page est visible et que le dernier geste date de 30 s au plus, `credit(S, ld(), 5)` ;
  - sauvegarde au plus une fois par minute, et quand on quitte un écran d'exercice ;
  - si `credit` renvoie vrai, `ui.sceauNeuf = true` déclenche l'animation du sceau au prochain affichage de l'Accueil.

**Étapes :**
- [ ] **Tests (Playwright, `page.clock`, sauvegarde neuve avec `goal: 10`) :**
  - « le temps passé dans une leçon, avec des gestes, compte » : ouvrir une leçon, faire un geste toutes les 20 s pendant 6 min, revenir à l'Accueil. Attendu : `S.days[aujourd'hui]` vaut entre 330 et 360 s ;
  - « sans geste, rien ne compte au-delà de 30 s » : ouvrir une leçon, un geste, puis 5 min sans rien. Attendu : 35 s au plus ;
  - « page cachée : rien ne compte » : `visibilityState` simulé à `hidden` pendant 3 min, avec des gestes. Attendu : 0 ;
  - « l'Accueil et les onglets ne comptent pas » : 3 min sur l'Accueil avec des gestes. Attendu : 0.
- [ ] **RED**, puis implémenter et démarrer l'horloge dans `main.js` après le premier affichage. **GREEN**.
- [ ] **Commit** « Objectif du jour : le temps actif ».

### Task 3 : la carte de l'Accueil, les Réglages, le retrait de l'XP

**Files :**
- Create : `src/data/objectif.js` (textes)
- Modify : `src/ui/views.js` (`todayV`, `setV`), `src/ui/events.js` (actions `goal`, `goalnone`, `goalset`), `styles.css` (`.goal*`)
- Test : `tests/parcours/objectif.spec.js`, `tests/parcours/onglets.spec.js` (« accueil » : plus d'XP)

**Étapes :**
- [ ] **Tests :**
  - sauvegarde neuve : la carte `.goal` dit « Un objectif pour chaque jour ? », avec les boutons 5, 10, 15 et 20 min et « Autre ». Toucher 10 min donne `S.goal === 10` et la carte « Objectif du jour », « 0 min sur 10 » ;
  - « Pas d'objectif » : `S.goal === 0` et plus de `.goal` ;
  - Réglages :
    - la section « Objectif du jour » a ses choix, et le choix courant est marqué (`aria-pressed`) ;
    - « Aucun » donne `goal 0` ;
    - « Autre » montre un champ numérique, et 25 donne `goal 25` ;
  - temps et sceaux :
    - avec `goal 10` et 360 s le jour même, la carte dit « 6 min sur 10 » ;
    - avec 720 s et `stamps[aujourd'hui]`, elle dit « Objectif atteint » et « 12 min aujourd'hui », avec un `.seal` dans la carte ;
    - la semaine `.goal-w` a 7 jours, celui d'aujourd'hui en `.auj`, les jours tamponnés en `.ok`, et chaque jour son `aria-label` ;
  - « Ta progression » n'a plus « XP » et garde trois `.fig1` ;
  - la série de l'en-tête est inchangée ;
  - contraste (`contraste.spec.js`) et voile (`bassin.spec.js`) restent verts.
- [ ] **RED**, puis implémenter selon la maquette (`scratchpad objectif/`), avec les textes sobres de la spec. **GREEN**.
- [ ] **Commit** « Objectif du jour : la carte de l'Accueil et les Réglages ».

### Task 4 : documentation, suite complète, captures, PR

- [ ] `CLAUDE.md` :
  - `objectif.js` dans `src/core/`, `actif.js` dans `src/ui/` ;
  - les champs `goal`, `days` et `stamps` de `S`.
- [ ] `npm run format`, lint local, puis `npm test`.
- [ ] Captures de l'Accueil (sans objectif, en cours, atteint) et des Réglages.
- [ ] Push et PR.
