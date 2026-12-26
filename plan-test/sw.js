/* Strona z pamięci telefonu, w tle nowsza. Plików z planami nie dotyka. */
const V = 'plan-2', P = ['./', 'ikona-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(P)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.bin')) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(k => { const s = fetch(e.request).then(async r => { if (r.ok && k) await (await caches.open(V)).put(e.request, r.clone()); return r; }); if (k) { e.waitUntil(s.catch(() => {})); return k; } return s; })); });
