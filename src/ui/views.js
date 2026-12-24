/* ---------- écrans : accueil, parcours, tableau, mots, fiches, quiz, résultats, réglages ---------- */
import {
  chemin,
  finLecon,
  place,
  sceneApres,
  sceneDuTour,
  sceneSuivante,
  scenesRestantes,
  suiteScene,
} from '../core/chemin.js';
import { ouvertes } from '../core/dialogues.js';
import { allDone, ld, nextLesson, streak, testOpen, unlocked } from '../core/progress.js';
import { canRead, hideRomaji, wordsWith } from '../core/reading.js';
import { AIDE } from '../data/aide.js';
import { CH } from '../data/chemin.js';
import { DEP } from '../data/depart.js';
import { TR } from '../data/entrainer.js';
import { OBJ } from '../data/objectif.js';
import { TM } from '../data/themes.js';
import { minutes, semaine } from '../core/objectif.js';
import { TXT } from '../data/carte.js';
import { appris, nextDue } from '../core/srs.js';
import { aReviser, surMot } from '../core/vocab.js';
import { S } from '../core/state.js';
import { ITEMS, LES, UNITS, lineCue, unitItems } from '../data/kana.js';
import { tipsFor } from '../data/notes.js';
import { NOTIONS } from '../data/notions.js';
import { PHRASE, PLECONS, TP } from '../data/particules.js';
import { LIGNE, SCENES, TD } from '../data/dialogues.js';
import { ecrit, kanaPrix } from '../core/nombres.js';
import { dialKey, prixDe } from '../core/sound.js';
import { TX } from '../data/prix.js';
import { LECTURE, bonne, frQ, sonQ, texteQ } from '../core/particules.js';
import { WORD, WORDS } from '../data/words.js';
import { choiceReading, readingChoices } from '../core/wordquiz.js';
import { KS, canDraw } from '../draw/strokes.js';
import { modelSVG } from '../draw/svg.js';
import { cur, opts } from '../modes/quiz.js';
import { cloud, cloudText } from '../sync/cloud.js';
import { accountV } from './account.js';
import { ui } from './app-state.js';
import {
  CHECK,
  CLOSE,
  GEAR,
  PENCIL,
  REPLAY,
  SPK,
  TAB_HOME,
  TAB_PATH,
  TAB_SHEET,
  TAB_TRAIN,
  TAB_DIAL,
} from './icons.js';
import { hintBtn, padHTML, padTools } from './pad.js';
import { koiSeal } from './koi.js';
import { halteV, oeil, saisV, sceneHeroV, sceneQV, scenesV } from './dialogues-view.js';
import { conseilV, trainV } from './entrainer-view.js';
import { logoSeal } from './logo.js';
import { missMot, motCarteV, motQV, motsDuJourV, motsFinV, motsV, themeOuvert } from './mots-view.js';
import { muteBtn } from './sounds.js';
import { canHear } from './voice.js';
import { earQV, missEar, nexEar, notionCards } from './ecoute-view.js';
import { MOT_E, TE } from '../data/ecoute.js';
import { esc, jaTxt, pick } from '../util.js';
import { CREDITS } from '../data/credits.js';
import { TN } from '../data/natif.js';
import { appareil } from '../native/appareil.js';
import { natif } from '../native/pont.js';
/** Libellé du bouton d'effacement de la progression (deux clics : armer, puis confirmer). */
const resetLabel = () => (ui.armed ? 'Confirmer : tout effacer' : 'Effacer ma progression');
/** Mot cité dans un texte ; son romaji s'efface quand tous ses kana sont bien sus, sauf `keep` (correction d'une erreur). */
const wordHTML = (w, keep = false) =>
  `<span class="w" lang="ja">${w.j}</span> (${!keep && hideRomaji(w.t) ? '' : w.r + ', '}« ${w.f} »)`;
/** Série de jours en toutes lettres (rien tant qu'elle est à zéro). */
const streakText = () => {
  const n = streak();
  return n ? `${n} jour${n > 1 ? 's' : ''} de suite` : '';
};
/** En-tête : « Hanko » et le sceau sur l'Accueil ; ailleurs, le titre de l'onglet (revue de design, lot 3). */
const top = () => {
  const t = ui.tab !== 'home' && TABS.find(([id]) => id === ui.tab);
  return `<header class="top">${t ? `<h1 class="tabt">${t[1]}</h1>` : `<div class="brand">${logoSeal(28)}<span>Hanko</span></div>`}
<div class="tstats"><span class="streak">${streakText()}</span><button class="ic" data-act="settings" aria-label="Réglages">${GEAR}</button></div></header>`;
};

/** Grands kana du bandeau d'accueil : un élément par kana, `--n` (nombre de caractères) règle la taille pour tenir sur une ligne. */
function bigK(items) {
  return `<div class="big-k" lang="ja" style="--n:${items.join('').length}">${items.map(k => `<span>${k}</span>`).join('')}</div>`;
}
/** Barre d'onglets en bas de l'écran (onglet courant : `ui.tab`, état d'interface non sauvegardé). */
const TABS = [
  ['home', 'Accueil', TAB_HOME],
  ['path', 'Parcours', TAB_PATH],
  ['sheet', 'Tableau', TAB_SHEET],
  ['words', TD.onglet, TAB_DIAL], // onglet Dialogues (id words gardé) : scènes et mots
  ['train', 'Entraîner', TAB_TRAIN],
];
function tabbar() {
  return `<nav class="tabbar" aria-label="Navigation">${TABS.map(([id, t, ic]) => `<button data-act="page" data-id="${id}"${ui.tab === id ? ' aria-current="page"' : ''}>${ic}<span>${t}</span></button>`).join('')}</nav>`;
}
/** Écran des onglets : en-tête, contenu de l'onglet courant, barre d'onglets. */
function homeV() {
  const band = h => `<section class="band"><div class="wrap">${h}</div></section>`;
  const body =
    ui.tab === 'path'
      ? pathV()
      : ui.tab === 'sheet'
        ? band(sheetV())
        : ui.tab === 'words'
          ? band(wordsV())
          : ui.tab === 'train'
            ? trainV()
            : todayV();
  return top() + `<div class="tabv">${body}</div>` + tabbar();
}
/** Accueil, parcours terminé : la prochaine scène à jouer, puis l'entraînement conseillé. @param {number} vus kana vus */
function suiteV(vus) {
  const sc = sceneSuivante();
  if (!sc) return conseilV('h1', TR.fini(vus));
  return `<article class="hero hero-t"><div class="hero-h"><p class="kick">${TR.fini(vus)}</p></div><h1>${TR.suite}</h1><p>${TR.scenes(scenesRestantes(), SCENES.length, sc.t)}</p><button class="btn ac" data-act="scene" data-id="${sc.id}">${TR.scene}</button></article>`;
}
/** Onglet Accueil (maquette « Accueil clair ») : leçon du jour, révisions, progression compacte (Koï nage en fond : src/ui/pond.js). */
function todayV() {
  const nx = nextLesson(),
    dus = aReviser(),
    due = dus.length,
    dm = dus.filter(x => x.mot).length,
    nl = appris().length,
    pl = nx && place(nx),
    sc = nx && sceneDuTour();
  return `<section class="band"><div class="wrap today-g">
  ${
    sc
      ? sceneHeroV(sc, nx)
      : nx
        ? `<article class="hero"><div class="hero-h"><p class="kick">${nx.u.t}</p><p class="kick">${CH.lecon(pl.n, pl.total)}</p></div>
  <h1>${nx.t}</h1>
  ${bigK(nx.notion ? [/** @type {string} */ (nx.g)] : nx.items.slice(0, 5))}
  <button class="btn ac" data-act="lesson" data-id="${nx.id}">Commencer la leçon</button></article>`
        : suiteV(nl)
  }
  <div class="rev"><span class="rev-n">${due}</span><div class="rev-t"><b>${due ? TM.aRevoir(due - dm, dm) : 'Révisions à jour'}</b><span>${due ? (dm && dm < due ? TM.detail(due - dm, dm) : 'Le bon moment pour ta mémoire.') : nextDue()}</span></div>
  ${due ? `<button class="btn gh" data-act="review">Réviser</button>` : nl ? `<button class="btn gh" data-act="practice">Entraînement libre</button>` : ''}</div>
  ${motsDuJourV(due)}
  ${goalV()}
  ${etapesV()}
  </div></section>`;
}
/** Marque d'une étape : sceau Koï (finie), anneau (commencée), rond pointillé (à venir). @param {import('../data/chemin.js').Etape} e */
const marque = e =>
  e.etat === 'ok'
    ? koiSeal(24)
    : e.etat === 'avenir'
      ? ''
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="goal-ring-f" cx="12" cy="12" r="10"/>${e.fait ? `<circle class="goal-ring-p" cx="12" cy="12" r="10" stroke-dasharray="${(2 * Math.PI * 10 * (e.fait / e.total)).toFixed(1)} 999" transform="rotate(-90 12 12)"/>` : ''}</svg>`;
/** Carte « Ta progression » de l'Accueil : quatre étapes, dites en ce qu'on sait faire (src/core/chemin.js). */
const etapesV = () =>
  `<section class="pas"><h2>${CH.titre}</h2><ol role="list">${chemin()
    .map(
      e =>
        `<li class="${e.etat}"${e.etat === 'cur' ? ' aria-current="step"' : ''}><i>${marque(e)}</i><div><b>${CH.etapes[e.id]}</b><span class="pas-n">${CH.compte(e)}</span>${e.etat === 'ok' ? `<span class="vh">${CH.faite}</span>` : ''}</div></li>`,
    )
    .join('')}</ol></section>`;
/** Anneau de progression de l'objectif du jour (part `p` de 0 à 1). @param {number} p */
const anneau = p =>
  `<svg class="goal-ring" viewBox="0 0 52 52" aria-hidden="true"><circle class="goal-ring-f" cx="26" cy="26" r="22"/><circle class="goal-ring-p" cx="26" cy="26" r="22" stroke-dasharray="${(2 * Math.PI * 22 * p).toFixed(1)} 999" transform="rotate(-90 26 26)"/></svg>`;
/** Carte « Objectif du jour » de l'Accueil (src/core/objectif.js) : invitation, en cours ou atteint, et la semaine. */
function goalV() {
  const g = S.goal;
  if (g === 0) return '';
  if (g == null)
    return `<div class="goal"><div class="goal-t"><b>${OBJ.invite}</b><span>${OBJ.conseil}</span></div>
  <div class="goal-c">${OBJ.choix.map(n => `<button data-act="goal" data-n="${n}">${OBJ.min(n)}</button>`).join('')}<button data-act="goalautre">${OBJ.autre}</button></div>
  <button class="link goal-non" data-act="goal" data-n="0">${OBJ.pasDObjectif}</button></div>`;
  const j = ld(),
    m = minutes(S, j),
    ok = S.stamps[j] === true,
    neuf = ok && ui.sceauNeuf;
  ui.sceauNeuf = false; // le sceau n'est pressé qu'une fois
  const tete = ok
    ? `<span class="goal-stamp${neuf ? ' neuf' : ''}">${koiSeal(52)}</span>`
    : anneau(Math.min(1, (S.days[j] || 0) / (g * 60)));
  const jours = semaine(S, j)
    .map(
      d =>
        `<span class="d${d.sceau ? ' ok' : ''}${d.auj ? ' auj' : ''}${d.futur ? ' fut' : ''}" role="listitem" aria-label="${OBJ.jour(d.nom, d.sceau)}"><i>${d.sceau ? koiSeal(26) : ''}</i><span aria-hidden="true">${d.lettre}</span></span>`,
    )
    .join('');
  return `<div class="goal"><div class="goal-top">${tete}<div class="goal-t"><b>${ok ? OBJ.atteint : OBJ.titre}</b><span>${ok ? OBJ.fait(m) : OBJ.enCours(m, g)}</span></div></div>
  <div class="goal-w" role="list" aria-label="${OBJ.semaine}">${jours}</div></div>`;
}
/** Onglet Parcours : les unités et leurs leçons, une scène après chacune des six premières. */
function pathV() {
  const sc = sceneDuTour(),
    nx = sc ? null : nextLesson();
  return `<section class="band par"><div class="wrap">${UNITS.map(u => {
    const h = sceneApres(u);
    return unitV(u, nx) + (h ? halteV(h, h === sc) : '');
  }).join('')}</div></section>`;
}
const XS = [0, 52, 72, 52, 0, -52, -72, -52];
function unitV(u, nx) {
  const d = u.lessons.filter(l => S.done[l.id]).length,
    best = S.tests[u.id],
    to = testOpen(u),
    n = u.lessons.length;
  let k = 0;
  const node = (cls, act, id, dis, glyph, label, isCur) =>
    `<button class="stp ${cls}" style="--x:${XS[k++ % 8]}px" data-act="${act}" data-id="${id}" ${dis ? 'disabled' : ''}>${isCur ? `<span class="go">${CH.commencer}</span>` : ''}<span class="sk" lang="ja">${glyph}</span><span class="sl">${label}</span></button>`;
  return `<div class="unit"><div class="uhead ${best >= 80 ? 'full' : ''}"><div class="ub"><h3 aria-level="2">${u.t}</h3><div class="ubar"><i style="width:${Math.round((d / n) * 100)}%"></i></div></div><span class="mut">${d} / ${n}</span></div><div class="trail">
  ${u.lessons
    .map(l => {
      const st = S.done[l.id] ? 'done' : unlocked(l) ? 'open' : 'lock',
        c = nx && nx.id === l.id;
      return node(st + (c ? ' cur' : ''), 'lesson', l.id, st === 'lock', l.g || l.items[0], l.t, c);
    })
    .join('')}
  ${
    // unité de notions (aucun kana à apprendre) : pas de test d'unité
    unitItems(u).length
      ? node(
          'test ' + (best >= 80 ? 'done' : to ? 'open' : 'lock'),
          'test',
          u.id,
          !to,
          '試',
          best != null ? 'Test · ' + best + ' %' : 'Test d’unité',
          false,
        )
      : ''
  }</div></div>`;
}

function sheetV() {
  const s = S.tab || 'h',
    us = UNITS.filter(u => u.s === s);
  const cell = c => {
    if (!c) return '<span class="cell nil"></span>';
    const L = S.learned[c],
      b = L ? L.box : 0,
      out = ui.card && ui.card.c === c && ui.card.state !== 'ready' ? ' out' : ''; // carte sortie de sa case
    return `<button class="cell b${b}${out}" data-act="say" data-t="${c}" aria-label="${ITEMS[c].r}, ${TXT.level(b)}"><span lang="ja">${c}</span><small${hideRomaji([c]) ? ' class="rh"' : ''}>${ITEMS[c].r}</small>${b ? `<i class="lv" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(k => `<b${k <= b ? ' class="on"' : ''}></b>`).join('')}</i>` : ''}</button>`;
  };
  const base = us[0].lessons.flatMap(l => {
    const it = l.items;
    if (l.id.endsWith('-ya')) return [it[0], null, it[1], null, it[2]];
    if (l.id.endsWith('-wa')) return [it[0], null, null, null, it[1], it[2], null, null, null, null];
    return it;
  });
  return `<div class="sheet"><p class="mut" style="margin:4px 0 0">Plus la case est verte, mieux tu maîtrises le kana.</p><details class="aide" data-aide="sheet"${ui.aide.sheet ? ' open' : ''}><summary>${AIDE.comment}</summary><p>Le romaji s’efface quand tu le connais bien : touche-le pour l’entendre${canHear ? '' : ' (son indisponible ici)'} et revoir sa lecture. ${TXT.hint}</p></details>
  <div class="tabs"><button data-act="tab" data-id="h" aria-pressed="${s === 'h'}">Hiragana</button><button data-act="tab" data-id="k" aria-pressed="${s === 'k'}">Katakana</button></div>
  <div class="g5">${base.map(cell).join('')}</div><p class="sub">Sons voisés</p><div class="g5">${unitItems(us[1]).map(cell).join('')}</div>
  <p class="sub">Combinaisons</p><div class="g3">${unitItems(us[2]).map(cell).join('')}</div>
  ${us[3] && unitItems(us[3]).length ? `<p class="sub">Sons étrangers</p><div class="g5">${unitItems(us[3]).map(cell).join('')}</div>` : ''}
  <div class="leg">Nouveau <i></i> Maîtrisé</div></div>`;
}

/** Onglet Dialogues : deux faces, Scènes (par défaut) et Mots ; la face choisie n'est pas sauvegardée. */
function wordsV() {
  const faces = [
    ['scenes', TD.scenes],
    ['mots', TD.mots],
  ]
    .map(([v, t]) => `<button data-act="wface" data-v="${v}" aria-pressed="${ui.wface === v}">${t}</button>`)
    .join('');
  return `<div class="words">${themeOuvert() ? '' : `<nav class="seg" aria-label="${TD.onglet}">${faces}</nav>`}${ui.wface === 'mots' ? motsV() : scenesV()}</div>`;
}

/** Bouton Quitter de la fiche et du quiz. */
const quitBtn = () => `<button class="x" data-act="quit" aria-label="Quitter">${CLOSE}</button>`;
/** Phrase d'exemple : la particule mise en valeur, la traduction dessous, à écouter. @param {string} id */
function pexV(id) {
  const ph = PHRASE[id],
    [a, c] = ph.j.split('_');
  return `<button class="nex nexp" data-act="say" data-t="${sonQ({ c: id, type: 'part' })}"><span class="j" lang="ja">${a}<b class="pt">${ph.p}</b>${c}</span><span class="f">${ph.f}</span></button>`;
}
/** Fiches d'une leçon de particules : la particule en grand, son rôle, deux phrases en exemple. */
function partCardsV(L) {
  const P = /** @type {(typeof PLECONS)[number]} */ (PLECONS.find(x => x.id === L.id)),
    n = P.cards.length,
    k = P.cards[ui.ses.ci],
    last = ui.ses.ci === n - 1;
  return `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${Math.round(((ui.ses.ci + 1) / n) * 30)}%"></i></div></div>
  <div class="qz"><p class="qcap" role="heading" aria-level="1">${L.t}</p><div class="card notion">
  <div class="pk" lang="ja">${PHRASE[k.ex[0]].p}</div><p class="nx">${k.x}</p><div class="nexs nexs1">${k.ex.map(pexV).join('')}</div></div>
  <div class="dots">${P.cards.map((_, i) => `<i class="${i <= ui.ses.ci ? 'on' : ''}"></i>`).join('')}</div>
  <div class="cnav"><button class="btn gh" data-act="prev" ${ui.ses.ci ? '' : 'disabled'}>Précédent</button><button class="btn ac" data-act="${last ? 'go' : 'cnext'}">${last ? 'Passer au quiz' : 'Suivant'}</button></div>
  ${!last ? `<p class="skip"><button class="link" data-act="go">Tu connais déjà ? Passe au quiz</button></p>` : ''}</div>`;
}
/** Fiches d'une leçon de notion : glyphe, explication, deux mots en exemple. */
function notionV(L) {
  const N = NOTIONS[L.id],
    cards = notionCards(L.id),
    n = cards.length,
    k = cards[ui.ses.ci],
    last = ui.ses.ci === n - 1;
  const ex = j =>
    `<button class="nex" data-act="say" data-t="${j}"><span class="j" lang="ja">${j}</span><span class="r">${WORD[j].r}</span><span class="f">${WORD[j].f}</span></button>`;
  return `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${Math.round(((ui.ses.ci + 1) / n) * 30)}%"></i></div></div>
  <div class="qz"><p class="qcap" role="heading" aria-level="1">${L.t}</p><div class="card notion">
  <div class="pk" lang="ja">${N.g}</div><p class="nx">${k.x}</p><div class="nexs">${k.ex.map(k.ear ? nexEar : ex).join('')}</div></div>
  <div class="dots">${cards.map((_, i) => `<i class="${i <= ui.ses.ci ? 'on' : ''}"></i>`).join('')}</div>
  <div class="cnav"><button class="btn gh" data-act="prev" ${ui.ses.ci ? '' : 'disabled'}>Précédent</button><button class="btn ac" data-act="${last ? 'go' : 'cnext'}">${last ? 'Passer au quiz' : 'Suivant'}</button></div>
  ${!last ? `<p class="skip"><button class="link" data-act="go">Tu connais déjà ? Passe au quiz</button></p>` : ''}</div>`;
}
function cardsV() {
  if (ui.ses.kind === 'mots') return motCarteV();
  if (LES[ui.ses.id].part) return partCardsV(LES[ui.ses.id]);
  if (LES[ui.ses.id].notion) return notionV(LES[ui.ses.id]);
  const L = LES[ui.ses.id],
    n = L.items.length,
    c = L.items[ui.ses.ci],
    it = ITEMS[c],
    last = ui.ses.ci === n - 1;
  const tips = tipsFor(c).map(t => t.html);
  if (!(c in ui.ses.cw)) {
    const ws = wordsWith(c),
      soon = ws.filter(w => canRead(w, ui.ses.set));
    ui.ses.cw[c] = soon.length ? { w: pick(soon), now: true } : ws.length ? { w: pick(ws), now: false } : null;
  }
  const cw = ui.ses.cw[c];
  const say2 = cw
    ? `On retrouve <b lang="ja">${c}</b> dans ${wordHTML(cw.w)}${cw.now ? '<br>Tu pourras le lire dès la fin de cette leçon.' : ''}`
    : `Pas de mot facile avec <b lang="ja">${c}</b> pour l’instant, mais il reviendra vite.`;
  return `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${Math.round(((ui.ses.ci + 1) / n) * 30)}%"></i></div></div>
  <div class="qz"><p class="qcap" role="heading" aria-level="1">${L.t}</p><div class="card">
  <div class="pk" lang="ja">${c}</div><div class="ro">${it.r}</div>
  ${canHear ? `<button class="say" data-act="say" data-t="${c}">${SPK} Écouter</button>` : ''}
</div>
  ${tips.length ? `<ul class="hints">${tips.map(t => `<li class="hint">${t}</li>`).join('')}</ul>` : ''}
  ${
    canDraw(c) && KS && KS[c]
      ? `<div class="trace"><div class="tmodel" id="tm">${modelSVG(c)}</div><div class="tt"><b>Ordre des traits : ${KS[c].d.length}</b><button class="say" data-act="replay">${REPLAY}Revoir</button>${ui.ses.tr ? '' : `<button class="say" data-act="ctrace">${PENCIL}${TXT.trace}</button>`}</div></div>
  ${ui.ses.tr ? `<div class="tpad">${padHTML('cp', null).replace('class="pad"', `class="pad" data-key="c${ui.ses.ci}"`)}${ui.ses.tmsg ? `<p class="tmsg ${ui.ses.tok ? 'ok' : 'bad'}">${ui.ses.tmsg}</p>` : ''}${padTools(ui.ses.tdone ? '' : 'ccheck', ui.ses.tdone ? `<button class="btn gh sm" data-act="cagain">Recommencer</button>` : '')}</div>` : ''}`
      : ''
  }
  <p class="lead card-m">${say2}</p>
  <div class="dots">${L.items.map((_, i) => `<i class="${i <= ui.ses.ci ? 'on' : ''}"></i>`).join('')}</div>
  <div class="cnav"><button class="btn gh" data-act="prev" ${ui.ses.ci ? '' : 'disabled'}>Précédent</button><button class="btn ac" data-act="${last ? 'go' : 'cnext'}">${last ? 'Passer au quiz' : 'Suivant'}</button></div>
  ${!last ? `<p class="skip"><button class="link" data-act="go">Tu connais déjà ? Passe au quiz</button></p>` : ''}</div>`;
}

/** Question de particules : phrase à trou (trois choix) ou lecture de は (ha / wa), traduction visible avant la réponse. */
function partQV(Q) {
  const A = ui.ses.ans,
    lect = Q.type === 'pread',
    bon = bonne(Q),
    base = ui.ses.kind === 'lesson' ? 30 : 0,
    pct = base + Math.round(((ui.ses.i + (A ? 1 : 0)) / ui.ses.queue.length) * (100 - base));
  let phrase;
  if (lect) {
    const L = LECTURE[Q.c];
    phrase = `${L.j.slice(0, L.i)}<u>は</u>${L.j.slice(L.i + 1)}`;
  } else {
    const [a, c] = PHRASE[Q.c].j.split('_');
    phrase = `${a}<span class="trou" role="img" aria-label="trou"></span>${c}`;
  }
  const choix = Q.o
    .map((o, i) => {
      const cls = A ? (o === bon ? 'ok' : i === A.i ? 'bad' : '') : '';
      return `<button class="opt ${lect ? 'ro' : 'ka'} ${cls}" data-act="opt" data-i="${i}" ${A ? 'disabled' : ''}><kbd aria-hidden="true">${i + 1}</kbd>${lect ? o : `<span lang="ja">${o}</span>`}${cls === 'ok' ? CHECK : ''}</button>`;
    })
    .join('');
  const ecoute = canHear
    ? `<button class="btn gh sm ecoute" data-act="say" data-t="${sonQ(Q)}">${SPK}<span lang="ja">${texteQ(Q)}</span></button>`
    : '';
  const fb = A
    ? `<div class="fb ${A.ok ? 'ok' : 'bad'}"><div class="fb-in"><div class="fb-m"><div class="msg" id="fbm"><b>${A.msg}</b>${A.tip ? `<span class="note">${jaTxt(A.tip)}</span>` : ''}${ecoute}</div></div><button class="btn ${A.ok ? 'ac' : 'gh'}" data-act="next" id="nb" aria-describedby="fbm">Continuer</button></div></div>`
    : '';
  return `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${pct}%"></i></div>${ui.ses.combo >= 2 ? `<span class="combo">×${ui.ses.combo}</span>` : ''}${muteBtn()}</div>
  <div class="qz${A ? ' ans' : ''}"><p class="qcap" role="heading" aria-level="1"><span class="ask">${lect ? TP.askLecture : TP.ask}</span></p><div class="prompt pphr"><p class="psent" lang="ja">${phrase}</p><p class="ptr">${frQ(Q)}</p></div><div class="opts${lect ? '' : ' p3'}">${choix}</div>${fb}</div>`;
}
function quizV() {
  if (cur().type === 'part' || cur().type === 'pread') return partQV(cur());
  if (surMot(cur())) {
    const base = ui.ses.kind === 'mots' ? 30 : 0,
      pct = base + Math.round(((ui.ses.i + (ui.ses.ans ? 1 : 0)) / ui.ses.queue.length) * (100 - base));
    return motQV(
      cur(),
      `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${pct}%"></i></div>${ui.ses.combo >= 2 ? `<span class="combo">×${ui.ses.combo}</span>` : ''}${muteBtn()}</div>`,
    );
  }
  if (['dline', 'dkey', 'dfill', 'dsens', 'drep', 'dprix'].includes(cur().type)) {
    const pct = Math.round(((ui.ses.i + (ui.ses.ans ? 1 : 0)) / ui.ses.queue.length) * 100);
    return sceneQV(
      cur(),
      `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${pct}%"></i></div>${ui.ses.combo >= 2 ? `<span class="combo">×${ui.ses.combo}</span>` : ''}${oeil()}${muteBtn()}</div>`,
    );
  }
  if (cur().type === 'wear' || (cur().type === 'ear' && cur().foe)) {
    const base = ui.ses.kind === 'lesson' ? 30 : 0,
      pct = base + Math.round(((ui.ses.i + (ui.ses.ans ? 1 : 0)) / ui.ses.queue.length) * (100 - base));
    return earQV(
      cur(),
      `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${pct}%"></i></div>${ui.ses.combo >= 2 ? `<span class="combo">×${ui.ses.combo}</span>` : ''}${muteBtn()}</div>`,
    );
  }
  const Q = cur(),
    w = Q.type === 'w2r' || Q.type === 'wtype' ? WORD[Q.c] : null, // question sur un mot
    it = w ? { c: w.j, r: /** @type {string} */ (w.r), al: [] } : ITEMS[Q.c],
    A = ui.ses.ans;
  if (Q.type === 'w2r' && !Q.o) Q.o = readingChoices(/** @type {any} */ (w), WORDS);
  else if (!w && Q.type !== 'type' && Q.type !== 'draw' && !Q.o) Q.o = opts(Q.c, Q.type);
  const base = ui.ses.kind === 'lesson' ? 30 : 0,
    pct = base + Math.round(((ui.ses.i + (A ? 1 : 0)) / ui.ses.queue.length) * (100 - base));
  const duel = ui.ses.kind === 'duel';
  const ask =
    (duel && { r2k: 'Duel · lequel se lit ainsi ?', k2r: 'Duel · comment se lit-il ?' }[Q.type]) ||
    {
      k2r: 'Comment se lit ce kana ?',
      r2k: 'Quel kana se lit ainsi ?',
      ear: 'Quel kana entends-tu ?',
      type: 'Écris sa lecture en romaji',
      draw: 'Dessine ce kana',
      w2r: 'Comment se lit ce mot ?',
      wtype: 'Écris sa lecture',
    }[Q.type];
  const pr =
    Q.type === 'draw'
      ? `<div class="bprompt"><span class="pr">${it.r}</span>${lineCue(it.c) ? `<span class="bcount">${lineCue(it.c)}</span>` : ''}</div>`
      : Q.type === 'r2k'
        ? `<div class="pr">${it.r}</div>`
        : Q.type === 'ear'
          ? `<button class="ear" data-act="say" data-t="${it.c}" aria-label="Réécouter">${SPK}</button>`
          : `<div class="pk${w ? ' pkw' : ''}" lang="ja">${it.c}</div>`;
  const body =
    Q.type === 'draw'
      ? `${padHTML('qp', null).replace('class="pad"', `class="pad" data-key="q${ui.ses.i}"`)}${A ? '' : padTools('qcheck', hintBtn('qhint', Q.h, 0))}`
      : Q.type === 'type' || Q.type === 'wtype'
        ? `<form id="tf" class="tf"><input id="ti" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${w ? 'ex. kitte' : 'ex. ka'}" aria-label="Lecture en romaji" ${A ? `disabled value="${esc(A.v)}" class="${A.ok ? 'ok' : 'bad'}"` : ''}>${A ? '' : '<button class="btn ac">Valider</button>'}</form>`
        : `<div class="opts">${Q.o
            .map((c, i) => {
              const cls = A ? (c === (w ? choiceReading(w) : Q.c) ? 'ok' : i === A.i ? 'bad' : '') : '';
              return `<button class="opt ${w || Q.type === 'k2r' ? 'ro' : 'ka'} ${cls}" data-act="opt" data-i="${i}" ${A ? 'disabled' : ''}><kbd aria-hidden="true">${i + 1}</kbd>${w ? c : Q.type === 'k2r' ? ITEMS[c].r : `<span lang="ja">${c}</span>`}${cls === 'ok' ? CHECK : ''}</button>`;
            })
            .join('')}</div>`;
  const note =
    Q.type === 'draw' && A
      ? A.tip || ''
      : A && !A.ok && duel
        ? `<span lang="ja">${Q.c}</span> = ${it.r} · <span lang="ja">${Q.foe}</span> = ${ITEMS[Q.foe].r}${A.tip ? '<br>' + A.tip : ''}`
        : A && !A.ok
          ? `Réponse : <span lang="ja">${it.c}</span> = ${it.r}${it.al.length && Q.type === 'type' ? ' (ou ' + it.al.join(', ') + ')' : ''}${A.tip ? '<br>' + A.tip : ''}`
          : A && Q.type === 'ear'
            ? `<span lang="ja">${it.c}</span> = ${it.r}`
            : '';
  const draw = Q.type === 'draw';
  const reperage = ui.ses.kind === 'depart'; // vérification du point de départ : enchaîne seule, sans correction
  if (reperage)
    return `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${pct}%"></i></div>${muteBtn()}</div>
  <div class="qz"><p class="qcap" role="heading" aria-level="1"><span class="ask">${ask}</span></p><div class="prompt">${pr}</div>${body}<p class="nspa"><button class="link" data-act="opt" data-i="-1" ${A ? 'disabled' : ''}>${DEP.nspa}</button></p></div>`;
  const fb = A
    ? `<div class="fb ${A.ok ? 'ok' : 'bad'}${draw ? ' draw' : ''}"><div class="fb-in"><div class="fb-m"><div class="msg" id="fbm"><b>${A.msg}</b>${note ? `<span class="note">${note}</span>` : ''}${draw && !A.ok && !A.self ? `<button class="link qself" data-act="qself">J’avais juste</button>` : ''}</div></div><button class="btn ${A.ok ? 'ac' : 'gh'}" data-act="next" id="nb" aria-describedby="fbm">Continuer</button></div></div>`
    : '';
  // Écouter : avant la réponse seulement là où ça ne la donne pas (dessin ; l'écoute a son gros bouton), après sur tous les types.
  const listen =
    canHear && Q.type !== 'ear' && (draw || A)
      ? `<button class="say rnd" data-act="say" data-t="${it.c}" aria-label="Écouter">${SPK}</button>`
      : '';
  return `<div class="qtop">${quitBtn()}<div class="bar"><i style="width:${pct}%"></i></div>${ui.ses.combo >= 2 ? `<span class="combo">×${ui.ses.combo}</span>` : ''}${muteBtn()}</div>
  <div class="qz${A ? ' ans' : ''}${draw ? ' draw' : ''}"><p class="qcap" role="heading" aria-level="1"><span class="ask">${ask}</span></p><div class="prompt${draw ? ' short' : ''}">${pr}${listen}</div>${body}${fb}</div>`;
}

/** Un élément « à retravailler » : kana ou mot (`v:` : mot et son sens), ou phrase de particules (lecture de は comprise). @param {string} c */
function missV(c) {
  if (c.startsWith('v:')) return missMot(c.slice(2));
  const q = PHRASE[c] ? { c, type: 'part' } : LECTURE[c] ? { c, type: 'pread' } : null;
  if (q)
    return `<button class="mk mkp" data-act="say" data-t="${sonQ(q)}"><span lang="ja">${texteQ(q)}</span><small>${frQ(q)}</small></button>`;
  if (MOT_E[c] && !ITEMS[c] && !WORD[c]) return missEar(c);
  // prix raté : celui qu'il fallait entendre (clé de son « @id=prix »)
  if (c[0] === '@')
    return `<button class="mk mkp" data-act="say" data-t="${c}"><span lang="ja">${kanaPrix(prixDe(c))}</span><small>${TX.yens(ecrit(prixDe(c)))}</small></button>`;
  // réplique de dialogue ratée : la réplique, son français, son son
  if (LIGNE[c])
    return `<button class="mk mkp" data-act="say" data-t="${dialKey(c)}"><span lang="ja">${LIGNE[c].j}</span><small>${LIGNE[c].f}</small></button>`;
  return `<button class="mk" data-act="say" data-t="${c}"><span lang="ja">${c}</span><small>${ITEMS[c] ? ITEMS[c].r : WORD[c].r}</small></button>`;
}
/** Fin d'une leçon : ce qui reste avant la suite, ou l'étape finie, au-dessus des trois chiffres. @param {ReturnType<typeof finLecon>} f */
const gpasV = f =>
  `<div class="gpas"><p><span>${f.finie ? CH.barre[f.id] : CH.encore(f.id, f.reste, ouvertes())}</span><span class="pas-n">${f.fait} / ${f.total}</span></p><div class="ubar"><i style="width:${Math.round((f.fait / f.total) * 100)}%"></i></div></div>`;
/** Fin d'une scène : la leçon suivante quand la scène était à sa place dans le parcours, sinon les autres scènes.
 *  @param {import('../../types/hanko').Lesson | null} l */
const sceneActsV = l =>
  `${l ? `<button class="btn ac" data-act="lesson" data-id="${l.id}">${CH.leconSuivante}</button>` : ''}<button class="btn ${l ? 'gh' : 'ac'}" data-act="scene" data-id="${ui.ses.id}" data-n="2">${TD.rejouer}</button>${l ? '' : `<button class="btn gh" data-act="dautres">${TD.autres}</button>`}`;
function resV() {
  if (ui.ses.kind === 'mots') return motsFinV();
  const pc = Math.round(ui.ses.score * 100),
    k = ui.ses.kind,
    miss = [...ui.ses.miss],
    nl = k === 'lesson' ? nextLesson() : null,
    nw = ui.ses.newWords || [],
    fl = k === 'lesson' ? finLecon(ui.ses.id, ui.ses.neuf) : null,
    finie = !!fl && fl.finie, // cette leçon termine une étape du parcours
    sc = fl && fl.scene, // la scène posée après cette unité
    apres = k === 'scene' ? suiteScene(ui.ses.id) : null; // scène jouée à sa place dans le parcours : la leçon suivante
  const title = finie
    ? CH.sais[fl.id]
    : k === 'lesson'
      ? 'Leçon terminée'
      : k === 'test'
        ? ui.ses.pass
          ? 'Tampon obtenu !'
          : 'Encore un effort'
        : k === 'review'
          ? 'Révision terminée'
          : k === 'duel'
            ? 'Duels terminés'
            : k === 'scene'
              ? TD.termine
              : 'Entraînement terminé';
  const sub =
    k === 'test' && !ui.ses.pass
      ? `Il faut 80 % pour valider le test. Tu as ${pc} %.`
      : `${pc} % du premier coup · meilleure série ×${ui.ses.best} · +${ui.ses.xp} XP`;
  let talk;
  if (sc)
    talk =
      nl && fl.id !== 'base'
        ? CH.scene(sc.t, fl.autre ? fl.autre.s : undefined)
        : CH.ouverts(scenesRestantes(), SCENES.length, sc.t);
  else if (fl && fl.autre) talk = CH.suite(fl.autre.s, fl.autre.n);
  else if (nw.length)
    talk = `Nouveau ! Tu peux maintenant lire :<br>${nw
      .slice(0, 4)
      .map(w => wordHTML(w))
      .join('<br>')}${nw.length > 4 ? `<br>…et ${nw.length - 4} autres dans l’onglet Dialogues, côté Mots.` : ''}`;
  else if (k === 'lesson' && LES[ui.ses.id].part) talk = TP.finLecon(miss.length > 0);
  else if (k === 'part') talk = TP.finPartie(miss.length > 0);
  else if (k === 'scene') talk = TD.fin(miss.length > 0);
  else if (k === 'lesson' && LES[ui.ses.id].notion)
    talk = miss.length
      ? 'Relis les mots ci-dessus à voix haute : la lecture se fixe en la répétant.'
      : 'Sans faute : tu sais lire ces mots comme on les prononce.';
  else if (k === 'lesson') {
    const ws = ui.ses.items.flatMap(wordsWith).filter((w, i, a) => a.indexOf(w) === i);
    talk = ws.length
      ? `Ces kana apparaissent dans ${wordHTML(pick(ws))}<br>Encore quelques leçons et tu pourras le lire.`
      : `Ces kana sont rares dans les mots courants, mais tu les croiseras.`;
  } else if (k === 'duel')
    talk =
      ui.ses.face === 'oreille'
        ? TE.finDuel(miss.length > 0)
        : miss.length
          ? 'Ces paires reviendront dans tes prochains duels.'
          : 'Sans faute, bravo !';
  else
    talk = ui.ses.pass
      ? miss.length
        ? `${miss.some(c => c.startsWith('v:')) ? 'Revois-les' : 'Revois les kana ci-dessus'}, ils reviendront bientôt dans tes révisions.`
        : 'Sans faute, bravo !'
      : 'Pas grave : refais un tour des leçons de l’unité et retente le test.';
  if (allDone() && k === 'lesson' && !nl) talk = 'Tu as vu tous les kana, bravo ! Tes révisions feront le reste.';
  return `<div class="gres"><div class="gres-top"><button class="x" data-act="home" aria-label="Fermer">${CLOSE}</button></div>
  <div class="stamp ${ui.ses.pass ? 'on' : 'off'}">${ui.ses.pass ? koiSeal(96) : `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" stroke-width="2"/><text x="60" y="78" text-anchor="middle" font-size="52" fill="currentColor">再</text></svg>`}</div>
  ${finie ? `<p class="kick">${CH.finie}</p>` : ''}<h1>${title}</h1>${k === 'test' && !ui.ses.pass ? `<p class="gsub">${sub}</p>` : ''}
  <div class="rfigs">${fl && (fl.reste || finie) ? gpasV(fl) : ''}<div class="fig1"><b>${pc} %</b><span>du premier coup</span></div><div class="fig1"><b>×${ui.ses.best}</b><span>meilleure série</span></div><div class="fig1"><b>+${ui.ses.xp}</b><span>XP</span></div></div>
  ${k === 'scene' ? saisV(ui.ses.id) : miss.length ? `<div class="gmiss"><p>À retravailler</p><div class="mrow">${[...new Set(miss.map(missV))].join('')}</div></div>` : ''}
  <p class="lead">${talk}</p>
  <div class="gacts">${sc ? `<button class="btn ac" data-act="scene" data-id="${sc.id}">${sc === SCENES[0] ? CH.premiere : nl ? CH.jouer : CH.prochaine}</button>` : ''}${nl ? `<button class="btn ${sc ? 'gh' : 'ac'}" data-act="lesson" data-id="${nl.id}">${CH.leconSuivante}</button>` : ''}${k === 'test' && !ui.ses.pass ? `<button class="btn ac" data-act="test" data-id="${ui.ses.id}">Retenter</button>` : ''}${k === 'duel' ? '<button class="btn ac" data-act="dstart">Rejouer</button>' : ''}${k === 'part' ? '<button class="btn ac" data-act="pstart">Rejouer</button>' : ''}${k === 'scene' ? sceneActsV(apres) : sc && nl ? '' : '<button class="btn gh" data-act="home">Retour</button>'}</div></div>`;
}

/** Section « Objectif du jour » des Réglages : choix, « Autre » (champ en minutes), « Aucun ». */
function goalSetV() {
  const g = S.goal,
    autre = ui.goalAutre || (g != null && g > 0 && !OBJ.choix.includes(g));
  const choix = OBJ.choix
    .map(n => `<button data-act="goal" data-n="${n}" aria-pressed="${!autre && g === n}">${OBJ.min(n)}</button>`)
    .join('');
  return `<section class="scard"><h2>${OBJ.titre}</h2><div class="goal-c">${choix}<button data-act="goalautre" aria-pressed="${autre}">${OBJ.autre}</button><button data-act="goal" data-n="0" aria-pressed="${!autre && g === 0}">${OBJ.aucun}</button></div>
  ${autre ? `<form id="goalf" class="goal-autre"><label>${OBJ.minutesParJour}<input name="m" type="number" min="1" max="120" inputmode="numeric" value="${g && g > 0 ? g : ''}"></label><button class="btn gh sm">${OBJ.valider}</button></form>` : ''}
  <p class="goal-n">${OBJ.explique}</p></section>`;
}
/** Appli iPhone : vibrations et rappel quotidien, propres à l'appareil (src/native/appareil.js). */
const appareilV = () =>
  natif
    ? `<div class="sgroup" role="group" aria-label="${TN.titre}">
  <label class="tg"><span>${TN.vib}<small>${TN.vibAide}</small></span><input type="checkbox" data-act="nvib" ${appareil.vib ? 'checked' : ''}></label>
  <label class="tg"><span>${TN.rappel}<small>${appareil.refus ? TN.refus : TN.rappelAide}</small></span><input type="checkbox" data-act="nrappel" ${appareil.rappel ? 'checked' : ''}></label>
  ${appareil.rappel ? `<label class="tg"><span>${TN.heure}</span><input type="time" id="rheure" class="rheure" value="${appareil.rappel}"></label>` : ''}
  </div>`
    : '';
function setV() {
  const acc = accountV();
  return `<section class="band"><div class="wrap narrow set"><header class="sethead"><button class="back" data-act="home">← Retour</button><h1>Réglages</h1></header>
  ${goalSetV()}
  <div class="sgroup">
  <label class="tg"><span>Tout débloquer<small>Accède à n’importe quelle leçon ou scène, sans suivre l’ordre.</small></span><input type="checkbox" data-act="tog" data-k="unlock" ${S.unlock ? 'checked' : ''}></label>
  <label class="tg"><span>Exercices d’écoute<small>${canHear ? 'Voix enregistrées, aussi hors ligne.' : 'Aucun son possible sur cet appareil.'}</small></span><input type="checkbox" data-act="tog" data-k="ear" ${S.ear !== false ? 'checked' : ''} ${canHear ? '' : 'disabled'}></label>
  <label class="tg"><span>Exercices de dessin<small>Ajoute des « dessine ce kana » dans les leçons et les révisions.</small></span><input type="checkbox" data-act="tog" data-k="draw" ${S.draw !== false ? 'checked' : ''}></label>
  <label class="tg"><span>Toujours afficher le romaji<small>Sinon, il s’efface des kana que tu connais bien (Tableau, Mots).</small></span><input type="checkbox" data-act="tog" data-k="romaji" ${S.romaji ? 'checked' : ''}></label>
  <label class="tg"><span>Sons du jeu<small>Petits sons de bonne réponse, d’erreur, de série et de fin de leçon.</small></span><input type="checkbox" data-act="tog" data-k="snd" ${S.snd !== false ? 'checked' : ''}></label>
  </div>
  ${appareilV()}
  <section class="scard"><h2>${DEP.reglage}</h2><p class="mut" style="margin:0">${DEP.reglageAide}</p><button class="btn gh" data-act="refaire">${DEP.refaire}</button></section>
  ${acc ? `<section class="scard">${acc}</section>` : ''}
  <section class="scard"><h2>Sauvegarde</h2><p style="margin:0;font-weight:500" data-cloud>${cloudText()}</p><p class="mut" style="margin:0">Code de secours : copie-le pour garder ta progression à l’abri ou la retrouver sur un autre appareil. Importer un code n’efface rien : il complète ta progression.</p>
  <textarea id="exp" readonly rows="3" aria-label="Code de secours">${esc(JSON.stringify(S))}</textarea><div class="acts" style="justify-content:flex-start;margin:0"><button class="btn gh" data-act="copy">Copier le code</button>${natif ? `<button class="btn gh" data-act="partager">${TN.partager}</button>` : ''}</div>
  <form id="imp"><textarea id="impt" rows="3" placeholder="Colle ici un code de sauvegarde" aria-label="Code de sauvegarde"></textarea><button class="btn gh">Importer</button><p id="impm" class="mut" style="margin:0"></p></form></section>
  <section class="scard"><h2>Remise à zéro</h2><button class="btn danger" data-act="reset">${resetLabel()}</button></section>
  <section class="scard"><h2>Sources</h2><dl class="src">${CREDITS.map(c => `<dt>${c.what}</dt><dd><a href="${c.url}">${c.who}</a> · ${c.licences.map(l => `<a href="${l.url}">${l.name}</a>${l.note ? ` (${l.note})` : ''}`).join(', ')}</dd>`).join('')}${cloud.mode !== 'claude' ? `<dt>Confidentialité</dt><dd><a href="confidentialite.html">Politique de confidentialité</a></dd>` : ''}</dl></section></div></section>`;
}

export { wordHTML, top, homeV, cardsV, quizV, resV, setV, resetLabel };
