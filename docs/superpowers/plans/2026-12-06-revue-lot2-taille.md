# Revue de design, lot 2 : taille du texte de l'iPhone, plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** sur iPhone, le texte de Hanko suit le réglage « Taille du texte » jusqu'à 200 %, sans rien changer à la taille normale.

**Architecture :** une unité `--u` (16 px à la taille normale, plafonnée à 32 px) remplace les rem des jetons `--t-*`. Sur iOS, `html` prend `-apple-system-body` et `--k` ramène son 17 px à 16. Les onglets et la marque sont en px fixes, et deux grilles s'adaptent.

**Tech Stack :** CSS, `node:test`, Playwright.

**Spec :** `docs/superpowers/specs/2026-12-06-revue-lot2-taille-design.md`

## Global Constraints

- La taille normale ne change pas : `tests/parcours/typo.spec.js` (12, 14, 16, 18 et 24 px) reste vert sans modification.
- Pas de rem hors de la définition de `--u`.
- Ne toucher ni à la sauvegarde ni à `S`, ni aux références golden.
- Lint local : `npx eslint . --ignore-pattern '.claude/**' && npx tsc -p jsconfig.json && npx prettier --check …`.

## Review Focus

1. Safari sur Mac (il comprend `-apple-system-body`, d'où un texte à 13 px s'il était visé) : il est exclu par `-webkit-touch-callout`. Test statique de la condition du bloc, Task 1.
2. Un navigateur réglé sur une grande police par défaut (20 px) : le texte suit, plafonné. Test de la simulation à 150 % et 300 %, Task 1.
3. À 320 px de large et à la taille normale, les chiffres de « Ta progression » ne débordent plus. Test : Task 1, `typo.spec.js` « à 320 px », avec `.figs .fig1` en plus.

---

### Task 1 : l'unité `--u`, le bloc iOS, les grilles

**Files :**
- Modify : `styles.css` (`:root`, bloc `@supports` après `:root`, `.figs`, `.wgrid`, `.tabbar button`)
- Create : `tests/parcours/taille.spec.js`
- Modify : `tests/unit/typo.test.js`, `tests/parcours/typo.spec.js` (test « à 320 px » : on y ajoute `.figs .fig1`)

**Interfaces, produites dans `:root` :**
- `--k: 1` ;
- `--u: min(calc(1rem * var(--k)), 32px)` ;
- `--t-h1: 600 calc(var(--u) * 1.5)/calc(var(--u) * 2) var(--f-ui)` ;
- `--t-h2: 600 calc(var(--u) * 1.125)/calc(var(--u) * 1.5) var(--f-ui)` ;
- `--t-body: 400 var(--u)/calc(var(--u) * 1.5) var(--f-ui)` ;
- `--t-label: 500 calc(var(--u) * 0.875)/calc(var(--u) * 1.25) var(--f-ui)` ;
- `--t-sec: 400 calc(var(--u) * 0.875)/calc(var(--u) * 1.25) var(--f-ui)` ;
- `--t-small: 400 calc(var(--u) * 0.75)/var(--u) var(--f-ui)` ;
- `--t-jp: 400 calc(var(--u) * 1.5)/calc(var(--u) * 2) var(--f-jp)` ;
- `--t-tab: 400 12px/16px var(--f-ui)` ;
- `--t-brand: 600 20px/1 var(--f-ui)`.

Bloc iOS :

```css
@supports (font: -apple-system-body) and (-webkit-touch-callout: none) {
  html { font: -apple-system-body; }
  :root { --k: calc(16 / 17); }
}
```

- [ ] **Step 1 : tests.**
  - `typo.test.js` :
    - les valeurs exactes ci-dessus (on remplace les anciennes) ;
    - « le texte suit la taille choisie sur l'iPhone » : le CSS brut contient le bloc iOS (condition, `html { font: -apple-system-body; }`, `--k: calc(16 / 17)`) ;
    - « plus de rem hors de --u » : une seule ligne de `styles.css` contient un nombre suivi de `rem`, celle de `--u`.
  - `taille.spec.js` (390 × 844, vraie sauvegarde). Pour simuler la taille choisie, on ajoute le style `html { font-size: N px }` :
    - à 24 px, `body` fait 24 px et `.tabt` 36 px sur Parcours ;
    - à 48 px, `body` fait 32 px ;
    - aux deux tailles, `.tabbar button` reste à 12 px et `.brand` à 20 px ;
    - « à 200 %, rien ne déborde » (32 px) : sur Accueil, Parcours, Tableau, Mots et Entraîner, la page ne défile pas de côté, et aucun élément visible porteur de texte, hors SVG et hors `overflow` caché ou défilant, n'a `scrollWidth > clientWidth + 2`.
  - `typo.spec.js` « à 320 px » : `.figs .fig1` s'ajoute aux éléments contrôlés.
- [ ] **Step 2 : vérifier l'échec.** Run : `npm run test:unit && npx playwright test tests/parcours/taille.spec.js tests/parcours/typo.spec.js --project=parcours-chromium`. Expected : FAIL (jetons en rem ; onglets qui grandissent ; Mots et chiffres qui débordent à 200 % ; chiffres à 320 px).
- [ ] **Step 3 : implémenter.**
  - jetons et bloc iOS comme dans Interfaces ;
  - `.tabbar button` → `font: var(--t-tab)` ;
  - `.figs` → `grid-template-columns: repeat(auto-fit, minmax(calc(var(--u) * 5), 1fr))` ;
  - `.wgrid` → `minmax(calc(var(--u) * 9.375), 1fr)`.
- [ ] **Step 4 : vérifier.** Run : `npm run test:unit && npx playwright test tests/parcours/taille.spec.js tests/parcours/typo.spec.js tests/parcours/mise-en-page.spec.js tests/parcours/contraste.spec.js --project=parcours-chromium`. Expected : PASS.
- [ ] **Step 5 : commit** « Revue : le texte suit la taille choisie sur l'iPhone ».

### Task 2 : suite complète, captures et PR

- [ ] `npm run format`, lint local, puis `npm test` (sortie dans un fichier, on lit la fin). Expected : tout vert, golden inchangés.
- [ ] Captures de l'Accueil et des Mots à 100 %, 150 % et 200 %.
- [ ] `CLAUDE.md` (ligne « Polices ») : l'échelle passe par `--u`, et sur iPhone elle suit la taille du texte jusqu'à 200 %.
- [ ] Push de `revue/lot2-taille` et PR. Le corps de la PR dit que l'essai sur iPhone est le seul vrai test.
