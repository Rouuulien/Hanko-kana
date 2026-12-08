/* ---------- voix : fichiers audio enregistrés (audio/*.mp3), voix japonaise de l'appareil en secours ----------
   (et d'abord pour les kana sans enregistrement, que la synthèse dit mal : parAppareil, src/core/sound.js).
   Lecture par Web Audio plutôt que par une balise <audio> : Safari demande des plages d'octets que le service worker
   sert mal depuis son cache, et un contexte débloqué par un appui joue ensuite sans délai. */
import { S } from '../core/state.js';
import { parAppareil, sayText, soundPath } from '../core/sound.js';
import { ui } from './app-state.js';
import { remember } from '../util.js';
import { render } from './render.js';
let tts = false,
  jv = null;
function loadV() {
  try {
    jv = speechSynthesis.getVoices().find(v => /^ja/i.test(v.lang)) || null;
    tts = !!jv;
  } catch (e) {
    tts = false;
  }
}
if ('speechSynthesis' in window) {
  loadV();
  try {
    speechSynthesis.onvoiceschanged = () => {
      const was = tts;
      loadV();
      if (was !== tts && ui.view === 'home') render();
    };
  } catch (e) {}
}
/** Voix de l'appareil (un son d'écoute « ~mot » ou une réplique « @id » est dit en kana, sans préfixe). */
function deviceSay(t) {
  t = sayText(t);
  if (!tts) return;
  try {
    speechSynthesis.cancel();
  } catch (e) {} // rien à couper : parler quand même
  try {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'ja-JP';
    try {
      u.voice = jv;
    } catch (e) {} // voix inconnue : la langue suffit
    u.rate = 0.8;
    speechSynthesis.speak(u);
  } catch (e) {}
}

const AC = window.AudioContext || window.webkitAudioContext;
/** Un son peut être entendu : fichiers enregistrés (Web Audio) ou voix de l'appareil. */
const canHear = !!AC || tts;
let ctx = null,
  playing = null,
  asked = 0;
/** Sons décodés (environ 200 Ko chacun) : les 40 derniers demandés restent prêts.
 *  @type {Map<string, Promise<AudioBuffer>>} */
const buffers = new Map();
function load(url) {
  return remember(
    buffers,
    url,
    () => {
      const p = fetch(url)
        .then(r => {
          if (!r.ok) throw new Error(r.status + ' ' + url);
          return r.arrayBuffer();
        })
        .then(b => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko)));
      p.catch(() => buffers.get(url) === p && buffers.delete(url)); // réessayer à la prochaine demande
      return p;
    },
    40,
  );
}
function stop() {
  try {
    playing && playing.stop();
  } catch (e) {}
  playing = null;
  try {
    tts && speechSynthesis.cancel();
  } catch (e) {}
}
/** Fait entendre un kana ou un mot ; seule la dernière demande est jouée. */
function say(t) {
  if (typeof t !== 'string' || !t) return;
  const url = soundPath(t),
    n = ++asked;
  stop();
  try {
    // iPhone : jouer même interrupteur silencieux, comme une vidéo (Safari 16.4+) ; le son est demandé par le joueur.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch (e) {} // sans session audio : jouer quand même
  // kana sans enregistrement (combinaisons, sons étrangers) : la voix de l'appareil d'abord, son fichier de synthèse en secours
  if (!url || !AC || (tts && parAppareil(t))) return deviceSay(t);
  try {
    ctx ||= new AC();
    // dans le geste : débloque le son sur iPhone, et le relance après un appel ou un passage en arrière-plan (« interrupted »)
    if (ctx.state !== 'running') ctx.resume();
  } catch (e) {
    return deviceSay(t);
  }
  load(url).then(
    buf => {
      if (n !== asked) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.__url = url;
      src.connect(ctx.destination);
      src.start();
      playing = src;
    },
    () => n === asked && deviceSay(t),
  );
}
const earOK = () => canHear && S.ear !== false;

export { tts, canHear, say, earOK };
