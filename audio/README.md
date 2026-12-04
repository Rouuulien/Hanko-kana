# Sons de Hanko

Un fichier MP3 par kana et par mot. Un katakana partage le fichier de son hiragana (même prononciation). Les noms de fichiers sont les points de code de la clé (`3042.mp3` pour あ, `304d-3083.mp3` pour きゃ) ; `sources.json` donne, pour chaque clé, le fichier, la source, l'auteur et la licence.

## Sources et licences

- **Lingua Libre** ([lingualibre.org](https://lingualibre.org), fichiers sur Wikimedia Commons). Kana simples : voix de Fukujinzuke, licence **CC BY 4.0**. Mots : Fukujinzuke quand ces mots font partie de ses enregistrements, sinon un autre locuteur ; la licence de chaque fichier (CC BY 4.0, CC BY-SA 4.0 ou CC0) est dans `sources.json`, avec sa page Commons.
  **Modifications** : fichiers recoupés (blancs du début et de la fin retirés), volume harmonisé (crête à −1 dBFS), convertis en MP3 mono 24 kHz. Chaque fichier modifié garde la licence de son original.
- **Kokoro-82M** ([hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)), licence **Apache 2.0**, voix `jf_alpha` : combinaisons (きゃ…), katakana étendus (ファ…) et mots absents de Lingua Libre. Les particules sont données à la synthèse comme elles se prononcent (こんにちは → こんにちわ).

Pour remplacer un son (par exemple par un vrai enregistrement) : remplacer le fichier et sa ligne dans `sources.json`, puis compléter les crédits (`src/data/credits.js`).

## Refaire les fichiers

Outils : Node 22, ffmpeg (avec libmp3lame), et un environnement Python pour Kokoro, hors du dépôt :

```sh
python3 -m venv ~/kokoro-venv
~/kokoro-venv/bin/pip install kokoro 'misaki[ja]' pyopenjtalk-plus fugashi unidic-lite jaconv mojimoji soundfile
HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/fabriquer.mjs
```

- `--seulement あ,きゃ` refait seulement ces sons.
- `--attente 20` limite les téléchargements à 20 minutes (Commons limite parfois fortement le débit) : les mots pas encore téléchargés sont alors dits par Kokoro.
- Téléchargements et synthèses sont gardés dans un dossier de cache (`HANKO_AUDIO_CACHE`, par défaut `hanko-audio` dans le dossier temporaire) : supprimer un fichier du cache pour le refaire.
- Le script s'arrête si un kana simple n'a pas d'enregistrement de Fukujinzuke.
- Les tests (`tests/unit/son-fichiers.test.js`) vérifient que chaque kana et chaque mot a son fichier et sa source.
