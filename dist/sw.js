const SCOPE = self.registration.scope;
const CACHE_PREFIX = 'caveat-red:' + SCOPE + ':';
const CACHE = CACHE_PREFIX + 'v1.0.1-offline.7';
const SHELL = ['./', './index.html', './analytics.js', './analytics.css', './workspace.js', './assets/annotation.svg', './assets/app-icon.svg', './assets/apple-touch-icon.png', './manifest.webmanifest', './assets/favicon-32.png', './assets/icon-192.png', './assets/icon-512.png'];
const SHELL_URLS = new Set(SHELL.map(path => new URL(path, SCOPE).href));
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map(file => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  const url = new URL(request.url);
  url.search = '';
  if (!SHELL_URLS.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.href)) || fetch(request);
  })());
});
