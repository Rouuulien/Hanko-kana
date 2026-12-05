/* ---------- carte d'un kana : HTML de la face arrière (barre du haut, deux pages, boutons de page) ---------- */
import { S } from '../core/state.js';
import { TXT } from '../data/carte.js';
import { LES } from '../data/kana.js';
import { CLOSE } from './icons.js';

/** Titre de la leçon qui enseigne ce kana (« Ligne S »). @param {string} c */
const lessonOf = c => (Object.values(LES).find(L => !L.notion && L.items.includes(c)) || { t: '' }).t;

/** Page « Le kana » (remplie par la tâche suivante). @param {string} c */
const kanaPage = c => `<div class="kc-hd"><span class="kc-k" lang="ja">${c}</span></div>`;

/** Page « Mémo ». @param {string} c */
const memoPage = c => `<div class="kc-mn" id="kc-mn" data-c="${c}"></div>`;

/** Face arrière de la carte : barre du haut (leçon, niveau, croix), deux pages côte à côte, boutons de page.
 *  @param {string} c */
function cardHTML(c) {
  const L = S.learned[c],
    box = L ? L.box : 0;
  return `<div class="kc-top"><b>${lessonOf(c)} · ${TXT.level(box)}</b><button class="x" data-ka="close" aria-label="${TXT.close}">${CLOSE}</button></div>
  <div class="kc-pages">${[kanaPage(c), memoPage(c)].map((h, i) => `<section class="kc-pg" aria-label="${TXT.pages[i]}">${h}</section>`).join('')}</div>
  <nav class="kc-pager">${TXT.pages.map((t, i) => `<button class="${i ? '' : 'on'}" data-ka="page" data-p="${i}">${t}</button>`).join('')}</nav>`;
}

export { cardHTML };
