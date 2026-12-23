// Enregistrements Lingua Libre en japonais (Wikimedia Commons) : index par texte, informations, téléchargement.
// Commons limite les requêtes : une requête à la fois, une pause entre deux, nouvelle tentative sur 429.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'audio-fetch/1.0'; // nom générique : rien sur le projet ni sur son auteur
const CAT = 'Category:Lingua Libre pronunciation-jpn';
const TITLE = /^File:LL-Q5287 \(jpn\)-([^-]+)-(.+)\.wav$/i;

let last = 0;
/** GET poli : une pause entre deux requêtes (3 s pour un fichier), attentes croissantes sur 429 ou 5xx.
 *  `until` (horodatage) : abandon passé cette heure, au lieu d'attendre encore. */
async function get(url, { json = true, until = Infinity } = {}) {
  for (let tries = 0; ; tries++) {
    if (Date.now() > until) throw new Error(`délai dépassé : ${url}`);
    const wait = last + (json ? 1000 : 3000) - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) }).catch(e => {
      if (tries < 10) return null;
      throw e;
    });
    if (!r) continue;
    if (r.ok) return json ? r.json() : Buffer.from(await r.arrayBuffer());
    if ((r.status === 429 || r.status >= 500) && tries < 10) {
      if (process.env.HANKO_DEBUG) console.error(r.status, 'nouvelle tentative', url);
      const pause = Number(r.headers.get('retry-after')) * 1000 || Math.min(60000, 5000 * 2 ** tries);
      await sleep(Math.max(0, Math.min(pause, until - Date.now())));
      continue;
    }
    throw new Error(`${r.status} ${url}`);
  }
}

/**
 * Index texte → enregistrements [{ speaker, title }], depuis la catégorie Commons (mis en cache dans `cacheFile`).
 * @param {string} cacheFile
 * @returns {Promise<Map<string, { speaker: string, title: string }[]>>}
 */
export async function index(cacheFile) {
  let titles;
  if (existsSync(cacheFile)) titles = JSON.parse(readFileSync(cacheFile, 'utf8'));
  else {
    titles = [];
    let cont = '';
    do {
      const q = new URLSearchParams({
        action: 'query',
        list: 'categorymembers',
        cmtitle: CAT,
        cmnamespace: '6',
        cmlimit: '500',
        format: 'json',
      });
      if (cont) q.set('cmcontinue', cont);
      const d = await get(`${API}?${q}`);
      titles.push(...d.query.categorymembers.map(m => m.title));
      cont = d.continue?.cmcontinue || '';
    } while (cont);
    writeFileSync(cacheFile, JSON.stringify(titles));
  }
  const m = new Map();
  for (const t of titles) {
    const x = TITLE.exec(t);
    if (!x) continue;
    const [, speaker, text] = x;
    if (!m.has(text.normalize('NFC'))) m.set(text.normalize('NFC'), []);
    m.get(text.normalize('NFC')).push({ speaker, title: t });
  }
  return m;
}

/**
 * Adresse du fichier, page de description et licence, par lots de 50 titres.
 * @param {string[]} titles
 * @returns {Promise<Map<string, { url: string, page: string, licence: string }>>}
 */
export async function info(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const q = new URLSearchParams({
      action: 'query',
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiextmetadatafilter: 'LicenseShortName',
      titles: titles.slice(i, i + 50).join('|'),
      format: 'json',
    });
    const d = await get(`${API}?${q}`);
    const norm = new Map((d.query.normalized || []).map(n => [n.to, n.from]));
    for (const p of Object.values(d.query.pages)) {
      const ii = p.imageinfo?.[0];
      if (!ii) throw new Error(`Fichier introuvable sur Commons : ${p.title}`);
      out.set(norm.get(p.title) || p.title, {
        url: ii.url,
        page: ii.descriptionurl,
        licence: ii.extmetadata?.LicenseShortName?.value || '',
      });
    }
  }
  return out;
}

/** Télécharge `url` dans `dest` (sauf s'il y est déjà), en abandonnant passé `until`. */
export async function download(url, dest, until = Infinity) {
  if (!existsSync(dest)) writeFileSync(dest, await get(url, { json: false, until }));
}
