/* Offline copy of the portfolio.
   Registered only when the site runs as a home-screen app (or with ?offline in the address).
   The page itself downloads every file listed in /offline.json into the cache "zj-offline";
   this worker answers from that cache when there is no connection.
   - pages, scripts and styles: network first, cached copy when offline
   - pictures, fonts, videos, PDFs: cached copy first (videos answered in byte ranges) */
const CACHE = 'zj-offline';
const FRESH = /\.(js|css|json|webmanifest)$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const keyOf = (url, doc) => {
  let p = url.pathname;
  if (doc && !p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/';
  return url.origin + p;
};

async function fromCache(key) {
  const c = await caches.open(CACHE);
  return c.match(key, { ignoreSearch: true });
}

async function networkFirst(req, key, doc) {
  try {
    const res = await fetch(req);
    if (res.ok || !doc) return res;
    throw new Error(String(res.status));
  } catch (e) {
    const hit = await fromCache(key) || (doc ? await fromCache(self.location.origin + '/') : null);
    if (hit) return hit;
    throw e;
  }
}

async function ranged(res, range) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range || '') || [];
  const size = buf.byteLength;
  let start = m[1] ? Number(m[1]) : 0, end = m[2] ? Number(m[2]) : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}

async function cacheFirst(req, key) {
  const hit = await fromCache(key);
  if (hit) {
    const range = req.headers.get('range');
    return range ? ranged(hit, range) : hit;
  }
  return fetch(req);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname === '/sw.js' || url.pathname === '/offline.json') return;
  const doc = req.mode === 'navigate' || req.destination === 'document';
  const key = keyOf(url, doc);
  e.respondWith(doc || FRESH.test(url.pathname) ? networkFirst(req, key, doc) : cacheFirst(req, key));
});
