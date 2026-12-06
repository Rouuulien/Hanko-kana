# Le bassin, PR 2 « Typographie » : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** passer l'interface en Inter sur l'échelle de la planche de Julien, le japonais courant en Noto Sans JP, garder Klee One pour les kana à apprendre et retirer Zen Old Mincho.

**Architecture :** Inter est hébergée dans `fonts/` comme les autres polices (sous-ensemble produit par `scripts/fonts.mjs`). L'échelle devient des jetons `font` dans `:root` (`--t-h1` … `--t-small`) plus des jetons d'approche (`--ls-*`). Chaque règle de texte de `styles.css` prend un jeton ; seuls les grands affichages gardent leur taille en px.

**Tech Stack :** CSS (custom properties, `light-dark()`), modules ES sans build, `subset-font`, `node:test`, Playwright.

**Spec :** `docs/superpowers/specs/2026-12-06-bassin-identite-design.md` (sections « Typographie », « Découpage », « Tests »).

## Global Constraints

- Ne toucher ni au format de sauvegarde, ni à la clé `hanko-kana-v1`, ni à `S`.
- Klee One : « Rien n'y change, ni la police ni les tailles » pour les kana à apprendre (`--f-kana` inchangé).
- « Le poids total des polices ne doit pas augmenter » : somme des `fonts/*.woff2` ≤ **886 164 octets** (relevé sur main le 06/12, avant cette PR).
- Échelle : H1 Inter SemiBold 24/32, −0,5 px ; H2 Inter SemiBold 18/24, −0,5 px ; texte Inter Regular 16/24 ; libellé et bouton Inter Medium 14/20, +0,25 px ; petit texte Inter Regular 12/16, +0,25 px ; japonais dans le texte Noto Sans JP Regular 16/24 et 24/32 ; marque « Hanko » Inter SemiBold 20 px. Tailles en rem (1rem = 16px).
- Tailles hors échelle : ramenées au rôle le plus proche ; « Les textes de 11 et 11,5 px passent à 12 px » ; seuls les grands kana et les grands chiffres gardent leur taille.
- Tout texte tient 4,5:1 (`tests/unit/contraste.test.js`, `tests/parcours/contraste.spec.js` restent verts).
- Les références `tests/golden/` ne bougent pas.
- Commits en français, avec les deux lignes de fin habituelles ; jamais `.font-src/`, `reports/`, `research_notes/`, `.claude/skills/`.
- Lint local : `npx eslint . --ignore-pattern '.claude/**' && npx tsc -p jsconfig.json && npx prettier --check .` (le `npm run lint` local bute sur le skill non versionné).

## Décisions prises pour l'implémentation (laissées ouvertes par la spec)

- **Axe de taille optique d'Inter gardé** (14 à 32) : 69 Ko au lieu de 45 Ko figé, mais Zen Old Mincho libère 118 Ko. Les titres de 24 px prennent ainsi le dessin « Display » d'Inter.
- **Approche convertie en em :** H1 `-0.021em`, H2 `-0.028em`, libellé `0.018em`, petit texte `0.021em`. La marque prend celle de H2.
- **Texte secondaire :** les phrases d'aide, notes et sous-titres de 13 à 15 px prennent la taille et l'interligne du libellé (14/20), mais en Regular (`--t-sec`). En Medium, une phrase entière paraît lourde. Les phrases principales d'une zone (messages, retours, mémo) passent à 16/24.
- **Libellés de chiffres :** ils passent en petit texte (12/16), comme le dit le tableau de la spec, même ceux qui étaient à 14 px.
- **Grands romaji d'exercice** (consigne en romaji, réponse tapée, réponse révélée) : ils sont comptés avec les grands kana et gardent leur taille. Seule leur police devient Inter.
- **Réponses et touches d'exercice** (`.opt`, `.kb button`) : 18/24 Medium.
- **Le 再 du tampon :** il passe en CSS (`.stamp text`), sans attribut `font-family` dans le SVG.
- **Le préchargement de Noto Sans JP est gardé** : la spec ajoute Inter à ce qui est déjà préchargé.

## Review Focus

1. Petit écran (320 px de large) : les libellés de la barre d'onglets, les noms d'étapes du Parcours et le romaji des cases du Tableau ne débordent pas. Test : Task 2, `typo.spec.js`, « à 320 px ».
2. Un kana cité dans une phrase française (`[lang='ja']`, Mots) s'affiche en Noto Sans JP et non en Klee One ou en police système. Test : Task 2, « jetons calculés ».
3. Un `<small>` ou un `<kbd>` sans règle propre prend la taille par défaut du navigateur (13,33 px), hors échelle. Test : Task 2, « aucun texte hors échelle », qui parcourt les écrans.
4. Hors ligne après mise à jour : Inter vient du cache, sans réseau. Test : Task 1, `hors-ligne.spec.js`.
5. Le tampon 再 d'un test raté garde un glyphe (Klee One SemiBold contient 再) et une police hébergée. Tests : Task 1, `polices.test.js` et `resultats.spec.js`.

---

### Task 1 : Inter hébergée, Zen Old Mincho retirée

**Files :**
- Modify : `scripts/fonts.mjs` (`FONTS`, `LICENSES`, commentaire d'en-tête)
- Create : `fonts/Inter.woff2` (produit par `npm run fonts`) ; Modify : `fonts/OFL.txt`, `fonts/charset.txt` (produits)
- Delete : `fonts/ZenOldMincho-400.woff2`, `fonts/ZenOldMincho-700.woff2` (`git rm`)
- Modify : `styles.css` (`@font-face`, jetons `--f-*`, `[lang='ja']`, usages de `--f-title`, `.stamp text`)
- Modify : `src/ui/views.js:341` (attributs du `<text>` 再)
- Modify : `index.html` (préchargement)
- Modify : `fonts/README.md`, `CLAUDE.md` (ligne « Polices »)
- Test : `tests/unit/polices.test.js`, `tests/unit/build.test.js`, `tests/unit/contraste.test.js`, `tests/parcours/hors-ligne.spec.js`, `tests/parcours/resultats.spec.js`

**Interfaces :**
- Produces : fichier `fonts/Inter.woff2` (variable, `wght` 400 à 700, `opsz` 14 à 32) ; famille CSS `'Inter'` ; jetons `--f-ui: 'Inter', 'Noto Sans JP', system-ui, sans-serif`, `--f-jp: 'Noto Sans JP', system-ui, sans-serif`, `--f-kana` inchangé ; `--f-title` n'existe plus.

- [ ] **Step 1 : captures « avant »** (scratchpad `typo/capture.mjs`, copie de `identite/capture.mjs` avec Accueil, Parcours, Mots et Tableau, clair et sombre, dans `typo/avant/`), depuis l'arbre encore identique à main.

- [ ] **Step 2 : écrire les tests qui échouent**
  - `polices.test.js` :
    - liste des fichiers publiés : `Inter.woff2` à la place des deux `ZenOldMincho-*.woff2` ;
    - nouveau test « Inter contient chaque lettre et signe latin du jeu » : tout caractère de `texteDuJeu()` sous U+3000, hors `SANS_GLYPHE`, est dans la cmap d'`Inter.woff2` ;
    - nouveau test « Klee One SemiBold contient le 再 du tampon » : U+518D dans `KleeOne-600.woff2` ;
    - nouveau test « le poids total des polices n'augmente pas » : somme des `fonts/*.woff2` ≤ 886164 ;
    - nouveau test « plus de Zen Old Mincho dans fonts/ » : aucun fichier `ZenOldMincho*`, et `OFL.txt` contient `=== Inter ===` mais pas `Zen Old Mincho` ;
    - le test de préchargement exige aussi `<link rel="preload" href="fonts/Inter.woff2" as="font" type="font/woff2" crossorigin>`.
  - `build.test.js` : `./fonts/Inter.woff2` dans la liste publiée ; aucun chemin publié ne contient `ZenOldMincho`.
  - `contraste.test.js` : `ANCIEN` gagne `|Zen Old Mincho|f-title`.
  - `hors-ligne.spec.js` : on charge et vérifie aussi `document.fonts.load('16px "Inter"')` et `check('16px "Inter"')` ; on attend `[true, true, true]`.
  - `resultats.spec.js`, test d'unité échoué : la police calculée de `.stamp text` correspond à `/^"?Klee One/`.

- [ ] **Step 3 : vérifier l'échec**
  Run : `node --test tests/unit/polices.test.js tests/unit/build.test.js tests/unit/contraste.test.js`
  Expected : FAIL (Inter.woff2 absent, Zen Old Mincho encore présent).

- [ ] **Step 4 : implémenter**
  - `scripts/fonts.mjs` :
    - `FONTS` : `{ out: 'Inter.woff2', src: 'inter/Inter[opsz,wght].ttf', axes: { wght: { min: 400, max: 700 } } }` remplace les deux entrées Zen Old Mincho ;
    - `LICENSES` : `['Inter', 'inter/OFL.txt']` remplace Zen Old Mincho ;
    - `source()` encode aussi la virgule (`,` → `%2C`).
  - Lancer `npm run fonts`, puis `git rm` des deux fichiers ZenOldMincho.
  - `styles.css` :
    - un `@font-face` Inter (`fonts/Inter.woff2`, `font-weight: 400 700`, `font-display: swap`) remplace les deux de Zen Old Mincho ;
    - jetons comme dans Interfaces ;
    - `[lang='ja'] { font-family: var(--f-jp); }` ;
    - chaque `var(--f-title)` devient `var(--f-ui)` en 600, tailles inchangées (Task 2 les met à l'échelle) ;
    - `.stamp text { font-family: var(--f-kana); font-weight: 600; }`.
  - `views.js:341` : retirer `font-family` et `font-weight` du `<text>` 再.
  - `index.html` : précharger Inter avant Klee One.
  - Documentation :
    - `fonts/README.md` : Inter (interface, variable 400 à 700, taille optique gardée), Noto Sans JP (japonais courant, secours des kana dans le texte), Klee One (kana à apprendre) ;
    - `CLAUDE.md` : la ligne « Polices » dit la même chose.

- [ ] **Step 5 : vérifier**
  Run : `node --test tests/unit/ && npx playwright test tests/parcours/hors-ligne.spec.js tests/parcours/resultats.spec.js`
  Expected : PASS ; le poids total est d'environ 838 Ko.

- [ ] **Step 6 : commit** « Typographie : Inter hébergée, Zen Old Mincho retirée »

### Task 2 : l'échelle en rem

**Files :**
- Modify : `styles.css` (jetons d'échelle dans `:root`, puis chaque règle de texte)
- Modify : `src/ui/account.js:34` (style en ligne `font-size:14px` → `font:var(--t-sec)`)
- Create : `tests/unit/typo.test.js`, `tests/parcours/typo.spec.js`

**Interfaces :**
- Consumes : `--f-ui`, `--f-jp`, `--f-kana` (Task 1).
- Produces : dans `:root`
  - `--t-h1: 600 1.5rem/2rem var(--f-ui)` ;
  - `--t-h2: 600 1.125rem/1.5rem var(--f-ui)` ;
  - `--t-body: 400 1rem/1.5rem var(--f-ui)` ;
  - `--t-label: 500 0.875rem/1.25rem var(--f-ui)` ;
  - `--t-sec: 400 0.875rem/1.25rem var(--f-ui)` ;
  - `--t-small: 400 0.75rem/1rem var(--f-ui)` ;
  - `--t-jp: 400 1.5rem/2rem var(--f-jp)` ;
  - `--t-brand: 600 1.25rem/1 var(--f-ui)` ;
  - `--ls-h1: -0.021em`, `--ls-h2: -0.028em`, `--ls-label: 0.018em`, `--ls-small: 0.021em`.

**Répartition (déclaration `font: var(--t-…)`, plus `letter-spacing` du rôle ; on retire les `line-height` séparés qui écraseraient le jeton) :**

| Rôle | Sélecteurs |
| --- | --- |
| H1 + `--ls-h1` | `h1`, `.hero h1`, `.tabt`, `.gres h1`, `.kc-hd b` |
| H2 + `--ls-h2` | `h2`, `h3`, `.set h2` |
| Marque + `--ls-h2` | `.brand` |
| Texte | `body`, `.lead`, `.rin`, `.kc-mn textarea`, `.trace b`, `.kc-mix small`, `.amsg`, `.tmsg`, `.mean`, `.kc-mn p`, `.lead.card-m`, `.fb.tr-up`, `.card.notion .nx` ; en 500 : `.fb b`, `.bfb b`, `.rev-t b` |
| Libellé + `--ls-label` | `.btn` (et `.btn.sm`, `.rev .btn` sans surcharge), `.seg button`, `.tabs button`, `.go`, `.kick`, `.sub`, `.combo`, `.rz-tag`, `.og > span`, `.kc-pager button`, `.lvl`, `.gmiss p` |
| Secondaire + `--ls-label` | `.rev-t span`, `.progress`, `.progress > .mut`, `.streak`, `.sl` (`.stp.cur .sl` garde 600), `.wd .f`, `.nex .f`, `.hint`, `.qcap`, `.fb .note`, `.fb .qself`, `.bfb span`, `.tg small`, `.rbest`, `.hintline`, `.gcap`, `.gsub`, `.gres .lead`, `.kc-hd small`, `.kc-tips li`, `.kc-msg`, `.kc-lk p`, `.kc-ctl .n`, `.kc-row .n` ; `textarea` (code de secours) avec `font-family: ui-monospace, monospace` |
| Petit + `--ls-small` | `.tabbar button` (la page courante garde 500), `.hero-h`, `.figs .fig1 span`, `.fig1 span`, `.gres .rfigs .fig1 span`, `.cell small`, `.leg`, `.src`, `.mk small`, `.opt kbd`, `.bcount`, `.rbar .c small`, `.kc-cap` ; en 500 : `.grec` ; en 600 : `.kc-top b` |
| Japonais dans le texte | `.wd .j`, `.nex .j`, `.lead .w` |
| 18/24 Medium | `.opt`, `.kb button` (`font: var(--t-h2); font-weight: 500`) |
| Taille gardée (`DISPLAY`) | kana : `.big-k`, `.sk`, `.stp.cur .sk`, `.cell span`, `.pk`, `.card .pk`, `.card.notion .pk`, `.pk.pkw`, `.opt.ka`, `.dk`, `.kc-lk .dk`, `.ck`, `.ck.w`, `.kc-k`, `.kc-mix b`, `.kc-mix .sm b`, `.kc-mix i`, `.mk span` ; romaji d'exercice : `.pr`, `.prompt.short .pr`, `.bro`, `.card .ro`, `.typed`, `.reveal`, `.tf input` ; chiffres : `.fig1 b`, `.figs .fig1 b`, `.rev-n`, `.big-n`, `.gres .rfigs .fig1 b`, `.rbar .t`, `.rbar .c`, `.bscore` ; SVG : `.model text`, `.aid text` |

- [ ] **Step 1 : écrire les tests qui échouent**
  - `tests/unit/typo.test.js`. Il lit `styles.css` avec un petit analyseur par lignes (sélecteurs jusqu'à `{`, déclarations jusqu'à `}`, blocs `@media` compris) :
    - test « les jetons suivent la planche » : les valeurs exactes de Interfaces/Produces ;
    - test « chaque taille de texte vient de l'échelle, sauf les grands affichages » : toute déclaration `font` ou `font-size` vaut `inherit`, ou une seule `var(--t-…)`, ou appartient à une règle dont tous les sélecteurs sont dans `DISPLAY` (liste du tableau) ; on attend `[]`, sinon « sélecteur : déclaration » ;
    - test « le japonais courant est en Noto Sans JP » : `[lang='ja']` déclare `font-family: var(--f-jp)` ;
    - test « aucun style en ligne n'écrit une taille en px » : aucun `font-size:\s*\d+px` dans `src/**/*.js`.
  - `tests/parcours/typo.spec.js` (iPhone 13, sauvegarde `REAL`) :
    - « jetons calculés » :
      - `.brand` : 20 px, 600, famille `/^"?Inter/` ;
      - `body` : 16 px / 24 px ;
      - `.tabbar button` : 12 px / 16 px ;
      - `.btn` visible : 14 px / 20 px, 500 ;
      - sur Parcours, `.tabt` : 24 px / 32 px, 600, `letterSpacing` à ±0,05 de −0,5 px ;
      - sur Mots, `.wd .j` : 24 px / 32 px, 400, famille `/^"?Noto Sans JP/` ;
      - sur Mots, le kana de `.lead [lang="ja"]` : famille `/^"?Noto Sans JP/` ;
      - sur Tableau, `.cell span` : famille `/^"?Klee One/`.
    - « aucun texte hors échelle » : une fonction `horsEchelle(page, DISPLAY)` parcourt les nœuds texte visibles. Elle ignore les éléments dans `svg` ou dans un sélecteur de `DISPLAY` (via `closest`), ainsi que `.brand`, et renvoie « classe taille "texte" » pour toute taille hors {12, 14, 16, 18, 24}. Écrans parcourus :
      - Accueil, Parcours, Tableau, Mots, Entraîner (Rafale, Pinceau, Duels) et Réglages ;
      - la première question d'une leçon ;
      - les deux pages de la carte de か (appui long, comme dans `carte.spec.js`).

      On attend `[]` sur chaque écran.
    - « à 320 px » : avec une fenêtre de 320 × 640, aucun `.tabbar button`, `.sl` ou `.cell small` visible n'a `scrollWidth > clientWidth + 1`, sur Accueil, Parcours et Tableau.

- [ ] **Step 2 : vérifier l'échec**
  Run : `node --test tests/unit/typo.test.js && npx playwright test tests/parcours/typo.spec.js`
  Expected : FAIL (jetons absents, tailles 13/15/28 px relevées). Si le test « à 320 px » passe déjà avant le changement, on le garde comme garde-fou et on le note.

- [ ] **Step 3 : implémenter** les jetons de Interfaces/Produces puis la répartition du tableau. Les `font-weight` des rôles viennent du jeton ; un poids différent (500, 600) est écrit juste après. Les grands affichages qui étaient en `--f-title` passent en `var(--f-ui)` 600 et gardent leur taille.

- [ ] **Step 4 : vérifier**
  Run : `node --test tests/unit/ && npx playwright test tests/parcours/typo.spec.js tests/parcours/mise-en-page.spec.js tests/parcours/contraste.spec.js tests/parcours/carte.spec.js`
  Expected : PASS.

- [ ] **Step 5 : commit** « Typographie : l'échelle de la planche, en rem »

### Task 3 : en-tête, suite complète, captures et PR

**Files :** Modify : `styles.css:1-6` (commentaire d'en-tête, lignes ≤ 120 caractères : eau de Koï, rouge de Koï, Inter, Noto Sans JP, Klee One pour les kana à apprendre).

- [ ] **Step 1 :** réécrire le commentaire d'en-tête.
- [ ] **Step 2 :** `npm run format`, puis le lint local, puis `npm test > typo-suite.log` et lire la fin du fichier. Expected : tout vert, références golden inchangées (`git status tests/golden` vide).
- [ ] **Step 3 :** captures « après » (`typo/apres/`) et une planche avant/après. Vérifier à l'œil les titres, la barre d'onglets, les cases du Tableau, la carte d'un kana et le tampon 再.
- [ ] **Step 4 :** commit « Typographie : en-tête de styles.css », push de `identite/typo`, PR sur main avec les captures décrites et les décisions ci-dessus.
