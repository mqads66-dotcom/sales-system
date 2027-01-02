// Keeps the app opening without internet. Database calls are never cached.
const CACHE = 'sales-v1';
const LIBS = ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js', 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'icon.svg', 'manifest.json', ...LIBS])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sales-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate' && u.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), old = await c.match('./');
      const fresh = fetch(r).then(x => { if (x.ok) e.waitUntil(c.put('./', x.clone())); return x; });
      if (!old) return fresh;
      const slow = new Promise(ok => setTimeout(() => ok(old), 5000));
      return Promise.race([fresh.catch(() => old), slow]);
    })());
  } else if (LIBS.includes(r.url) || /(^|\.)(googleapis|gstatic)\.com$/.test(u.hostname) || (u.origin === location.origin && /\.(svg|json)$/.test(u.pathname))) {
    e.respondWith(caches.open(CACHE).then(async c => (await c.match(r.url)) || fetch(r).then(x => { if (x.ok || x.type === 'opaque') e.waitUntil(c.put(r.url, x.clone())); return x; })));
  }
});
