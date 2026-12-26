/* ============================================================
   الإعلان العام والنظام (يتحكم به المبرمج): شريط إعلان لكل الحسابات،
   وضع القراءة فقط (صيانة) من داخل التطبيق، وتسجيل خروج تلقائي بعد خمول
   ============================================================ */
function sysCfg(){ var s = (DV().system) || {}; return {
  banner: String(s.banner || '').slice(0, 300), kind: s.kind === 'warn' ? 'warn' : (s.kind === 'ok' ? 'ok' : 'info'),
  until: /^\d{4}-\d{2}-\d{2}$/.test(s.until || '') ? s.until : '', readOnly: s.readOnly === 'on',
  roMsg: String(s.roMsg || 'التطبيق في وضع الصيانة: القراءة فقط حالياً.').slice(0, 160), idleMin: rptClamp(s.idleMin, 0, 480, 0) };
}
function sysBannerOn(c){ return !!c.banner && (!c.until || c.until >= today()); }
var _sys_canWrite = canWrite;
canWrite = function(){
  var c; try{ c = sysCfg(); }catch(e){ c = {}; }
  if(c.readOnly && !(typeof isDev === 'function' && isDev())) return false;
  return _sys_canWrite.apply(this, arguments);
};
var _sys_render = render;
render = function(){
  var r = _sys_render.apply(this, arguments);
  try{
    var c = sysCfg(), main = document.getElementById('main'), old = document.getElementById('sysbanner');
    if(old) old.remove();
    if(main && (sysBannerOn(c) || c.readOnly)){
      var bg = c.kind === 'warn' ? '#FBF1DA' : (c.kind === 'ok' ? '#E3F3E8' : '#E6F1F6'), bd = c.kind === 'warn' ? '#9C8247' : (c.kind === 'ok' ? '#2E7D4F' : '#04403F');
      var parts = []; if(sysBannerOn(c)) parts.push(esc(c.banner)); if(c.readOnly) parts.push('🔒 ' + esc(c.roMsg));
      main.insertAdjacentHTML('afterbegin', '<div id="sysbanner" role="status" style="background:' + bg + ';border:1px solid ' + bd + ';border-inline-start:5px solid ' + bd + ';color:#12222A;border-radius:8px;padding:10px 14px;margin:0 0 12px;font-size:14px;line-height:1.7">' + parts.join('<br>') + '</div>');
    }
  }catch(e){}
  return r;
};
var SYS_IDLE = {t: null, last: Date.now()};
function sysIdleArm(){
  var c = sysCfg(); clearInterval(SYS_IDLE.t); SYS_IDLE.t = null;
  if(!c.idleMin || (typeof isDev === 'function' && isDev()) || !(S.me || S.user || (typeof myId === 'function' && myId()))) return;
  SYS_IDLE.t = setInterval(function(){
    if(Date.now() - SYS_IDLE.last > c.idleMin * 60000){ clearInterval(SYS_IDLE.t); SYS_IDLE.t = null; try{ toast('انتهت الجلسة بسبب عدم النشاط'); if(ACT.logout) ACT.logout({}); }catch(e){} }
  }, 30000);
}
['click', 'keydown', 'touchstart', 'pointerdown'].forEach(function(ev){ document.addEventListener(ev, function(){ SYS_IDLE.last = Date.now(); }, {passive: true, capture: true}); });
var _sys_idle_render = render;
render = function(){ var r = _sys_idle_render.apply(this, arguments); try{ sysIdleArm(); }catch(e){} return r; };

function devSystemCard(){
  var c = sysCfg(), opt = function(v, t, cur){ return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + t + '</option>'; };
  return '<form class="card" id="devsystem" novalidate><h2>الإعلان العام والنظام</h2>' +
    '<p class="note">تنطبق على كل الحسابات فور الحفظ. وضع الصيانة يمنع الكتابة من داخل التطبيق فقط؛ الحماية الفعلية للبيانات في الخادم (RLS) مستقلة عنه.</p><div class="cfg">' +
    '<div class="fld" style="grid-column:1/-1"><label>نص الإعلان (يظهر أعلى كل صفحة)</label><textarea name="banner" rows="2" maxlength="300" style="width:100%;font:inherit" placeholder="مثال: غداً الخميس عطلة رسمية — لا حصص.">' + esc(c.banner) + '</textarea></div>' +
    '<div class="fld"><label>نوع الإعلان</label><select name="kind">' + opt('info', 'معلومة (أزرق)', c.kind) + opt('warn', 'تنبيه (ذهبي)', c.kind) + opt('ok', 'خبر سار (أخضر)', c.kind) + '</select></div>' +
    '<div class="fld"><label>يظهر حتى تاريخ (اختياري)</label><input type="date" name="until" value="' + esc(c.until) + '"></div>' +
    '<div class="fld"><label>وضع الصيانة (قراءة فقط)</label><select name="readOnly">' + opt('off', 'مغلق — الاستخدام الطبيعي', c.readOnly ? 'on' : 'off') + opt('on', 'مفعّل — لا أحد غيرك يستطيع الحفظ', c.readOnly ? 'on' : 'off') + '</select></div>' +
    '<div class="fld"><label>رسالة وضع الصيانة</label><input type="text" name="roMsg" maxlength="160" value="' + esc(c.roMsg) + '"></div>' +
    devNumField('idleMin', 'تسجيل خروج تلقائي بعد خمول (دقائق)', c.idleMin || '', '0 أو فارغ = معطّل. لا يشمل حساب المبرمج.', 0, 480) +
    '</div><div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ</button><button type="button" class="btn" data-act="devSystemReset">إزالة الإعلان وإرجاع الافتراضي</button></div></form>';
}
ACT.devSystemReset = function(){
  var d = Object.assign({}, DV()); delete d.system;
  var top = Object.assign({}, S.settings, {dev: d}); delete top.id;
  Data.put('settings', 'main', top).then(function(){ toast('أُرجعت إعدادات النظام'); render(); }, function(e){ toast('فشل الحفظ: ' + errMsg(e)); });
};
document.addEventListener('submit', function(ev){
  if(!ev.target || ev.target.id !== 'devsystem') return;
  ev.preventDefault();
  if(!isDev() || !canWrite()) return;
  var o = {}; new FormData(ev.target).forEach(function(v, k){ o[k] = String(v == null ? '' : v).trim(); });
  var s = {};
  if(o.banner) s.banner = o.banner.slice(0, 300);
  if(o.kind === 'warn' || o.kind === 'ok') s.kind = o.kind;
  if(/^\d{4}-\d{2}-\d{2}$/.test(o.until)) s.until = o.until;
  if(o.readOnly === 'on'){ s.readOnly = 'on'; if(o.roMsg) s.roMsg = o.roMsg.slice(0, 160); }
  var im = rptClamp(o.idleMin, 0, 480, 0); if(im > 0) s.idleMin = im;
  var d = Object.assign({}, DV()); if(Object.keys(s).length) d.system = s; else delete d.system;
  var top = Object.assign({}, S.settings, {dev: d}); delete top.id;
  Data.put('settings', 'main', top).then(function(){ toast('حُفظت الإعدادات — تصل لكل الحسابات'); render(); }, function(e){ toast('فشل الحفظ: ' + errMsg(e)); });
});

/* ---- Excel: علامة مائية في منتصف كل صفحة مطبوعة (إلى جانب الشعارين في الترويسة) ---- */
var _a4_xpExport = xpExport;
xpExport = function(name, sheets, opts){
  return rptWmPng().catch(function(){ return null; }).then(function(w){
    XW.LOGOS.wm = w;
    var p; try{ p = _a4_xpExport(name, sheets, opts); }catch(e){ XW.LOGOS.wm = null; throw e; }
    return p.then(function(r){ XW.LOGOS.wm = null; return r; }, function(e){ XW.LOGOS.wm = null; throw e; });
  });
};
/* ============================================================
   37) الخطوط والمكتبات دون اتصال وبسرعة
   • الـService Worker يحفظ ملفات الخطوط (fonts.gstatic.com) والمكتبات بشكل دائم
   • هنا: طلب تخزين دائم من المتصفح + تسخين الخطوط مرة واحدة (العربي واللاتيني) حتى تعمل دون اتصال
   ============================================================ */
function ofKey(){ return 'fontsWarm:' + (document.documentElement.getAttribute('data-v') || ''); }
function ofHrefs(){
  var o = [];
  Array.prototype.slice.call(document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"]')).forEach(function(l){
    var h = l.getAttribute('href'); if(h && o.indexOf(h) < 0) o.push(h);
  });
  return o;
}
function ofWarm(){
  try{
    if(!navigator.onLine || !navigator.serviceWorker || !navigator.serviceWorker.controller || !window.fetch) return;
    var hrefs = ofHrefs(), done = {}, sig = hrefs.join('|');
    try{ done = JSON.parse(localStorage.getItem('fontsWarmDone') || '{}') || {}; }catch(e){ done = {}; }
    var todo = hrefs.filter(function(h){ return !done[h]; });
    if(!todo.length) return;
    var chain = Promise.resolve();
    todo.forEach(function(h){
      chain = chain.then(function(){
        return fetch(h, {mode:'cors'}).then(function(r){ return r.ok ? r.text() : ''; }).then(function(css){
          if(!css) return;
          var urls = [];
          css.replace(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{[^}]*?url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g, function(_, sub, u){
            if((sub === 'arabic' || sub === 'latin') && urls.indexOf(u) < 0) urls.push(u);
            return '';
          });
          if(!urls.length) css.replace(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g, function(_, u){ if(urls.indexOf(u) < 0 && urls.length < 24) urls.push(u); return ''; });
          var p = Promise.resolve();
          urls.forEach(function(u){ p = p.then(function(){ return fetch(u, {mode:'cors'}).then(function(r){ return r.arrayBuffer(); }).catch(function(){}); }); });
          return p.then(function(){ done[h] = 1; try{ localStorage.setItem('fontsWarmDone', JSON.stringify(done)); }catch(e){} });
        }).catch(function(){});
      });
    });
  }catch(e){}
}
function ofInit(){
  try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function(){}); }catch(e){}
  var go = function(){ setTimeout(ofWarm, 2500); };
  if(navigator.serviceWorker && !navigator.serviceWorker.controller){
    navigator.serviceWorker.addEventListener('controllerchange', go);
  }
  if(document.readyState === 'complete') go(); else window.addEventListener('load', go);
  window.addEventListener('online', function(){ setTimeout(ofWarm, 1500); });
}
ofInit();
