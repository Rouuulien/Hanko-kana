/* ---------- onglet Entraîner : le mode conseillé, puis la liste des modes ----------
   Toucher un mode le lance avec ses derniers réglages, rappelés sous son nom ; l'icône à droite ouvre ses réglages dans
   la même carte (ui.train). Le mode conseillé sert aussi à l'Accueil, une fois le parcours terminé.
   Conception : docs/superpowers/specs/2026-12-23-entrainer-depart-design.md. */
import { MODES, TR } from '../data/entrainer.js';
import { brushSetupV } from '../modes/brush.js';
import { duelSetupV } from '../modes/duel.js';
import { conseille, etat } from '../modes/entrainer.js';
import { rushSetupV } from '../modes/rush.js';
import { ui } from './app-state.js';
import { REGLER } from './icons.js';
import { jaTxt } from '../util.js';

/** Réglages de chaque mode ; Particules n'en a pas. */
const REGLAGES = /** @type {Record<string, () => string>} */ ({
  rush: rushSetupV,
  brush: brushSetupV,
  duel: duelSetupV,
});

/** Carte du mode conseillé ('' si rien n'est jouable). @param {'h1' | 'h2'} titre niveau du titre dans l'écran @param {string} [kick] */
function conseilV(titre, kick = TR.conseil) {
  const c = conseille();
  if (!c) return '';
  return `<article class="hero hero-t"><div class="hero-h"><p class="kick">${kick}</p></div><${titre}>${MODES[c.mode].nom}</${titre}><p>${jaTxt(TR.raison(c))} ${TR.duree[c.mode]}</p><button class="btn ac" data-act="jouer" data-id="${c.mode}"${c.face ? ` data-v="${c.face}"` : ''}>${TR.jouer}</button></article>`;
}

/** Un mode : l'appui qui le lance, l'icône de ses réglages, et ses réglages quand ils sont ouverts. @param {string} id */
function modeV(id) {
  const m = MODES[id],
    e = etat(id),
    regle = REGLAGES[id],
    ouvert = !!regle && e.ouvert && ui.train === id;
  const texte = !e.ouvert ? m.ferme : `${m.quoi} · ${e.ok ? e.texte : e.attente || TR.aRegler}`;
  return `<div class="ent${e.ouvert ? '' : ' off'}"><div class="ent-r"><button class="ent-go" data-act="jouer" data-id="${id}" aria-label="${TR.lancer(m.nom)} : ${texte}" ${e.ouvert ? '' : 'disabled'}><span class="ent-g" lang="ja" aria-hidden="true">${m.g}</span><span class="ent-n"><b>${m.nom}</b><span>${texte}</span></span></button>${
    regle && e.ouvert
      ? `<button class="x ent-s" data-act="page" data-id="${id}" aria-expanded="${ouvert}" aria-label="${TR.regler(m.nom)}">${REGLER}</button>`
      : ''
  }</div>${ouvert ? `<div class="ent-p">${regle()}</div>` : ''}</div>`;
}

/** Onglet Entraîner. */
function trainV() {
  const c = conseilV('h2');
  return `<section class="band"><div class="wrap">${c || `<p class="lead ent-v">${TR.vide}</p>`}${c ? `<h2 class="ent-t">${TR.tous}</h2>` : ''}
  <div class="ents">${Object.keys(MODES).map(modeV).join('')}</div></div></section>`;
}

export { conseilV, trainV };
