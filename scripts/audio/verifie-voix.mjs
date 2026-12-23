// Vérifie que la version pour la voix de chaque phrase de particules (scripts/audio/voix-particules.json, avec kanji)
// se prononce exactement comme la phrase en kana (は, へ, を lus わ, え, お) : mêmes phonèmes pour la synthèse. Même
// vérification pour les répliques des dialogues (scripts/audio/voix-dialogues.json).
// Même vérification pour les mots des paires de l'écoute : le titre de leur enregistrement (scripts/audio/titres-ecoute.json)
// se lit comme le mot.
//   HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/verifie-voix.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { soundList } from '../../src/core/sound.js';
import { kanjiPrix } from './kanji-prix.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;
const PY = process.env.HANKO_KOKORO_PYTHON;
if (!PY) throw new Error('HANKO_KOKORO_PYTHON : chemin du python du venv Kokoro (voir audio/README.md)');
const VOIX = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/voix-particules.json'), 'utf8'));
const TITRE_E = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/titres-ecoute.json'), 'utf8'));
const VOIX_D = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/voix-dialogues.json'), 'utf8'));
const TITRE_M = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/titres-mots.json'), 'utf8'));
const VOIX_M = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/voix-mots.json'), 'utf8'));
// phrases de particules, mots donnés en kanji à la synthèse (voix-mots.json) ou cherchés en kanji (titres-mots.json), mots de l'écoute (le titre de leur enregistrement se lit comme le mot : titres-ecoute.json)
// répliques des dialogues (version avec kanji : voix-dialogues.json) et prix (kanji-prix.mjs)
const versionVoix = (/** @type {{ key: string, kind: string, text: string }} */ x) =>
  x.kind === 'phrase'
    ? VOIX[x.key]
    : x.kind === 'dialogue'
      ? VOIX_D[x.key.slice(1)]
      : x.kind === 'word'
        ? VOIX_M[x.key]?.lu || TITRE_M[x.key]
        : x.kind === 'prix'
          ? kanjiPrix(Number(x.key.split('=')[1]))
          : TITRE_E[x.text];
const phr = soundList()
  .filter(
    x =>
      x.kind === 'phrase' ||
      x.kind === 'ecoute' ||
      ['dialogue', 'prix'].includes(x.kind) ||
      VOIX_M[x.key] ||
      TITRE_M[x.key],
  )
  .map(x => ({ key: x.key, spoken: x.spoken, voix: versionVoix(x) || '' }));
const dir = mkdtempSync(join(tmpdir(), 'hanko-voix-'));
const textes = phr.flatMap(x => [x.spoken, x.voix]);
writeFileSync(join(dir, 'in.json'), JSON.stringify(textes));
execFileSync(PY, [join(ROOT, 'scripts/audio/phonemes.py'), join(dir, 'in.json'), join(dir, 'out.json')], {
  stdio: 'ignore',
});
const p = JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8'));
// misaki lit mal quelques suites en kana (さんびゃく « sanbiyaku », じゅうえん « ju-u-en ») et écrit ん de plusieurs façons
// selon la consonne qui suit : ces écarts-là viennent de la version en kana, pas de la version pour la voix
const pareil = (/** @type {string} */ t) =>
  t
    .replace(/([pb]ʲ)ija/g, '$1a')
    .replace(/ʥɨɯ/g, 'ʥɨː')
    .replace(/[nmɲɴ](?=[^aiɯeoɨʲ])/g, 'ɴ');
let n = 0;
phr.forEach((x, i) => {
  if (pareil(p[2 * i]) !== pareil(p[2 * i + 1])) {
    n++;
    console.log(`écart : ${x.key} [${p[2 * i]}] ≠ ${x.voix} [${p[2 * i + 1]}]`);
  }
});
console.log(`${phr.length} phrases et mots, ${n} écart(s)`);
process.exit(n ? 1 : 0);
