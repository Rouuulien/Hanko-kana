# Hanko · contexte pour Claude Code

Jeu web (PWA) pour apprendre les hiragana et katakana, avec Koï, une carpe koï vue du dessus qui nage en fond derrière les onglets (bassin `src/ui/pond.js`, nage simulée dans `src/ui/swim.js`, dessin déformé le long de la colonne de nage dans `src/ui/koi.js`). L'ancienne mascotte de profil qui parlait dans des bulles a été retirée le 26/11/2026 (son dessin d'origine reste dans `koi/`, non publié).
Projet personnel de Julien, en français, tutoiement. En ligne : https://rouuulien.github.io/Hanko-kana/

## Architecture

- `index.html` : coquille de la page (balises, `styles.css`) qui charge `src/main.js`. Sans build ni dépendance npm : modules ES natifs.
- `src/main.js` : point d'entrée (charge la progression, branche la synchro sur l'interface, premier affichage).
- `src/data/` : kana, unités et leçons (`kana.js`), leçons de notions (petit っ, particules, voyelles longues : `notions.js`), astuces (`notes.js`, `tipsFor` : astuces d'un kana pour les fiches de leçon et la carte du Tableau), kana qui se ressemblent et leur aide (`lookalike.js`), phrases pour retenir chaque kana (`mnemo.js` : une par kana de base, les autres dérivées par gabarit), textes de la carte d'un kana (`carte.js`), mots (`words.js`), textes de l'objectif du jour (`objectif.js`), sources des sons et tracés (`credits.js`, Réglages → Sources). `src/util.js` : utilitaires.
- `src/core/` : logique pure sans DOM, testée en unitaire : `state.js` (objet `S`, `fresh()`, chargement/sauvegarde locale), `merge.js` (fusion local/en ligne), `srs.js` (révisions espacées), `progress.js` (jours, série, déblocage), `reading.js` (mots lisibles ; `hideRomaji` : romaji caché pour un kana ou un mot bien su, niveau 3 et plus, sauf réglage `S.romaji`), `romaji.js`, `wordquiz.js` (questions sur des mots), `records.js` (records de Pinceau et Rafale), `sound.js` (fichier de son d'un kana ou d'un mot), `duels.js` (confusions entre sosies retenues dans `S.mix`, file des duels), `memo.js` (phrase du joueur pour retenir un kana, `S.memo` : `{ t, at }` par kana, effacée = `t: ''` datée, fusionnée entrée par entrée), `objectif.js` (objectif du jour : `S.goal` minutes par jour, `null` jamais choisi, `0` aucun ; `S.days` secondes actives par jour, 60 jours, fusionnées au maximum ; `S.stamps` jours atteints, figés et réunis ; semaine du lundi au dimanche). `S` n'est jamais réaffecté : utiliser `replaceState()`.
- `src/draw/` : `strokes.js` (chargement des tracés KanjiVG), `recognize.js` (reconnaissance du tracé), `svg.js` (modèle animé, aides).
- `src/sync/cloud.js` : synchronisation (compte Claude ou Supabase), `save()`, fusion à la réception. Ne connaît pas l'interface : `main.js` la lui branche par `bindUI()`.
- `src/ui/` : `app-state.js` (objet `ui` : écran courant, onglet `ui.tab` et mode d'entraînement `ui.train` (rush, brush, duel), session, Rafale, Pinceau, zone de dessin, carte d'un kana ouverte `ui.card` ; jamais sauvegardé : l'appli s'ouvre toujours sur Accueil, et `S.page` est conservé dans les sauvegardes mais n'est plus utilisé), `render.js`, `views.js` (écrans), `account.js`, `events.js` (un écouteur délégué sur `data-act`), `kanacard.js` et `kanacard-view.js` (carte d'un kana : un appui long sur une case du Tableau la sort de la case, elle se retourne et a deux pages, « Le kana » et « Mémo » ; elle vit hors de `#app`, un réaffichage ne la ferme pas ; actions en `data-ka`), `pad.js` (zone de dessin), `voice.js` (prononciation : fichiers `audio/` joués par Web Audio, voix de l'appareil en secours), `sounds.js` (petits sons d'interface), `icons.js`, `transition.js`, `pond.js` (bassin), `swim.js` (nage de Koï, pure, testée en unitaire), `koi.js` (dessin de Koï et sceau Koï, gardé pour le tampon de fin de leçon), `logo.js` (sceau de l'en-tête : le logo en petit), `actif.js` (temps actif de l'objectif du jour : écran d'exercice, page visible, geste dans les 30 dernières secondes).
- `src/modes/` : `quiz.js` (leçons, quiz, tests, révisions, duels ; un sosie parmi les mauvaises réponses), `rush.js` (Rafale), `brush.js` (Pinceau), `duel.js` (écran et lancement des Duels, qui passent par le moteur des quiz).
- Tests : `npm test` (unitaires Node puis Playwright, voir `tests/README.md`), lancés en CI à chaque PR. Ils doivent rester verts à chaque étape ; les références `tests/golden/` ne se régénèrent (`npm run golden`) que pour un changement de comportement voulu.
- `sw.js` : service worker (hors ligne). `manifest.webmanifest`, `icons/` : appli installable.
- `data/kana-strokes.json` : tracés des kana dérivés de KanjiVG (CC BY-SA 3.0, voir `data/README.md`). Garder l'attribution.
- `audio/` : un MP3 par kana et par mot (enregistrements Lingua Libre CC BY, synthèse Kokoro pour le reste), fabriqués par `scripts/audio/fabriquer.mjs` ; source et licence de chaque fichier dans `audio/sources.json` et `audio/README.md`. Garder les crédits (`src/data/credits.js`).
- `supabase/schema.sql` : table `progress` + règles RLS + fonction `delete_user()`.
- `confidentialite.html` : politique de confidentialité (RGPD).
- Déploiement : tout push sur `main` lance `.github/workflows/deploy.yml` (tests complets, puis `scripts/build.mjs` construit `dist/`, puis publication GitHub Pages). Si un test échoue, rien n'est publié. Seuls les fichiers listés dans `PUBLISHED` (`scripts/build.mjs`) sont publiés.

## Règles critiques : ne jamais faire perdre la progression

La progression des joueurs vit dans `localStorage` (clé `hanko-kana-v1`) et, s'ils sont connectés, dans Supabase (`public.progress.data`, même objet JSON).

1. **Ne jamais changer la clé `hanko-kana-v1`** ni l'adresse du site.
2. **Évolutions de l'objet d'état `S` uniquement additives** : nouveau champ = nouvelle valeur par défaut dans `fresh()`. Ne jamais renommer ni supprimer un champ existant (`learned`, `done`, `tests`, `xp`, `streak`, `best`, `at`…). Si un changement de format est indispensable, écrire une migration qui lit l'ancien format.
3. **Ne pas casser `merge()`** (fusion local / en ligne) : tout nouveau champ de progression doit y être fusionné sans perte. Kana connu des deux côtés : un échec que l'autre version ne connaît pas (`lapse`) l'emporte, sinon la meilleure boîte. Ne pas arbitrer sur la seule dernière révision : une leçon refaite sur un appareil neuf écraserait les niveaux. `cloudPush` lit et fusionne avant d'écrire ; seule `resetProgress()` (Réglages → Effacer) remplace la version en ligne, et seulement si rien n'y a été enregistré depuis (en attente sous la clé `hanko-kana-reset` tant qu'elle n'est pas écrite).
4. Les identifiants de leçons et d'unités (`h-ka`, `k1`…) servent de clés dans `S.done` / `S.tests` : ne pas les renommer.
5. Ne jamais vider ou réinitialiser `S` en dehors des actions explicites de l'utilisateur (Réglages → Effacer, suppression de compte).
6. Toute sauvegarde venue de l'extérieur (localStorage, code de secours, version en ligne) passe par `readSave()` (`src/core/state.js`) : elle refuse ce qui n'est pas une sauvegarde et répare un champ objet invalide (`null`, tableau) en `{}` sans toucher au reste. Un nouveau champ objet de `S` s'ajoute à `OBJECT_FIELDS`.

## À chaque mise en production

- Versions du cache et listes hors ligne : **automatiques**. `scripts/build.mjs` remplit dans `sw.js` deux caches : `V`/`SHELL` (code et données) et `A`/`ASSETS` (sons, polices, icônes, qui ne sont donc pas re-téléchargés quand seul le code change), chacun versionné par l'empreinte de son contenu. Ne pas les modifier à la main ; un nouveau fichier ou dossier à publier s'ajoute à `PUBLISHED`.
- Tester en local : `python3 -m http.server 8000` puis http://localhost:8000 (le service worker et Supabase fonctionnent en localhost ; ajouter `http://localhost:8000/**` aux Redirect URLs Supabase si besoin de tester la connexion).
- Vérifier sur mobile (iPhone Safari et appli installée) : clavier, zones tactiles ≥ 44 px, zones sûres (`env(safe-area-inset-*)`).

## Supabase

- Projet `Hanko-Kana`, ref `hxnptpndukqivjewwxnj`, région eu-west-1.
- Le code n'utilise que la clé **publishable** (publique). Ne jamais committer la clé secrète.
- Toute modification de schéma : nouveau fichier dans `supabase/migrations/` (horodaté), rétrocompatible, avec RLS sur toute nouvelle table. Lancer les advisors de sécurité après.
- Connexion : e-mail + mot de passe (`signInWithPassword`, `signUp`, `resetPasswordForEmail`, `updateUser`) en méthode principale ; lien/code e-mail (`signInWithOtp` + `verifyOtp`) en alternative. Les modèles d'e-mail ne sont modifiables qu'avec un SMTP personnalisé (pas encore configuré) : le code `{{ .Token }}` n'est donc pas encore envoyé.
- Une session Supabase est propre à chaque navigateur et à l'appli installée (stockage séparé sur iOS).

## Style et contenu

- Interface et textes en français, ton chaleureux et sobre. Personne ne parle à la première personne : Koï ne fait que nager, les textes d'aide s'adressent au joueur (« tu »).
- Koï est un dessin original : ne pas utiliser de personnages ou visuels protégés (pas de pingouin Suica, rien de Mochikana).
- Direction : appli lifestyle japonaise contemporaine, sobre et minimaliste (pas un Duolingo bis). Conception : `docs/superpowers/specs/`.
- Couleurs : charte « Le bassin » (`docs/superpowers/specs/2026-12-06-bassin-identite-design.md`), variables de `:root` dans `styles.css`, clair et sombre en `light-dark()`. Le fond est l'eau de Koï : eau jade `#d9e4df` le jour, eau de nuit `#102220` le soir ; cartes `#fbfcfa` / `#172d2a` qui flottent dessus ; encre `#1d2826` (texte) ; rouge de Koï `#c4412b` (actions et accents seulement ; `#a83a26` pour du texte) ; Sauge `#9bae9a` (progression) ; Or mat `#b69a63` (récompenses). Koï doit se voir : pas de voile sur la colonne de contenu, `--pond-veil` (couleur de l'eau, bords fondus) seulement sous les textes posés sur l'eau (`tests/parcours/bassin.spec.js`). Icône, `theme-color`, manifeste et page de confidentialité suivent `--bg`. Logo « La plaque de nuit » (Koï kohaku sur une plaque d'égout japonaise, `docs/logo/guide.md`, fichiers régénérés par `docs/logo/source/kit.py`) : icônes, favicon et sceau de l'en-tête ; le tampon de fin de leçon reste le sceau Koï rouge. Tout texte tient 4,5:1, même quand Koï passe dessous (`tests/unit/contraste.test.js`).
- Polices hébergées dans `fonts/` (sous-ensembles, voir `fonts/README.md`) : Inter (interface, titres, marque), Noto Sans JP (japonais courant, `--f-jp` pour `[lang='ja']`), Klee One (seulement les kana à apprendre, formes manuscrites, `--f-kana`). Échelle de la planche de Julien, jetons `--t-*` de `styles.css` sur l'unité `--u` (16 px à la taille normale ; sur iPhone, elle suit Réglages → Taille du texte par `-apple-system-body`, plafonnée à 200 % ; marque et onglets fixes ; `tests/unit/typo.test.js`, `tests/parcours/taille.spec.js`) ; seuls les grands kana, grands romaji d'exercice et grands chiffres gardent leur taille. Le poids total des polices ne doit pas augmenter (`tests/unit/polices.test.js`). Un caractère nouveau dans le code : `npm run fonts` (le test `polices` le signale).
- La version claude.ai (artifact) utilise le même code : la sauvegarde passe alors par `window.claude` au lieu de Supabase. Ne pas casser ce mode. Depuis le passage en modules, l'artifact se construit avec `npm run build:claude` : `dist-claude/index.html` (styles et code assemblés en ligne par esbuild) plus `data/kana-strokes.json`, `audio/`, `icons/`, `manifest.webmanifest`. Publier ce dossier (pas le `index.html` du dépôt) sur l'artifact existant, avec les capacités `db` et `user`. esbuild ne sert qu'à cette version ; le site Pages reste sans compilation.

## Méthode de travail

- Une branche par amélioration, puis fusion dans `main` quand c'est testé.
- Messages de commit en français.
- Style : `npm run format` (Prettier) avant de committer ; `npm run lint` (ESLint, Prettier, types) tourne en CI et bloque la PR ou le déploiement.
- Types : `src/core/`, `src/data/` et `src/util.js` sont vérifiés par `tsc` (`// @ts-check`, annotations JSDoc, types dans `types/hanko.d.ts`). Tout nouveau champ de sauvegarde s'ajoute aussi à l'interface `State`. Pas de compilation : tsc ne fait que vérifier.
- Garder les modifications petites et incrémentales.
