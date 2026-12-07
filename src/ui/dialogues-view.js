/* ---------- dialogues : grille de scènes (onglet Dialogues, face Scènes) ----------
   Une carte par scène : petite icône au trait (dessinée pour Hanko), titre, phrase clé, sceau quand elle est faite.
   Conception : docs/superpowers/specs/2026-12-07-dialogues-design.md. */
import { ouvertes } from '../core/dialogues.js';
import { S } from '../core/state.js';
import { SCENES, TD } from '../data/dialogues.js';
import { koiSeal } from './koi.js';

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
    return `<button class="sc" data-act="scene" data-id="${s.id}" ${ok ? '' : 'disabled'}>${ICONES[s.icone] || ''}<h3>${s.t}</h3><span class="cle" lang="ja">${s.cle}</span>${fait ? `<span class="fait">${koiSeal(22)}${fait}</span>` : ''}</button>`;
  }).join('');
  return `<p class="lead">${ok ? TD.lead : TD.ferme}</p><div class="scs">${cartes}</div>`;
}

export { scenesV };
