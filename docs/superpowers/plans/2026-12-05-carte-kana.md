# Carte d'un kana : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un appui long sur une case du Tableau ouvre la carte du kana (sortie de la case, retournement, deux pages « Le kana » et « Mémo »), avec une phrase suggérée par kana et une phrase personnelle sauvegardée et synchronisée.

**Architecture:** la carte vit dans une couche à part, hors de `#app` (`src/ui/kanacard.js` : geste, animation, ouverture, fermeture, événements ; `src/ui/kanacard-view.js` : HTML des pages). Un état d'interface `ui.card` garde la case « sortie » à travers les réaffichages. La phrase personnelle est un champ additif `S.memo` (`src/core/memo.js`), fusionné entrée par entrée. Textes dans `src/data/` (`mnemo.js` : phrases et gabarits ; `carte.js` : libellés).

**Tech Stack:** modules ES natifs, Web Animations API (`linear()` avec repli), `node --test`, Playwright, tsc (JSDoc) sur `src/core` et `src/data`.

**Spec:** `docs/superpowers/specs/2026-12-05-carte-kana-design.md`. Maquette validée (référence du mouvement) : https://claude.ai/artifact/GYzY174ETwXYqpiq5QF2qk ; sources locales de la session : `/tmp/claude-1000/-home-julien-projets-Hanko-kana/80a7a649-66e5-4ac3-8b2e-162f8c877eef/scratchpad/fiche-proto/{head,body}.html`.

## Global Constraints

- Sauvegarde : champ additif `memo: {}` dans `fresh()` (dernier champ), dans `OBJECT_FIELDS` et dans l'interface `State` ; entrée `{ t: string, at: number }` ; effacer = `t: ''` avec la date ; clé `hanko-kana-v1` inchangée ; aucun champ existant modifié.
- Fusion : union ; kana des deux côtés → `at` le plus récent ; entrée invalide (pas un objet, `t` pas une chaîne) ignorée.
- Phrase personnelle : 200 caractères au plus (coupée à l'enregistrement), toujours affichée échappée (`esc`).
- Mouvement (valeurs exactes) : case à l'échelle 0,95 en 450 ms `cubic-bezier(.3,.1,.3,1)` ; carte préparée à 120 ms, sortie à 450 ms ; plus de 10 px de déplacement = annulé ; vol 620 ms ressort 0,86 (repli `cubic-bezier(.2,.9,.3,1)`) ; recto découpé 320 ms `cubic-bezier(.3,.7,.3,1)` ; retournement 720 ms, départ +80 ms, ressort 0,78, `translateZ(60px)` à mi-course, perspective 1400 px ; voile 350 ms ; fermeture 500 ms `cubic-bezier(.45,0,.2,1)`, retournement 400 ms `cubic-bezier(.4,0,.3,1)` ; glisser > 90 px ferme, sinon retour 260 ms ; réduire les animations : fondu 200 ms / 160 ms.
- Carte `min(360px, 90vw)` × `min(560px, 86vh)`, coins 22 px. Zones touchables ≥ 44 px. Textes à 4,5:1 clair et sombre.
- Textes exacts : voir la spec (phrase du Tableau, libellés, gabarits des phrases dérivées). Tous les nouveaux textes dans `src/data/`.
- Phrases suggérées : règle A de Julien (images à nous, jeux de mots sur les sons français, jamais recopiées ou traduites d'une méthode existante, ni sa suite d'images ; ressemblance évidente permise avec nos mots). Les 20 exemples de la maquette ne sont pas repris.
- Aucune note, XP ni révision depuis la carte. Tracé libre, sans vérification.
- Commits en français avec `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` et `Claude-Session: https://claude.ai/code/session_01SYEvvvHibYVbH7KGHTwGNX` ; `npm run format` avant chaque commit ; `npm run lint` vert.

## Review Focus

1. Relâcher le doigt après l'ouverture : ni son ni lecture montrée sur la case (le clic qui suit l'appui long est avalé) — test tâche 3.
2. Réaffichage du Tableau pendant que la carte est ouverte (synchro reçue) : la carte reste, la case reste vide, la fermeture se pose sur la nouvelle case qui redevient visible — test tâche 3.
3. Faire défiler le Tableau en commençant sur une case (doigt qui bouge) : aucune carte, aucune carte cachée laissée dans la page — test tâche 3.
4. Phrase personnelle contenant du HTML (`<img src=x onerror=alert(1)>`) : affichée comme du texte — test tâche 5.
5. Appuis longs rapprochés, ou appui long pendant une fermeture : jamais deux cartes ni deux voiles — test tâche 3.

---

### Task 1: Phrase personnelle : sauvegarde et fusion

**Files:**
- Create: `src/core/memo.js`
- Modify: `src/core/state.js`, `src/core/merge.js`, `types/hanko.d.ts`
- Test: `tests/unit/memo.test.js` (créé), `tests/unit/etat.test.js`, tests figés `tests/logique/etat.spec.js`, `tests/logique/sauvegardes.spec.js`, `tests/parcours/synchro.spec.js`

**Interfaces:**
- Produces: `memoOf(c: string): string` (phrase valide ou `''`) ; `setMemo(c: string, text: string): string` (coupe à 200 après `trim`, écrit `S.memo[c] = { t, at: Date.now() }`, renvoie `t`, `''` = effacée) ; `MEMO_MAX = 200` ; type `Memo`.

- [ ] **Step 1: Tests unitaires** (`memo.test.js`, `replaceState(fresh())` avant chaque test) :
  - `setMemo('さ', '  Une scie  ')` → `memoOf('さ') === 'Une scie'`, `S.memo.さ.at` nombre ;
  - 250 caractères → 200 gardés ; `setMemo('さ', '')` → `S.memo.さ.t === ''`, `memoOf('さ') === ''` ;
  - `memoOf` d'une entrée invalide (`S.memo.さ = 'x'`, `{ t: 3 }`) → `''` ;
  - `merge` : `a.memo = { さ: { t: 'A', at: 1 } }`, `b.memo = { さ: { t: 'B', at: 2 }, し: { t: 'C', at: 1 } }` → `さ` vaut B, `し` présent, quel que soit le côté le plus récent (`at` global inversé aussi) ;
  - effacement qui gagne : `{ t: '', at: 5 }` contre `{ t: 'A', at: 4 }` → `t: ''` ;
  - entrées invalides ignorées (`null`, `'x'`, `{ t: 1, at: 9 }`) ; une sauvegarde sans `memo` ne fait rien perdre ;
  - `readSave({ learned: {}, memo: null }).memo` → `{}` ; `readSave({ learned: {}, memo: [] }).memo` → `{}` ;
  - `etat.test.js` : `'memo'` en fin de la liste des clés figées.
- [ ] **Step 2:** `npm run test:unit` — Expected: FAIL (module absent, clé absente).
- [ ] **Step 3:** implémenter `src/core/memo.js` (`// @ts-check`) ; `memo: {}` dans `fresh()` avec un commentaire ; `'memo'` dans `OBJECT_FIELDS` ; dans `merge`, bloc `r.memo` sur le modèle de `r.mix`, en plus exigeant `typeof v.t === 'string'` ; `Memo` et `memo: Record<string, Memo>` dans `types/hanko.d.ts`.
- [ ] **Step 4:** `npm run test:unit && npm run lint` — Expected: vert.
- [ ] **Step 5:** tests figés du navigateur : ajouter `memo: {}` partout où `romaji: false` a été ajouté ; `npx playwright test tests/logique tests/parcours/synchro.spec.js --project=logique --project=parcours-chromium` — Expected: vert.
- [ ] **Step 6: Commit** `Carte d’un kana : phrase personnelle sauvegardée et fusionnée`

### Task 2: Phrases suggérées

**Files:**
- Create: `src/data/mnemo.js`
- Test: `tests/unit/mnemo.test.js` (créé)

**Interfaces:**
- Produces: `MNEMO: Record<string, string>` (92 kana de base, HTML de confiance, kana entourés de `<span lang="ja">`) ; `suggestion(c: string): string[]` (paragraphes HTML : la phrase pour un kana de base ; pour un dérivé, la ligne de dérivation puis « Pour <base> : <phrase de la base> »).

- [ ] **Step 1: Tests** (`mnemo.test.js`) :
  - les clés de `MNEMO` sont exactement les kana des unités `h1` et `k1` (92) ;
  - chaque phrase : texte sans balises entre 20 et 160 caractères, se termine par un point (ou « ! », « ? », « » ») ;
  - `suggestion(c)` non vide pour chacun des 224 `ITEMS` ;
  - `suggestion('が')[0]` vaut `C’est <span lang="ja">か</span> avec deux petits traits : « ka » devient « ga ».` et `[1]` commence par `Pour <span lang="ja">か</span> : ` ;
  - `suggestion('ぱ')[0]` contient `avec un petit rond : « ha » devient « pa ».` ;
  - `suggestion('ヴ')[0]` contient `« u » devient « vu ».` ;
  - `suggestion('きゃ')[0]` vaut `<span lang="ja">き</span> (ki) + petit <span lang="ja">ゃ</span> (ya) → « kya ».` ; `suggestion('ファ')[0]` contient `(fu) + petit` et `→ « fa ».`.
- [ ] **Step 2:** `node --test tests/unit/mnemo.test.js` — Expected: FAIL (module absent).
- [ ] **Step 3:** écrire `src/data/mnemo.js` (`// @ts-check`) :
  - les 92 phrases, en suivant la règle A (Global Constraints) ; katakana : appui possible sur le hiragana ou le kanji d'origine ;
  - dérivation : `c.normalize('NFD')` de longueur 2 → base `[0]`, `゙` = deux petits traits, `゚` = petit rond ; deux caractères → combinaison, le petit kana `c[1]` a pour grand `String.fromCodePoint(c.codePointAt(1) + 1)` (lecture `ITEMS[grand].r`) ;
  - gabarits exacts de la spec.
- [ ] **Step 4:** `npm run test:unit && npm run lint` — Expected: vert.
- [ ] **Step 5: Commit** `Carte d’un kana : une phrase pour retenir chaque kana`

### Task 3: La carte : geste, mouvement, fermeture

**Files:**
- Create: `src/ui/kanacard.js`, `src/ui/kanacard-view.js`, `src/data/carte.js`
- Modify: `src/ui/app-state.js` (`card: null`), `src/ui/views.js` (`sheetV` : phrase du haut, classe `out`), `src/ui/events.js` (cas `say`), `src/main.js` (branchement), `styles.css`, `tests/helpers/hook.mjs`
- Test: `tests/parcours/carte.spec.js` (créé)

**Interfaces:**
- Consumes: rien des tâches 1-2 (pages vides ici).
- Produces:
  - `kanacard.js` : `bindCard(app: HTMLElement): void` (écouteurs délégués `pointerdown/move/up/cancel` et `contextmenu` sur les `.cell[data-t]`), `openCard(c: string): void`, `closeCard(): void`, `consumeLongPress(): boolean` (vrai une fois après une ouverture par appui long) ;
  - `kanacard-view.js` : `cardHTML(c: string): string` (barre du haut, `<div class="pages">` avec deux `<section class="pg">`, `<nav class="pager">`) — ses pages sont remplies aux tâches 4 et 5 ;
  - `ui.card: null | { c: string, state: 'ready' | 'open' | 'closing' }` ;
  - DOM : `.kc[role=dialog][aria-modal=true][aria-label="Carte de さ"]` et `.veil`, enfants de `body` ; actions internes en `data-ka` (pas `data-act`) ;
  - `src/data/carte.js` : `TXT` (libellés de la carte, fonctions pour « niveau N sur 6 », « N trait(s) », « Carte de X ») ;
  - hook de test : `openCard`, `closeCard`, `get card()`.

- [ ] **Step 1: Tests parcours** (`carte.spec.js`, état `REAL`, onglet Tableau ; aide `appuiLong(page, c)` = `mouse.down`, attendre 600 ms, `mouse.up` sur la case ; `finir(page)` = `document.getAnimations().forEach(a => a.finish())`) :
  - « appui long : la carte s'ouvre » : `.kc` visible, rôle dialog, nom « Carte de か » ; `.cell[data-t="か"]` a la classe `out` ; deux `.pg` ; bouton pager « Le kana » marqué `on` ; barre du haut contient « niveau » ou « pas encore appris » ;
  - Review Focus 1 : `か` en boîte 3 dans l'état ; après l'appui long, aucune `.cell small.peek` ;
  - « toucher simple : pas de carte » : clic sur la case → `.kc` absent, lecture `.peek` (case bien sue) ;
  - Review Focus 3 : `mouse.down`, déplacement de 30 px à 200 ms, attendre 600 ms, `mouse.up` → `.kc` count 0 ;
  - « glisser la barre du haut » : 40 px vers le bas puis relâcher → carte toujours ouverte, sans décalage ; 150 px → fermée ;
  - « clic droit ouvre » ; « Échap ferme, focus revient sur la case » (`document.activeElement.dataset.t === 'か'`), `.veil` count 0, plus de classe `out` ; « croix ferme » ; « toucher à côté ferme » ;
  - Review Focus 2 : carte ouverte, `hanko.run(H => H.render())` → `.kc` toujours là, nouvelle case toujours `out` ; puis Échap → case visible ;
  - Review Focus 5 : appui long, puis `openCard('き')` pendant que la carte est ouverte, puis Échap et appui long immédiat → jamais plus d'une `.kc` ni d'une `.veil` ;
  - « réduire les animations » (`page.emulateMedia({ reducedMotion: 'reduce' })`) : l'ouverture n'a aucune animation de `transform` (`getAnimations()` ne contient que des `opacity`) ;
  - phrase du Tableau : contient « Appuie longuement sur un kana pour ouvrir sa carte. » et toujours « Le romaji s’efface quand tu le connais bien ».
- [ ] **Step 2:** `npx playwright test tests/parcours/carte.spec.js --project=parcours-chromium` — Expected: FAIL.
- [ ] **Step 3: Implémenter**, en portant la maquette (`body.html` : `spring`, `onCell`, `prepare`, `openCard`, `closeCard`, gestes des cases) :
  - recto = `<div class="recto cell b{box}">` + contenu de la case, taille de la case, `transform: scale(k/s)` ; `.recto` sans bordure ni fond (le fond est celui de la face, copié de la case) ;
  - ressort échantillonné (60 points) pour `linear()` si `CSS.supports('transition-timing-function','linear(0, 1)')` :
    ```js
    const w = 5.5 / z, wd = w * Math.sqrt(1 - z * z);
    x(t) = 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); // t de 0 à 1, dernier point forcé à 1
    ```
  - départ calculé sur la case : `s = r.width / R.width` (R : carte sans transformation), découpe `inset((R.height - r.height/s)/2 0 … round 12*k/s px)`, `k = r.width / cell.offsetWidth` ;
  - case cachée par `ui.card` (classe `out` posée par `sheetV`, et directement sur l'élément à l'ouverture) ; à la fermeture, case recherchée par `.cell[data-t]` ; introuvable → fondu ;
  - focus : croix à 700 ms (0 si réduit), Tab reste dans la carte, retour à la case ;
  - `consumeLongPress()` appelé en tête du cas `say` de `events.js` (rien d'autre ne change dans ce cas) ;
  - Échap : écouteur de la carte (n'existe qu'ouverte) ;
  - CSS : `--shade` en `light-dark(rgba(40,40,36,.38), rgba(0,0,0,.55))`, cases sans menu ni sélection ni surbrillance (`-webkit-touch-callout:none; user-select:none; -webkit-tap-highlight-color:transparent`), `.cell.hold`, `.cell.out{opacity:0}`, `.kc`, faces, pager.
- [ ] **Step 4:** fichier puis `npx playwright test --project=parcours-chromium` — Expected: vert (les autres parcours aussi).
- [ ] **Step 5:** mesure de fluidité (script de la maquette `fps.mjs` adapté au jeu, processeur ralenti ×6) — Expected: aucune image de plus de 25 ms dans les 700 ms qui suivent la sortie.
- [ ] **Step 6: Commit** `Tableau : un appui long sort la carte du kana, qui se retourne`

### Task 4: Page « Le kana »

**Files:**
- Modify: `src/data/notes.js` (`tipsFor`), `src/ui/views.js` (`cardsV` utilise `tipsFor`), `src/ui/kanacard-view.js`, `src/ui/kanacard.js`, `styles.css`
- Test: `tests/parcours/carte.spec.js`, `tests/parcours/lecons.spec.js` (inchangé, doit rester vert)

**Interfaces:**
- Produces: `tipsFor(c: string): { k: 'mix' | 'fr' | 'h' | 'long' | 'pron' | 'shape' | 'kata', html: string }[]` dans `src/data/notes.js`, dans l'ordre et avec le texte exact de `cardsV` aujourd'hui ; `cardsV` affiche `tipsFor(c).map(t => t.html)` (rendu identique).

- [ ] **Step 1: Tests** (`carte.spec.js`) :
  - « Le kana : さ » : en-tête avec `さ`, `sa`, bouton Écouter ; `#kc-tr svg.model` présent avec 3 tracés ; « 3 traits », Revoir, Tracer ;
  - « se dit » : `し` → « se dit « chi » » ; `さ` → pas de « se dit » ;
  - « astuces sans sosie ni prononciation » : `き` n'a pas « Comme さ » dans la page 1 ; `う` a l'astuce de voyelle longue ;
  - « Tracer » : clic → `canvas` présent sous le modèle en filigrane ; un trait dessiné à la souris laisse des pixels ; Effacer → canvas vide ; Modèle → `svg.model.anim` revient ; `S` inchangé (`learned`, `xp`) ;
  - « combinaison » : carte de `きゃ` → composition (`き` et `ゃ` avec « ki », « ya »), pas de bouton Tracer ;
  - « katakana » : onglet Katakana, carte de `カ` → astuce « En hiragana » présente.
- [ ] **Step 2:** lancer — Expected: FAIL.
- [ ] **Step 3: Implémenter** : en-tête (kana, lecture, « se dit « … » » si `fr(r) !== r`, Écouter si `canHear`) ; zone `#kc-tr` (modèle `modelSVG(c)` qui ne s'anime qu'une fois la carte retournée : classe `live` posée sur `.kc` à 480 ms, CSS `animation-play-state` en pause avant) ; place libre (`flex:1`, 150 à 250 px) ; Tracer = canvas libre local à la carte (pas `mountPad` : `render()` vide `ui.PAD`), modèle `ghost` dessous ; astuces = `tipsFor(c)` sans `k === 'fr'`, sans celles qui citent un sosie (`lookalikes(c)`), sans `k === 'mix'` pour une combinaison ; combinaison = composition en grand ; tracés absents → `loadKS()` puis remplissage de `#kc-tr` si la carte est toujours ouverte sur ce kana ; petits écrans (`max-height: 600px`) : kana 64 px.
- [ ] **Step 4:** `npx playwright test --project=parcours-chromium` puis `npm run test:unit` — Expected: vert (fiches de leçon inchangées).
- [ ] **Step 5: Commit** `Carte d’un kana : page « Le kana » (lecture, traits, tracé, astuces)`

### Task 5: Page « Mémo » et confidentialité

**Files:**
- Modify: `src/ui/kanacard-view.js`, `src/ui/kanacard.js`, `styles.css`, `confidentialite.html`
- Test: `tests/parcours/carte.spec.js`, `tests/parcours/contraste.spec.js`

**Interfaces:**
- Consumes: `memoOf`, `setMemo`, `MEMO_MAX` (tâche 1) ; `suggestion` (tâche 2) ; `lookalikes`, `pairHint` (`src/core/duels.js`) ; `save()` (`src/sync/cloud.js`).

- [ ] **Step 1: Tests** :
  - « Mémo : suggestion et champ » : pager « Mémo » → `suggestion('さ')` affichée ; champ vide, Enregistrer caché ; focus → Enregistrer et « 0 / 200 » visibles ;
  - « enregistrer, recharger, retrouver » : saisie « Une scie qui coupe le sable. » → Enregistrer → message « Ta phrase est enregistrée. » ; `S.memo.さ.t` ; rechargement, carte → phrase affichée, Modifier et Effacer ;
  - « effacer » : Effacer → message « Ta phrase est effacée. », `S.memo.さ.t === ''`, champ vide ;
  - Review Focus 4 : phrase `<img src=x onerror=alert(1)>` → texte visible identique, aucun `img` dans la carte ;
  - « sosies » : carte de `さ` → deux blocs « Pour ne pas confondre » (さ/ち, き/さ) ; carte de `か` → aucun ;
  - « dérivé » : carte de `が` → « deux petits traits » puis « Pour か » ;
  - contraste (`contraste.spec.js`, clair et sombre) : carte de `さ` ouverte, page 1 puis page 2 : `releve(page)` vide.
- [ ] **Step 2:** lancer — Expected: FAIL.
- [ ] **Step 3: Implémenter** : « La suggestion » (`suggestion(c)`), « Ta phrase » (champ `maxlength=200`, placeholder exact, Enregistrer et compteur au focus ou à la saisie, Annuler en modification), message `role="status"` dans la carte ; `setMemo` puis `save()` ; une synchronisation ne remplace pas un champ en cours (le champ n'est réécrit que par les actions de la carte) ; sosies : un bloc par groupe de `LOOKALIKE` contenant `c` ; `confidentialite.html` : « tes phrases pour retenir les kana » dans la liste « Ta progression ».
- [ ] **Step 4:** `npx playwright test --project=parcours-chromium` — Expected: vert.
- [ ] **Step 5: Commit** `Carte d’un kana : page « Mémo » (suggestion, ta phrase, sosies)`

### Task 6: Documentation, suite complète, PR

- [ ] **Step 1:** `CLAUDE.md` : `src/ui/kanacard.js` et `kanacard-view.js`, `src/core/memo.js`, `src/data/mnemo.js`, `src/data/carte.js`, champ `memo`, `ui.card`. `npm run fonts` (nouveaux caractères éventuels), `npm run golden` seulement si une référence change (vérifier que seul le changement voulu apparaît), puis `npm run format && npm run lint && npm test` — Expected: tout vert.
- [ ] **Step 2:** captures iPhone 13 clair et sombre (carte ouverte, les deux pages, une combinaison) comparées à la maquette.
- [ ] **Step 3: Commit** `Carte d’un kana : documentation`
- [ ] **Step 4:** relecture finale indépendante, corrections, push de `vague1/carte-kana`, PR vers `main` avec la liste des 92 phrases lisible (tableau kana / phrase) dans la description (fin du corps : « 🤖 Generated with [Claude Code](https://claude.com/claude-code) », ligne vide, URL de session), CI surveillée. Pas de fusion sans « Fusionne ».
