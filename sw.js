/* غيّر رقم النسخة عند كل رفع جديد ليصل التحديث للمستخدمين */
const VERSION = 'v114';
const CACHE = 'fursan-' + VERSION;
const FONTS = 'fursan-fonts';   // الخطوط: تُحفظ بشكل دائم ولا تُحذف مع تحديث النسخة
const LIBS = 'fursan-libs';     // مكتبات CDN (Supabase وExcel…): تعمل دون اتصال بعد أول تحميل
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-app-192.png', 'wm.png', 'brand/fursan_bg.jpg', 'brand/fursan_pattern_light.png', 'brand/fursan_pattern_dark.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* ملف مفقود لا يُفشل التثبيت */ }); })); }).then(function () { return self.skipWaiting(); }));
});
// ننقل الخطوط والمكتبات المحفوظة بالاسم القديم قبل حذفه، كي يبقى العمل دون اتصال
function moveCache(from, to) {
  return caches.has(from).then(function (yes) {
    if (!yes) return;
    return caches.open(from).then(function (a) {
      return caches.open(to).then(function (b) {
        return a.keys().then(function (reqs) {
          return Promise.all(reqs.map(function (q) { return a.match(q).then(function (res) { return res && b.put(q, res); }); }));
        });
      });
    }).then(function () { return caches.delete(from); });
  }).catch(function () { /* إن تعذّر النقل يبقى القديم للمحاولة القادمة */ });
}
self.addEventListener('activate', function (e) {
  e.waitUntil(
    Promise.all([moveCache('anwar-fonts', FONTS), moveCache('anwar-libs', LIBS)]).then(function () { return caches.keys(); }).then(function (ks) {
      return Promise.all(ks.filter(function (k) {
        var oldShell = k.indexOf('anwar-v') === 0, stale = k.indexOf('fursan-') === 0 && k !== CACHE && k !== FONTS && k !== LIBS;
        return oldShell || stale;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) {
    var h = u.hostname, store = null, swr = false;
    if (h === 'fonts.googleapis.com') { store = FONTS; swr = true; }       // ملف CSS: من المحفوظ فوراً وتحديث بالخلفية
    else if (h === 'fonts.gstatic.com') { store = FONTS; }                  // ملفات الخطوط: من المحفوظ دائماً (لا تتغيّر)
    else if (h === 'cdnjs.cloudflare.com' || h === 'cdn.jsdelivr.net' || h === 'unpkg.com') { store = LIBS; swr = true; }
    if (!store) return;                                                     // لا نتدخل في Supabase وغيره
    e.respondWith(caches.open(store).then(function (c) {
      return c.match(r).then(function (hit) {
        var usable = hit && !(hit.type === 'opaque' && r.mode === 'cors');
        var get = function () {
          return fetch(r).then(function (res) {
            if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone());
            return res;
          });
        };
        if (usable) { if (swr) e.waitUntil(get().catch(function () {})); return hit; }   // الخطوط لا تتغيّر: لا طلب شبكة إطلاقاً
        return get();
      });
    }));
    return;
  }
  if (u.pathname.indexOf('/api/') === 0) return;        // وسيط الكتب: لا نحفظه في الذاكرة
  if (r.mode === 'navigate' && /(\/|\/index\.html)$/.test(u.pathname)) {                          // الصفحة: النسخة المحفوظة فوراً (فتح سريع) وتُحدَّث في الخلفية؛ دون نسخة محفوظة نستعمل الشبكة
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
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'فرسان الأمة', body: e.data ? e.data.text() : '' }; }
  var title = d.title || 'فرسان الأمة';
  e.waitUntil(
    self.registration.showNotification(title, {
      body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag,
      icon: 'icon-app-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar',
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
