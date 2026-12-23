/* ---------- mots appris avec leur sens : thèmes, cartes, questions, fin de séance ----------
   Face Mots de l'onglet Dialogues : la prochaine séance, puis les thèmes ; un thème s'ouvre sur ses mots (ui.theme).
   Une séance passe par l'écran des fiches puis par le moteur des quiz (ui.ses.kind = 'mots').
   Conception : docs/superpowers/specs/2026-12-23-mots-avec-sens-design.md. */
import { romajiLigne } from '../core/dialogues.js';
import { canRead, hideRomaji } from '../core/reading.js';
import { toks } from '../core/romaji.js';
import { S } from '../core/state.js';
import { MINI, SEANCE, aApprendre, connus, exemple, ouvertPar, proposition } from '../core/vocab.js';
import { AIDE } from '../data/aide.js';
import { NOTES_MOTS, THEME, THEMES, TM } from '../data/themes.js';
import { WORD, WORDS } from '../data/words.js';
import { jaTxt } from '../util.js';
import { ui } from './app-state.js';
import { jp } from './dialogues-view.js';
import { CHECK, CLOSE, RETOUR, SPK } from './icons.js';
import { koiSeal } from './koi.js';
import { ICONES_THEMES } from './themes-icones.js';

/** Un sens écrit en chiffres (les nombres) se lit en grand. @param {string} f */
const chf = f => (/^\d/.test(f) ? ' chf' : '');
/** Mots appris d'un thème. @param {{ m: string[] }} t */
const appris = t => t.m.filter(j => Object.hasOwn(S.vocab, j)).length;

/** Carte de la prochaine séance, ou ce qui explique qu'il n'y en a pas. */
function seanceV() {
  const p = proposition();
  if (!p) {
    const n = connus().length;
    const t = n >= WORDS.length ? TM.fini : WORDS.some(w => canRead(w)) ? TM.tousConnus : TM.vide;
    return `<p class="lead">${jaTxt(t)}</p>`;
  }
  return `<article class="hero vh-m"><p class="kick">${TM.nouveaux(p.mots.length)} · ${TM.duree(p.mots.length)}</p><h2>${THEME[p.id].t}</h2><p class="vm" lang="ja">${p.mots.map(j => `<span>${j}</span>`).join(' ')}</p><button class="btn ac" data-act="mots" data-id="${p.id}">${TM.apprendre}</button></article>`;
}

/** Une carte de thème : son icône, son avancée, ou ce qui l'ouvre. @param {import('../data/themes.js').Theme} t */
function carteV(t) {
  const n = appris(t),
    ouvert = n > 0 || t.m.some(j => canRead(WORD[j]));
  const etat = !ouvert
    ? `<span class="cle">${TM.ferme(ouvertPar(t.id))}</span>`
    : n === t.m.length
      ? `<span class="fait">${koiSeal(22)}${TM.complet}</span>`
      : `<span class="cle">${TM.avancee(n, t.m.length)}</span><span class="th-b" aria-hidden="true"><i style="width:${Math.round((n / t.m.length) * 100)}%"></i></span>`;
  return `<button class="sc th" data-act="theme" data-id="${t.id}" ${ouvert ? '' : 'disabled'}>${ICONES_THEMES[t.id]}<h3>${t.t}</h3>${etat}</button>`;
}

/** Un mot d'un thème : touché, il se fait entendre ; ses points montrent son niveau. @param {string} j */
function motV(j) {
  const w = WORD[j],
    ok = canRead(w),
    b = Object.hasOwn(S.vocab, j) ? S.vocab[j].box : 0;
  return `<button class="wd${ok || b ? '' : ' locked'}" data-act="say" data-t="${j}" aria-label="${j}, ${w.r}, ${w.f}, ${TM.niveau(b)}"><span class="j" lang="ja">${j}</span><span class="r${hideRomaji(w.t) ? ' rh' : ''}">${w.r}</span><span class="f${chf(w.f)}">${w.f}</span>${ok || b ? `<span class="lv" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(k => `<b${k <= b ? ' class="on"' : ''}></b>`).join('')}</span>` : ''}</button>`;
}

/** Un thème ouvert : où on en est, les prochains mots à apprendre, puis tous ses mots, lisibles d'abord. @param {import('../data/themes.js').Theme} t */
function themeV(t) {
  const n = appris(t),
    a = Math.min(SEANCE, aApprendre(t.id).length),
    lu = (/** @type {string} */ j) => canRead(WORD[j]) || Object.hasOwn(S.vocab, j);
  return `<div class="th-h"><button class="x" data-act="themes" aria-label="${TM.retour}">${RETOUR}</button><h2 tabindex="-1">${t.t}</h2></div>
  <p class="lead">${TM.etat(n, t.m.filter(j => !lu(j)).length)}</p>
  ${a ? `<button class="btn ac" data-act="mots" data-id="${t.id}">${n ? TM.suivants(a) : TM.premiers(a)}</button>` : ''}
  <div class="wgrid">${[...t.m.filter(lu), ...t.m.filter(j => !lu(j))].map(motV).join('')}</div>`;
}

/** Face Mots de l'onglet Dialogues. */
function motsV() {
  if (themeOuvert()) return themeV(THEME[ui.theme]);
  return `${seanceV()}<div class="mt"><h2>${TM.themes}</h2><span>${TM.connus(connus().length, WORDS.length)}</span></div>
  <div class="scs">${THEMES.map(carteV).join('')}</div>
  <details class="aide" data-aide="wlong"${ui.aide.wlong ? ' open' : ''}><summary>${AIDE.longues}</summary><p class="mut wlong">Un « ou » après un son en « o », ou le trait <span lang="ja">ー</span>, allonge la voyelle. <span lang="ja">ぎんこう</span> (ginkou) se dit « ginkō », <span lang="ja">コーヒー</span> « kōhī ».</p></details>`;
}
/** Un thème est-il ouvert dans la face Mots ? */
const themeOuvert = () => ui.wface === 'mots' && !!THEME[ui.theme];

/** Ligne de l'Accueil : les nouveaux mots, sauf si trop de révisions attendent (réviser d'abord). @param {number} dues */
function motsDuJourV(dues) {
  const p = dues <= 20 ? proposition() : null;
  if (!p || p.mots.length < MINI) return '';
  const n = p.mots.length;
  return `<div class="nv"><span class="nv-n">${n}</span><div class="rev-t"><b>${TM.nouveauxSeul(n)}</b><span>${THEME[p.id].t}</span></div><button class="btn gh" data-act="mots" data-id="${p.id}">${TM.apprendre}</button></div>`;
}

/** Mot en grand : sa taille suit sa longueur, pour tenir sur une ligne. @param {string} j */
const grand = j => `<div class="pk pkm" lang="ja" style="--n:${[...j].length}">${j}</div>`;

/** La phrase d'exemple d'un mot, à écouter ; son romaji tant qu'un de ses kana n'est pas appris. @param {string} j */
function exempleV(j) {
  const x = exemple(j);
  if (!x) return '';
  const lisible = toks(x.j.replace(/[ 、。？]/g, '')).every(c => S.learned[c]);
  const phrase = jp(x.j.replace(new RegExp(`(^|[ 、])(${j})(?=[ 、。？]|$)`), '$1<b class="pt">$2</b>'));
  return `<button class="mex" data-act="say" data-t="${x.son}"><small>${x.titre ? TM.dans(x.titre) : TM.exemple}</small><span class="j" lang="ja">${phrase}</span>${lisible ? '' : `<span class="r">${romajiLigne(x.j)}</span>`}<span class="f">${x.f}</span></button>`;
}

/** Fiches d'une séance : le mot, sa lecture, son sens, et une phrase où il sert. */
function motCarteV() {
  const js = ui.ses.items,
    i = ui.ses.ci,
    w = WORD[js[i]],
    last = i === js.length - 1;
  return `<div class="qtop"><button class="x" data-act="quit" aria-label="Quitter">${CLOSE}</button><div class="bar"><i style="width:${Math.round(((i + 1) / js.length) * 30)}%"></i></div></div>
  <div class="qz"><p class="qcap" role="heading" aria-level="1">${THEME[ui.ses.id].t}</p><div class="card phrase mot">${grand(w.j)}<p class="r">${w.r}</p><p class="f${chf(w.f)}">${w.f}</p><button class="say" data-act="say" data-t="${w.j}">${SPK} Écouter</button>${NOTES_MOTS[w.j] ? `<p class="nx">${jaTxt(NOTES_MOTS[w.j])}</p>` : ''}${exempleV(w.j)}</div>
  <div class="dots">${js.map((/** @type {string} */ _, /** @type {number} */ k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
  <div class="cnav"><button class="btn gh" data-act="prev" ${i ? '' : 'disabled'}>Précédent</button><button class="btn ac" data-act="${last ? 'go' : 'cnext'}">${last ? 'Passer au quiz' : 'Suivant'}</button></div></div>`;
}

/** Ce qu'il faut retenir après une réponse : le mot demandé, et pourquoi le choix fait était faux.
 *  @param {import('../core/vocab.js').QM} Q @param {{ ok: boolean, i: number }} A */
function noteMot(Q, A) {
  const w = WORD[Q.c],
    x = A.ok ? null : WORD[Q.o[A.i]];
  if (A.ok) return Q.type === 'vson' ? TM.veutDire(w.j, /** @type {string} */ (w.r), w.f) : '';
  if (Q.type === 'vmot')
    return `${TM.seDit(w.f, w.j)}${x ? ` ${TM.veutDire(x.j, /** @type {string} */ (x.r), x.f)}` : ''}`;
  return `${TM.veutDire(w.j, /** @type {string} */ (w.r), w.f)}${x ? ` ${TM.seDit(x.f, x.j)}` : ''}`;
}

/** Question sur un mot : le lire, l'entendre, ou partir du français. `top` : la barre du haut du quiz.
 *  @param {import('../core/vocab.js').QM} Q @param {string} top */
function motQV(Q, top) {
  const A = ui.ses.ans,
    fr = Q.type === 'vmot',
    ask = { vsens: TM.askSens, vson: TM.askSon, vmot: TM.askMot }[Q.type];
  const mot = `<button class="say rnd" data-act="say" data-t="${Q.c}" aria-label="Écouter">${SPK}</button>`;
  const invite =
    Q.type === 'vson'
      ? `<button class="ear" data-act="say" data-t="${Q.c}" aria-label="Réécouter">${SPK}</button>`
      : `${fr ? `<p class="prf">${WORD[Q.c].f}</p>` : grand(Q.c)}${A ? mot : ''}`;
  const choix = Q.o
    .map((j, i) => {
      const cls = A ? (j === Q.c ? 'ok' : i === A.i ? 'bad' : '') : '';
      return `<button class="opt ${fr ? 'ka kw' : `fr${chf(WORD[j].f)}`} ${cls}" data-act="opt" data-i="${i}" ${A ? 'disabled' : ''}><kbd aria-hidden="true">${i + 1}</kbd><span${fr ? ' lang="ja"' : ''}>${fr ? j : WORD[j].f}</span>${cls === 'ok' ? CHECK : ''}</button>`;
    })
    .join('');
  const note = A ? noteMot(Q, A) : '';
  const fb = A
    ? `<div class="fb ${A.ok ? 'ok' : 'bad'}"><div class="fb-in"><div class="fb-m"><div class="msg" id="fbm"><b>${A.msg}</b>${note ? `<span class="note">${jaTxt(note)}</span>` : ''}</div></div><button class="btn ${A.ok ? 'ac' : 'gh'}" data-act="next" id="nb" aria-describedby="fbm">Continuer</button></div></div>`
    : '';
  return `${top}
  <div class="qz${A ? ' ans' : ''}"><p class="qcap" role="heading" aria-level="1"><span class="ask">${ask}</span></p><div class="prompt mot">${invite}</div><div class="opts">${choix}</div>${fb}</div>`;
}

/** Un mot « à retravailler », avec son sens. @param {string} j */
const missMot = j =>
  `<button class="mk" data-act="say" data-t="${j}"><span lang="ja">${j}</span><small>${WORD[j].f}</small></button>`;

/** Fin de séance : les mots appris, et la suite s'il en reste. */
function motsFinV() {
  const js = /** @type {string[]} */ (ui.ses.items),
    suite = aApprendre(ui.ses.id).length >= MINI ? ui.ses.id : proposition()?.id;
  const lignes = js
    .map(
      j =>
        `<div class="dsl mo"><button class="say" data-act="say" data-t="${j}" aria-label="Écouter ${WORD[j].r}">${SPK}</button><span class="j" lang="ja">${j}</span><span class="f">${WORD[j].f}</span></div>`,
    )
    .join('');
  return `<div class="gres"><div class="gres-top"><button class="x" data-act="home" aria-label="Fermer">${CLOSE}</button></div>
  <div class="stamp on">${koiSeal(96)}</div>
  <h1>${TM.fin(js.length)}</h1><div class="dsais">${lignes}</div>
  <p class="lead">${js.length > 1 ? TM.finTexte : TM.finTexte1}</p>
  <div class="gacts">${suite ? `<button class="btn ac" data-act="mots" data-id="${suite}">${TM.encore}</button>` : ''}<button class="btn gh" data-act="home">Retour</button></div></div>`;
}

export { motsV, themeOuvert, motsDuJourV, motCarteV, motQV, missMot, motsFinV };
