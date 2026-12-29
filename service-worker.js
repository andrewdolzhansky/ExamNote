// ExamNote: офлайн-режим. Файлы кэшируются при первой загрузке; при наличии сети берутся свежие версии.
const V = 'examnote-v3';
const FILES = [
  './', 'index.html', 'styles.css', 'app.js', 'graphs.js', 'm3d.js', 'bio3d.js', 'world-data.js', 'world-borders1.js', 'world-borders2.js', 'world-borders3.js', 'world-borders4.js', 'world-borders5.js', 'world.js', 'eng-tools.js', 'chem-tools.js', 'phys-tools.js', 'pylite.js', 'inf-tools.js', 'rus-tools.js', 'lit-tools.js', 'soc-tools.js', 'body3d.js', 'maps.js', 'maps-data.js', 'maps-data2.js', 'data-zhistmaps.js', 'data-zbio3d.js', 'data-zinf-a.js', 'data-zinf-b.js', 'data-zinf-c.js', 'data-zinf-d.js', 'data-zrus-a.js', 'data-zrus-b.js', 'data-zrus-c.js', 'data-zsoc-a.js', 'data-zsoc-b.js', 'data-zlit-a.js', 'data-zlit-b.js', 'data-zhist-a.js', 'data-zhist-b.js', 'data-zgeo-a.js', 'data-zgeo-b.js', 'data-zbio-a.js', 'data-zbio-b.js', 'manifest.json',
  'data-core.js', 'data-math.js', 'data-math2.js', 'data-math3.js', 'data-math4.js', 'data-math5.js', 'data-math6.js', 'data-math7.js', 'data-bio.js', 'data-bio2.js', 'data-bio3.js', 'data-bio4.js', 'data-rus.js', 'data-rus2.js', 'data-lang.js', 'data-lang2.js', 'data-lang3.js', 'data-lang4.js', 'data-lang5.js', 'data-lang6.js', 'data-lang7.js', 'data-lang8.js', 'data-sci.js', 'data-sci2.js', 'data-sci3.js', 'data-sci4.js', 'data-sci5.js', 'data-sci6.js', 'data-sci7.js', 'data-sci8.js', 'data-soc.js', 'data-soc2.js', 'data-soc3.js', 'data-soc4.js', 'data-soc5.js', 'data-soc6.js', 'data-soc7.js',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(r => {
        if (r && r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(req, copy)); }
        return r;
      })
      .catch(() => caches.match(req).then(m => m || caches.match('index.html')))
  );
});
