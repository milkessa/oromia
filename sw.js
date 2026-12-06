/* Offline support: keeps the pages, styles, scripts and data so emergency numbers and the directory work without signal.
 * Bump VERSION whenever you change a file listed below, so visitors get the new copy. */
const VERSION = 'oromia-v2';
const CORE = [
  './', 'index.html', 'map.html', 'directory.html', 'place.html',
  'assets/css/style.css', 'assets/js/common.js', 'assets/js/home.js', 'assets/js/map.js', 'assets/js/directory.js', 'assets/js/place.js',
  'assets/img/icon.svg', 'data/zones.json', 'data/places.json', 'data/directory.json', 'manifest.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Network first (so edits show up straight away), falling back to the saved copy when offline. */
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    fetch(req)
      .then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(cache => cache.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});
