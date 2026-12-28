/* Offline-Betrieb: Mit Internet kommt immer die neueste Version, ohne Internet (oder bei schlechtem Empfang) die gespeicherte. */
const CACHE = 'fuenfersplit-v1';
const FILES = ['./', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('fuenfersplit-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const page = req.mode === 'navigate', key = page ? './' : req;
  const net = fetch(req.url, {cache:'no-cache'}).then(async res => {
    if (!res.ok) throw new Error('Antwort ' + res.status);
    await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  ev.waitUntil(net.catch(() => {}));
  ev.respondWith((async () => {
    const old = await caches.match(key, {cacheName: CACHE});
    if (!old) return net;
    if (!page) return old;
    // Seite: höchstens 3 Sekunden auf das Internet warten
    const wait = new Promise(done => setTimeout(() => done(old), 3000));
    return Promise.race([net.catch(() => old), wait]);
  })());
});
