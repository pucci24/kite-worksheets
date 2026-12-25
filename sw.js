// Keeps one complete copy of Kite on the device, so it opens offline and never mixes
// files from two versions. VERSION and FILES are written by tools/stamp.mjs.
const VERSION = '784e7b1a7e';
const FILES = ["./","js/app.js","js/art.js","js/config.js","js/fill.js","js/live.js","js/plans.js","js/progress.js","js/store.js","js/widgets.js","js/worksheets.js","css/styles.css","vendor/peerjs.min.js","vendor/qrcode.js","fonts/atkinson-hyperlegible-latin-400-italic.woff2","fonts/atkinson-hyperlegible-latin-400-normal.woff2","fonts/atkinson-hyperlegible-latin-700-normal.woff2","fonts/grandstander-latin-500-normal.woff2","fonts/grandstander-latin-700-normal.woff2","fonts/grandstander-latin-800-normal.woff2","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","manifest.webmanifest"];
const CACHE = `kite-${VERSION}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kite-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data === 'activate') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const want = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(want, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
