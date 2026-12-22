// @ts-check
/* ---------- progression : jours, série, déblocage des leçons et des tests ---------- */
import { S } from './state.js';
import { UNITS, SL } from '../data/kana.js';
/** Date locale « AAAA-MM-JJ », décalée de `off` jours. @param {number} [off] */
const ld = (off = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + off);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
/** Série en cours : dernier jour joué hier, aujourd'hui, ou « demain » (joué au Japon, puis atterri en France : la date
 *  de l'appareil a reculé d'un jour). */
const streak = () => (S.last >= ld(-1) && S.last <= ld(1) ? S.streak : 0);
/** Compte le jour dans la série, une seule fois ; un jour manqué la relance à 1. */
function noteJour() {
  const t = ld();
  if (S.last === t || S.last === ld(1)) return;
  S.streak = S.last === ld(-1) ? S.streak + 1 : 1;
  S.last = t;
}
const todayXp = () => (S.today === ld() ? S.todayXp : 0);
/** @param {import('../../types/hanko').Lesson} l */
const unlocked = l => {
  if (S.unlock) return true;
  if (l.idx > 0) return !!S.done[SL[l.s][l.idx - 1].id];
  return l.s === 'h' || UNITS[0].lessons.every(x => S.done[x.id]);
};
/** @param {import('../../types/hanko').Unit} u */
const testOpen = u => S.unlock || u.lessons.every(l => S.done[l.id]);
const nextLesson = () => {
  for (const u of UNITS) for (const l of u.lessons) if (!S.done[l.id] && unlocked(l)) return l;
  return null;
};
const allDone = () => UNITS.every(u => u.lessons.every(l => S.done[l.id]));

export { ld, streak, noteJour, todayXp, unlocked, testOpen, nextLesson, allDone };
