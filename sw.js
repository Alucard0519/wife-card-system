// Bump the version and page marker together for each offline release.
const prefix = 'wife-card-system:' + self.registration.scope + ':';
const version = 'peach-notes-3';
const nameOfCache = prefix + version;
const assets = ['index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const absolute = file => new URL(file, self.registration.scope).href;
self.addEventListener('install', event => event.waitUntil((async () => {
  const responses = await Promise.all(assets.map(async file => {
    const response = await fetch(absolute(file), {cache: 'reload'});
    if (!response.ok || response.redirected) throw Error(file);
    if (file === 'index.html' && !(await response.clone().text()).includes('data-release="' + version + '"')) throw Error('Stale page');
    if (file.endsWith('.png') && !response.headers.get('content-type')?.startsWith('image/png')) throw Error(file);
    if (file.endsWith('.webmanifest')) await response.clone().json();
    return response;
  }));
  const cache = await caches.open(nameOfCache);
  await Promise.all(assets.map((file, i) => cache.put(absolute(file), responses[i])));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== nameOfCache) await caches.delete(key);
  }
})()));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = url.hash = '';
  const file = url.href === absolute('./') ? 'index.html' : assets.find(item => absolute(item) === url.href);
  if (!file) return;
  event.respondWith((async () => {
    const cache = await caches.open(nameOfCache);
    return await cache.match(absolute(file)) || fetch(event.request);
  })());
});
