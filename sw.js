const STATIC_CACHE = 'coffee-static-v1';
const RUNTIME_CACHE = 'coffee-runtime-v1';

const PRECACHE_URLS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './coffee.jpg',
    './manifest.json',
    './offline.html'
];
self.addEventListener('install', (event) => {
    console.log('SW: install');
    event.waitUntil(
        caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
    );
    self.skipWaiting();
});
self.addEventListener('activate', (event) => {
    console.log('SW: activate');
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE)
                    .map((k) => caches.delete(k))
            )
        )
    );
    self.clients.claim();
});
self.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'skipWaiting') {
        self.skipWaiting();
    }
});
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const accept = event.request.headers.get('accept') || '';
    const isHTML = accept.includes('text/html');

    if (isHTML) {
        event.respondWith(networkFirstHTML(event.request));
        return;
    }

    event.respondWith(cacheFirstAsset(event.request));
});

async function networkFirstHTML(request) {
    try {
        const networkResponse = await fetch(request);
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(request, networkResponse.clone());

        return networkResponse;
    } catch (e) {
        const cached = await caches.match(request);
        return cached || caches.match('./offline.html');
    }
}

async function cacheFirstAsset(request) {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
        const networkResponse = await fetch(request);
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(request, networkResponse.clone());

        return networkResponse;
    } catch (e) {
        return new Response('Офлайн, ресурс не доступний', {
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
    }
}
self.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'skipWaiting') {
        self.skipWaiting();
    }
});

async function sendOrderMock() {
    await new Promise((r) => setTimeout(r, 800));

    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    clients.forEach((client) => client.postMessage('Замовлення відправлено!'));
}
