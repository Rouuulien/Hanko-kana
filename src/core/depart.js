// @ts-check
/* ---------- point de départ : « Par où commencer ? » à la première ouverture, vérification de ce qui est déjà su ----------
   Une vérification par ligne de kana : un kana à lire, un à reconnaître. Les lignes connues sont validées d'un coup ;
   rien n'est jamais retiré ni abaissé.
   Conception : docs/superpowers/specs/2026-12-23-entrainer-depart-design.md. */
import { LES, UN, UNITS } from '../data/kana.js';
import { shuffleWith } from '../util.js';
import { IV } from './srs.js';
import { S } from './state.js';

/** Personne n'a encore joué ici, ni choisi son point de départ. */
const nouveau = () => !S.depart && !S.unlock && !S.xp && !Object.keys(S.learned).length && !Object.keys(S.done).length;

/**
 * Questions de vérification : deux kana différents par leçon, l'un à lire, l'autre à reconnaître, mélangées.
 * @param {string[]} unites @param {() => number} [rnd] @returns {{ c: string, type: 'k2r' | 'r2k', l: string }[]}
 */
function questions(unites, rnd = Math.random) {
  const q = unites
    .flatMap(u => UN[u].lessons)
    .flatMap(l => {
      // を se dit « o » et s'écrit « wo » : une question dessus ferait douter qui le connaît
      const [a, b] = shuffleWith(
        l.items.filter(c => !'をヲ'.includes(c)),
        rnd,
      );
      return [
        { c: a, type: /** @type {const} */ ('k2r'), l: l.id },
        { c: b, type: /** @type {const} */ ('r2k'), l: l.id },
      ];
    });
  return shuffleWith(q, rnd);
}

/** Bilan par leçon : connue si aucune de ses questions n'est ratée. @param {string[]} unites @param {Set<string>} rates */
const bilan = (unites, rates) =>
  unites.flatMap(u => UN[u].lessons.map(l => ({ id: l.id, u, t: l.t, g: l.items[0], ok: !rates.has(l.id) })));

/** Niveau d'un kana déjà su : revu une fois dans les trois jours, puis « maîtrisé ». */
const NIVEAU = 3;
/**
 * Valide des leçons déjà sues : faites, et leurs kana manquants appris au niveau 3, leurs révisions étalées sur trois
 * jours pour ne pas toutes tomber ensemble. Un kana déjà appris garde son niveau.
 * @param {string[]} ids @param {number} now @param {() => number} [rnd]
 */
function valider(ids, now, rnd = Math.random) {
  const neufs = shuffleWith(
    ids.flatMap(id => LES[id].items).filter(c => !S.learned[c]),
    rnd,
  );
  neufs.forEach((c, i) => {
    S.learned[c] = { box: NIVEAU, due: now + Math.round((IV[NIVEAU] * (i + 1)) / neufs.length) };
  });
  for (const id of ids) S.done[id] = true;
}

/** Première leçon du parcours ni faite ni dans `ok`. @param {string[]} ok @returns {import('../../types/hanko').Lesson | null} */
const prochaine = ok => UNITS.flatMap(u => u.lessons).find(l => !S.done[l.id] && !ok.includes(l.id)) || null;

export { bilan, nouveau, prochaine, questions, valider };
