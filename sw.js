// 인터넷이 끊겨도 앱이 열리게 하는 파일입니다. 식단 기록은 건드리지 않습니다.
const PAGES = 'mamma-pages-v1', FONTS = 'mamma-fonts-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PAGES).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mamma-') && k !== PAGES && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 사이트 파일: 인터넷이 되면 항상 최신 것을 쓰고, 안 되면 저장해 둔 것을 씁니다.
async function fresh(req) {
  const cache = await caches.open(PAGES), key = req.mode === 'navigate' ? './' : req;
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(key, res.clone());
    return res;
  } catch (err) {
    const saved = await cache.match(key);
    if (saved) return saved;
    throw err;
  }
}

// 글꼴: 한 번 받은 것을 계속 씁니다.
async function font(req) {
  const cache = await caches.open(FONTS), saved = await cache.match(req);
  if (saved) return saved;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') await cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) e.respondWith(fresh(e.request));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(font(e.request));
});
