/* ---------- écoute : questions à deux choix et fiche « À l'oreille » ----------
   « Quel mot entends-tu ? » (type 'wear', leçons de notion et révisions) et duels à l'oreille (type 'ear' avec un
   adversaire) : un son, deux écritures ; la réponse fait réécouter les deux. Conception :
   docs/superpowers/specs/2026-12-07-ecoute-design.md. */
import { romaji } from '../core/romaji.js';
import { earKey } from '../core/sound.js';
import { CARTE, MOT_E, TE } from '../data/ecoute.js';
import { ITEMS } from '../data/kana.js';
import { NOTIONS } from '../data/notions.js';
import { ui } from './app-state.js';
import { CHECK, SPK } from './icons.js';
import { earOK } from './voice.js';

/** Son d'un kana ou d'un mot de paire (clé d'écoute). @param {string} c */
const son = c => (MOT_E[c] ? earKey(c) : c);
/** Sens d'un mot de paire, lecture d'un kana. @param {string} c */
const sens = c => (MOT_E[c] ? MOT_E[c].f : ITEMS[c] ? ITEMS[c].r : '');

/** Un des deux sons à réécouter après la réponse. @param {string} c */
const reecoute = c =>
  `<button class="btn gh sm ecoute" data-act="say" data-t="${son(c)}">${SPK}<span lang="ja">${c}</span><em>${sens(c)}</em></button>`;

/**
 * Question à l'oreille à deux choix (mot de paire, ou kana en duel) : `top` est la barre du haut du quiz.
 * @param {{ c: string, foe: string, type: string, o: string[] }} Q @param {string} top
 */
function earQV(Q, top) {
  const A = ui.ses.ans,
    mot = !!MOT_E[Q.c];
  const ask = ui.ses.kind === 'duel' ? TE.askDuel : mot ? TE.askMot : 'Quel kana entends-tu ?';
  const choix = Q.o
    .map((o, i) => {
      const cls = A ? (o === Q.c ? 'ok' : i === A.i ? 'bad' : '') : '';
      return `<button class="opt ka${mot ? ' kw' : ''} ${cls}" data-act="opt" data-i="${i}" ${A ? 'disabled' : ''}><kbd aria-hidden="true">${i + 1}</kbd><span lang="ja">${o}</span>${cls === 'ok' ? CHECK : ''}</button>`;
    })
    .join('');
  const fb = A
    ? `<div class="fb ${A.ok ? 'ok' : 'bad'}"><div class="fb-in"><div class="fb-m"><div class="msg" id="fbm"><b>${A.msg}</b>${
        A.ok ? '' : `<span class="note">${TE.entendu(Q.c, sens(Q.c))}</span>`
      }<span class="ediff">${TE.diff}</span><span class="ediffs">${[Q.c, Q.foe].map(reecoute).join('')}</span>${
        A.tip ? `<span class="note">${A.tip}</span>` : ''
      }</div></div><button class="btn ${A.ok ? 'ac' : 'gh'}" data-act="next" id="nb" aria-describedby="fbm">Continuer</button></div></div>`
    : '';
  return `${top}
  <div class="qz${A ? ' ans' : ''}"><p class="qcap" role="heading" aria-level="1"><span class="ask">${ask}</span></p><div class="prompt"><button class="ear" data-act="say" data-t="${son(Q.c)}" aria-label="Réécouter">${SPK}</button></div><div class="opts">${choix}</div>${fb}</div>`;
}

/** Fiches d'une leçon de notion, plus la fiche « À l'oreille » quand l'écoute est possible. @param {string} id */
function notionCards(id) {
  const cards = NOTIONS[id].cards;
  return earOK() && CARTE[id] ? [...cards, { x: CARTE[id].x, ex: CARTE[id].k, ear: true }] : cards;
}

/** Exemple de la fiche « À l'oreille » : le mot, sa lecture, son sens ; touché, il se fait entendre. @param {string} j */
const nexEar = j =>
  `<button class="nex" data-act="say" data-t="${earKey(j)}"><span class="j" lang="ja">${j}</span><span class="r">${romaji(j)}</span><span class="f">${MOT_E[j].f}</span></button>`;

/** Un mot de paire « à retravailler » (écran de résultats). @param {string} c */
const missEar = c =>
  `<button class="mk" data-act="say" data-t="${earKey(c)}"><span lang="ja">${c}</span><small>${MOT_E[c].f}</small></button>`;

export { earQV, notionCards, nexEar, missEar };
