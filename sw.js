const CACHE_PREFIX = `jalu-fitness:${self.registration.scope}:`;
const CACHE = `${CACHE_PREFIX}v10`;
const scope = self.registration.scope;
const shell = [
  './index.html', './styles.css', './training.js', './history.js', './training-notes.js', './share-cards.js', './app.js', './manifest.webmanifest',
  './assets/logo.svg', './assets/avatar.jpg', './assets/icon-192.png', './assets/icon-512.png',
].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    shell.map(url => new Request(url, { cache: 'reload' })),
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (!url.href.startsWith(scope)) return;
  const asset = `${url.origin}${url.pathname}`;
  const home = asset === scope || asset === shell[0];
  if (!home && !shell.includes(asset)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(home ? shell[0] : asset) || fetch(event.request);
  })());
});
