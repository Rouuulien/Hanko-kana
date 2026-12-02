# Le son : vraies voix pour les kana et les mots

Date : 02/12/2026. Statut : choix faits par Julien le 02/12 (Lingua Libre pour les kana seuls, « Kokoro » pour ce qui manque), document à valider.

## Intention

Vague 1, chantier 2 (« très important » pour Julien). Aujourd'hui, Hanko lit les kana avec la voix japonaise de l'appareil (`speechSynthesis`, `src/ui/voice.js`). Trois défauts :

- la voix change d'un appareil à l'autre, et elle est souvent robotique sur un kana seul (« あ » lu comme une lettre, durée et intonation bizarres) ;
- sans voix japonaise installée (beaucoup d'Android, certains ordinateurs), il n'y a aucun son : le bouton Écouter disparaît et les questions « à l'oreille » ne sont jamais posées ;
- une bonne partie de Hanko se passe sur les kana seuls, et c'est là que la voix de l'appareil est la plus faible.

Julien a écouté les candidats (banc d'écoute, artifact du 01/12) : la voix Lingua Libre fait plus naturel, notamment sur les kana seuls.

## Objectifs

- Chaque kana (224) et chaque mot (210) a un **fichier audio** livré avec l'appli : même voix partout, hors ligne compris.
- **Kana simples** (les 71 hiragana de base, avec ゛ et ゜, et ん) : enregistrements Lingua Libre de la locutrice « Fukujinzuke ». Un katakana simple utilise le fichier de son hiragana (même prononciation).
- **Combinaisons** (きゃ…), **katakana étendus** (ファ, ティ…) et ヴ : voix Kokoro féminine (`jf_alpha`), générée une fois, en attendant un vrai enregistrement. ちゃ existe chez Lingua Libre : on le prend.
- **Mots** : Lingua Libre quand le mot y existe (n'importe quel locuteur), sinon Kokoro `jf_alpha`.
- Les questions « à l'oreille » et le bouton Écouter marchent sur **tous les appareils**, même sans voix japonaise.
- Une rubrique **Sources** dans Réglages cite les auteurs et licences (obligatoire pour CC BY-SA).

## Hors sujet

- Enregistrer un locuteur natif pour remplacer Kokoro : plus tard, en remplaçant seulement des fichiers (voir Conception, point 1).
- Phrases, dialogues, vitesse réglable, prononciation du joueur (micro) : plus tard.
- L'anglais : chantier 3.

## Anti-objectifs

- Un son faux : un fichier qui ne correspond pas au kana ou au mot (mauvais kana, particule lue « ha » dans こんにちは). Julien écoute tous les fichiers avant fusion.
- Un son qui ne part pas sur iPhone, ou qui part en retard : l'appui sur Écouter et la question « à l'oreille » doivent sonner tout de suite.
- Alourdir l'ouverture de l'appli : les sons ne doivent pas retarder le premier affichage.

## Contraintes

- Sauvegarde : aucun changement. Le réglage existant `S.ear` (exercices d'écoute) garde son sens.
- Licences :
  - Lingua Libre : CC BY-SA 4.0. Les fichiers retouchés (blancs coupés, volume) restent sous CC BY-SA 4.0, avec mention de l'auteur, de la licence et des modifications ;
  - Kokoro-82M : Apache 2.0, on le cite par courtoisie ;
  - garder l'attribution KanjiVG.
- Pas de dépendance npm ni de build pour le site : les fichiers audio sont produits une fois sur l'ordinateur (scripts dans le dépôt, outils Python hors dépôt) et committés.
- Publication : le dossier audio s'ajoute à `PUBLISHED` (`scripts/build.mjs`), donc au cache hors ligne du service worker. La version claude.ai (`npm run build:claude`) le publie aussi ; si les fichiers manquent, elle retombe sur la voix de l'appareil.
- Hors ligne : environ 2 à 3 Mo de sons en plus dans le cache. Acceptable.

## Approches envisagées

- **A. Lingua Libre + Kokoro (retenue par Julien)** : naturel sur les 72 sons les plus fréquents, synthèse de bonne qualité sur le reste. Deux voix différentes.
- **B. Lingua Libre + voix de l'appareil pour le reste** : une seule voix « vraie », mais l'inégalité d'aujourd'hui reste sur les combinaisons. Écartée par Julien.
- **C. Un natif enregistre tout** : la plus soignée, mais elle bloque le chantier sur une personne à trouver. Reste possible plus tard, sans rien changer au code.

## Conception

1. **Fichiers** : un dossier `audio/` à la racine. Les noms ne dépendent pas de la façon d'écrire en romaji (じ et ぢ se lisent tous deux « ji ») : le nom est tiré du texte japonais (par exemple les points de code). Un fichier `audio/sources.json` décrit chaque fichier : texte, source (Lingua Libre ou Kokoro), auteur, licence, lien d'origine. Remplacer un son plus tard = remplacer un fichier et sa ligne dans `sources.json`.
2. **Préparation des sons** (scripts dans `scripts/audio/`, lancés à la main) :
   - téléchargement Lingua Libre depuis Wikimedia Commons, en respectant leurs limites de requêtes ;
   - génération Kokoro pour ce qui manque ;
   - nettoyage : couper les blancs au début et à la fin, même volume pour tous, mono, format lu par tous les navigateurs (MP3).
   Un mode d'emploi (`audio/README.md`) explique comment refaire ces fichiers.
3. **Lecture dans l'appli** : `voice.js` garde son interface (`say(texte)`, `earOK()`) et lit le fichier du texte demandé. Si le fichier manque ou ne se charge pas, il retombe sur la voix de l'appareil. Le katakana simple lit le fichier de son hiragana.
4. **Disponibilité** : le bouton Écouter, la fiche des kana (« Touche-le pour l'entendre »), le Pinceau et les questions « à l'oreille » ne dépendent plus de la voix de l'appareil, mais de l'existence d'un son. Le réglage « Exercices d'écoute » n'est plus grisé ; son texte devient « Voix enregistrées, aussi hors ligne » (texte exact relu par Julien).
5. **iPhone** : Safari ne joue un son qu'après un geste de l'utilisateur. La question « à l'oreille » s'affiche juste après un appui (Continuer), le premier son de la session doit donc partir sans délai perceptible. Le constructeur choisit la technique (balise audio ou Web Audio) et le prouve sur iPhone.
6. **Sources** : une rubrique « Sources » dans Réglages, sobre : voix des kana (Fukujinzuke, Lingua Libre, CC BY-SA 4.0, fichiers retouchés), voix des autres mots (locuteurs Lingua Libre listés), voix de synthèse (Kokoro, Apache 2.0), tracés (KanjiVG, CC BY-SA 3.0). Maquette avant code (règle de Julien).

## Tests

- Unitaires :
  - chaque kana de `ITEMS` et chaque mot de `WORDS` a un fichier dans `audio/` et une ligne dans `sources.json` ;
  - chaque ligne de `sources.json` a un auteur et une licence, et son fichier existe ;
  - le katakana simple pointe vers le fichier de son hiragana ;
  - `audio/` est dans `PUBLISHED`.
- Navigateur :
  - Écouter lance le fichier du kana (lecture observée, sans haut-parleur) ;
  - fichier introuvable : la voix de l'appareil prend le relais, sans erreur ;
  - appareil sans voix japonaise : le bouton Écouter est là et des questions « à l'oreille » sont posées ;
  - rubrique Sources affichée dans Réglages.
- Relecture humaine : un banc d'écoute (artifact) avec tous les fichiers, que Julien écoute avant fusion, et un essai sur son iPhone.

## Laissé au constructeur

- Le format exact des noms de fichiers et de `sources.json`.
- Le débit MP3 (le plus léger qui reste net à l'écoute).
- Le choix, pour un mot présent chez plusieurs locuteurs Lingua Libre, du meilleur enregistrement (de préférence Fukujinzuke, pour garder une seule voix).
- La technique de lecture sur iPhone (point 5).
- Le préchargement des sons (tout le cache hors ligne au premier lancement, ou au fil de l'eau), tant que le premier affichage n'attend pas.
