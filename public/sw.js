// Minimal Service Worker for PWA installation
const CACHE_NAME = 'jws-remote-v1';
const ASSETS_TO_CACHE = [
    '/remote',
    '/manifest.json',
    '/alGaffar.png',
    '/vite.svg'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then((response) => {
            return response || fetch(event.request);
        })
    );
});
