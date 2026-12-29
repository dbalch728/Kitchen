'use strict';
// Keeps a copy of the app on the device so it opens without a signal. Items are not stored
// here, and requests to other sites (the relay, Kroger's pictures) are never touched.
// VERSION must match APP_VERSION in app.js: changing it is what tells devices to update.
const VERSION = '2.23.0';
const CACHE = 'kitchen-' + VERSION;
const READER = 'kitchen-reader'; // the barcode reader: large, seldom changes, kept from its first use
const PAGE = './';
const SCRIPT = 'app.js?v=' + VERSION;
const FILES = [PAGE, SCRIPT, 'app.css?v=' + VERSION, 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  // Every file is fetched before any is kept, so a device never holds half of a version.
  const got = await Promise.all(FILES.map(async (f) => {
    const res = await fetch(new Request(f, { cache: 'reload' }));
    if (!res.ok) throw new Error('Missing file: ' + f);
    return res;
  }));
  // While an update is being published, old files can still be handed out. Those are refused,
  // and the next check tries again.
  const page = await got[0].clone().text();
  const script = await got[1].clone().text();
  if (!page.includes(SCRIPT) || !script.includes(`APP_VERSION = '${VERSION}'`)) throw new Error('The files are not all of one version yet.');
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map((f, i) => cache.put(f, got[i])));
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith('kitchen-') && name !== CACHE && name !== READER) await caches.delete(name);
  }
  await self.clients.claim();
})()));

// The app asks for this when "Update now" or "Reload app" is tapped.
self.addEventListener('message', (e) => { if (e.data === 'use-now') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  const home = new URL(self.registration.scope);
  if (req.method !== 'GET' || url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return;
  const file = url.pathname.slice(home.pathname.length);
  if (req.mode === 'navigate') {
    if (file === '' || file === 'index.html') e.respondWith(saved(PAGE, req));
  } else if (/^zxing[-_]reader\.(js|wasm)$/.test(file)) {
    e.respondWith(reader(req));
  } else {
    e.respondWith(saved(req, req));
  }
});

async function saved(key, req) {
  const hit = await (await caches.open(CACHE)).match(key);
  return hit || fetch(req);
}

async function reader(req) {
  const cache = await caches.open(READER);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    await cache.delete(req, { ignoreSearch: true }); // an earlier version of the same file
    await cache.put(req, res.clone());
  }
  return res;
}
