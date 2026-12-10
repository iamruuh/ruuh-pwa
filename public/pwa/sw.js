// RUUH service worker: shows an offline page when there's no connection.
// It never caches your pages or files, so updates always show right away.
// Change VERSION whenever you edit offline.html.
const VERSION = 'v1';
const CACHE = `ruuh-${VERSION}`;
const OFFLINE = '/pwa/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE, { cache: 'reload' })))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith((async () => {
    try {
      const preload = await event.preloadResponse;
      if (preload) return preload;
      return await fetch(event.request);
    } catch (err) {
      return (await caches.match(OFFLINE)) || Response.error();
    }
  })());
});
