// Garde l'appli disponible hors ligne : on sert la copie en cache, puis on la rafraîchit en arrière-plan.
const CACHE = 'tableau-ia-v10';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'w/ia.html', 'w/outils.html', 'w/plateformes.html', 'w/sites.html', 'w/prix.html', 'w/actus.html', 'w/dc-mobile.js', 'w/mobile.css'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r && r.ok && (r.type === 'basic' || r.type === 'cors')) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
