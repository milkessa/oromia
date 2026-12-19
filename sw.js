/* Offline support, kept light for slow connections and small phones.
 * - Install saves only the essentials: the home page, emergency numbers (tools), the directory and what they need.
 * - Every other page is saved the first time a visitor opens it, so it works offline next time.
 * - Visitors can save more on purpose from My Oromiyaa; those copies live in the 'oromia-packs' cache.
 * - Pages and data: network first, saved copy when offline. Images and libraries: saved copy first.
 * - A data or script file that cannot be fetched fails as an error, never as the home page.
 * Bump VERSION whenever you change a file listed in CORE, so visitors get the new copy. */
const VERSION = 'oromia-v77';
const PACKS = 'oromia-packs';
const CORE = [
  './', 'tools', 'directory', 'offline.html',
  'assets/css/app.css', 'assets/js/common.js', 'assets/js/tools.js', 'assets/js/praytimes.js', 'assets/js/directory.js',
  'assets/js/home.js', 'assets/js/delight.js', 'assets/js/home-play.js', 'assets/js/seasons.js', 'assets/img/odaa-tree.svg',
  'assets/img/favicon.png', 'assets/img/odaa-mark.png', 'manifest.webmanifest',
  'data/directory.json', 'data/cities.json', 'data/emergency.json', 'data/phrases.json', 'data/proverbs.json', 'data/events.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== PACKS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isStatic = url => /\.(png|jpe?g|webp|gif|svg|mp3|woff2?)$/i.test(url.pathname) || url.pathname.includes('/assets/vendor/');

async function keep(req, res) {
  if (!res || !res.ok || res.type === 'opaque') return;
  const copy = res.clone();
  const cache = await caches.open(VERSION);
  await cache.put(req, copy);
  // Keep a saved offline pack fresh when its file is fetched again.
  const packs = await caches.open(PACKS);
  if (await packs.match(req, { ignoreSearch: true })) await packs.put(req, res.clone());
}

async function saved(req) {
  return (await caches.match(req, { ignoreSearch: true })) ||
    // Clean URLs: /about and /about.html are the same page.
    (new URL(req.url).pathname.endsWith('.html') ? null : await caches.match(req.url.split('?')[0].split('#')[0] + '.html'));
}

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  if (isStatic(url)) {
    event.respondWith(saved(req).then(hit => hit || fetch(req).then(res => { keep(req, res.clone()); return res; })));
    return;
  }

  event.respondWith(
    fetch(req)
      .then(res => { event.waitUntil(keep(req, res.clone())); return res; })
      .catch(async () => {
        const hit = await saved(req);
        if (hit) return hit;
        if (req.mode === 'navigate') return (await caches.match('offline.html')) || Response.error();
        return Response.error();
      })
  );
});
