/* Glass Breath Calm — offline shell, scoped to this installation. */
const CACHE_NAME = 'glass-breath-calm-v2-' + self.registration.scope;
const ASSETS = ['./', './index.html', './demo.html', './app.js', './styles.css', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE_NAME).then(c => c.match(e.request)).then(cached => cached || fetch(e.request)));
});
