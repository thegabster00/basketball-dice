// Offline support. Pages come from the network first so updates arrive; the stored copy is used only offline.
// Football Dice is on the same address (thegabster00.github.io), so only ever delete this app's own caches (bd-...).
const V = 'bd-v4';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './cash.mp3', './swish.mp3', './rim.mp3', './cheer.mp3'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bd-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// If something else cleared our copy, put it back the next time the app is opened online.
const refill = () => caches.open(V).then(async c => { for (const u of SHELL) if (!(await c.match(u))) await c.add(u).catch(() => {}); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/'))) {
    const net = fetch(url.origin + url.pathname, { cache: 'no-store', credentials: 'same-origin' });
    e.respondWith(net.then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put('./index.html', c)); } return r; })
      .catch(() => caches.match('./index.html')));
    e.waitUntil(net.then(refill).catch(() => {}));
    return;
  }
  // Our icons and sound, the fonts and team logos: stored copy first. Anything else: leave alone.
  if (url.origin !== location.origin && !/(fonts\.(googleapis|gstatic)|a\.espncdn)\.com$/.test(url.hostname)) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); }
    return r;
  })));
});
