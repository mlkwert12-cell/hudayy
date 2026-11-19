/* غيّر رقم النسخة عند كل رفع جديد ليصل التحديث للمستخدمين */
const VERSION = 'v55';
const CACHE = 'anwar-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () { /* ملف مفقود لا يُفشل التثبيت */ }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf('anwar-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;            // لا نتدخل في Supabase ولا المكتبات الخارجية
  if (r.mode === 'navigate') {                          // الصفحة: النسخة المحفوظة فوراً (فتح سريع) وتُحدَّث في الخلفية؛ دون نسخة محفوظة نستعمل الشبكة
    e.respondWith(caches.match('index.html').then(function (hit) {
      var net = fetch(r).then(function (res) {
        if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put('index.html', cp); }); }
        return res;
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net.catch(function () { return caches.match('index.html'); });
    }));
    return;
  }
  e.respondWith(caches.match(r).then(function (hit) {
    return hit || fetch(r).then(function (res) {
      if (res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); }
      return res;
    });
  }));
});

/* ===== إشعارات Web Push ===== */
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'حلقات أنوار الهداية', body: e.data ? e.data.text() : '' }; }
  var title = d.title || 'حلقات أنوار الهداية';
  e.waitUntil(
    self.registration.showNotification(title, {
      body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag,
      icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar',
      vibrate: [200, 100, 200, 100, 400], data: { url: d.url || '' }
    }).then(function () { return self.clients.matchAll({ type: 'window' }); })
      .then(function (cs) { cs.forEach(function (c) { c.postMessage({ type: 'push' }); }); })
  );
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if ('focus' in cs[i]) { cs[i].postMessage({ type: 'nav', url: url }); return cs[i].focus(); }
    }
    return self.clients.openWindow('./' + (url || ''));
  }));
});
