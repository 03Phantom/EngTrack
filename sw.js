const CACHE_NAME = 'studygrid-shell-v2';
const APP_SHELL = ['./', './index.html', './manifest.json'];
const FIREBASE_CDN_PREFIX = 'https://www.gstatic.com/firebasejs/';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const bypass = ['firestore.googleapis.com', 'identitytoolkit.googleapis.com', 'securetoken.googleapis.com', 'accounts.google.com', 'www.googleapis.com', 'script.google.com', 'script.googleusercontent.com'];
  if (bypass.some((h) => url.hostname === h || url.hostname.endsWith('.' + h))) return;

  if (request.url.startsWith(FIREBASE_CDN_PREFIX)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((res) => {
        if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put(request, res.clone()));
        return res;
      }))
    );
    return;
  }

  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(request).then((res) => {
        if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put('./index.html', res.clone()));
        return res;
      }).catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        const net = fetch(request).then((res) => {
          if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put(request, res.clone()));
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
  }
});
