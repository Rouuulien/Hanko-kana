/* ---------- Duels (onglet Entraîner) : deux kana qui se ressemblent, une lecture, touche le bon ----------
   À l'oreille : un son, deux écritures (kana qui sonnent proche, paires de mots de src/data/ecoute.js).
   Les questions passent par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'duel', ui.ses.face). */
import { classicPairs, confusions, duelQueue, pairKey } from '../core/duels.js';
import { earConfusions, earDuelQueue, earPairs } from '../core/ecoute.js';
import { S } from '../core/state.js';
import { MOT_E, TE } from '../data/ecoute.js';
import { TR } from '../data/entrainer.js';
import { LOOKALIKE } from '../data/lookalike.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { canHear, earOK } from '../ui/voice.js';
import { initQuiz } from './quiz.js';

const ja = c => `<span lang="ja">${c}</span>`;
const erreurs = n => `${n} erreur${n > 1 ? 's' : ''}`;

/** Une face a-t-elle des paires à jouer ? @param {string} face */
const jouable = face =>
  face === 'oreille'
    ? earOK() && (earConfusions().length > 0 || earPairs().length > 0)
    : confusions().length > 0 || classicPairs().length > 0;
/** Ligne des Duels dans Entraîner : la face choisie est-elle jouable, ou l'autre, et le rappel de la face. */
function duelEtat() {
  const face = ui.duelFace === 'oreille' ? 'oreille' : 'oeil';
  return { ok: jouable(face), ouvert: jouable('oeil') || jouable('oreille'), texte: TR.resume[face] };
}
/** Réglages des Duels : deux faces, à l'œil (kana qui se ressemblent) et à l'oreille (sons proches). */
function duelSetupV() {
  const faces = ['oeil', 'oreille']
    .map(f => `<button data-act="dface" data-v="${f}" aria-pressed="${ui.duelFace === f}">${TE[f]}</button>`)
    .join('');
  return `<div class="rset dset"><nav class="seg" aria-label="Duels">${faces}</nav>${ui.duelFace === 'oreille' ? oreilleV() : oeilV()}</div>`;
}

/** Une paire à l'oreille : deux kana, ou deux mots dans l'ordre court / long. @param {string} a @param {string} b */
const paireE = (a, b) => (MOT_E[a] ? MOT_E[a].p.k : [a, b]);

/** Face « À l'oreille » : tes confusions à l'oreille d'abord, puis tes paires ; fermée sans son ou sans paire. */
function oreilleV() {
  const conf = earConfusions(),
    vus = new Set(conf.map(p => pairKey(p.a, p.b))),
    autres = earPairs().filter(([a, b]) => !vus.has(pairKey(a, b)));
  const ferme = !canHear ? TE.sansSon : S.ear === false ? TE.sansReglage : '';
  const ok = !ferme && (conf.length > 0 || autres.length > 0);
  return `<p class="lead">${TE.leadOreille}</p>
  ${
    conf.length
      ? `<div class="dconf"><p class="mut">${TE.confAbord}</p>${conf
          .slice(0, 3)
          .map(p => {
            const [a, b] = paireE(p.a, p.b);
            return `<div class="dpair"><span class="dk${MOT_E[a] ? ' dkw' : ''}" lang="ja">${a}<i>/</i>${b}</span><span class="mut">${erreurs(p.n)}</span></div>`;
          })
          .join('')}</div>`
      : ''
  }
  ${
    autres.length
      ? `<p class="mut">${TE.paires(conf.length > 0)}&nbsp;: ${autres
          .slice(0, 3)
          .map(([a, b]) => ja(paireE(a, b).join(' ')))
          .join(', ')}${autres.length > 3 ? '…' : ''}</p>`
      : ''
  }
  ${ok ? '<p class="rbest">12 duels, environ 1 min</p>' : `<p class="mut">${ferme || TE.sansPaire}</p>`}
  <button class="btn ac" data-act="dstart" ${ok ? '' : 'disabled'}>Lancer les duels</button>`;
}

/** Face « À l'œil » : tes confusions d'abord, puis les paires classiques parmi tes kana. */
function oeilV() {
  const conf = confusions(),
    classic = new Set(classicPairs().map(([a, b]) => pairKey(a, b)));
  // groupes qui donnent au moins une paire classique, réduits aux kana appris
  const groups = LOOKALIKE.map(g => g.k.filter(c => S.learned[c]))
    .filter(k => k.some((a, i) => k.slice(i + 1).some(b => classic.has(pairKey(a, b)))))
    .map(k => k.join(' '));
  const ok = conf.length > 0 || groups.length > 0;
  const ex = LOOKALIKE[0].k;
  return `<p class="lead">Deux kana qui se ressemblent, une lecture : touche le bon.</p>
  ${
    conf.length
      ? `<div class="dconf"><p class="mut">Tes confusions d’abord</p>${conf
          .slice(0, 3)
          .map(
            p =>
              `<div class="dpair"><span class="dk" lang="ja">${p.a}<i>/</i>${p.b}</span><span class="mut">${erreurs(p.n)}</span></div>`,
          )
          .join('')}</div>`
      : ''
  }
  ${groups.length ? `<p class="mut">${conf.length ? 'Puis les paires classiques' : 'Les paires classiques'} parmi tes kana&nbsp;: ${groups.slice(0, 3).map(ja).join(', ')}${groups.length > 3 ? '…' : ''}</p>` : ''}
  ${ok ? '<p class="rbest">12 duels, environ 1 min</p>' : `<p class="mut">Apprends d’abord des kana qui se ressemblent, comme ${ja(ex[0])} et ${ja(ex[1])}, puis reviens.</p>`}
  <button class="btn ac" data-act="dstart" ${ok ? '' : 'disabled'}>Lancer les duels</button>`;
}

/** Lance une session de 12 duels de la face choisie (rien sans paire disponible, ni à l'oreille sans son). */
function startDuel() {
  const face = ui.duelFace === 'oreille' ? 'oreille' : 'oeil';
  if (face === 'oreille' && !earOK()) return;
  const q = face === 'oreille' ? earDuelQueue(12) : duelQueue(12);
  if (!q.length) return;
  ui.ses = { kind: 'duel', face, set: new Set(q.map(x => x.c)) };
  initQuiz(q);
  render();
}

export { duelEtat, duelSetupV, startDuel };
