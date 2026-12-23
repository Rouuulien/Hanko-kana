// @ts-check
/* ---------- rappels de l'appli iPhone : la semaine de notifications à programmer ----------
   Logique pure : src/native/rappel.js programme ces notifications sur l'iPhone. Elles sont recalculées à chaque
   ouverture et à chaque départ de l'appli : au bout d'une semaine sans l'ouvrir, plus aucune n'est programmée. */
import { RAPPEL } from '../data/natif.js';
import { ld, nextLesson } from './progress.js';
import { appris } from './srs.js';
import { S } from './state.js';
import { connus } from './vocab.js';

/** Nombre de jours programmés d'avance. */
const JOURS = 7;
/** Heures et minutes d'un « HH:MM », ou null. @param {unknown} v @returns {[number, number] | null} */
function heureLue(v) {
  const m = typeof v === 'string' ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v) : null;
  return m && [Number(m[1]), Number(m[2])];
}
/** Texte du rappel à l'instant `t` : ce qui sera à faire à ce moment-là. @param {number} t */
function texte(t) {
  const sus = appris(),
    n = sus.filter(c => S.learned[c].due <= t).length,
    m = connus().filter(j => S.vocab[j].due <= t).length;
  if (n || m) return RAPPEL.revoir(n, m);
  if (!sus.length) return RAPPEL.premiere;
  return nextLesson() ? RAPPEL.lecon : RAPPEL.libre;
}
/**
 * Rappels de la semaine à l'heure choisie : ni dans le passé, ni aujourd'hui si le joueur a déjà joué.
 * @param {string} heure « HH:MM » @returns {{ id: number, at: Date, body: string }[]}
 */
function plan(heure) {
  const h = heureLue(heure);
  if (!h) return [];
  const out = [];
  for (let d = 0; d < JOURS; d++) {
    const at = new Date();
    at.setDate(at.getDate() + d);
    at.setHours(h[0], h[1], 0, 0);
    if (at.getTime() <= Date.now() || (d === 0 && S.last >= ld())) continue;
    out.push({ id: d + 1, at, body: texte(at.getTime()) });
  }
  return out;
}

export { JOURS, heureLue, plan };
