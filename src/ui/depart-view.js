/* ---------- point de départ : « Par où commencer ? », puis le bilan de la vérification ----------
   Conception : docs/superpowers/specs/2026-12-23-entrainer-depart-design.md. */
import { nouveau, prochaine } from '../core/depart.js';
import { DEP } from '../data/depart.js';
import { ITEMS, UN } from '../data/kana.js';
import { connues, suite } from '../modes/depart.js';
import { ui } from './app-state.js';
import { logoSeal } from './logo.js';

/** Trois points de départ ; ouvert depuis les Réglages, « Je débute » n'a pas lieu d'être. */
function choixV() {
  const neuf = nouveau();
  return `<section class="band"><div class="wrap narrow dep">${neuf ? `<div class="dep-l">${logoSeal(44)}</div>` : '<button class="back" data-act="settings">← Retour</button>'}
  <h1>${DEP.titre}</h1><p class="mut">${neuf ? DEP.aide : DEP.reglageAide}</p>
  <div class="dep-c">${DEP.choix
    .filter(c => neuf || c.unites.length)
    .map(c => `<button data-act="depart" data-v="${c.v}"><b>${c.t}</b><span>${c.x}</span></button>`)
    .join('')}</div>
  ${neuf ? `<p class="dep-r"><button class="link" data-act="settings">${DEP.retrouver}</button></p>` : ''}</div></section>`;
}

/** Nom court d'une ligne sous son kana : « K », « W, N », sinon la lecture du kana (« a », « kya »). @param {{ t: string, g: string }} l */
const court = l =>
  /^Ligne | et /.test(l.t) ? l.t.replace('Ligne ', '').replace(' et ', ', ') : ITEMS[l.g].r.toUpperCase().slice(0, 3);

/** Bilan de la vérification : les lignes connues, celles à apprendre, et la suite. */
function bilanV() {
  const { lignes, unites } = ui.dep,
    ids = connues(),
    n = ids.length,
    l = prochaine(ids),
    q = suite().flatMap(u => UN[u].lessons).length * 2;
  const grille = u =>
    `<div class="dep-g" role="list">${lignes
      .filter(x => x.u === u)
      .map(
        x =>
          `<div class="${x.ok ? 'ok' : ''}" role="listitem" aria-label="${x.t}, ${x.ok ? DEP.su : DEP.aVoir}"><span lang="ja" aria-hidden="true">${x.g}</span><small aria-hidden="true">${court(x)}</small></div>`,
      )
      .join('')}</div>`;
  const ecriture = s => {
    const us = unites.filter(u => UN[u].s === s);
    if (!us.length) return '';
    return `${unites.some(u => UN[u].s !== s) ? `<p class="sub">${s === 'h' ? DEP.hiragana : DEP.katakana}</p>` : ''}${us.map(grille).join('')}`;
  };
  return `<section class="band"><div class="wrap narrow dep"><h1>${DEP.bilan(n, lignes.length)}</h1><p class="mut">${DEP.bilanAide(n)}</p>
  ${ecriture('h')}${ecriture('k')}
  <div class="dep-a"><button class="btn ac" data-act="depok">${l ? DEP.commencer(l.t) : DEP.terminer}</button>
  ${q ? `<button class="btn gh" data-act="depplus">${DEP.plus(q)}</button>` : ''}
  ${n ? `<button class="link" data-act="depzero">${nouveau() ? DEP.zero : DEP.annuler}</button>` : ''}</div></div></section>`;
}

const departV = () => (ui.dep && ui.dep.lignes ? bilanV() : choixV());

export { departV };
