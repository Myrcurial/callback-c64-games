const CACHE_NAME = 'callback-c64-games-v2';
const PRECACHE = [
  './',
  './manifest.webmanifest',
  './pwa-icon.svg',
  './pwa-icon-192.png',
  './pwa-icon-512.png',
  './apple-touch-icon.png',
  './favicon.svg',
  './fonts/PressStart2P-Regular.ttf',
  './games/2048/icon.png',
  './games/breakout/icon.png',
  './games/solitaire/icon.png',
  './games/spaceinvaders/icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('callback-c64-games-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // The cabinet and the Qt host must match their files, so ask the network first.
  // Game frames differ only by ?game=, so cache them without the query.
  const isGame = url.pathname.includes('/qt/');
  if (request.mode === 'navigate' || isGame) {
    const key = isGame ? url.origin + url.pathname : './';
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(key, copy));
        }
        return response;
      }).catch(() => caches.match(key))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fresh = fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
      return cached || fresh;
    })
  );
});
