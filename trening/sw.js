/* Działa bez internetu: najpierw sieć (do 3 s), potem kopia. Filmy zostają w sieci. Po zmianie plików podnieś numer. */
const V = 'jc-1', PLIKI = ['index.html', 'plan.html', 'styl.css', 'baza.js', 'audyt.js', 'wspolne.js', 'generator.js', 'trener.js', 'klient.js', 'ikona-180.png', 'fonty/Syne.ttf', 'fonty/PlusJakartaSans.ttf', 'fonty/SpaceGrotesk.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('jc-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp4')) return;
  const klucz = u.pathname.endsWith('/') ? 'index.html' : u.pathname, zKopii = () => caches.open(V).then(c => c.match(klucz, { ignoreSearch: true }));
  e.respondWith((async () => {
    const siec = fetch(e.request, { cache: 'no-cache' }).then(async r => { if (!r.ok) throw Error('serwer'); (await caches.open(V)).put(klucz, r.clone()); return r; });
    siec.catch(() => {});
    try { return await Promise.race([siec, new Promise((_, x) => setTimeout(() => x(Error('wolno')), 3000))]); } catch { return (await zKopii()) || siec; }
  })());
});
