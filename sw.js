/* Offline shell. A new cache is installed fully before the user can activate it. */
var VERSION = '1.3.7';
var CACHE = 'acg-' + VERSION;
var ASSETS = [
  './',
  './index.html',
  './app.css?v=1.3.7',
  './shared-controls.css?v=1.3.7',
  './shared-chevron.svg',
  './manifest.webmanifest',
  './version.js?v=1.3.7',
  './js/catalog.js?v=1.3.7',
  './js/codes.js?v=1.3.7',
  './js/glyphs.js?v=1.3.7',
  './js/chart.js?v=1.3.7',
  './js/cover.js?v=1.3.7',
  './js/colar.js?v=1.3.7',
  './js/lions.js?v=1.3.7',
  './js/baal.js?v=1.3.7',
  './js/lions-detail.js?v=1.3.7',
  './js/roman.js?v=1.3.7',
  './js/mayan.js?v=1.3.7',
  './js/sign.js?v=1.3.7',
  './js/laura.js?v=1.3.7',
  './images/laura.png',
  './images/mayan_numerals.png',
  './images/Belzoni_sign.png',
  './images/hieroglyph-chart.png',
  './images/cover.png',
  './images/necklace.png',
  './images/court-of-lions.png',
  './images/Baal_direito.png',
  './images/court_of_lions_detail.png',
  './images/RomanNumerals.png',
  './js/hand.js?v=1.3.7',
  './js/maze.js?v=1.3.7',
  './js/model.js?v=1.3.7',
  './js/impose.js?v=1.3.7',
  './js/layout.js?v=1.3.7',
  './js/pdf.js?v=1.3.7',
  './js/backup.js?v=1.3.7',
  './js/app.js?v=1.3.7',
  './fonts/PatrickHand-Regular.ttf',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(ASSETS);
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key.indexOf('acg-') === 0 && key !== CACHE;
    }).map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(function () {
      return caches.match('./index.html');
    }));
    return;
  }
  event.respondWith(caches.match(event.request).then(function (cached) {
    return cached || fetch(event.request);
  }));
});

self.addEventListener('message', function (event) {
  if (event.data === 'skip-waiting') self.skipWaiting();
});
