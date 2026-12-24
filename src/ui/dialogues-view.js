/* ---------- dialogues : grille de scènes, scène en cours, récapitulatif ----------
   Grille (onglet Dialogues, face Scènes) : une carte par scène, petite icône au trait dessinée pour Hanko, titre,
   phrase clé, sceau quand elle est faite. Scène en trois étapes : Découvre (les répliques en bulles, l'autre à gauche,
   toi à droite, traduites), Retiens (une carte par phrase clé), Réponds (les exercices, chacun avec son contexte).
   L'œil de la barre du haut cache romaji et français, pour se tester.
   Conception : docs/superpowers/specs/2026-12-23-dialogues-trois-temps-design.md. */
import {
  bonneD,
  choisi,
  etapeDe,
  etapes,
  exo,
  ouvertes,
  precedente,
  romajiLigne,
  sensCle,
  trou,
} from '../core/dialogues.js';
import { ecrit, kanaPrix, morceaux, nombreKana } from '../core/nombres.js';
import { hideRomaji } from '../core/reading.js';
import { toks } from '../core/romaji.js';
import { dialKey, sonD } from '../core/sound.js';
import { S } from '../core/state.js';
import { CH } from '../data/chemin.js';
import { LIGNE, SCENE, SCENES, TD } from '../data/dialogues.js';
import { ITEMS } from '../data/kana.js';
import { TX } from '../data/prix.js';
import { ui } from './app-state.js';
import { CHECK, OEIL, OEIL_OFF, SPK } from './icons.js';
import { koiSeal } from './koi.js';
import { jaTxt } from '../util.js';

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

/** @typedef {import('../data/dialogues.js').Scene} Scene */
/**
 * Une scène posée dans le Parcours, après une unité : une carte à part, pour ne jamais passer pour une leçon de l'unité
 * qui manque. Fermée comme dans la grille ; sceau quand elle est faite. @param {Scene} s @param {boolean} cur c'est son tour
 */
function halteV(s, cur) {
  const n = S.scenes[s.id] ? S.scenes[s.id].n : 0;
  return `<div class="halte${cur ? ' cur' : ''}"><button data-act="scene" data-id="${s.id}" ${ouvertes() ? '' : 'disabled'}>${cur ? `<span class="go">${CH.commencer}</span>` : ''}${ICONES[s.icone] || ''}<span class="ht"><small>${CH.dialogue}</small><b>${s.t}</b><span class="cle" lang="ja">${s.cle}</span></span>${n > 0 ? `${koiSeal(26)}<span class="vh">${TD.faite(n)}</span>` : ''}</button></div>`;
}
/** Accueil : la scène dont c'est le tour, à la place de la leçon ; la leçon suivante reste à un appui.
 *  @param {Scene} s @param {import('../../types/hanko').Lesson} nx */
const sceneHeroV = (s, nx) =>
  `<article class="hero"><div class="hero-h"><p class="kick">${CH.dialogue}</p><p class="kick">${CH.rang(SCENES.indexOf(s) + 1, SCENES.length)}</p></div>
  <h1>${s.t}</h1>
  <div class="hero-s">${ICONES[s.icone] || ''}<p><b lang="ja">${s.cle}</b><span>${sensCle(s)}</span></p></div>
  <div class="hero-a"><button class="btn ac" data-act="scene" data-id="${s.id}">${CH.jouer}</button><button class="btn gh" data-act="lesson" data-id="${nx.id}">${CH.leconSuivante}</button></div></article>`;

/** Romaji d'une réplique, sauf si tous ses kana sont bien sus (règle de hideRomaji, réglage S.romaji). @param {string} j */
const romajiVu = j => (hideRomaji(toks(j.replace(/[ 、。？]/g, ''))) ? '' : romajiLigne(j));

/** Japonais affiché : une ligne trop courte se coupe après 、 (Safari ne le fait pas seul), et la ponctuation finale
 *  reste avec le dernier kana. @param {string} j */
const jp = j =>
  j.replace(/(<b [^>]*>[^<]*<\/b>|[^＿ >])([。？])$/, '<span class="nb">$1$2</span>').replace(/、/g, '、<wbr>');
/** Romaji sans sa ponctuation finale. @param {string} r */
const nu = r => r.replace(/[.?]$/, '');
/** Ce qui se lit sous une réplique : tout, seulement son romaji, seulement son français, ou rien.
 *  @typedef {'tout' | 'romaji' | 'francais' | 'rien'} Aide */
/** @typedef {{ j: string, f: string, son: string }} Dit */

/**
 * Une bulle : la réplique (ou `texte` à sa place), son bouton d'écoute, et sous elle romaji et français quand l'œil
 * est ouvert et que `aide` le permet. `nom` : qui parle, quand la personne change. `dit` : ce que la réplique dit cette
 * fois (un autre prix), avec son son.
 * @param {string} id @param {{ now?: boolean, texte?: string, aide?: Aide, nom?: boolean, dit?: Dit }} [o]
 */
function bulle(id, { now = false, texte, aide = 'tout', nom = false, dit } = {}) {
  const l = { ...LIGNE[id], son: dialKey(id), ...dit };
  const qui = l.qui === 'toi' ? TD.toi : SCENE[l.scene].autre;
  const r = aide === 'tout' || aide === 'romaji' ? nu(romajiVu(l.j)) : '',
    f = aide === 'tout' || aide === 'francais' ? l.f : '';
  const tr =
    ui.trad && (r || f)
      ? `<span class="tr">${r ? `<span class="r">${r}</span> ` : ''}${f ? `<span class="f">${f}</span>` : ''}</span>`
      : '';
  return `<div class="bl ${l.qui}${now ? ' now' : ''}">${nom ? `<span class="qui">${qui}</span>` : ''}<div class="bb"><span class="tx"><span class="j" lang="ja">${texte ?? jp(l.j)}</span>${tr}</span><button class="say" data-act="say" data-t="${l.son}" aria-label="Réécouter">${SPK}</button></div></div>`;
}

/** Les bulles, avec le nom de qui parle quand la personne change. @param {{ id: string, now?: boolean, texte?: string, aide?: Aide, dit?: Dit }[]} xs */
const bulles = xs =>
  xs.map((x, i) => bulle(x.id, { ...x, nom: i === 0 || LIGNE[xs[i - 1].id].qui !== LIGNE[x.id].qui })).join('');

/** L'œil de la barre du haut : romaji et français visibles, ou cachés pour se tester. */
const oeil = () =>
  `<button class="x oeil" data-act="trad" aria-pressed="${ui.trad}" aria-label="${ui.trad ? TD.masquer : TD.afficher}" title="${ui.trad ? TD.masquer : TD.afficher}">${ui.trad ? OEIL : OEIL_OFF}</button>`;

/** Les trois étapes d'une scène, à toucher pour passer de l'une à l'autre. */
function etapesV() {
  const n = etapeDe(ui.ses.id, ui.ses.i);
  return `<nav class="etapes" aria-label="${TD.nomEtapes}">${TD.etapes.map((t, i) => `<button data-act="etape" data-n="${i}"${i === n ? ' aria-current="step"' : ''}><span>${i + 1}. ${t}</span></button>`).join('')}</nav>`;
}

/** Étape Retiens : une phrase clé, son sens et le moment où la dire. @param {string} id */
function cleV(id) {
  const l = LIGNE[id],
    r = romajiVu(l.j),
    [, d, fin] = etapes(ui.ses.id),
    k = ui.ses.i - d,
    last = ui.ses.i === fin - 1;
  return `<div class="card phrase"><p class="j" lang="ja">${jp(l.j)}</p>${r ? `<p class="r">${nu(r)}</p>` : ''}<p class="f">${l.f}</p><p class="nx">${jaTxt(SCENE[l.scene].quand[id])}</p><button class="say" data-act="say" data-t="${dialKey(id)}">${SPK} Écouter</button></div>
  <div class="dots">${SCENE[l.scene].sais.map((_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div>
  <div class="cnav un"><button class="btn ac" data-act="dsuite">${last ? TD.questions : TD.suivant}</button></div>`;
}

/** Zone de réponse : tuiles de « Complète », quatre prix, ou trois choix. @param {import('../core/dialogues.js').QD} Q */
function zone(Q) {
  const A = ui.ses.ans;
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
  if (Q.type === 'dprix') {
    const prix = /** @type {string[]} */ (Q.o)
      .map((o, i) => {
        const cls = A ? (o === bon ? 'ok' : i === A.i ? 'bad' : '') : '';
        return `<button class="opt px ${cls}" data-act="opt" data-i="${i}" ${A ? 'disabled' : ''}>${ecrit(Number(o))}\u00a0¥${cls === 'ok' ? CHECK : ''}</button>`;
      })
      .join('');
    return `<p class="ask2">${TX.ask}</p><div class="opts prix">${prix}</div>`;
  }
  const choix = /** @type {string[]} */ (Q.o)
    .map((o, i) => {
      const cls = A ? (o === bon ? 'ok' : i === A.i ? 'bad' : '') : '';
      const r = Q.type === 'drep' && ui.trad ? nu(romajiVu(o)) : '';
      const t =
        Q.type === 'drep'
          ? `<span class="tx"><span lang="ja">${jp(o)}</span>${r ? `<small>${r}</small>` : ''}</span>`
          : o;
      return `<button class="opt dl ${cls}" data-act="opt" data-i="${i}" ${A ? 'disabled' : ''}>${t}${cls === 'ok' ? CHECK : ''}</button>`;
    })
    .join('');
  return `<p class="ask2">${Q.type === 'drep' ? TD.askRep : TD.askSens}</p><div class="opts1">${choix}</div>`;
}

/** Une réplique ou un sens cité dans une phrase : sans sa ponctuation finale (le français garde ! et ?). @param {string} t */
const cite = t => t.replace(/[。？.]$/, '');
/** L'erreur expliquée : ce que voulait dire la réponse choisie, puis la bonne. @param {import('../core/dialogues.js').QD} Q */
function explication(Q) {
  const bon = cite(bonneD(Q)),
    x = choisi(Q, ui.ses.ans.i);
  if (Q.type === 'dfill') return jaTxt(TD.bonne(bon));
  if (Q.type === 'dprix') {
    const n = Number(bon),
      faux = Number(/** @type {string[]} */ (Q.o)[ui.ses.ans.i]);
    const ms = morceaux(n).map(m => ({ j: m.j, n: ecrit(m.v) }));
    return jaTxt(`${TX.decoupe(ms, ecrit(n))}<br>${TX.seDit(ecrit(faux), nombreKana(faux))}`);
  }
  if (Q.type === 'drep')
    return jaTxt(`${x ? TD.veutDire(cite(x.j), cite(x.f)) + '<br>' : ''}${TD.bonneRep(bon, cite(LIGNE[Q.c].f))}`);
  return jaTxt(`${x ? TD.seDit(cite(x.f), cite(x.j)) + '<br>' : ''}${TD.bonSens(bon)}`);
}
/** Panneau de réponse d'un exercice : juste, ou faux avec son explication. @param {import('../core/dialogues.js').QD} Q */
function retour(Q) {
  const A = ui.ses.ans;
  if (!A) return '';
  return `<div class="fb ${A.ok ? 'ok' : 'bad'}"><div class="fb-in"><div class="fb-m"><div class="msg" id="fbm"><b>${A.msg}</b>${A.ok ? '' : `<span class="note">${explication(Q)}</span>`}</div></div><button class="btn ${A.ok ? 'ac' : 'gh'}" data-act="next" id="nb" aria-describedby="fbm">Continuer</button></div></div>`;
}

/** Réplique à trou, prête à afficher. @param {string} j */
const aTrou = j => jp(j).replace('＿＿', `<span class="trou" aria-label="${TD.trou}">＿＿</span>`);
/** Bulles d'une question : la réplique interrogée, ou pour « Que réponds-tu ? » ce que l'autre vient de dire, puis ta
 *  réplique une fois la réponse donnée. Jamais ce qui soufflerait la réponse. @param {import('../core/dialogues.js').QD} Q */
function contexte(Q) {
  const A = ui.ses.ans;
  if (Q.type === 'drep') {
    const p = precedente(Q.c);
    return [...(p ? [{ id: p, now: !A }] : []), ...(A ? [{ id: Q.c, now: true }] : [])];
  }
  if (Q.type === 'dprix') {
    const n = /** @type {number} */ (Q.n),
      dit = { j: kanaPrix(n), f: TX.yens(ecrit(n)), son: sonD(Q) };
    return [
      {
        id: Q.c,
        now: true,
        dit,
        ...(A ? {} : { aide: /** @type {Aide} */ ('rien'), texte: aTrou('＿＿ えん です。') }),
      },
    ];
  }
  if (A) return [{ id: Q.c, now: true }];
  if (Q.type === 'dsens') return [{ id: Q.c, now: true, aide: /** @type {Aide} */ ('romaji') }];
  return [{ id: Q.c, now: true, aide: /** @type {Aide} */ ('francais'), texte: aTrou(trou(Q.c)) }];
}

/**
 * Écran d'une scène (Découvre, Retiens, Réponds) ou d'une question de dialogue des révisions. `top` : la barre du haut
 * du quiz. Le titre de la scène est affiché dans les révisions ; dans la scène, les étapes prennent sa place et il
 * reste annoncé aux lecteurs d'écran.
 * @param {import('../core/dialogues.js').QD} Q @param {string} top
 */
function sceneQV(Q, top) {
  const scene = ui.ses.kind === 'scene',
    e = exo(Q.c),
    titre = SCENE[LIGNE[Q.c].scene].t;
  const tete = scene
    ? `<p class="scap vh" role="heading" aria-level="1">${titre} ${TD.etapes[etapeDe(ui.ses.id, ui.ses.i)]}</p>${etapesV()}`
    : `<p class="scap" role="heading" aria-level="1">${titre}</p>`;
  let corps;
  if (Q.type === 'dline') {
    const xs = ui.ses.queue
      .slice(0, ui.ses.i + 1)
      .map((/** @type {{ c: string }} */ x) => ({ id: x.c, now: x.c === Q.c }));
    corps = `<div class="chat${ui.ses.i ? ' suite' : ''}">${bulles(xs)}</div><div class="cnav un"><button class="btn ac" data-act="dsuite">${TD.suite}</button></div>`;
  } else if (Q.type === 'dkey') corps = cleV(Q.c);
  else
    corps = `${Q.type === 'drep' && e && e.t === 'reponse' ? `<p class="situ">${e.situation}</p>` : ''}<div class="chat">${bulles(contexte(Q))}</div>${zone(Q)}${retour(Q)}`;
  return `${top}
  <div class="qz dq${ui.ses.ans ? ' ans' : ''}">${tete}${corps}</div>`;
}

/** Récapitulatif « Tu sais dire » de la fin d'une scène : répliques clés, leur son, romaji et français. @param {string} id */
function saisV(id) {
  const ls = SCENE[id].sais
    .map(x => {
      const l = LIGNE[x],
        r = romajiVu(l.j);
      return `<div class="dsl"><button class="say" data-act="say" data-t="${dialKey(x)}" aria-label="Écouter">${SPK}</button><span class="tx"><span class="j" lang="ja">${jp(l.j)}</span>${r ? `<span class="r">${r}</span>` : ''}<span class="f">${l.f}</span></span></div>`;
    })
    .join('');
  return `<div class="dsais"><h2>${TD.sais}</h2>${ls}</div>`;
}

export { jp, oeil, scenesV, sceneQV, saisV, halteV, sceneHeroV };
