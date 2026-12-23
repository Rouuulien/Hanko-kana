/* ---------- dialogues : grille de scènes, scène en cours, récapitulatif ----------
   Grille (onglet Dialogues, face Scènes) : une carte par scène, petite icône au trait dessinée pour Hanko, titre,
   phrase clé, sceau quand elle est faite. Scène : les répliques en bulles (l'autre à gauche, toi à droite), chacune
   avec son son ; l'œil affiche romaji et français sous les bulles, jamais sur une réplique d'exercice avant la réponse.
   Conception : docs/superpowers/specs/2026-12-07-dialogues-design.md. */
import { bonneD, ouvertes, precedente, romajiLigne, trou } from '../core/dialogues.js';
import { hideRomaji } from '../core/reading.js';
import { toks } from '../core/romaji.js';
import { dialKey } from '../core/sound.js';
import { S } from '../core/state.js';
import { LIGNE, SCENE, SCENES, TD } from '../data/dialogues.js';
import { ITEMS } from '../data/kana.js';
import { ui } from './app-state.js';
import { CHECK, OEIL, OEIL_OFF, SPK } from './icons.js';
import { koiSeal } from './koi.js';

/** Icônes des scènes : trait à l'encre, un accent du rouge de Koï. */
const ICONES = /** @type {Record<string, string>} */ ({
  soleil:
    '<svg class="ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="16" cy="17" r="6" fill="var(--ac)" stroke="none"/><path d="M16 4v3M16 27v3M4 17h3M25 17h3M7.5 8.5l2 2M22.5 23.5l2 2M24.5 8.5l-2 2M9.5 23.5l-2 2"/></svg>',
  salut:
    '<svg class="ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><path d="M24 12h4a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-1v4l-5-4h-6"/><circle cx="11.5" cy="12.5" r="1.6" fill="var(--ac)" stroke="none"/></svg>',
  merci:
    '<svg class="ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M16 27s-11-6.5-11-14a6 6 0 0 1 11-3.3A6 6 0 0 1 27 13c0 7.5-11 14-11 14z"/><path d="M16 23s-6-3.8-6-8" stroke="var(--ac)" stroke-linecap="round"/></svg>',
  konbini:
    '<svg class="ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 14v14h22V14"/><path d="M3 9l3-5h20l3 5v2a3.3 3.3 0 0 1-6.5 0 3.3 3.3 0 0 1-6.5 0 3.3 3.3 0 0 1-6.5 0A3.3 3.3 0 0 1 3 11z"/><path d="M3 9h26" stroke="var(--ac)"/><path d="M13 28v-8h6v8"/></svg>',
  resto:
    '<svg class="ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16h24a12 10 0 0 1-24 0z"/><path d="M11 26h10"/><path d="M14 4l6 10M19 3l4 11" stroke="var(--ac)"/></svg>',
  prix: '<svg class="ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M17 4h10v10L15 26a2 2 0 0 1-2.8 0L6 19.8a2 2 0 0 1 0-2.8z"/><circle cx="22.5" cy="9.5" r="2" fill="var(--ac)" stroke="none"/><path d="M11.5 15.5l2.5 3 2.5-3M14 18.5v4M12 19.5h4M12 21.5h4" stroke-linecap="round"/></svg>',
});

/** Face Scènes : la phrase d'accueil (ou pourquoi les scènes sont fermées) et la grille. */
function scenesV() {
  const ok = ouvertes();
  const cartes = SCENES.map(s => {
    const fait = S.scenes[s.id] && S.scenes[s.id].n > 0 ? TD.faite(S.scenes[s.id].n) : '';
    return `<button class="sc" data-act="scene" data-id="${s.id}" ${ok ? '' : 'disabled'}>${ICONES[s.icone] || ''}<h3 aria-level="2">${s.t}</h3><span class="cle" lang="ja">${s.cle}</span>${fait ? `<span class="fait">${koiSeal(22)}${fait}</span>` : ''}</button>`;
  }).join('');
  return `<p class="lead">${ok ? TD.lead : TD.ferme}</p><div class="scs">${cartes}</div>`;
}

/** Romaji d'une réplique, sauf si tous ses kana sont bien sus (règle de hideRomaji, réglage S.romaji). @param {string} j */
const romajiVu = j => (hideRomaji(toks(j.replace(/[ 、。？]/g, ''))) ? '' : romajiLigne(j));

/**
 * Une bulle : la réplique (ou `texte` à sa place), son bouton d'écoute, et sous elle romaji et français quand l'œil
 * est ouvert et que `trad` le permet. `nom` : qui parle, quand la personne change.
 * @param {string} id @param {{ now?: boolean, texte?: string, trad?: boolean, nom?: boolean }} [o]
 */
function bulle(id, { now = false, texte, trad = true, nom = false } = {}) {
  const l = LIGNE[id],
    r = romajiVu(l.j);
  const qui = l.qui === 'toi' ? TD.toi : SCENE[l.scene].autre;
  // sous la bulle : le romaji sans sa ponctuation finale, puis le français
  const tr = trad && ui.trad ? `<span class="tr">${r ? `${r.replace(/[.?]$/, '')} · ` : ''}${l.f}</span>` : '';
  return `<div class="bl ${l.qui}${now ? ' now' : ''}">${nom ? `<span class="qui">${qui}</span>` : ''}<div class="bb"><span class="tx"><span class="j" lang="ja">${texte ?? l.j}</span>${tr}</span><button class="say" data-act="say" data-t="${dialKey(id)}" aria-label="Réécouter">${SPK}</button></div></div>`;
}

/** Les bulles, avec le nom de qui parle quand la personne change. @param {{ id: string, now?: boolean, texte?: string, trad?: boolean }[]} xs */
const bulles = xs =>
  xs.map((x, i) => bulle(x.id, { ...x, nom: i === 0 || LIGNE[xs[i - 1].id].qui !== LIGNE[x.id].qui })).join('');

/** Zone de réponse : bouton Continuer, tuiles de « Complète » ou trois choix. @param {import('../core/dialogues.js').QD} Q */
function zone(Q) {
  const A = ui.ses.ans;
  if (Q.type === 'dline') return `<button class="btn ac" data-act="dsuite">${TD.suite}</button>`;
  if (Q.type === 'dfill') {
    const sel = /** @type {number[]} */ (ui.ses.tuiles || []),
      o = /** @type {string[]} */ (Q.o);
    const tuiles = o
      .map((k, i) => {
        const r = ITEMS[k] && !hideRomaji([k]) ? ITEMS[k].r : '';
        return `<button class="tile" data-act="tuile" data-i="${i}" ${A || sel.includes(i) ? 'disabled' : ''}><b lang="ja">${k}</b><small>${r || '&nbsp;'}</small></button>`;
      })
      .join('');
    const vide = !sel.length || !!A;
    return `<p class="ask2">${TD.askComplete}</p><div class="slot" lang="ja" aria-live="polite">${sel.map(i => `<span>${o[i]}</span>`).join('')}</div>
    <div class="tiles">${tuiles}</div>
    <div class="dacts"><button class="btn gh" data-act="teff" ${vide ? 'disabled' : ''}>${TD.effacer}</button><button class="btn ac" data-act="tval" ${vide ? 'disabled' : ''}>${TD.valider}</button></div>`;
  }
  const bon = bonneD(Q);
  const choix = /** @type {string[]} */ (Q.o)
    .map((o, i) => {
      const cls = A ? (o === bon ? 'ok' : i === A.i ? 'bad' : '') : '';
      const t = Q.type === 'drep' ? `<span lang="ja">${o}</span>` : o;
      return `<button class="opt dl ${cls}" data-act="opt" data-i="${i}" ${A ? 'disabled' : ''}>${t}${cls === 'ok' ? CHECK : ''}</button>`;
    })
    .join('');
  return `<p class="ask2">${Q.type === 'drep' ? TD.askRep : TD.askSens}</p><div class="opts1">${choix}</div>`;
}

/** Panneau de réponse d'un exercice : juste ou faux, avec la bonne réponse. @param {import('../core/dialogues.js').QD} Q */
function retour(Q) {
  const A = ui.ses.ans;
  if (!A) return '';
  const l = LIGNE[Q.c],
    bon = bonneD(Q);
  const note = A.ok
    ? ''
    : Q.type === 'drep'
      ? TD.bonneRep(`<span lang="ja">${bon}</span>`, l.f)
      : TD.bonne(Q.type === 'dfill' ? `<span lang="ja">${bon}</span>` : `«\u00a0${bon}\u00a0»`);
  return `<div class="fb ${A.ok ? 'ok' : 'bad'}"><div class="fb-in"><div class="fb-m"><div class="msg" id="fbm"><b>${A.msg}</b>${note ? `<span class="note">${note}</span>` : ''}</div></div><button class="btn ${A.ok ? 'ac' : 'gh'}" data-act="next" id="nb" aria-describedby="fbm">Continuer</button></div></div>`;
}

/**
 * Écran d'une réplique de scène (ou d'une question de dialogue des révisions) : titre et œil, bulles déjà dites, la
 * réplique courante (à trou avant la réponse pour « Complète », absente avant la réponse pour « Que réponds-tu ? »),
 * la zone de réponse et le retour. `top` : la barre du haut du quiz.
 * @param {import('../core/dialogues.js').QD} Q @param {string} top
 */
function sceneQV(Q, top) {
  const A = ui.ses.ans,
    l = LIGNE[Q.c];
  const avant = (
    ui.ses.kind === 'scene'
      ? ui.ses.queue.slice(0, ui.ses.i).map((/** @type {{ c: string }} */ x) => x.c)
      : Q.type === 'drep'
        ? [precedente(Q.c)].filter(Boolean)
        : []
  ).map(id => ({ id: /** @type {string} */ (id) }));
  const fait = !!A || Q.type === 'dline';
  const courante =
    Q.type === 'drep' && !A
      ? []
      : [
          {
            id: Q.c,
            now: true,
            trad: fait,
            texte:
              Q.type === 'dfill' && !A
                ? trou(Q.c).replace('＿＿', `<span class="trou" aria-label="${TD.trou}">＿＿</span>`)
                : undefined,
          },
        ];
  const tete = `<div class="shead"><span></span><p class="scap" role="heading" aria-level="1">${SCENE[l.scene].t}</p><button class="oeil" data-act="trad" aria-pressed="${ui.trad}" aria-label="${ui.trad ? TD.masquer : TD.afficher}">${ui.trad ? OEIL : OEIL_OFF}</button></div>`;
  return `${top}
  <div class="qz dq${A ? ' ans' : ''}">${tete}<div class="chat">${bulles([...avant, ...courante])}</div>${zone(Q)}${retour(Q)}</div>`;
}

/** Récapitulatif « Tu sais dire » de la fin d'une scène : répliques clés, leur son, romaji et français. @param {string} id */
function saisV(id) {
  const ls = SCENE[id].sais
    .map(x => {
      const l = LIGNE[x],
        r = romajiVu(l.j);
      return `<div class="dsl"><button class="say" data-act="say" data-t="${dialKey(x)}" aria-label="Écouter">${SPK}</button><span class="tx"><span class="j" lang="ja">${l.j}</span>${r ? `<span class="r">${r}</span>` : ''}<span class="f">${l.f}</span></span></div>`;
    })
    .join('');
  return `<div class="dsais"><h2>${TD.sais}</h2>${ls}</div>`;
}

export { scenesV, sceneQV, saisV };
