/* ---------- réglages de cet iPhone : vibrations et rappel quotidien ----------
   Propres à l'appareil : gardés dans ses préférences, hors de la progression S (jamais synchronisés). */
import { JOURS, heureLue, plan } from '../core/rappel.js';
import { RAPPEL } from '../data/natif.js';
import { iphone, natif } from './pont.js';

const CLE = 'hanko-appareil';
/** `rappel` : heure « HH:MM », ou '' sans rappel ; `heure` : la dernière choisie ; `refus` : notifications coupées. */
const appareil = { vib: true, rappel: '', heure: '19:00', refus: false };

/** Relit les réglages, puis reprogramme la semaine de rappels. */
async function ouvrirAppareil() {
  try {
    const v = JSON.parse((await iphone('Preferences', 'get', { key: CLE })).value || '{}');
    if (typeof v.vib === 'boolean') appareil.vib = v.vib;
    if (heureLue(v.heure)) appareil.heure = v.heure;
    // notifications coupées depuis dans les réglages de l'iPhone, ou nouvel iPhone : le rappel est éteint, sans
    // redemander l'autorisation à l'ouverture
    if (heureLue(v.rappel) && (await iphone('LocalNotifications', 'checkPermissions')).display === 'granted')
      appareil.rappel = v.rappel;
  } catch (e) {} // jamais réglé : valeurs par défaut
  await programmer();
}
const garder = () =>
  iphone('Preferences', 'set', {
    key: CLE,
    value: JSON.stringify({ vib: appareil.vib, rappel: appareil.rappel, heure: appareil.heure }),
  }).catch(() => {});

/**
 * Remplace les rappels programmés par ceux de la semaine à venir (aucun si le rappel est coupé). Un rappel de même
 * numéro remplace l'ancien : on n'efface qu'ensuite, et seulement les jours en trop. L'appli peut être suspendue à tout
 * moment en passant en arrière-plan ; tout effacer d'abord laisserait parfois le joueur sans rappel.
 */
async function programmer() {
  if (!natif) return;
  const p = plan(appareil.rappel),
    prevus = new Set(p.map(n => n.id));
  const enTrop = Array.from({ length: JOURS }, (_, i) => i + 1).filter(id => !prevus.has(id));
  try {
    if (p.length)
      await iphone('LocalNotifications', 'schedule', {
        notifications: p.map(n => ({ id: n.id, title: RAPPEL.titre, body: n.body, schedule: { at: n.at } })),
      });
    if (enTrop.length) await iphone('LocalNotifications', 'cancel', { notifications: enTrop.map(id => ({ id })) });
  } catch (e) {} // notifications coupées entre-temps : rien à programmer
}
/** Active ou coupe le rappel ; l'autorisation n'est demandée qu'ici, au moment où le joueur le veut. @param {boolean} oui */
async function reglerRappel(oui) {
  appareil.refus = false;
  if (oui) {
    const r = await iphone('LocalNotifications', 'requestPermissions').catch(() => null);
    appareil.refus = !r || r.display !== 'granted';
  }
  appareil.rappel = oui && !appareil.refus ? appareil.heure : '';
  await garder();
  await programmer();
}
/** Change l'heure du rappel. @param {string} heure « HH:MM » */
async function reglerHeure(heure) {
  if (!heureLue(heure)) return;
  appareil.heure = heure;
  if (appareil.rappel) appareil.rappel = heure;
  await garder();
  await programmer();
}
/** @param {boolean} oui */
function reglerVibrations(oui) {
  appareil.vib = oui;
  garder();
  if (oui) vibrer('ok');
}

/** Retour tactile d'un petit son du jeu (src/ui/sounds.js), même son coupé. Rien pour « tick », trop fréquent. */
const GESTES = /** @type {Record<string, [string, object]>} */ ({
  ok: ['impact', { style: 'LIGHT' }],
  card: ['impact', { style: 'LIGHT' }],
  bad: ['notification', { type: 'ERROR' }],
  combo: ['notification', { type: 'SUCCESS' }],
  done: ['notification', { type: 'SUCCESS' }],
});
/** @param {string} n */
function vibrer(n) {
  if (!natif || !appareil.vib || !GESTES[n]) return;
  iphone('Haptics', ...GESTES[n]).catch(() => {});
}

export { appareil, ouvrirAppareil, programmer, reglerHeure, reglerRappel, reglerVibrations, vibrer };
