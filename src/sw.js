// sw.js - service worker: tine o copie a aplicatiei, ca sa porneasca si fara internet.
// Nu vede datele bugetului: acelea stau in localStorage, unde un service worker nu ajunge.
// vite.config.js pune lista de fisiere si versiunea la build.

const FILES = __FILES__;
const PREFIX = 'cuib-app-'; // andyhatestheworld.github.io e impartit cu alte proiecte: stergem doar ce e al nostru
const CACHE = PREFIX + __VERSION__;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // Pagina: intai reteaua, ca o versiune noua sa apara imediat; fara internet, copia.
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => caches.match('./', { cacheName: CACHE })));
    return;
  }
  // Restul are numele legat de continut, deci copia e mereu buna.
  e.respondWith(caches.match(request, { cacheName: CACHE }).then((hit) => hit ?? fetch(request)));
});
