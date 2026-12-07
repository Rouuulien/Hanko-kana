// Vérifie les sons des paires de l'écoute (src/data/ecoute.js), paire par paire :
//   durée : le mot long ne dure pas moins que le court (un fichier inversé ou coupé se voit) ;
//   transcription : Whisper transcrit les deux mots différemment (mêmes phonèmes = il ne les distingue pas).
// Whisper préfère les mots fréquents (ビル entendu ビール) : on ne compare pas sa transcription au mot attendu, on
// vérifie qu'il entend une différence. Ses transcriptions sont affichées pour la relecture.
//   HANKO_KOKORO_PYTHON=~/kokoro-venv/bin/python node scripts/audio/verifie-ecoute.mjs [--modele small] [--seulement ねこ]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PAIRES } from '../../src/data/ecoute.js';
import { earKey, soundPath } from '../../src/core/sound.js';

const ROOT = new URL('../../', import.meta.url).pathname;
const PY = process.env.HANKO_KOKORO_PYTHON;
if (!PY) throw new Error('HANKO_KOKORO_PYTHON : chemin du python du venv Kokoro (voir audio/README.md)');
const opt = (/** @type {string} */ n) => {
  const i = process.argv.indexOf(n);
  return i > 0 ? process.argv[i + 1] : null;
};
const modele = opt('--modele') || 'medium';
const seul = opt('--seulement')?.split(',');
const paires = seul ? PAIRES.filter(p => p.k.some(j => seul.includes(j))) : PAIRES;

const chemin = (/** @type {string} */ j) => join(ROOT, /** @type {string} */ (soundPath(earKey(j))));
const duree = (/** @type {string} */ j) =>
  Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', chemin(j)], {
      encoding: 'utf8',
    }),
  );
const py = (/** @type {string} */ script, /** @type {unknown} */ entree, /** @type {string[]} */ args = []) => {
  const dir = mkdtempSync(join(tmpdir(), 'hanko-ecoute-'));
  writeFileSync(join(dir, 'in.json'), JSON.stringify(entree));
  execFileSync(PY, [join(ROOT, 'scripts/audio', script), join(dir, 'in.json'), join(dir, 'out.json'), ...args], {
    stdio: 'ignore',
  });
  return JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8'));
};

const mots = paires.flatMap(p => p.k);
/** @type {string[]} */
const entendu = py('transcrit.py', mots.map(chemin), ['--modele', modele]);
/** @type {string[]} */
const ph = py('phonemes.py', entendu);
const T = Object.fromEntries(mots.map((j, i) => [j, { t: entendu[i], p: ph[i] }]));

let n = 0;
for (const p of paires) {
  const [a, b] = p.k;
  const [da, db] = p.k.map(duree);
  const ecarts = [];
  if (db < da) ecarts.push(`durée ${da.toFixed(2)} s > ${db.toFixed(2)} s`);
  if (T[a].p === T[b].p) ecarts.push('Whisper ne les distingue pas');
  if (ecarts.length) n++;
  console.log(
    `${ecarts.length ? '✗' : '✓'} ${a}/${b} : ${(db / da).toFixed(2)}, entendu « ${T[a].t} » / « ${T[b].t} »` +
      (ecarts.length ? ` — ${ecarts.join(', ')}` : ''),
  );
}
console.log(`${paires.length} paires, ${n} écart(s) (modèle ${modele})`);
process.exit(n ? 1 : 0);
