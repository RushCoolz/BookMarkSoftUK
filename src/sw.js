/* Opens the app without internet. The list of files is filled in by the build. */
const NAME = 'bookmarksoft-__ID__', FILES = __FILES__;
const page = () => caches.match('./', { cacheName: NAME });
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('bookmarksoft-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // Weather is never kept here, so it can never look new when it is old.
  if (r.mode === 'navigate') {
    // The newest version first. On a slow line the kept one opens after two seconds.
    e.respondWith(new Promise((done) => { const t = setTimeout(() => page().then((p) => p && done(p)), 2000); fetch(r).then((x) => { clearTimeout(t); done(x.ok ? x : page().then((p) => p || x)); }, () => { clearTimeout(t); page().then((p) => done(p || Response.error())); }); }));
    return;
  }
  if (!u.pathname.includes('/assets/') && !/\.(png|webmanifest)$/.test(u.pathname)) return;
  e.respondWith(caches.open(NAME).then(async (c) => (await c.match(r)) || fetch(r).then((x) => { if (x.ok && !(x.headers.get('content-type') || '').includes('text/html')) c.put(r, x.clone()); return x; })));
});
