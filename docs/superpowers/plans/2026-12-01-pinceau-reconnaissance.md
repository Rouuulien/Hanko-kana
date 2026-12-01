# Pinceau : reconnaissance juste et pédagogue — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** juger la forme du tracé (ordre et sens libres), refuser les sosies et les mauvais signes, accepter les traits liés, avec des conseils qui nomment le trait et disent pourquoi.

**Architecture:** `src/draw/recognize.js` garde le nuage de points pour présélectionner les candidats, puis apparie les traits (meilleure permutation, sens libre, fusion de traits liés) sur les 12 plus proches. Les textes de conseil et de refus vont dans un nouveau module `src/draw/advice.js`, pur et testé.

**Tech Stack:** modules ES natifs, `node --test` pour les tests unitaires, Playwright (projet `logique`) pour la référence de synthèse.

**Spec:** `docs/superpowers/specs/2026-12-01-pinceau-reconnaissance-design.md`. Prototype mesuré (hors dépôt) : `/tmp/claude-1000/-home-julien-projets-Hanko-kana/80a7a649-66e5-4ac3-8b2e-162f8c877eef/scratchpad/traces/rejeu/v2.mjs`, outil de contrôle `eval.mjs` et `temps.mjs` dans le même dossier.

## Global Constraints

- Pas de dépendance ni de build ; aucune modification du format de sauvegarde.
- `judgeDraw(user, target)` garde sa signature et ses champs (`ok, tip, need, got, dir, order, rank, like, sd`) : `events.js` et `brush.js` ne changent pas.
- Seuils : écart moyen < 0,16 ; sosie si pire trait de la cible > 1,2 × pire trait du sosie ; 12 candidats présélectionnés + cible + famille ; pénalité 0,012 par trait d'écart (score `0.5*d + 0.3*sd + 0.012*|n-m|`).
- Textes en français, tutoiement, kana dans `<span lang="ja">` ; tout nouveau caractère : `npm run fonts` si le test `polices` le signale.
- Tracés de Julien jamais committés.
- `npm run format` et `npm run lint` avant chaque commit ; commits en français avec les deux lignes d'attribution de la session.

## Review Focus

- Kana d'un seul trait (し, く, ノ…) : pas de permutation, le sens seul ; un sosie à 1 trait ne doit pas tout refuser.
- Tracé avec plus de traits que le modèle (joueur qui lève le doigt au milieu d'un trait) : fusion des traits du joueur, accepté avec remarque.
- Kana à 6 traits (ぼ, ぽ…) : 720 permutations × fusions, le temps doit rester ≤ 0,25 s dans Node.
- Famille à trois membres (は/ば/ぱ) : le message nomme le bon signe dans les deux sens.
- Un point isolé (tap) : déjà filtré par `strokesOf` quand il y a 3 traits ou plus ; un tracé d'un seul point ne doit pas planter.

---

### Task 1: textes de conseil (`src/draw/advice.js`)

**Files:**
- Create: `src/draw/advice.js`
- Test: `tests/unit/conseils.test.js`

**Interfaces:**
- Produces :
  - `dirWords(dx: number, dy: number): string` (repère écran, y vers le bas) → l'un de : `de gauche à droite`, `de droite à gauche`, `de haut en bas`, `de bas en haut`, `en descendant vers la droite`, `en descendant vers la gauche`, `en montant vers la droite`, `en montant vers la gauche` (8 secteurs de 45°, centrés sur les axes).
  - `markOf(c: string): 'dakuten' | 'handakuten' | null` et `baseOf(c: string): string` (par `normalize('NFD')`).
  - `adviceOk({ c, need, got, order, firstMove, rev, tplDir }): string` : `firstMove` = `[i, j]` (le joueur a tracé le trait j du modèle à la place i) ou `null` ; `rev` = indices de traits du modèle tracés à l'envers ; `tplDir(j)` = `[dx, dy]` du trait j du modèle.
  - `adviceKo({ c, need, got, like, fam }): string` ; `fam` = vrai si `like` est de la même famille de signes que `c`.

- [ ] **Step 1: tests qui échouent** — `tests/unit/conseils.test.js` :
  - `dirWords(0, 1)` → `de haut en bas` ; `dirWords(1, -1)` → `en montant vers la droite` ; `dirWords(-1, 1)` → `en descendant vers la gauche`.
  - `markOf('が')` → `dakuten`, `markOf('ぱ')` → `handakuten`, `markOf('か')` → `null`, `baseOf('ぱ')` → `は`.
  - ordre : `adviceOk({c:'か', need:3, got:3, order:false, firstMove:[0,1], rev:[], tplDir})` contient `trace le trait 1 avant le trait 2` et `proportions`.
  - sens distinctif : `adviceOk({c:'ン', need:2, got:2, order:true, firstMove:null, rev:[1], tplDir: () => [1,-0.7]})` contient `Le trait 2 se trace en montant vers la droite` et `ソ`.
  - sens ordinaire : pour `し` (`rev:[0]`), contient `départ appuyé`.
  - traits liés : `got:1, need:2` → contient `normalement en 2 traits (tu en as fait 1)`.
  - tout juste : `order:true, rev:[], got===need` → `''`.
  - signe : `adviceKo({c:'ば', like:'ぱ', fam:true, ...})` contient `゛` et `ぱ` ; `adviceKo({c:'が', like:'か', fam:true})` contient `Il manque le signe ゛` et `か (ka)` ; `adviceKo({c:'か', like:'が', fam:true})` contient `Pas de signe en haut à droite`.
  - sosie : `adviceKo({c:'ン', like:'ソ', fam:false, need:2, got:2})` contient `ressemble plutôt à <span lang="ja">ソ</span> (so)` puis le texte de `NOTE_S['ン']`.
  - forme : `like === c` → `La forme ne correspond pas encore.` ; `got !== need` → `Ce kana se trace en N traits (tu en as fait M).`
- [ ] **Step 2:** `npm run test:unit` → échoue (module absent).
- [ ] **Step 3: écrire `src/draw/advice.js`.** Textes fixés par la spec :
  - ordre : `Ordre des traits : trace le trait ${i+1} avant le trait ${j+1}. Le bon ordre garde les proportions justes et rend ton écriture lisible quand tu écris vite.`
  - sens : `Le trait ${j+1} se trace ${dirWords(...)}.` puis, pour ン/ソ/シ/ツ : `C’est ce sens qui distingue ン de ソ.` (et symétriques : ソ de ン, シ de ツ, ツ de シ) ; sinon `Le bon sens donne au trait sa forme, avec un départ appuyé et une fin effilée.` Un seul trait nommé (le premier inversé).
  - signe attendu ≠ signe tracé : ゛ = `゛ (deux petits traits)`, ゜ = `゜ (un petit rond)`. Cible avec signe, sosie avec un autre signe : `Pour ${c} (${r}), le signe en haut à droite est ${sign}. Ton tracé ressemble à ${like} (${r'}).` Cible avec signe, sosie sans : `Il manque le signe ${sign} en haut à droite : sans lui, c’est ${like} (${r'}).` Cible sans signe : `Pas de signe en haut à droite : avec, ce serait ${like} (${r'}).`
  - Ordre des conseils acceptés : traits liés, puis ordre, puis sens.
- [ ] **Step 4:** `npm run test:unit` → vert.
- [ ] **Step 5:** format, lint, commit `Pinceau : textes de conseil (ordre, sens, signes, sosies)`.

### Task 2: appariement des traits et décision (`src/draw/recognize.js`)

**Files:**
- Modify: `src/draw/recognize.js` (fonction `judgeDraw`, ajout d'aides internes)
- Test: `tests/unit/trace.test.js` (nouveaux tests), `tests/logique/trace.spec.js` et `tests/golden/trace.json` (référence régénérée dans cette même tâche, pour que la suite reste verte)

**Interfaces:**
- Consumes : `adviceOk`, `adviceKo`, `baseOf` (tâche 1).
- Produces : `judgeDraw(user, target)` → `{ ok, tip, need, got, dir, order, rank, like, sd, rev: number[] }` ; `like` = meilleur candidat présélectionné.

- [ ] **Step 1: tests qui échouent**, sur des tracés construits à partir des modèles (300 px, comme `tests/helpers/traces.js`) :
  - `ordre faux accepté avec conseil` : modèle de が avec les traits 1 et 2 échangés → `ok` vrai, `order` faux, `tip` contient `trace le trait 1 avant le trait 2`.
  - `ordre et sens faux` : modèle de ナ, traits échangés et le vertical inversé → `ok`, `!order`, `!dir`.
  - `mauvais signe refusé` : modèle de ぱ jugé pour ば → `ok` faux, `tip` contient `゛` ; modèle de ば jugé pour ぱ → refusé ; modèle de か jugé pour が → refusé avec `Il manque le signe`.
  - `traits liés acceptés` : modèle de ク avec ses deux traits concaténés en un (le premier inversé) → `ok`, `got` 1, `tip` contient `normalement en 2 traits`.
  - `trait coupé en deux` : modèle de し coupé au milieu en 2 traits → `ok`.
  - `sosies refusés` : modèles de れ pour わ, ス pour ヌ, ソ pour ン, シ pour ツ → tous `ok` faux ; `tip` de ソ pour ン contient `ソ`.
  - `un seul point ne plante pas` : `judgeDraw([[[10,10]]], 'あ')` → `ok` faux.
  - `rapidité` : le modèle de ぽ jugé pour ぽ en moins de 250 ms.
- [ ] **Step 2:** `npm run test:unit` → ces tests échouent.
- [ ] **Step 3: implémenter**, en reprenant le prototype `v2.mjs` (réglages K=1.2, TH=0.16, SL=12, LINKREV) :
  - `match(U, t)` : matrices avant/arrière par paire de traits, meilleure permutation (permutations mises en cache par taille) ; renvoie `sd` (moyenne), `wd` (pire trait), `p`, `rev` (indices modèle avec `arrière < 0.7 × avant`).
  - `merges(strokes, k)` : toutes les fusions de traits consécutifs ramenant à k traits ; chaque morceau d'un groupe dans les deux sens. Modèles fusionnés mis en cache par `(kana, k)`.
  - `evalCand` : même nombre de traits → `match` ; moins → modèles fusionnés ; plus → traits du joueur fusionnés. Marquer `linked`.
  - Présélection : `dCloud` calculé **une seule fois** par candidat (le garder dans la liste), 12 plus proches + cible + même `baseOf`.
  - Décision : `ok = me.sd < 0.16 && !famBeat && !beat` avec `famBeat` = un membre de la famille de score inférieur, `beat` = un autre candidat de score inférieur avec `me.wd > 1.2 * x.wd`, sauf si `x.linked && !me.linked`.
  - `like` : `famBeat`, sinon le sosie qui bat, sinon le premier du classement.
  - `tip` : `adviceOk` si accepté, `adviceKo` sinon (`fam` = `baseOf(like) === baseOf(target)`).
- [ ] **Step 4:** les nouveaux tests passent ; seul l'échantillon de référence diffère (changement voulu, traité aux étapes 6 et 7).
- [ ] **Step 5:** contrôle local : copier `recognize.js` à la place du prototype dans `eval.mjs` → 64/66 sur les tracés de Julien (ン et り refusés), synthèse : 0 tracé exact/bruit/décalé/trait inversé/ordre inversé refusé, 0 voisin accepté. `temps.mjs` : max ≤ 250 ms.
- [ ] **Step 6:** dans `trace.spec.js`, remplacer les garde-fous figés : tous les `voisin` refusés (liste exacte vide) ; `ordre-inverse` : tous `ok` et `!order` ; `trait-inverse` : tous `ok` et `!dir` ; `exact`, `bruit`, `petit-decale` : aucun refus. Garder `pick('あ','trait-manquant')` (`need` 3, `got` 2). Mettre à jour le commentaire d'en-tête (la référence est celle du 01/12/2026).
- [ ] **Step 7:** `npm run golden` puis `npm run test:logique` → vert ; relire le diff de `trace.json` par variante (compter ok/ko) : il doit correspondre aux chiffres du prototype (trait-manquant ≈ 33 acceptés).
- [ ] **Step 8:** `npm test` complet → vert (Chromium ; WebKit tourne en CI).
- [ ] **Step 9:** format, lint, commit `Pinceau : le tracé est jugé sur sa forme, les sosies et les mauvais signes sont refusés`.

### Fin

Relecture finale de la branche par un relecteur neuf, puis PR (Julien seul fusionne).
