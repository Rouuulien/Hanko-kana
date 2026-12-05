/* ---------- carte d'un kana : HTML de la face arrière (barre du haut, deux pages, boutons de page) ---------- */
import { lookalikes } from '../core/duels.js';
import { MEMO_MAX, memoOf } from '../core/memo.js';
import { S } from '../core/state.js';
import { TXT } from '../data/carte.js';
import { ITEMS, LES } from '../data/kana.js';
import { LOOKALIKE } from '../data/lookalike.js';
import { suggestion } from '../data/mnemo.js';
import { fr, tipsFor } from '../data/notes.js';
import { KS, canDraw } from '../draw/strokes.js';
import { modelSVG } from '../draw/svg.js';
import { CLOSE, ERASE, PENCIL, REPLAY, SPK } from './icons.js';
import { esc } from '../util.js';
import { canHear } from './voice.js';

/** Titre de la leçon qui enseigne ce kana (« Ligne S »). @param {string} c */
const lessonOf = c => (Object.values(LES).find(L => !L.notion && L.items.includes(c)) || { t: '' }).t;

/** Grand du petit kana d'une combinaison (ゃ → や, ァ → ア). @param {string} s */
const bigOf = s => String.fromCodePoint(/** @type {number} */ (s.codePointAt(0)) + 1);

/** Le kana a-t-il un modèle de traits (tracés chargés ou à venir) ? @param {string} c */
const hasStrokes = c => canDraw(c) && (!KS || !!KS[c]);

/** Zone des traits : modèle animé et numéroté, ou zone de dessin libre sur le modèle en filigrane.
 *  Vide tant que les tracés ne sont pas chargés. @param {string} c @param {boolean} draw */
const strokesHTML = (c, draw) =>
  !KS || !KS[c]
    ? ''
    : draw
      ? `<div class="kc-pad">${modelSVG(c, { anim: false, nums: false, cls: 'ghost' })}<canvas aria-label="${TXT.canvas}"></canvas></div>`
      : modelSVG(c);
/** Boutons sous la zone des traits. @param {string} c @param {boolean} draw */
const strokeTools = (c, draw) =>
  !KS || !KS[c]
    ? ''
    : draw
      ? `<button class="btn gh sm" data-ka="erase">${ERASE}${TXT.erase}</button><button class="btn gh sm" data-ka="model">${REPLAY}${TXT.model}</button>`
      : `<span class="n">${TXT.strokes(KS[c].d.length)}</span><button class="btn gh sm" data-ka="replay">${REPLAY}${TXT.replay}</button><button class="btn gh sm" data-ka="trace">${PENCIL}${TXT.trace}</button>`;

/** Page « Le kana » : lecture et son, ordre des traits (ou composition d'une combinaison), astuces.
 *  @param {string} c */
function kanaPage(c) {
  const it = ITEMS[c],
    ch = [...c],
    say = fr(it.r) !== it.r ? `<small>${TXT.says(fr(it.r))}</small>` : '';
  const others = lookalikes(c);
  // la prononciation est en haut ; une astuce qui cite un sosie va dans Mémo ; la composition est en grand
  const tips = tipsFor(c).filter(t => t.k !== 'fr' && t.k !== 'mix' && !others.some(o => t.html.includes(o)));
  const mid =
    ch.length > 1
      ? `<div class="kc-mix"><span><b lang="ja">${ch[0]}</b><small>${ITEMS[ch[0]].r}</small></span><i>+</i><span class="sm"><b lang="ja">${ch[1]}</b><small>${ITEMS[bigOf(ch[1])].r}</small></span></div>`
      : hasStrokes(c)
        ? `<div class="kc-tr" id="kc-tr">${strokesHTML(c, false)}</div><div class="kc-ctl" id="kc-ctl">${strokeTools(c, false)}</div>`
        : '';
  return `<div class="kc-hd"><span class="kc-k" lang="ja">${c}</span><div><b>${it.r}</b>${say}${canHear ? `<button class="btn gh sm" data-ka="say">${SPK}${TXT.listen}</button>` : ''}</div></div>
  ${mid}${tips.length ? `<ul class="kc-tips">${tips.map(t => `<li>${t.html}</li>`).join('')}</ul>` : ''}`;
}

/** Phrases de la page « Mémo » : la suggestion de l'appli, puis la phrase du joueur (texte, ou champ pour l'écrire).
 *  @param {string} c @param {boolean} edit champ ouvert sur une phrase déjà enregistrée */
function memoHTML(c, edit) {
  const o = memoOf(c);
  const mine =
    o && !edit
      ? `<div class="kc-mine"><p>${esc(o)}</p><div class="kc-row"><button class="link" data-ka="medit">${TXT.edit}</button><button class="link" data-ka="mdel">${TXT.del}</button></div></div>`
      : `<textarea id="kc-mt" maxlength="${MEMO_MAX}" aria-label="${TXT.mine}" placeholder="${TXT.placeholder}">${esc(o)}</textarea>
  <div class="kc-row" id="kc-mrow"${o ? '' : ' hidden'}><button class="btn ac sm" data-ka="msave">${TXT.save}</button>${o ? `<button class="link" data-ka="mcancel">${TXT.cancel}</button>` : ''}<span class="n" id="kc-mc">${TXT.count(o.length, MEMO_MAX)}</span></div>`;
  return `<div><small class="kc-cap">${TXT.suggestion}</small>${suggestion(c)
    .map(p => `<p>${p}</p>`)
    .join('')}</div><div><small class="kc-cap">${TXT.mine}</small>${mine}</div>`;
}

/** Page « Mémo » : phrases, message de confirmation, sosies (un bloc par groupe, avec l'aide des Duels).
 *  @param {string} c */
function memoPage(c) {
  const groups = LOOKALIKE.filter(g => g.k.includes(c));
  return `<div class="kc-mn" id="kc-mn">${memoHTML(c, false)}</div><p class="kc-msg" id="kc-msg" role="status"></p>${
    groups.length
      ? `<div class="kc-lks"><small class="kc-cap">${TXT.lookalike}</small>${groups.map(g => `<div class="kc-lk"><span class="dk" lang="ja">${g.k.join('<i>/</i>')}</span><p>${g.hint}</p></div>`).join('')}</div>`
      : ''
  }`;
}

/** Face arrière de la carte : barre du haut (leçon, niveau, croix), deux pages côte à côte, boutons de page.
 *  @param {string} c */
function cardHTML(c) {
  const L = S.learned[c],
    box = L ? L.box : 0;
  return `<div class="kc-top"><b>${lessonOf(c)} · ${TXT.level(box)}</b><button class="x" data-ka="close" aria-label="${TXT.close}">${CLOSE}</button></div>
  <div class="kc-pages">${[kanaPage(c), memoPage(c)].map((h, i) => `<section class="kc-pg" aria-label="${TXT.pages[i]}">${h}</section>`).join('')}</div>
  <nav class="kc-pager">${TXT.pages.map((t, i) => `<button class="${i ? '' : 'on'}" data-ka="page" data-p="${i}">${t}</button>`).join('')}</nav>`;
}

export { cardHTML, memoHTML, strokeTools, strokesHTML };
