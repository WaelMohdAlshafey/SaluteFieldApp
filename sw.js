const CACHE = 'salute-v27';

const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './app.js?v=27'
];

self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE)
            .then(c => c.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    const url = new URL(e.request.url);

    // API calls: never cached
    if (url.hostname === 'saluteonline.runasp.net') return;

    // Network-first for HTML/JS so GitHub updates appear immediately
    if (url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('.js')) {
        e.respondWith(
            fetch(e.request)
                .then(resp => {
                    const clone = resp.clone();
                    caches.open(CACHE).then(c => c.put(e.request, clone));
                    return resp;
                })
                .catch(() => caches.match(e.request))
        );
        return;
    }

    // CDN / static assets: cache-first
    e.respondWith(
        caches.match(e.request).then(cached => {
            if (cached) return cached;
            return fetch(e.request).then(resp => {
                if (resp.status === 200) {
                    const clone = resp.clone();
                    caches.open(CACHE).then(c => c.put(e.request, clone));
                }
                return resp;
            });
        })
    );
});
