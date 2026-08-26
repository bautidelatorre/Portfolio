// Service worker for Bauti · Gym — offline app shell + font caching
const CACHE = 'bauti-gym-v1';
const CORE = ['/gym', '/gym.html', '/gym.webmanifest', '/gym-icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          try {
            const url = new URL(req.url);
            if (url.origin === location.origin || url.hostname.indexOf('fonts.g') !== -1) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
          } catch (_) {}
          return res;
        })
        .catch(() => caches.match('/gym'));
    })
  );
});

// Let the page trigger a notification through the SW (works with screen off)
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'notify') {
    self.registration.showNotification(d.title || '⏱ Descanso terminado', {
      body: d.body || '',
      tag: 'gym-rest',
      renotify: true,
      vibrate: [200, 100, 200, 100, 200],
      silent: false,
    });
  }
});
