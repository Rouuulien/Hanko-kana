// Vérifie que la version pour la voix de chaque phrase de particules (scripts/audio/voix-particules.json, avec kanji)
// se prononce exactement comme la phrase en kana (は, へ, を lus わ, え, お) : mêmes phonèmes pour la synthèse.
//   HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/verifie-voix.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { soundList } from '../../src/core/sound.js';

const ROOT = new URL('../../', import.meta.url).pathname;
const PY = process.env.HANKO_KOKORO_PYTHON;
if (!PY) throw new Error('HANKO_KOKORO_PYTHON : chemin du python du venv Kokoro (voir audio/README.md)');
const VOIX = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/voix-particules.json'), 'utf8'));
const phr = soundList().filter(x => x.kind === 'phrase');
const dir = mkdtempSync(join(tmpdir(), 'hanko-voix-'));
const textes = phr.flatMap(x => [x.spoken, VOIX[x.key] || '']);
writeFileSync(join(dir, 'in.json'), JSON.stringify(textes));
execFileSync(PY, [join(ROOT, 'scripts/audio/phonemes.py'), join(dir, 'in.json'), join(dir, 'out.json')], {
  stdio: 'ignore',
});
const p = JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8'));
let n = 0;
phr.forEach((x, i) => {
  if (p[2 * i] !== p[2 * i + 1]) {
    n++;
    console.log(`écart : ${x.key} [${p[2 * i]}] ≠ ${VOIX[x.key]} [${p[2 * i + 1]}]`);
  }
});
console.log(`${phr.length} phrases, ${n} écart(s)`);
process.exit(n ? 1 : 0);
