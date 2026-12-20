// Salute Field App — Service Worker v22
// Caches the app shell + CDN libs. API calls always go to the network.

const CACHE = 'salute-v22';

const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './app.js?v=22',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js',
    'https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js'
];

self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE)
            .then(c => c.addAll(ASSETS))
            .then(() => self.skipWaiting())
            .catch(err => console.warn('SW pre-cache partial failure (will retry at runtime):', err))
    );
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys.filter(k => k !== CACHE).map(k => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;

    const url = new URL(e.request.url);

    // ---- API calls: never cached, always network ----
    if (url.hostname === 'saluteonline.runasp.net') return;

    // ---- Navigation requests: serve index.html when offline ----
    if (e.request.mode === 'navigate') {
        e.respondWith(
            caches.match('./index.html').then(cached => cached || fetch(e.request))
        );
        return;
    }

    // ---- External CDN: cache-first, fall back to network ----
    if (url.origin !== location.origin) {
        e.respondWith(
            caches.match(e.request).then(cached => {
                if (cached) return cached;
                return fetch(e.request).then(resp => {
                    if (resp && resp.status === 200) {
                        const clone = resp.clone();
                        caches.open(CACHE).then(c => c.put(e.request, clone));
                    }
                    return resp;
                });
            })
        );
        return;
    }

    // ---- Same-origin static assets: cache-first, then network ----
    e.respondWith(
        caches.match(e.request).then(cached => {
            if (cached) return cached;
            return fetch(e.request).then(resp => {
                if (resp && resp.status === 200) {
                    const clone = resp.clone();
                    caches.open(CACHE).then(c => c.put(e.request, clone));
                }
                return resp;
            }).catch(() => caches.match('./index.html'));
        })
    );
});
