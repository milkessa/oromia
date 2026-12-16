/* Offline support: keeps the pages, styles, scripts and data so emergency numbers and the directory work without signal.
 * Bump VERSION whenever you change a file listed below, so visitors get the new copy. */
const VERSION = 'oromia-v65';
const CORE = [
  './', 'cities', 'city', 'map', 'plan', 'directory', 'events', 'words', 'tools', 'search', 'place', 'irreecha', 'qubee', 'culture', 'travel', 'ready', 'coming-home', 'music', 'tours', 'apps', 'contribute', 'review', 'about', 'my', 'trust', '404.html',
  'assets/css/app.css', 'assets/img/favicon.png', 'assets/img/odaa-mark.png', 'manifest.webmanifest',
  'assets/js/common.js', 'assets/js/palette.js', 'assets/vendor/fuse/fuse.basic.min.js', 'assets/js/art.js', 'assets/js/home.js', 'assets/js/home2.js', 'assets/js/delight.js', 'assets/js/campaign.js', 'assets/js/feedback.js', 'assets/js/player.js', 'assets/js/cities.js', 'assets/js/city.js', 'assets/js/map.js', 'assets/js/plan.js',
  'assets/js/directory.js', 'assets/js/events.js', 'assets/js/words.js', 'assets/js/tools.js', 'assets/js/search.js', 'assets/js/place.js', 'assets/js/praytimes.js', 'assets/js/irreecha.js', 'assets/js/qubee.js', 'assets/js/culture.js', 'assets/js/travel.js', 'assets/js/ready.js', 'assets/js/coming-home.js', 'assets/js/music.js', 'assets/js/tours.js', 'assets/js/apps.js', 'assets/js/contribute.js', 'assets/js/review.js', 'assets/js/my.js', 'assets/js/trust.js', 'assets/vendor/leaflet/leaflet.css', 'assets/img/share.png',
  'data/cities.json', 'data/places.json', 'data/zones.json', 'data/directory.json', 'data/circuits.json', 'data/events.json', 'data/phrases.json', 'data/music.json', 'data/songs.json', 'data/contribute.json', 'data/rewards.json', 'data/proverbs.json', 'data/facts.json', 'data/feedback.json', 'data/campaign.json', 'data/translations.json', 'data/operators.json', 'data/apps.json', 'data/videos.json', 'data/oromia-zones.geojson'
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
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./')))
  );
});
