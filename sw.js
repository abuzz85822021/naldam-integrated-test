// Naldam V79: prevent legacy screens from being served from old app caches.
const CACHE = 'naldam-v188-original-header-refresh-20261224';
const OFFLINE = ['./index.html'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(OFFLINE)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('naldam-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  // Always fetch current app code and content from the server, never serve old cached UI.
  event.respondWith(fetch(request, {cache: 'no-store'}).catch(async () => {
    if (request.mode === 'navigate') return (await caches.match('./index.html')) || Response.error();
    return (await caches.match(request)) || Response.error();
  }));
});
