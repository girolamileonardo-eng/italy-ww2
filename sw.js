// Italy WW2: il gioco si scarica sempre aggiornato quando c'è rete, e funziona anche offline con l'ultima copia salvata.
const C = 'italyww2-50';
const BASE = ['./', 'index.html', 'manifest.webmanifest', 'icona-192.png', 'icona-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(BASE))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.pathname.includes('/rossa-dei-borghi/')) return; // altro gioco, nella sua cartella: non toccare la copia offline di Italy WW2
  const pagina = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html');
  if (pagina) {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { const k = r.clone(); caches.open(C).then(c => c.put('index.html', k)); return r; })
      .catch(() => caches.match('index.html')));
  } else {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
  }
});
