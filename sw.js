const CACHE_NAME = 'program-deposit-cache-v2'; // Naikkan versi cache
const urlsToCache = [
    // App Shell & Manifest
    '/',
    '/manifest.json',
    
    // Ikon Lokal (PENTING)
    '/icon-192.png',
    '/icon-512.png',
    
    // Aset Eksternal (CDN)
    'https://cdn.tailwindcss.com',
    'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
    'https://unpkg.com/@phosphor-icons/web'
];

// 1. Install: Menyimpan aset ke cache
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Opened cache');
                // Penting: fetch() diperlukan untuk aset CDN dan aset lokal
                const cachePromises = urlsToCache.map(url => {
                    // Buat request baru untuk memastikan kita tidak caching response error
                    const request = new Request(url, { mode: 'no-cors' });
                    return fetch(request).then(response => {
                        // Jika respons valid, cache
                        return cache.put(url, response);
                    }).catch(err => {
                        console.warn(`Failed to cache ${url}. It might be offline.`, err);
                    });
                });
                return Promise.all(cachePromises);
            })
            .then(() => self.skipWaiting()) // Aktifkan SW baru segera
    );
});

// 2. Activate: Membersihkan cache lama (jika ada)
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName); // Hapus cache lama
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim()) // Ambil alih kontrol halaman
    );
});

// 3. Fetch: Menyajikan aset dari cache (Cache First Strategy)
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Jika ada di cache, sajikan dari cache
                if (response) {
                    return response;
                }
                
                // Jika tidak ada, coba ambil dari jaringan
                return fetch(event.request).then(
                    networkResponse => {
                        // Jika berhasil, simpan ke cache untuk nanti
                        if (networkResponse && networkResponse.ok) {
                            const responseToCache = networkResponse.clone();
                            caches.open(CACHE_NAME)
                                .then(cache => {
                                    cache.put(event.request, responseToCache);
                                });
                        }
                        return networkResponse;
                    }
                ).catch(error => {
                    // Gagal fetch (offline)
                    console.log('Fetch failed; network offline?', error);
                    // Anda bisa return halaman offline fallback di sini jika punya
                });
            })
    );
});