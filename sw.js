// Keeps the whole app on the iPad so it works with no internet.
// Opens from the saved copy right away, and refreshes that copy in the background,
// so a change shows up the second time the app is opened.
importScripts('games.js');
const CACHE = 'playroom-10';
const FILES = ['./', 'games.js', 'app.css', 'app.js', 'time.js', 'voice/break.mp3', 'voice/quiet.mp3', 'manifest.webmanifest',
  'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2',
  'icons/180.png', 'icons/192.png', 'icons/512.png', 'icons/maskable.png',
  ...GAMES.flatMap(g => [`games/${g.id}/`, `art/${g.id}.svg`, ...(g.files || []).map(f => `games/${g.id}/${f}`)])];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('playroom-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const fresh = fetch(r.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok && !res.redirected) (await caches.open(CACHE)).put(r.url, res.clone());
    return res;
  });
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fresh));
  e.waitUntil(fresh.catch(() => {}));
});
