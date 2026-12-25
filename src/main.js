/* ---------- Hanko · point d'entrée : charge la progression, branche la synchro, affiche ---------- */
import './ui/events.js'; // écouteurs de clics, formulaires et clavier
import { loadLocal } from './core/state.js';
import { loadKS } from './draw/strokes.js';
import { relancer, suspendre } from './modes/chrono.js';
import { commitGrade } from './modes/quiz.js';
import { bindUI, cloudFlush, cloudInit } from './sync/cloud.js';
import { ouvrirAppareil, programmer } from './native/appareil.js';
import { ouvrirCoffre } from './native/coffre.js';
import { natif } from './native/pont.js';
import { startActif } from './ui/actif.js';
import { ui } from './ui/app-state.js';
import { bindCard } from './ui/kanacard.js';
import { ouvrir } from './ui/ouverture.js';
import { render } from './ui/render.js';
loadLocal();
if (natif) {
  document.documentElement.classList.add('natif');
  // copie de la progression gardée par l'iPhone, réunie avant le premier affichage (ou dès qu'elle arrive)
  await ouvrirCoffre(() => (ui.view === 'home' || ui.view === 'depart') && render());
  ouvrirAppareil();
}
bindUI({
  render,
  view: () => ui.view,
  go: v => {
    ui.view = v;
  },
  home: () => {
    ui.tab = 'home';
  },
});
render();
ouvrir(); // première ouverture de la journée : Koï quitte la plaque du logo ; sinon la plaque s'en va
bindCard(document.getElementById('app'));
startActif(); // temps actif de l'objectif du jour
cloudInit();
loadKS()
  .then(() => {
    if (ui.view === 'home' || ui.view === 'cards') render();
  })
  .catch(() => {});
// appli mise en arrière-plan : sur iPhone, elle est souvent fermée ensuite sans autre signal. La réponse en attente
// est notée et l'envoi en ligne part tout de suite.
document.addEventListener('visibilitychange', () => {
  const partie = ui.view === 'rush' ? ui.rs : ui.view === 'brush' ? ui.bs : null;
  if (document.visibilityState !== 'hidden') return relancer(partie);
  suspendre(partie); // le chrono de Rafale ou du Pinceau attend le retour
  commitGrade();
  cloudFlush();
  programmer(); // appli iPhone : rappels de la semaine, d'après les révisions à venir
});
// Au doigt, pas d'anneau autour d'un bouton que l'appli rend actif (croix de la carte, case retrouvée) : Safari le
// montrerait. Une touche du clavier le remet.
addEventListener(
  'pointerdown',
  e => document.documentElement.classList.toggle('doigt', e.pointerType === 'touch'),
  true,
);
addEventListener('keydown', () => document.documentElement.classList.remove('doigt'), true);
// demande au navigateur de ne pas effacer la progression quand la place manque. Chrome et Safari décident seuls ;
// Firefox poserait la question au joueur dès l'ouverture : on s'abstient.
if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent))
  navigator.storage
    .persisted()
    .then(p => p || navigator.storage.persist())
    .catch(() => {});
