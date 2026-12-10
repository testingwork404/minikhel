self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(URLS.map(url => new Request(url, { cache:'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('minikhel-') && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/sw.js') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      const path = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
      try { return await fetch(request); }
      catch {
        return (await cache.match(path)) ?? new Response('This page is unavailable offline. Return to the MiniKhel game library at /.', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}});
      }
    }
    return (await cache.match(request)) || fetch(request);
  })());
});
