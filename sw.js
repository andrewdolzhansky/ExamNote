/* Простой service worker: кэширует файлы для работы офлайн.
   При изменении файлов увеличьте номер версии CACHE. */
var CACHE = 'ege-v1';
var FILES = [
  './', 'index.html', 'styles.css', 'app.js',
  'data/core.js', 'data/math-profile.js', 'data/math-base.js', 'data/russian.js', 'data/physics.js',
  'data/informatics.js', 'data/social.js', 'data/history.js', 'data/biology.js', 'data/chemistry.js',
  'data/geography.js', 'data/literature.js', 'data/english.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function (hit) {
    return hit || fetch(e.request).then(function (res) {
      var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return res;
    });
  }));
});
