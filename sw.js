/* Hanko · service worker : l'appli fonctionne hors ligne.
   Fichiers du site (HTML, modules JS, CSS, données) : réseau d'abord, en revalidant le cache HTTP,
   pour qu'une page à jour ne soit jamais servie avec d'anciens modules ; cache si hors ligne.
   Le reste (icônes, polices, bibliothèque Supabase) : cache d'abord.
   Les appels à Supabase ne sont jamais mis en cache.
   Deux caches : le code et les données (V), et les fichiers lourds qui changent rarement (A : sons, polices, icônes).
   Une mise à jour du code seul garde le cache A : les sons et polices ne sont pas re-téléchargés.
   V, A, SHELL, ASSETS et ASSET sont remplis par scripts/build.mjs au déploiement (versions = empreintes du contenu
   publié) : ne pas les modifier à la main. */
const V = 'hanko-dev';
const A = 'hanko-assets-dev';
const SHELL = ['./', './index.html'];
const ASSETS = [];
const ASSET = /\.(mp3|woff2|png|svg)$/;

const reload = u => new Request(u, { cache: 'reload' });
self.addEventListener('install', e => {
  e.waitUntil(
    Promise.all([
      caches.open(V).then(c => c.addAll(SHELL.map(reload))),
      // cache A déjà là (même version) : ne charger que ce qui lui manque
      caches.open(A).then(async c => {
        const ici = new Set((await c.keys()).map(r => r.url));
        return c.addAll(ASSETS.filter(u => !ici.has(new URL(u, location.href).href)).map(reload));
      }),
    ]).then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k !== V && k !== A).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('supabase.co') || u.protocol.startsWith('chrome')) return;
  const keep = res => {
    if (res && (res.ok || res.type === 'opaque')) {
      const c = res.clone();
      caches.open(u.origin === location.origin && ASSET.test(u.pathname) ? A : V).then(x => x.put(r, c));
    }
    return res;
  };
  if (r.mode === 'navigate' || (u.origin === location.origin && /\.(html|js|css|json)$/.test(u.pathname))) {
    e.respondWith(
      fetch(r, { cache: 'no-cache' })
        .then(keep)
        .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))),
    );
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(keep)));
});
