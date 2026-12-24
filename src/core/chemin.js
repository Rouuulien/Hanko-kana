// @ts-check
/* ---------- se repérer : les quatre étapes du parcours, la place d'une leçon, les scènes posées entre les unités, ce qui
   reste avant la suite ----------
   Rien n'est gardé dans la sauvegarde : tout se calcule à partir des leçons (S.done) et des scènes (S.scenes) faites.
   Conception : docs/superpowers/specs/2026-12-24-se-reperer-design.md et 2026-12-24-un-seul-chemin-design.md. */
import { HALTES } from '../data/chemin.js';
import { SCENE, SCENES } from '../data/dialogues.js';
import { LES, SL, UN, UNITS } from '../data/kana.js';
import { nextLesson } from './progress.js';
import { S } from './state.js';

/** @typedef {import('../../types/hanko').Lesson} Lesson @typedef {import('../../types/hanko').Unit} Unit */
/** @typedef {import('../data/dialogues.js').Scene} Scene */
/** @typedef {import('../data/chemin.js').Etape} Etape @typedef {import('../data/chemin.js').EtapeId} EtapeId */

/** Étape où se range une leçon. @param {Lesson} l @returns {EtapeId} */
const etapeLecon = l => (l.u === UN.h1 ? 'base' : l.s === 'h' ? 'phrases' : 'kata');
const LECONS = UNITS.flatMap(u => u.lessons);
/** @param {EtapeId} id */
const lecons = id => LECONS.filter(l => etapeLecon(l) === id);
const jouee = (/** @type {{ id: string }} */ s) => !!S.scenes[s.id] && S.scenes[s.id].n > 0;
/** Leçons faites et leçons en tout. @param {EtapeId} id */
const faites = id => {
  const ls = lecons(id);
  return { id, fait: ls.filter(l => S.done[l.id]).length, total: ls.length };
};

/** Première scène pas encore jouée jusqu'au bout. */
const sceneSuivante = () => SCENES.find(s => !jouee(s)) || null;
/** Scènes pas encore jouées. */
const scenesRestantes = () => SCENES.filter(s => !jouee(s)).length;

/** Scène posée après une unité, jamais comptée dans l'unité. @param {Unit} u @returns {Scene | null} */
const sceneApres = u => SCENE[HALTES[u.id]] || null;
/** La scène posée juste devant la prochaine leçon : l'unité de cette leçon n'est pas commencée. @param {Lesson} nx */
const sceneDevant = nx => {
  const i = UNITS.indexOf(nx.u);
  return i > 0 && !nx.u.lessons.some(l => S.done[l.id]) ? sceneApres(UNITS[i - 1]) : null;
};
/**
 * La scène dont c'est le tour, à proposer avant la prochaine leçon ; parcours fini, la première pas encore jouée.
 * Finir cette leçon la saute : elle reste ouverte à sa place, sans être proposée de nouveau.
 */
function sceneDuTour() {
  const nx = nextLesson();
  if (!nx) return sceneSuivante();
  const s = sceneDevant(nx);
  return s && !jouee(s) ? s : null;
}
/** Leçon qui suit une scène jouée à sa place dans le parcours (null ailleurs). @param {string} id */
function suiteScene(id) {
  const nx = nextLesson();
  return nx && sceneDevant(nx) === SCENE[id] ? nx : null;
}

/** Les quatre étapes, dans l'ordre où elles se finissent. Parcours fini : les scènes qui restent sont l'étape en cours. @returns {Etape[]} */
function chemin() {
  const nx = nextLesson(),
    cur = nx ? etapeLecon(nx) : 'scenes';
  return [
    faites('base'),
    faites('phrases'),
    { id: /** @type {const} */ ('scenes'), fait: SCENES.length - scenesRestantes(), total: SCENES.length },
    faites('kata'),
  ].map(e => ({
    ...e,
    etat: e.fait === e.total ? 'ok' : e.id === cur ? 'cur' : e.fait ? 'commencee' : 'avenir',
  }));
}

/** Place d'une leçon dans son unité : « Leçon 6 sur 10 ». @param {Lesson} l */
const place = l => ({ n: l.u.lessons.indexOf(l) + 1, total: l.u.lessons.length });

/**
 * Fin d'une leçon : où en est son étape, et ce qui vient quand elle la termine. Une leçon refaite (`neuf` faux) ne
 * termine rien : son étape l'était déjà.
 * @param {string} id identifiant de la leçon @param {boolean} neuf faite pour la première fois
 */
function finLecon(id, neuf) {
  const e = faites(etapeLecon(LES[id])),
    reste = e.total - e.fait,
    finie = neuf && !reste,
    nx = nextLesson();
  return {
    ...e,
    reste,
    finie,
    /** Unité finie : la scène posée après elle ; parcours fini : la prochaine scène. */
    scene: neuf && LES[id].u.lessons.every(l => S.done[l.id]) ? sceneDuTour() : null,
    /** Écriture de la prochaine leçon, et ses leçons qui restent. */
    autre:
      finie && e.id !== 'base' && nx
        ? { s: /** @type {import('../../types/hanko').Script} */ (nx.s), n: SL[nx.s].filter(l => !S.done[l.id]).length }
        : null,
  };
}

export { chemin, finLecon, place, sceneApres, sceneDuTour, sceneSuivante, scenesRestantes, suiteScene };
