// Service worker for Bauti · Gym — offline app shell + font caching
const CACHE = 'bauti-gym-v2';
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
  // Only the /gym app (and its fonts) is cached. The worker is registered at
  // the site root, so without this it would also serve stale copies of the
  // portfolio pages.
  const url = new URL(req.url);
  const isGym = url.origin === location.origin && url.pathname.startsWith('/gym');
  const isFont = url.hostname.indexOf('fonts.g') !== -1;
  if (!isGym && !isFont) return;
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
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
