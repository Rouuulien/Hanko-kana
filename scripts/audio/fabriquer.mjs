// Fabrique les sons de Hanko (audio/*.mp3 et audio/sources.json) : enregistrements Lingua Libre quand ils existent,
// voix de synthèse Kokoro sinon, puis nettoyage (blancs coupés, même volume). Mode d'emploi : audio/README.md.
//   node scripts/audio/fabriquer.mjs                  tous les sons
//   node scripts/audio/fabriquer.mjs --seulement あ,きゃ   refait seulement ces sons (clés de sources.json)
//   node scripts/audio/fabriquer.mjs --attente 20      au plus 20 min de téléchargement : les mots restants passent à Kokoro
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { soundList } from '../../src/core/sound.js';
import { kanjiPrix } from './kanji-prix.mjs';
import { index, info, download } from './lingualibre.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;
const OUT = join(ROOT, 'audio');
const CACHE = process.env.HANKO_AUDIO_CACHE || join(tmpdir(), 'hanko-audio');
const PY = process.env.HANKO_KOKORO_PYTHON;
const VOICE = 'Fukujinzuke';
const KOKORO = { src: 'kokoro', author: 'Kokoro-82M (hexgrad)', licence: 'Apache 2.0', voice: 'jf_alpha' };
// Phrases de particules : la voix lit une version avec kanji (bonnes coupures de mots et bon accent), vérifiée par
// scripts/audio/verifie-voix.mjs (mêmes phonèmes que la phrase en kana). Le japonais affiché reste en hiragana.
const VOIX = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/voix-particules.json'), 'utf8'));
// Mots des paires de l'écoute (src/data/ecoute.js) : enregistrements de la même voix (Fukujinzuke) pour les deux mots
// d'une paire (une différence de voix trahirait la réponse ; la synthèse marque trop peu っ et les voyelles longues).
// titres-ecoute.json : mot → titre de son enregistrement chez Lingua Libre (kanji quand il fixe le sens et l'accent).
const TITRE_E = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/titres-ecoute.json'), 'utf8'));
// Répliques des dialogues : la voix lit une version avec kanji (clé = id de réplique), vérifiée par verifie-voix.mjs.
const VOIX_D = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/voix-dialogues.json'), 'utf8'));
// Mots enregistrés chez Lingua Libre sous leur écriture en kanji seulement : mot → titre.
const TITRE_M = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/titres-mots.json'), 'utf8'));
// Mots sans enregistrement (ou dont le téléchargement est abandonné) que la synthèse dit mal tels quels : `lu`, ce qu'elle lit (kanji : bonne lecture, bon accent) ;
// `porte`, dit dans une phrase puis coupé (Kokoro avale le début d'un mot seul) ; `voix`, celle qui le dit le mieux.
const VOIX_M = JSON.parse(readFileSync(join(ROOT, 'scripts/audio/voix-mots.json'), 'utf8'));

const arg = process.argv.indexOf('--seulement');
const only = arg > 0 ? new Set(process.argv[arg + 1].split(',')) : null;
const wait = process.argv.indexOf('--attente');
const until = wait > 0 ? Date.now() + Number(process.argv[wait + 1]) * 60000 : Infinity;
mkdirSync(join(CACHE, 'll'), { recursive: true });
mkdirSync(join(CACHE, 'kk'), { recursive: true });
mkdirSync(OUT, { recursive: true });

const all = soundList();
const list = only ? all.filter(x => only.has(x.key)) : all;
if (only && list.length !== only.size) throw new Error('Clé inconnue dans --seulement');

/* 1. Choix de la source. Kana et mots de l'écoute : seulement la voix Fukujinzuke (une voix unique). Mots : Fukujinzuke d'abord. */
// les répliques et les prix des dialogues ne viennent jamais de Lingua Libre : sans autre son à faire, pas d'index à charger
const deScene = x => x.kind === 'dialogue' || x.kind === 'prix';
const idx = list.some(x => !deScene(x)) ? await index(join(CACHE, 'categorie-jpn.json')) : new Map();
const pick = new Map();
for (const x of list) {
  if (deScene(x)) {
    pick.set(x.key, null); // une voix de synthèse par personne : jamais un enregistrement
    continue;
  }
  if (x.kind === 'ecoute' && !TITRE_E[x.text])
    throw new Error(`Mot de l'écoute sans titre d'enregistrement (titres-ecoute.json) : ${x.text}`);
  const titres = x.kind === 'ecoute' ? [TITRE_E[x.text]] : [x.text, ...(x.kind === 'word' ? [TITRE_M[x.text]] : [])];
  const recs = titres.flatMap(t => idx.get(t) || []);
  const rec = recs.find(r => r.speaker === VOICE) || (x.kind === 'word' ? recs[0] : undefined);
  if ((x.kind === 'base' || x.kind === 'ecoute') && !rec)
    throw new Error(`${x.kind === 'base' ? 'Kana simple' : 'Mot de l’écoute'} sans enregistrement ${VOICE} : ${x.key}`);
  pick.set(x.key, rec || null);
}
const recs = [...pick.values()].filter(Boolean);
const meta = recs.length ? await info(recs.map(r => r.title)) : new Map();

const voixDe = x => (x.kind === 'word' && VOIX_M[x.key]?.voix) || x.voice;

/* 2. Fichiers bruts : téléchargés (Lingua Libre) ou synthétisés (Kokoro). */
const raw = new Map();
const synth = [];
for (const x of list) {
  const r = pick.get(x.key);
  const dest = join(CACHE, 'll', x.file.replace('.mp3', '.wav'));
  if (r) {
    try {
      await download(meta.get(r.title).url, dest, x.kind === 'word' ? until : Infinity);
      raw.set(x.key, dest);
      continue;
    } catch (e) {
      if (x.kind !== 'word') throw e;
      console.error('téléchargement abandonné, Kokoro à la place :', x.key);
      pick.set(x.key, null);
    }
  }
  if (x.kind === 'phrase' && !VOIX[x.key])
    throw new Error(`Phrase sans version pour la voix (voix-particules.json) : ${x.key}`);
  if (x.kind === 'dialogue' && !VOIX_D[x.key.slice(1)])
    throw new Error(`Réplique sans version pour la voix (voix-dialogues.json) : ${x.key}`);
  const M = x.kind === 'word' ? VOIX_M[x.key] : undefined;
  const voice = voixDe(x);
  const spoken =
    x.kind === 'phrase'
      ? VOIX[x.key]
      : x.kind === 'dialogue'
        ? VOIX_D[x.key.slice(1)]
        : x.kind === 'prix'
          ? kanjiPrix(Number(x.key.split('=')[1]))
          : M?.lu || x.spoken;
  // réplique, mot de voix-mots.json : la voix, le texte lu et la façon de le dire entrent dans le nom du fichier en
  // cache (corrigé, il est refait)
  const empreinte =
    M || x.voice
      ? `-${createHash('sha1')
          .update(`${voice}|${spoken}${M?.porte ? '|porte' : ''}`)
          .digest('hex')
          .slice(0, 8)}`
      : '';
  const kk = join(CACHE, 'kk', x.file.replace('.mp3', `${empreinte}.wav`));
  if (!existsSync(kk)) synth.push({ key: x.key, spoken, out: kk, voice, porte: !!M?.porte });
  raw.set(x.key, kk);
}
if (synth.length) {
  if (!PY) throw new Error('HANKO_KOKORO_PYTHON : chemin du python du venv Kokoro (voir audio/README.md)');
  const f = join(CACHE, 'kokoro-liste.json');
  writeFileSync(f, JSON.stringify(synth));
  execFileSync(PY, [join(ROOT, 'scripts/audio/synthese.py'), f], { stdio: 'inherit' });
}

/* 3. Nettoyage : blancs sous −45 dB coupés aux deux bouts (30 ms gardés), crête à −1 dBFS, mono 24 kHz, MP3 48 kb/s. */
const DEBUT = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03';
const TRIM = `${DEBUT},areverse,${DEBUT},areverse`;
// mot sorti d'une phrase porteuse : déjà coupé au bon endroit, et un début doux (ホ, ヒ, フ) passerait pour un blanc
const TRIM_FIN = `areverse,${DEBUT},areverse`;
const ff = args => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { stdio: 'pipe' });
function clean(src, dest, trim) {
  const tmp = join(CACHE, 'coupe.wav');
  ff(['-i', src, '-af', trim, '-ac', '1', '-ar', '24000', tmp]);
  const log = execFileSync(
    'ffmpeg',
    ['-hide_banner', '-nostdin', '-i', tmp, '-af', 'volumedetect', '-f', 'null', '-'],
    {
      stdio: 'pipe',
      encoding: 'utf8',
    },
  ).toString();
  const peak = Number(/max_volume: (-?[\d.]+) dB/.exec(log + '')?.[1] ?? 0);
  ff(['-i', tmp, '-af', `volume=${(-1 - peak).toFixed(2)}dB`, '-c:a', 'libmp3lame', '-b:a', '48k', dest]);
}
const ffLog = (src, dest, trim) => {
  try {
    clean(src, dest, trim);
  } catch (e) {
    throw new Error(`ffmpeg : ${src}\n${e.stderr || e.message}`, { cause: e });
  }
};

/* 4. Fichiers et sources. */
const srcFile = join(OUT, 'sources.json');
const sources = only && existsSync(srcFile) ? JSON.parse(readFileSync(srcFile, 'utf8')) : {};
for (const x of list) {
  const r = pick.get(x.key);
  const porte = !r && x.kind === 'word' && VOIX_M[x.key]?.porte;
  ffLog(raw.get(x.key), join(OUT, x.file), porte ? TRIM_FIN : TRIM);
  sources[x.key] = r
    ? {
        file: x.file,
        src: 'lingualibre',
        author: r.speaker,
        licence: meta.get(r.title).licence,
        url: meta.get(r.title).page,
      }
    : { file: x.file, ...KOKORO, ...(voixDe(x) ? { voice: voixDe(x) } : {}) };
  console.log(r ? 'lingualibre' : 'kokoro', x.key);
}
const sorted = Object.fromEntries(Object.entries(sources).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
writeFileSync(srcFile, JSON.stringify(sorted, null, 1) + '\n');
if (!only) {
  const keep = new Set(all.map(x => x.file));
  for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) rmSync(join(OUT, f));
}
const n = Object.values(sorted).filter(s => s.src === 'lingualibre').length;
console.log(`${Object.keys(sorted).length} sons : ${n} Lingua Libre, ${Object.keys(sorted).length - n} Kokoro`);
