// 세무ONE 의견함(휴대폰) — 알림 받기와 화면 파일 저장. 의견 내용·열쇠는 저장하지 않음
var C = 'semuone-fb-1', FILES = ['./', 'index.html', 'fbadmin.js', 'fb.webmanifest', 'fb-192.png', 'fb-512.png', 'fb-180.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(C).then(function (x) { x.put(e.request, c); }); return r; }, function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: '세무ONE 새 의견', body: '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '세무ONE 새 의견', { body: d.body || '', tag: d.tag || 'fb', icon: 'fb-192.png', badge: 'fb-192.png', data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var u = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    for (var i = 0; i < l.length; i++) if ('focus' in l[i]) { l[i].navigate(u).catch(function () { }); return l[i].focus(); }
    return self.clients.openWindow(u);
  }));
});
