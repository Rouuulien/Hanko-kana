/* ---------- leçons, quiz, tests d'unité et révisions : file de questions, réponses, notation, XP ---------- */
import { ld, noteJour } from '../core/progress.js';
import { canRead, wordsWith } from '../core/reading.js';
import { lookalikes, noteMix, pairHint } from '../core/duels.js';
import { earHint, earOpts, noteEar, sosiesSon, wearQueue, wearRevue } from '../core/ecoute.js';
import { TE } from '../data/ecoute.js';
import { sonD } from '../core/sound.js';
import { IV, appris, grade } from '../core/srs.js';
import { S } from '../core/state.js';
import { ITEMS, LES, UN, unitItems } from '../data/kana.js';
import { NOTE_P, NOTE_S } from '../data/notes.js';
import { NOTIONS } from '../data/notions.js';
import { PHRASE, TP } from '../data/particules.js';
import { bonne, notePart, partQueue } from '../core/particules.js';
import { bonneD, dialRevue, finScene, noteDial } from '../core/dialogues.js';
import { WORD, WORDS } from '../data/words.js';
import { aReviser, apprend, connus, noterMot, question, revision, seance, surMot } from '../core/vocab.js';
import { choiceReading, readingOk } from '../core/wordquiz.js';
import { KS, canDraw, drawOK } from '../draw/strokes.js';
import { save } from '../sync/cloud.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { sfx } from '../ui/sounds.js';
import { wordHTML } from '../ui/views.js';
import { earOK } from '../ui/voice.js';
import { K2H, pick, shuffle } from '../util.js';
function addXp(n) {
  const t = ld();
  if (S.today !== t) {
    S.today = t;
    S.todayXp = 0;
  }
  S.todayXp += n;
  S.xp += n;
  noteJour();
  save();
}
/* état de l’interface : voir src/ui/app-state.js */
function pickType(box, c) {
  if (c && box >= 2 && drawOK() && canDraw(c) && KS[c] && Math.random() < 0.18) return 'draw';
  const r = Math.random(),
    e = earOK() ? 'ear' : 'k2r';
  if (box >= 3) return r < 0.55 ? 'type' : r < 0.8 ? 'r2k' : e;
  return r < 0.45 ? 'k2r' : r < 0.85 ? 'r2k' : e;
}
/** Quatre réponses : la bonne, un sosie s'il y en a un (piège : src/data/lookalike.js), et des kana au hasard. */
function opts(c, type) {
  const it = ITEMS[c],
    known = x => ui.ses.set.has(x) || S.learned[x];
  // écoute : le piège est un kana qui sonne proche, jamais un kana de même lecture (お/を)
  if (type === 'ear') return earOpts(c, known);
  const P = Object.values(ITEMS).filter(x => x.s === it.s && x.c !== c && x.r !== it.r);
  const look = shuffle(lookalikes(c)),
    trap = look.find(known) || look[0];
  const pref = P.filter(x => known(x.c));
  const src = shuffle(pref.length >= 3 ? pref : P);
  const seen = new Set(),
    out = [];
  if (trap) {
    seen.add(ITEMS[trap].r);
    out.push(trap);
  }
  for (const x of src) {
    if (seen.has(x.r)) continue;
    seen.add(x.r);
    out.push(x.c);
    if (out.length === 3) break;
  }
  return shuffle([c, ...out]);
}
const sample = (a, n) => shuffle(a).slice(0, n);
function initQuiz(queue) {
  Object.assign(ui.ses, {
    queue,
    i: 0,
    ok: 0,
    n: 0,
    xp: 0,
    combo: 0,
    best: 0,
    miss: new Set(),
    graded: new Set(),
    ans: null,
  });
  ui.view = 'quiz';
}
function startLesson(id) {
  const L = LES[id];
  ui.ses = { kind: 'lesson', id, items: L.items, set: new Set(L.items), ci: 0, cw: {} };
  ui.view = 'cards';
  render();
}
/** Quiz d'une leçon de notion : chaque mot en « Comment se lit ce mot ? », puis la moitié à taper, puis trois
 *  « Quel mot entends-tu ? » quand la leçon a des paires de l'écoute et que l'écoute est possible. */
function notionQueue(id) {
  const ws = NOTIONS[id].words;
  return [
    ...shuffle(ws).map(c => ({ c, type: 'w2r' })),
    ...sample(ws, Math.ceil(ws.length / 2)).map(c => ({ c, type: 'wtype' })),
    ...(earOK() ? wearQueue(id) : []),
  ];
}
function lessonQueue() {
  if (ui.ses.kind === 'mots') return seance(ui.ses.items, earOK());
  if (LES[ui.ses.id].part) return partQueue(ui.ses.id);
  if (LES[ui.ses.id].notion) return notionQueue(ui.ses.id);
  const N = ui.ses.items,
    s = ITEMS[N[0]].s,
    cap = Math.min(N.length, 6);
  const rev = sample(
    appris().filter(c => !ui.ses.set.has(c) && ITEMS[c].s === s),
    3,
  );
  const p1 = shuffle(N).map(c => ({ c, type: 'k2r' }));
  const p2 = sample(N, N.length > 6 ? cap : N.length).map(c => ({
    c,
    type: earOK() && Math.random() < 0.35 ? 'ear' : 'r2k',
  }));
  const p3 = shuffle([
    ...sample(N, cap).map(c => ({ c, type: 'type' })),
    ...rev.map(c => ({ c, type: pickType(S.learned[c].box, c), rev: true })),
  ]);
  const p4 = drawOK()
    ? sample(
        N.filter(c => canDraw(c) && KS[c]),
        2,
      ).map(c => ({ c, type: 'draw' }))
    : [];
  return [...p1, ...p2, ...p3, ...p4];
}
function startTest(uid) {
  const u = UN[uid],
    all = unitItems(u);
  ui.ses = { kind: 'test', id: uid, set: new Set(all) };
  initQuiz(sample(all, 15).map(c => ({ c, type: pickType(S.learned[c] ? S.learned[c].box : 2, c) })));
  render();
}
function startReview(practice) {
  // kana et mots ensemble ; en entraînement libre, un tiers de mots quand il y en a d'appris
  const libre = () => {
    const mots = sample(connus(), 5);
    return [...sample(appris(), 15 - mots.length).map(c => ({ c, mot: false })), ...mots.map(c => ({ c, mot: true }))];
  };
  const xs = practice ? libre() : aReviser().slice(0, 20);
  if (!xs.length) return;
  ui.ses = { kind: practice ? 'practice' : 'review', set: new Set(xs.filter(x => !x.mot).map(x => x.c)) };
  // en fin de séance, deux « Quel mot entends-tu ? » (paires des leçons faites), puis deux questions de dialogue
  // (scènes faites, répliques ratées d'abord) : sans effet sur les niveaux
  initQuiz([
    ...shuffle(xs).map(({ c, mot }) => (mot ? revision(c, earOK()) : { c, type: pickType(S.learned[c].box, c) })),
    ...(earOK() ? wearRevue(2) : []),
    ...dialRevue(2, Math.random, earOK()),
  ]);
  render();
}
const cur = () => ui.ses.queue[ui.ses.i];
/** Note la réponse affichée dans les révisions, si ce n'est pas déjà fait. */
function commitGrade() {
  const A = ui.ses && ui.ses.ans;
  if (!A || !A.toGrade) return;
  const c = A.toGrade;
  if (surMot(cur())) {
    noterMot(c, A.ok);
    A.toGrade = null;
    save();
    return;
  }
  // copie d'avant la note : « J'avais juste » peut encore la reprendre (appli mise en arrière-plan puis reprise)
  A.graded = { c, L: S.learned[c] && { ...S.learned[c] } };
  grade(c, A.ok);
  A.toGrade = null;
  save();
}
/** « J'avais juste » sur une note déjà enregistrée : elle est reprise, la réponse sera notée juste en continuant. */
function ungrade() {
  const A = ui.ses && ui.ses.ans;
  if (!A || !A.graded) return;
  if (A.graded.L) S.learned[A.graded.c] = A.graded.L;
  A.toGrade = A.graded.c;
  A.graded = null;
  save();
}
/** Exercices des dialogues (une réplique qui arrive, `dline`, ou une phrase clé, `dkey`, n'est pas une question). */
const DIAL = new Set(['dfill', 'dsens', 'drep', 'dprix']);
function settle(ok, extra) {
  const Q = cur();
  if (ok) {
    ui.ses.combo++;
    ui.ses.best = Math.max(ui.ses.best, ui.ses.combo);
  } else ui.ses.combo = 0;
  let msg = ok ? pick(['Bien vu !', 'Exact !', 'Parfait.', 'Oui, c’est ça !', 'Sugoi !']) : 'Pas tout à fait.';
  if (ok && ui.ses.combo >= 3 && ui.ses.combo % 3 === 0) msg = `Série de ${ui.ses.combo} !`;
  let tip = '';
  const mot = surMot(Q); // き, め et て sont aussi des kana : une question sur un mot se reconnaît à son type
  if (!ok && !mot && ITEMS[Q.c]) {
    const h = K2H(Q.c);
    tip =
      NOTE_S[Q.c] ||
      NOTE_P[h] ||
      (() => {
        const w = wordsWith(Q.c).filter(w => canRead(w, ui.ses.set));
        return w.length ? `Retiens-le avec ${wordHTML(pick(w), true)}` : ''; // correction : le romaji reste
      })();
  }
  const part = Q.type === 'part' || Q.type === 'pread';
  // particules : la ligne « pourquoi », juste ou faux ; en Entraîner, le poids de la phrase (pas à la reprise :
  // la correction vient d'être lue, une reprise juste effacerait l'erreur)
  if (part) tip = Q.type === 'part' ? PHRASE[Q.c].why : TP.lecture[bonne(Q)];
  if (Q.type === 'part' && ui.ses.kind === 'part' && !Q.retry) {
    notePart(S, Q.c, ok);
    save();
  }
  // dialogues : la réplique ratée pèse dans S.dial (scène ou révisions)
  if (DIAL.has(Q.type)) {
    noteDial(Q.c, ok);
    save();
  }
  if (ui.ses.kind === 'duel') {
    // duel : victoire ou erreur sur la paire (à l'œil : S.mix ; à l'oreille : S.earMix) ; en cas d'erreur, son aide
    const oreille = ui.ses.face === 'oreille';
    (oreille ? noteEar : noteMix)(Q.c, Q.foe, ok);
    save();
    tip = ok ? '' : oreille ? earHint(Q.c, Q.foe) : pairHint(Q.c, Q.foe);
  }
  // piège : le kana choisi ressemble au bon → la confusion est retenue pour les duels
  const chosen = !ok && extra && extra.i != null && (Q.type === 'r2k' || Q.type === 'k2r') ? Q.o[extra.i] : null;
  // seulement un sosie connu (appris ou de la leçon) : un kana jamais vu choisi au hasard n'est pas une confusion
  if (
    chosen &&
    ui.ses.kind !== 'duel' &&
    lookalikes(Q.c).includes(chosen) &&
    (S.learned[chosen] || ui.ses.set.has(chosen))
  ) {
    noteMix(Q.c, chosen, false);
    save();
    tip = `Tu l’as confondu avec <span lang="ja">${chosen}</span> : ils iront dans tes duels.${tip ? '<br>' + tip : ''}`;
  }
  // « Quel mot entends-tu ? » raté : la paire va dans les duels à l'oreille, avec ce qui change à l'oreille
  if (Q.type === 'wear' && !ok && ui.ses.kind !== 'duel') {
    noteEar(Q.c, Q.foe, false);
    save();
    tip = earHint(Q.c, Q.foe);
  }
  // piège à l'oreille : le kana choisi sonne proche du bon → la confusion va dans les duels à l'oreille
  const heard = !ok && extra && extra.i != null && Q.type === 'ear' ? Q.o[extra.i] : null;
  if (
    heard &&
    ui.ses.kind !== 'duel' &&
    sosiesSon(Q.c).includes(heard) &&
    (S.learned[heard] || ui.ses.set.has(heard))
  ) {
    noteEar(Q.c, heard, false);
    save();
    tip = TE.confondu(heard) + (tip ? '<br>' + tip : '');
  }
  ui.ses.ans = Object.assign({ ok, msg, tip }, extra);
  sfx(!ok ? 'bad' : ui.ses.combo >= 3 && ui.ses.combo % 3 === 0 ? 'combo' : 'ok');
  if (!Q.retry) {
    ui.ses.n++;
    if (ok) {
      ui.ses.ok++;
      ui.ses.xp += 2;
    } else ui.ses.miss.add(mot ? 'v:' + Q.c : Q.type === 'dprix' ? sonD(Q) : Q.c);
    // seuls les kana et les mots appris avec leur sens ont un niveau : un mot de l'écoute n'est jamais noté
    const cle = mot ? 'v:' + Q.c : Q.c;
    const g = mot
      ? ui.ses.kind === 'review'
      : ITEMS[Q.c] && (ui.ses.kind === 'review' || ui.ses.kind === 'test' || (ui.ses.kind === 'lesson' && Q.rev));
    if (g && !ui.ses.graded.has(cle)) {
      ui.ses.graded.add(cle);
      ui.ses.ans.toGrade = Q.c;
      // un tracé refusé n'est noté qu'en continuant : « J'avais juste » reste possible jusque-là
      if (ok || !ui.ses.ans.draw) commitGrade();
    }
  }
  const again = { type: 'k2r', wtype: 'w2r' }[Q.type] || Q.type; // une question tapée revient en choix
  // une erreur revient en fin de série, sauf dans les dialogues : la bonne réponse est montrée, on continue
  if (!ok && !DIAL.has(Q.type))
    ui.ses.queue.push(
      mot
        ? { ...question(Q.c, Q.type, new Set(ui.ses.items)), retry: true }
        : Q.foe || part
          ? { c: Q.c, foe: Q.foe, type: Q.type, o: [...Q.o], retry: true }
          : { c: Q.c, type: again, retry: true },
    );
  render();
}
function answer(i) {
  if (ui.ses.ans) return;
  if (ui.ses.repondre) return ui.ses.repondre(i); // vérification du point de départ (src/modes/depart.js)
  const Q = cur();
  if (['dline', 'dkey', 'dfill'].includes(Q.type)) return; // réplique qui arrive, phrase clé, tuiles : pas de choix
  const bon =
    Q.type === 'dsens' || Q.type === 'drep' || Q.type === 'dprix'
      ? bonneD(Q)
      : Q.type === 'part' || Q.type === 'pread'
        ? bonne(Q)
        : Q.type === 'w2r'
          ? choiceReading(WORD[Q.c])
          : Q.c;
  settle(Q.o[i] === bon, { i });
}
/** « Complète ce que tu entends » : les tuiles touchées, dans l'ordre, forment-elles le mot ? */
function answerTiles() {
  const Q = cur();
  if (ui.ses.ans || Q.type !== 'dfill' || !ui.ses.tuiles || !ui.ses.tuiles.length) return;
  const v = ui.ses.tuiles.map(i => Q.o[i]).join('');
  settle(v === bonneD(Q), { v });
}
/** Une réplique qui arrive, une phrase clé à retenir : on passe à la suite, sans note. */
function lineNext() {
  if (!ui.ses || ui.ses.ans || !['dline', 'dkey'].includes(cur().type)) return;
  ui.ses.i++;
  if (ui.ses.i >= ui.ses.queue.length) return finish();
  render();
}
function answerTyped(v) {
  if (ui.ses.ans) return;
  const Q = cur(),
    n = v.trim().toLowerCase().replace(/\s+/g, '');
  if (!n) return;
  if (Q.type === 'wtype') return settle(readingOk(WORD[Q.c], v), { v });
  const it = ITEMS[Q.c];
  settle(n === it.r || it.al.includes(n), { v });
}
function next() {
  if (!ui.ses || !ui.ses.ans || ui.ses.repondre) return; // la vérification du point de départ enchaîne seule
  commitGrade();
  ui.ses.ans = null;
  if (ui.ses.tuiles) ui.ses.tuiles = [];
  ui.ses.i++;
  if (ui.ses.i >= ui.ses.queue.length) return finish();
  render();
}
function finish() {
  const sc = ui.ses.n ? ui.ses.ok / ui.ses.n : 1;
  let pass = true;
  if (ui.ses.kind === 'lesson') {
    const before = new Set(WORDS.filter(w => canRead(w)).map(w => w.j));
    ui.ses.neuf = !S.done[ui.ses.id]; // première fois : elle peut terminer une étape
    S.done[ui.ses.id] = true;
    for (const c of ui.ses.items) if (!S.learned[c]) S.learned[c] = { box: 1, due: Date.now() + IV[1] };
    ui.ses.xp += 10;
    ui.ses.newWords = WORDS.filter(w => !before.has(w.j) && canRead(w));
  }
  if (ui.ses.kind === 'test') {
    pass = sc >= 0.8;
    S.tests[ui.ses.id] = Math.max(S.tests[ui.ses.id] || 0, Math.round(sc * 100));
    if (pass) ui.ses.xp += 20;
  }
  if (ui.ses.kind === 'scene') finScene(ui.ses.id);
  if (ui.ses.kind === 'mots') {
    apprend(ui.ses.items);
    ui.ses.xp += 5;
  }
  ui.ses.score = sc;
  ui.ses.pass = pass;
  sfx(pass ? 'done' : 'bad');
  addXp(ui.ses.xp);
  ui.view = 'res';
  render();
}

export {
  addXp,
  opts,
  initQuiz,
  startLesson,
  lessonQueue,
  startTest,
  startReview,
  cur,
  commitGrade,
  ungrade,
  settle,
  answer,
  answerTiles,
  lineNext,
  answerTyped,
  next,
};
