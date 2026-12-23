# Sons de Hanko

Un fichier MP3 par kana, par mot et par phrase de particules. Un katakana partage le fichier de son hiragana (même prononciation). Les noms de fichiers sont les points de code de la clé (`3042.mp3` pour あ, `304d-3083.mp3` pour きゃ) ; `sources.json` donne, pour chaque clé, le fichier, la source, l'auteur et la licence.

## Sources et licences

- **Lingua Libre** ([lingualibre.org](https://lingualibre.org), fichiers sur Wikimedia Commons). Kana simples : voix de Fukujinzuke, licence **CC BY 4.0**. Mots : Fukujinzuke quand ces mots font partie de ses enregistrements, sinon un autre locuteur ; la licence de chaque fichier (CC BY 4.0, CC BY-SA 4.0 ou CC0) est dans `sources.json`, avec sa page Commons.
  **Modifications** : fichiers recoupés (blancs du début et de la fin retirés), volume harmonisé (crête à −1 dBFS), convertis en MP3 mono 24 kHz. Chaque fichier modifié garde la licence de son original.
- **Kokoro-82M** ([hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)), licence **Apache 2.0**, voix `jf_alpha` : combinaisons (きゃ…), katakana étendus (ファ…) et mots absents de Lingua Libre. Kokoro dit mal une syllabe seule : transcrites par Whisper medium le 08/12, les combinaisons perdent leur consonne (きゅ, きょ, にょ, りょ entendus « よ »), et ni les phonèmes imposés, ni un débit plus lent, ni une voyelle tenue, ni une autre voix ne suffisent. L'appli fait donc dire ces 48 kana par la voix japonaise de l'appareil quand il en a une (`parAppareil`, `src/core/sound.js`) ; ces fichiers ne servent qu'en secours, et les Duels à l'oreille n'utilisent que les kana enregistrés. Lingua Libre n'a pas d'enregistrement de combinaison, sauf ちゃ. Les particules sont données à la synthèse comme elles se prononcent (こんにちは → こんにちわ). Les phrases de particules sont toutes dites par Kokoro, à partir d'une version avec kanji (`scripts/audio/voix-particules.json`) : écrites tout en hiragana, leurs mots étaient mal découpés (« はは とか いも… » pour はは と かいもの), d'où un accent et des pauses faux. Le japonais affiché reste en hiragana.

- **Mots** : un mot sans enregistrement sous son écriture en kana peut en avoir un sous ses kanji (`scripts/audio/titres-mots.json` : 地図 pour ちず). Sinon Kokoro le dit. Un mot court dit seul perd souvent son début (ピザ entendu « いざ », がっこう « だっこ ») : `scripts/audio/voix-mots.json` donne ce que la synthèse doit lire (`lu`), demande de le dire dans une phrase puis de le couper d'après les durées du modèle (`porte`), et au besoin une autre voix (`voix`). Un mot encore mal dit va dans `MOTS_DOUTEUX` (`src/data/ecoute.js`) : la voix de l'appareil passe d'abord, et il n'est jamais une question à l'oreille. Après un changement, transcrire les fichiers par Whisper medium (`transcrit.py`, 25 fichiers à la fois : au-delà, la mémoire manque sur 8 Go).

- **Dialogues** (`src/data/dialogues.js`) : chaque réplique a son son, clé `@id` (fichiers `40-….mp3`), dit par Kokoro avec la voix de la personne qui parle : `jf_alpha` pour toi, la voix de la scène pour l'autre (`voice` dans `sources.json`). Comme pour les particules, la synthèse lit une version avec kanji (`scripts/audio/voix-dialogues.json`, clé : l'id de la réplique) ; l'appli affiche les kana. Jamais d'enregistrement Lingua Libre : une voix différente au milieu d'une scène tromperait sur qui parle.

- **Prix** (`src/data/prix.js`) : une phrase entière par prix (« はっぴゃくろくじゅうえんです。 »), clé `@id=prix`, dite par la voix de la scène. La synthèse lit les kanji (`scripts/audio/kanji-prix.mjs` : 860 → 八百六十円です。), comparés aux kana par `verifie-voix.mjs`. Pour ajouter un prix : l'ajouter à `PRIX`, puis `fabriquer.mjs --seulement @d-prix-02=3500`, et faire transcrire le fichier par Whisper medium (il doit donner le prix en chiffres).

- **Écoute** (« Quel mot entends-tu ? », Duels à l'oreille) : les deux mots d'une paire (`src/data/ecoute.js`) sont des enregistrements Lingua Libre de la même personne (Fukujinzuke), sous une clé propre à l'écoute (`~mot`, fichiers `7e-….mp3`). La synthèse Kokoro marquait trop peu le petit っ et les voyelles longues (voir la conception, « Révision du 07/12 »). Le titre de chaque enregistrement est dans `scripts/audio/titres-ecoute.json` (kanji quand il fixe le sens et l'accent : 家 et non いえ, qui peut être l'interjection).

Pour remplacer un son (par exemple par un vrai enregistrement) : remplacer le fichier et sa ligne dans `sources.json`, puis compléter les crédits (`src/data/credits.js`).

## Refaire les fichiers

Outils : Node 22, ffmpeg (avec libmp3lame), et un environnement Python pour Kokoro, hors du dépôt :

```sh
python3 -m venv ~/kokoro-venv
~/kokoro-venv/bin/pip install kokoro 'misaki[ja]' pyopenjtalk-plus fugashi unidic-lite jaconv mojimoji soundfile
# sans compilateur C : torch CPU (--index-url https://download.pytorch.org/whl/cpu), puis kokoro, puis
# pyopenjtalk-plus fugashi unidic-lite jaconv mojimoji soundfile (pas l'extra misaki[ja], qui compile pyopenjtalk)
~/kokoro-venv/bin/pip install faster-whisper   # seulement pour vérifier les sons de l'écoute (verifie-ecoute.mjs)
HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/fabriquer.mjs
```

- `--seulement あ,きゃ` refait seulement ces sons.
- `--attente 20` limite les téléchargements à 20 minutes (Commons limite parfois fortement le débit) : les mots pas encore téléchargés sont alors dits par Kokoro.
- Téléchargements et synthèses sont gardés dans un dossier de cache (`HANKO_AUDIO_CACHE`, par défaut `hanko-audio` dans le dossier temporaire) : supprimer un fichier du cache pour le refaire.
- Le script s'arrête si un kana simple n'a pas d'enregistrement de Fukujinzuke.
- Les tests (`tests/unit/son-fichiers.test.js`) vérifient que chaque kana et chaque mot a son fichier et sa source.
- **Phrases de particules :** une phrase nouvelle ou modifiée a besoin de sa version pour la voix dans `voix-particules.json` (clé : la phrase pleine sans espaces ; le script s'arrête sinon, et `tests/unit/son.test.js` le vérifie). Des kanji seulement quand leur lecture est sûre : 私 se lit わたくし, 日本 にっぽん, 明日 あす, 七時 ななじ, 日曜日 にちようひ, お母さん おははさん… Puis vérifier que chaque version se prononce exactement comme la phrase en kana (mêmes phonèmes, は, へ, を lus わ, え, お) :

  ```sh
  HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/verifie-voix.mjs
  ```

  Le 06/12/2026, les 96 sons de phrases ont aussi été retranscrits par reconnaissance vocale (Whisper small puis medium, en local) : tous disent la phrase attendue.
- **Écoute :** une paire nouvelle a besoin, pour ses deux mots, d'un enregistrement de Fukujinzuke et de son titre dans `titres-ecoute.json` (le script s'arrête sinon). `verifie-voix.mjs` vérifie que chaque titre se lit comme le mot. Puis, sur les fichiers fabriqués :

  ```sh
  HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/verifie-ecoute.mjs
  ```

  Pour chaque paire : le mot long ne dure pas moins que le court, et Whisper medium (`scripts/audio/transcrit.py`, faster-whisper dans le même environnement Python) transcrit les deux mots différemment. Whisper préfère les mots fréquents (ビル entendu ビール) : on ne lui demande pas le mot exact, seulement d'entendre une différence. Une paire qui échoue est retirée.

- **Dialogues :** une réplique nouvelle ou modifiée a besoin de sa version pour la voix dans `voix-dialogues.json` (le script s'arrête sinon ; `tests/unit/son.test.js` vérifie qu'il n'en manque aucune). `verifie-voix.mjs` la compare à la réplique en kana, en tenant compte des lectures fautives connues de misaki en kana (`pareil` : ろっぴゃく lu « roppiyaku »). Le cache de synthèse d'une réplique porte une empreinte de sa voix et de son texte : une réplique corrigée est refaite. Écouter ensuite les sons nouveaux, ou les faire transcrire par Whisper (`transcrit.py`) : la voix masculine `jm_kumo` lit mal certaines répliques courtes (いえいえ entendu « やや », 千円 entendu « 声援 ») ; allonger la réplique ou changer de voix.
