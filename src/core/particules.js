// @ts-check
/* ---------- particules : particules vues, choix, files de questions, poids des phrases, lecture de は ----------
   Voir docs/superpowers/specs/2026-12-06-particules-design.md. Contenu : src/data/particules.js. */
import { PHRASE, PHRASES, PLECONS } from '../data/particules.js';
import { WORD } from '../data/words.js';

/** @typedef {import('../data/particules.js').Phrase} Phrase */
/** @typedef {{ c: string, type: 'part' | 'pread', o: string[] }} QuestionP */

/** Mélange une copie de `a` (Fisher-Yates) avec le hasard `rnd`. @template T @param {T[]} a @param {() => number} rnd */
function melange(a, rnd) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Particules des leçons faites, dans l'ordre des leçons. @param {import('../../types/hanko').State} S */
const vues = S => PLECONS.filter(l => S.done[l.id]).flatMap(l => l.ps);

/** Les trois choix d'une phrase : la bonne particule et ses deux mauvais choix, mélangés. @param {Phrase} ph */
const choix = (ph, rnd = Math.random) => melange([ph.p, ...ph.pieges], rnd);

/** La phrase avec la particule à la place du trou. @param {Phrase} ph */
const pleine = ph => ph.j.replace('_', ph.p);

/** Le texte donné à la synthèse : sans espaces, les particules は, へ, を écrites comme elles se disent. @param {Phrase} ph */
const DITES = /** @type {Record<string, string>} */ ({ は: 'わ', へ: 'え', を: 'お' });
const parlee = ph =>
  pleine(ph)
    .split(' ')
    .map(t => DITES[t] || t)
    .join('');

/** Lectures de は : « ha » dans un mot, « wa » quand c'est la particule (i : indice du は à souligner ; src : la
    phrase d'origine, pour ne pas la poser deux fois dans une file). */
const LECTURES = [
  // « ha » : des mots qui commencent par は (sons vérifiés ; pas はっぱ, dont le son de synthèse est douteux)…
  ...['はな', 'はし', 'はなぢ'].map(j => ({ id: `l-ha-${j}`, j, i: 0, r: 'ha', f: WORD[j].f, src: '' })),
  // …et un は au milieu d'un mot, dans une phrase : le piège du débutant
  ...[
    ['de-05', 'ごはん'],
    ['de-10', 'はたらいて'],
    ['to-03', 'はなします'],
    ['to-09', 'はは'],
  ].map(([id, mot]) => {
    const x = PHRASE[id],
      j = pleine(x);
    return { id: `l-ha-${id}`, j, i: j.indexOf(mot) + mot.indexOf('は'), r: 'ha', f: x.f, src: id };
  }),
  ...PHRASES.filter(x => x.p === 'は').map(x => {
    const j = pleine(x);
    return { id: `l-wa-${x.id}`, j, i: j.indexOf(' は ') + 1, r: 'wa', f: x.f, src: x.id };
  }),
];
const LECTURE = Object.fromEntries(LECTURES.map(l => [l.id, l]));

/** @param {Phrase} ph @param {() => number} rnd @returns {QuestionP} */
const trou = (ph, rnd) => ({ c: ph.id, type: 'part', o: choix(ph, rnd) });
/** @param {{ id: string }} l @returns {QuestionP} */
const lecture = l => ({ c: l.id, type: 'pread', o: ['ha', 'wa'] });

/**
 * File d'une leçon : huit phrases à trou sur ses particules (hors exemples des fiches quand c'est possible),
 * et trois lectures de は dans la leçon « は et が ».
 * @param {string} id @returns {QuestionP[]}
 */
function partQueue(id, rnd = Math.random) {
  const L = PLECONS.find(l => l.id === id);
  if (!L) return [];
  const ex = new Set(L.cards.flatMap(c => c.ex)),
    toutes = PHRASES.filter(x => L.ps.includes(x.p)),
    hors = melange(
      toutes.filter(x => !ex.has(x.id)),
      rnd,
    ),
    phr = (
      hors.length >= 8
        ? hors
        : [
            ...hors,
            ...melange(
              toutes.filter(x => ex.has(x.id)),
              rnd,
            ),
          ]
    ).slice(0, 8);
  const q = phr.map(x => trou(x, rnd));
  if (id !== 'p-wa-ga') return q;
  const ha = melange(
      LECTURES.filter(l => l.r === 'ha'),
      rnd,
    ),
    wa = melange(
      LECTURES.filter(l => l.r === 'wa' && !phr.some(x => x.id === l.src)),
      rnd,
    );
  // trois lectures glissées après la 3e, la 6e et la 8e phrase : un « ha », un « wa », puis l'un ou l'autre
  const lect = [ha[0], wa[0], rnd() < 0.5 ? ha[1] : wa[1]].map(lecture);
  return [...q.slice(0, 3), lect[0], ...q.slice(3, 6), lect[1], ...q.slice(6), lect[2]];
}

/**
 * File d'Entraîner : `n` questions sur les particules vues, tirées selon le poids des phrases (une phrase ratée
 * revient plus souvent), dont une sur six environ est une lecture de は quand は a été vu.
 * @param {import('../../types/hanko').State} S @param {number} [n] @returns {QuestionP[]}
 */
function entQueue(S, n = 12, rnd = Math.random) {
  const ps = vues(S);
  if (!ps.length) return [];
  const nl = ps.includes('は') ? Math.round(n / 6) : 0;
  const pool = PHRASES.filter(x => ps.includes(x.p)).map(x => ({ x, w: 1 + ((S.part[x.id] && S.part[x.id].n) || 0) }));
  /** @type {Phrase[]} */
  const pris = [];
  while (pris.length < n - nl && pool.length) {
    let t = rnd() * pool.reduce((s, e) => s + e.w, 0),
      k = 0;
    while (k < pool.length - 1 && (t -= pool[k].w) >= 0) k++;
    pris.push(pool.splice(k, 1)[0].x);
  }
  const lect = melange(
    LECTURES.filter(l => !pris.some(x => x.id === l.src)),
    rnd,
  );
  return melange([...pris.map(x => trou(x, rnd)), ...lect.slice(0, nl).map(lecture)], rnd);
}

/** Note une réponse : une erreur augmente le poids de la phrase, une réussite le baisse (jamais sous 0). */
function notePart(
  /** @type {import('../../types/hanko').State} */ S,
  /** @type {string} */ id,
  /** @type {boolean} */ ok,
) {
  const n = (S.part[id] && S.part[id].n) || 0;
  S.part[id] = { n: Math.max(0, n + (ok ? -1 : 1)), at: Date.now() };
}

/** Bonne réponse d'une question de particules : la particule, ou la lecture de は. @param {{ c: string, type: string }} q */
const bonne = q => (q.type === 'part' ? PHRASE[q.c].p : LECTURE[q.c].r);
/** Clé du son d'une question (phrase pleine ou mot, sans espaces : voir phraseKey de sound.js). @param {{ c: string, type: string }} q */
const sonQ = q => (q.type === 'part' ? pleine(PHRASE[q.c]) : LECTURE[q.c].j).replace(/ /g, '');
/** Texte affiché d'une question : la phrase ou le mot, avec les espaces. @param {{ c: string, type: string }} q */
const texteQ = q => (q.type === 'part' ? pleine(PHRASE[q.c]) : LECTURE[q.c].j);
/** Traduction d'une question. @param {{ c: string, type: string }} q */
const frQ = q => (q.type === 'part' ? PHRASE[q.c].f : LECTURE[q.c].f);

export { LECTURE, LECTURES, bonne, choix, entQueue, frQ, notePart, parlee, partQueue, pleine, sonQ, texteQ, vues };
