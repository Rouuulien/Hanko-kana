# Logo « La plaque de nuit » : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** remplacer l'icône, le favicon et le sceau de l'en-tête par la plaque de nuit, sans toucher au tampon de fin de leçon.

**Architecture :**
- les fichiers viennent du kit (`docs/logo/source/kit.py`, formes pleines seulement) ;
- le sceau de l'en-tête est un SVG en ligne dans `src/ui/logo.js`, coloré par des classes CSS (`.logo-d`, `.logo-l`, `.logo-k`, `.logo-t`).

**Tech Stack :** SVG, CSS `light-dark()`, Python (générateur), Playwright.

**Spec :** `docs/superpowers/specs/2026-12-06-logo-plaque-de-nuit-design.md`

## Global Constraints

- `koiSeal` ne change pas (`tests/unit/koi.test.js`) : le tampon de fin de leçon reste rouge.
- Pas de nouvelle couleur hors de `:root`, ni de couleur de l'ancienne charte.
- Mêmes noms de fichiers d'icônes : `scripts/build-claude.mjs`, le manifeste et `index.html` ne bougent pas.
- Références golden inchangées.

## Review Focus

1. Thème sombre forcé dans les Réglages (`data-theme="dark"` avec un système clair) : le disque prend bien `#172d2a`. Test : Task 1, en sombre émulé ; `light-dark()` suit `color-scheme`, déjà testé pour le reste de la charte.
2. Hors ligne après mise à jour : les nouvelles icônes sont dans le cache des ressources (`ASSETS`). Couvert par `build.test.js` et `hors-ligne.spec.js`.

---

### Task 1 : le sceau de l'en-tête

**Files :**
- Create : `src/ui/logo.js` (`logoSeal(size: number): string`)
- Modify : `src/ui/views.js` (`top()`), `styles.css` (variables et classes `.logo-*`)
- Test : `tests/parcours/bassin.spec.js`, `tests/parcours/resultats.spec.js`

- [ ] **Tests :**
  - `bassin.spec.js` : le test « le sceau de l'en-tête montre Koï en blanc sur le rouge » devient « l'en-tête montre la plaque de nuit ». En clair puis en sombre :
    - `fill` de `.top .logo-d` vaut `rgb(16, 34, 32)` en clair et `rgb(23, 45, 42)` en sombre ;
    - `.top .logo-k` vaut `rgb(255, 255, 255)` ;
    - `.top .logo-t` vaut `rgb(224, 102, 74)`.
  - `resultats.spec.js`, leçon réussie : `.stamp.on .seal-c` vaut `rgb(196, 65, 43)`.
- [ ] RED : `npx playwright test tests/parcours/bassin.spec.js tests/parcours/resultats.spec.js --project=parcours-chromium`.
- [ ] **Implémenter :**
  - `logoSeal` reprend la version des petites tailles du kit, avec des classes à la place des couleurs ;
  - `:root` reçoit `--logo-plaque: light-dark(#102220, #172d2a)` et `--logo-tache: #e0664a` ;
  - `top()` appelle `logoSeal(28)`.
- [ ] GREEN, puis `npm run test:unit`.
- [ ] Commit « Logo : la plaque de nuit dans l'en-tête ».

### Task 2 : icônes et favicon

**Files :** `icons/icon.svg`, `icons/icon-ios.svg` (nouveau), `icons/icon-512.png`, `icons/icon-192.png`, `icons/apple-touch-icon.png`, `icons/favicon-32.png`. Test : `tests/unit/contraste.test.js`, nouveau `tests/unit/icones.test.js`.

- [ ] **Tests :**
  - `contraste.test.js` :
    - `icon.svg` a pour fond `vars.bg[0]` ;
    - il a une plaque `<circle cx="128" cy="128" r="127" fill="#102220"/>`, des taches `fill="#e0664a"` et Koï `fill="#ffffff"` ;
    - il n'a plus de `#c4412b`.
  - `icones.test.js` :
    - tailles lues dans l'en-tête PNG : `icon-512` 512, `icon-192` 192, `apple-touch-icon` 180, `favicon-32` 32 ;
    - `icon.svg` est à l'échelle 1,38 (69 %) et `icon-ios.svg` à 1,68 (84 %).
- [ ] RED, puis remplacer les fichiers par ceux du kit, rendus par Chromium (`docs/logo/source/png.mjs`), GREEN.
- [ ] Commit « Logo : icônes et favicon de la plaque de nuit ».

### Task 3 : le kit dans le dépôt, la documentation, la suite complète, la PR

- [ ] `docs/logo/` :
  - `guide.md` ;
  - `svg/` ;
  - `source/kit.py` et `source/png.mjs`, avec des chemins relatifs au dépôt ;
  - `source/glyphs.json`.
- [ ] `CLAUDE.md` : la ligne « Couleurs » cite le logo (`docs/logo/guide.md`) : icône, favicon et sceau de l'en-tête en plaque de nuit, tampon de fin de leçon en sceau Koï rouge.
- [ ] `npm run format`, lint local, puis `npm test`.
- [ ] Captures avant/après de l'en-tête, en clair et en sombre.
- [ ] Push et PR.
