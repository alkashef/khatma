// Network first, so updates arrive immediately; the cache only serves when offline.
const CACHE = 'khatma-v2';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/app.js', '/config.js', '/style.css?v=2'])));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const ours = url.origin === location.origin || url.hostname.startsWith('fonts.g');
  if (e.request.method !== 'GET' || !ours || url.pathname.startsWith('/__/')) return;
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});

// Notifications. Nothing sends them yet.
self.addEventListener('push', e => {
  const { title = 'ختمة', body = '', tag, url = '/' } = e.data?.json().data || {};
  e.waitUntil(self.registration.showNotification(title, { body, tag, icon: '/icon-192.png', lang: 'ar', dir: 'rtl', data: { url } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data.url, location.origin).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async ([open]) => {
    if (!open) return clients.openWindow(url);
    await open.focus();
    return open.navigate(url);
  }));
});
