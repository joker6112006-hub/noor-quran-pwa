const SHELL_CACHE = 'noor-quran-shell-v1';
const API_CACHE = 'noor-quran-api-v1';
const shellFiles = [
  './',
  './index.html',
  './manifest.webmanifest',
  './quran-icon.svg',
  './quran-icon-192.png',
  './quran-icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const files = shellFiles.map(file => new URL(file, self.registration.scope).href);
    await cache.addAll(files);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter(name => name.startsWith('noor-quran-') && name !== SHELL_CACHE && name !== API_CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin === self.location.origin) {
    event.respondWith((async () => {
      const cachedResponse = await caches.match(request);
      if (cachedResponse) return cachedResponse;

      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        if (request.mode === 'navigate') {
          const offlinePage = await caches.match(new URL('./index.html', self.registration.scope).href);
          if (offlinePage) return offlinePage;
        }
        throw error;
      }
    })());
    return;
  }

  if (requestUrl.hostname === 'api.alquran.cloud') {
    event.respondWith((async () => {
      const cache = await caches.open(API_CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cachedResponse = await cache.match(request);
        if (cachedResponse) return cachedResponse;
        throw error;
      }
    })());
  }
});
