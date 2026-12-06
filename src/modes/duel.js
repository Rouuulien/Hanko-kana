/* ---------- Duels (onglet Entraîner) : deux kana qui se ressemblent, une lecture, touche le bon ----------
   Les questions passent par le moteur des quiz (src/modes/quiz.js, ui.ses.kind = 'duel'). */
import { classicPairs, confusions, duelQueue, pairKey } from '../core/duels.js';
import { S } from '../core/state.js';
import { LOOKALIKE } from '../data/lookalike.js';
import { ui } from '../ui/app-state.js';
import { render } from '../ui/render.js';
import { initQuiz } from './quiz.js';

const ja = c => `<span lang="ja">${c}</span>`;

/** Écran d'accueil du mode : tes confusions d'abord, puis les paires classiques parmi tes kana. */
function duelSetupV() {
  const conf = confusions(),
    classic = new Set(classicPairs().map(([a, b]) => pairKey(a, b)));
  // groupes qui donnent au moins une paire classique, réduits aux kana appris
  const groups = LOOKALIKE.map(g => g.k.filter(c => S.learned[c]))
    .filter(k => k.some((a, i) => k.slice(i + 1).some(b => classic.has(pairKey(a, b)))))
    .map(k => k.join(' '));
  const ok = conf.length > 0 || groups.length > 0;
  const ex = LOOKALIKE[0].k;
  return `<div class="rset dset"><p class="lead">Deux kana qui se ressemblent, une lecture : touche le bon.</p>
  ${
    conf.length
      ? `<div class="dconf"><p class="mut">Tes confusions d’abord</p>${conf
          .slice(0, 3)
          .map(
            p =>
              `<div class="dpair"><span class="dk" lang="ja">${p.a}<i>/</i>${p.b}</span><span class="mut">${p.n} erreur${p.n > 1 ? 's' : ''}</span></div>`,
          )
          .join('')}</div>`
      : ''
  }
  ${groups.length ? `<p class="mut">${conf.length ? 'Puis les paires classiques' : 'Les paires classiques'} parmi tes kana&nbsp;: ${groups.slice(0, 3).map(ja).join(', ')}${groups.length > 3 ? '…' : ''}</p>` : ''}
  ${ok ? '<p class="rbest">12 duels, environ 1 min</p>' : `<p class="mut">Apprends d’abord des kana qui se ressemblent, comme ${ja(ex[0])} et ${ja(ex[1])}, puis reviens.</p>`}
  <button class="btn ac launch" data-act="dstart" ${ok ? '' : 'disabled'}>Lancer les duels</button></div>`;
}

/** Lance une session de 12 duels (rien sans paire disponible). */
function startDuel() {
  const q = duelQueue(12);
  if (!q.length) return;
  ui.ses = { kind: 'duel', set: new Set(q.map(x => x.c)) };
  initQuiz(q);
  render();
}

export { duelSetupV, startDuel };
