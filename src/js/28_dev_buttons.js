/* ============================================================
   33_dev_buttons.js — إعدادات أي زر بالضغطة الطويلة (للمبرمج فقط)
   • اضغط مطولاً (أو انقر بالزر الأيمن على الحاسوب) على أي زر في التطبيق ← تفتح ورقة إعدادات هذا الزر:
       - الإخفاء: عن الجميع / عن أدوار محددة (معلم، مشرف، ...) / عن مستخدمين بعينهم.
       - الحجم: عادي / صغير / كبير.   - الموضع: أول / آخر، أو «تحريك بالسحب» مباشرة إلى مكانه الجديد.
       - قائمة منسدلة: دمج الزر مع أزرار أخرى تحت قائمة باسم تختاره.
       - تثبيت الزر في القائمة الأمامية (الجانبية).
   • الإعداد يُحفظ في settings.dev.btn = { مفتاح_الزر: {...} } ويسري على كل الحسابات (الخادم يمنع غير المبرمج من تغييره: SQL 32).
   • مفتاح الزر = اسم الإجراء data-act + (اختيارياً) قيمة data-v/data-t... فيفرّق بين أزرار القائمة المختلفة.
   ============================================================ */
var DB = {cur:null, drag:null, timer:null, fired:0, obs:null, busy:false, raf:0, uidCls:''};
var DB_KEYRX = /^[A-Za-z0-9_]+(\|[a-z]+=[\w.-]{1,40})?$/;
var DB_DISC = ['data-v','data-t','data-tab','data-view','data-k','data-mode'];
var DB_ROLES = [['teacher','المعلم'],['cs','مشرف المركز'],['rm','مدير المنطقة'],['am','المدير'],['gm','المدير العام'],['student','الطالب'],['parent','ولي الأمر']];
function dbBtn(){ var b = DV().btn; return (b && typeof b==='object' && !Array.isArray(b)) ? b : {}; }
function dbKey(el){
  var a = el && el.getAttribute && el.getAttribute('data-act'); if(!a || !/^[A-Za-z0-9_]+$/.test(a)) return null;
  var d = '';
  DB_DISC.some(function(n){ var v = el.getAttribute(n); if(v!=null && /^[\w.-]{1,40}$/.test(v)){ d = n.slice(5)+'='+v; return true; } return false; });
  return a + (d ? '|'+d : '');
}
function dbSel(key){
  var p = key.split('|'), s = '[data-act="'+p[0]+'"]';
  if(p[1]){ var q = p[1].split('='); s += '[data-'+q[0]+'="'+q[1]+'"]'; }
  return s;
}
function dbLabel(el){ return String(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,40) || el.getAttribute('title') || el.getAttribute('data-act'); }
/* تنظيف إعداد زر واحد (يُستعمل أيضاً لاقتراحات المساعد) */
function dbCleanCfg(c){
  if(!c || typeof c!=='object') return null;
  var o = {};
  if(c.h==='all') o.h = 'all';
  else if(Array.isArray(c.h)){ var rs = c.h.filter(function(r){ return DB_ROLES.some(function(x){return x[0]===r;}); }); if(rs.length) o.h = rs.filter(function(r,i){return rs.indexOf(r)===i;}); }
  if(Array.isArray(c.hu)){ var us = c.hu.map(String).filter(function(u){ return /^[0-9a-f-]{8,40}$/i.test(u); }).slice(0,30); if(us.length) o.hu = us; }
  if(c.z==='sm' || c.z==='lg') o.z = c.z;
  if(c.p==='first' || c.p==='last') o.p = c.p;
  if(typeof c.b==='string' && DB_KEYRX.test(c.b)) o.b = c.b;
  if(typeof c.g==='string'){ var g = c.g.replace(/[<>"'&]/g,'').trim().slice(0,30); if(g) o.g = g; }
  if(c.pin) o.pin = 1;
  return Object.keys(o).length ? o : null;
}
function dbCleanMap(m){
  var out = {}; if(!m || typeof m!=='object') return out;
  Object.keys(m).slice(0,200).forEach(function(k){ if(DB_KEYRX.test(k)){ var c = dbCleanCfg(m[k]); if(c) out[k] = c; } });
  return out;
}

/* ---------- CSS: الإخفاء والحجم ---------- */
function dbCss(btn){
  var o = '';
  Object.keys(btn||{}).forEach(function(k){
    if(!DB_KEYRX.test(k)) return;
    var c = dbCleanCfg(btn[k]); if(!c) return;
    var s = dbSel(k);
    if(c.h==='all'){ o += 'body:not(.role-admin) '+s+'{display:none!important}body.role-admin '+s+'{outline:1px dashed #9C8247;outline-offset:1px;opacity:.55}'; }
    else if(c.h){ var rl = c.h.map(function(r){ return 'body.role-'+r+' '+s; }).join(','); o += rl+'{display:none!important}'; }
    if(c.hu){ o += c.hu.map(function(u){ return 'body.uid-'+u+':not(.role-admin) '+s; }).join(',')+'{display:none!important}'; }
    if(c.z==='sm') o += s+'{padding:4px 9px!important;font-size:12px!important}';
    else if(c.z==='lg') o += s+'{padding:14px 22px!important;font-size:18px!important}';
  });
  return o;
}
var _devThemeCss_p28 = devThemeCss;
devThemeCss = function(){ return String(_devThemeCss_p28.apply(this, arguments) || '') + dbCss(dbBtn()); };

/* ---------- الترتيب + القوائم المنسدلة (DOM) ---------- */
function dbVisible(el){ try{ return getComputedStyle(el).display !== 'none'; }catch(e){ return true; } }
function dbApply(){
  if(DB.busy) return; DB.busy = true;
  try{
    var btn = dbBtn(), keys = Object.keys(btn).filter(function(k){ return DB_KEYRX.test(k); });
    // 1) الترتيب
    keys.forEach(function(k){
      var c = dbCleanCfg(btn[k]); if(!c || (!c.p && !c.b)) return;
      [].forEach.call(document.querySelectorAll(dbSel(k)), function(el){
        if(el.closest('.dev-dd-m') || el.closest('#devbtnsheet') || el.closest('#devdragbar')) return;
        var par = el.parentNode; if(!par) return;
        if(c.b){
          var sib = [].filter.call(par.children, function(x){ return x!==el && x.matches && x.matches(dbSel(c.b)); })[0];
          if(sib && el.nextElementSibling !== sib) par.insertBefore(el, sib);
        } else if(c.p==='first'){ if(par.firstElementChild !== el) par.insertBefore(el, par.firstElementChild); }
        else if(c.p==='last'){ if(par.lastElementChild !== el) par.appendChild(el); }
      });
    });
    // 2) القوائم المنسدلة
    var groups = {};
    keys.forEach(function(k){ var c = dbCleanCfg(btn[k]); if(c && c.g){ (groups[c.g] = groups[c.g] || []).push(k); } });
    Object.keys(groups).forEach(function(g){
      var byParent = [];
      groups[g].forEach(function(k){
        [].forEach.call(document.querySelectorAll(dbSel(k)), function(el){
          if(el.closest('#devbtnsheet') || el.closest('#devdragbar')) return;
          var dd = el.closest('.dev-dd'); if(dd && dd.getAttribute('data-g')===g) return;     // داخل قائمتها بالفعل
          var par = el.parentNode, rec = byParent.filter(function(r){ return r.par===par; })[0];
          if(!rec){ rec = {par:par, els:[]}; byParent.push(rec); }
          rec.els.push(el);
        });
      });
      byParent.forEach(function(r){
        var dd = [].filter.call(r.par.children, function(x){ return x.classList && x.classList.contains('dev-dd') && x.getAttribute('data-g')===g; })[0];
        if(!dd){
          dd = document.createElement('div'); dd.className = 'dev-dd'; dd.setAttribute('data-g', g);
          var b = document.createElement('button'); b.type = 'button'; b.className = 'btn dev-dd-b'; b.textContent = g + ' ▾';
          var m = document.createElement('div'); m.className = 'dev-dd-m';
          dd.appendChild(b); dd.appendChild(m);
          r.par.insertBefore(dd, r.els[0]);
        }
        var menu = dd.querySelector('.dev-dd-m');
        r.els.forEach(function(el){ menu.appendChild(el); });
      });
    });
    // إخفاء القائمة إذا كانت كل أزرارها مخفية لهذا الدور
    [].forEach.call(document.querySelectorAll('.dev-dd'), function(dd){
      var ch = [].slice.call(dd.querySelectorAll('.dev-dd-m > *'));
      dd.style.display = (ch.length && ch.every(function(x){ return !dbVisible(x); })) ? 'none' : '';
    });
  }catch(e){ console.error('devbtn apply', e); }
  finally{ DB.busy = false; try{ if(DB.obs) DB.obs.takeRecords(); }catch(e){} }
}
function dbSchedule(){ if(DB.raf) return; DB.raf = requestAnimationFrame(function(){ DB.raf = 0; dbApply(); }); }
function dbObserve(){
  if(DB.obs || !window.MutationObserver || !document.body) return;
  DB.obs = new MutationObserver(function(){ if(!DB.busy && (Object.keys(dbBtn()).length || document.querySelector('.dev-dd'))) dbSchedule(); });
  DB.obs.observe(document.body, {childList:true, subtree:true});
}
function dbUid(){
  try{
    var id = (typeof SB!=='undefined' && SB.user && SB.user.id) ? String(SB.user.id) : '';
    if(DB.uidCls !== id && document.body){
      if(DB.uidCls) document.body.classList.remove('uid-'+DB.uidCls);
      if(/^[0-9a-f-]{8,40}$/i.test(id)) document.body.classList.add('uid-'+id);
      DB.uidCls = id;
    }
  }catch(e){}
}
var _render_p28 = render;
render = function(){ dbUid(); dbObserve(); var r = _render_p28.apply(this, arguments); dbSchedule(); return r; };
/* فتح/إغلاق القوائم المنسدلة */
document.addEventListener('click', function(ev){
  var b = ev.target.closest && ev.target.closest('.dev-dd-b');
  [].forEach.call(document.querySelectorAll('.dev-dd.open'), function(d){ if(!b || d!==b.parentNode) d.classList.remove('open'); });
  if(b){ b.parentNode.classList.toggle('open'); ev.stopPropagation(); return; }
  var it = ev.target.closest && ev.target.closest('.dev-dd-m');
  if(it) setTimeout(function(){ var d = it.parentNode; if(d) d.classList.remove('open'); }, 0);
}, true);
(function(){
  var st = document.createElement('style'); st.id = 'devbtncss';
  st.textContent = '.dev-dd{position:relative;display:inline-block}.dev-dd-m{display:none;position:absolute;inset-inline-start:0;top:100%;z-index:60;min-width:170px;background:var(--surface,#fff);color:var(--ink,#12222A);border:1px solid var(--line,#ccc);border-radius:12px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,.18);flex-direction:column;gap:4px;margin-top:4px}'+
    '.dev-dd.open .dev-dd-m{display:flex}.dev-dd-m>*{width:100%;text-align:start}.side .dev-dd{display:block}.side .dev-dd-m{position:static;box-shadow:none;border:0;background:transparent;margin:0;padding:0 8px;color:inherit}'+
    'body.role-admin [data-act]{-webkit-touch-callout:none}.dev-dragging{outline:2px dashed #04403F;outline-offset:2px;touch-action:none;cursor:grabbing}.dev-droptgt{box-shadow:0 0 0 3px #9C8247 inset}'+
    '#devdragbar{position:fixed;top:0;inset-inline:0;z-index:100001;background:#04403F;color:#fff;padding:10px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:14px}';
  document.head.appendChild(st);
})();

/* ---------- الضغطة الطويلة ---------- */
function dbTarget(ev){
  var el = ev.target && ev.target.closest && ev.target.closest('[data-act]');
  if(!el || el.closest('#devbtnsheet') || el.closest('#devdragbar')) return null;
  return dbKey(el) ? el : null;
}
document.addEventListener('pointerdown', function(ev){
  if(!isDev() || DB.drag || ev.button>0) return;
  var el = dbTarget(ev); if(!el) return;
  var x0 = ev.clientX, y0 = ev.clientY;
  clearTimeout(DB.timer);
  var move = function(e){ if(Math.abs(e.clientX-x0)>10 || Math.abs(e.clientY-y0)>10) stop(); };
  var stop = function(){ clearTimeout(DB.timer); document.removeEventListener('pointermove', move, true); document.removeEventListener('pointerup', stop, true); document.removeEventListener('pointercancel', stop, true); };
  document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', stop, true); document.addEventListener('pointercancel', stop, true);
  DB.timer = setTimeout(function(){ stop(); DB.fired = Date.now(); try{ navigator.vibrate && navigator.vibrate(18); }catch(e){} dbOpenSheet(el); }, 600);
}, true);
/* بلع نقرة الرفع بعد الضغطة الطويلة + منع قائمة المتصفح */
window.addEventListener('click', function(ev){ if(DB.fired && Date.now()-DB.fired < 700){ ev.preventDefault(); ev.stopImmediatePropagation(); DB.fired = 0; } }, true);
document.addEventListener('contextmenu', function(ev){
  if(!isDev()) return;
  var el = dbTarget(ev); if(!el) return;
  ev.preventDefault();
  if(!DB.fired || Date.now()-DB.fired > 700){ DB.fired = Date.now(); dbOpenSheet(el); }
}, true);

/* ---------- ورقة الإعدادات ---------- */
function dbPinInfo(el){
  var bad = [].some.call(el.attributes, function(a){ return /^data-/.test(a.name) && ['data-act','data-v','data-t','data-tab','data-view','data-k','data-mode'].indexOf(a.name) < 0; });
  if(bad) return null;
  var a = el.getAttribute('data-act'), v = el.getAttribute('data-v');
  if(a==='nav' && v && VIEWS[v]) return {type:'view', value:v};
  if(typeof ACT[a]==='function' && a!=='nav') return {type:'act', value:a};
  return null;
}
function dbPinId(key){ var h = 5381; for(var i=0;i<key.length;i++) h = ((h<<5)+h+key.charCodeAt(i))|0; return 'pin_'+(h>>>0).toString(36); }
function dbGroupsList(){ var s = {}; var b = dbBtn(); Object.keys(b).forEach(function(k){ if(b[k] && b[k].g) s[b[k].g] = 1; }); return Object.keys(s); }
function dbOpenSheet(el){
  var key = dbKey(el); if(!key) return;
  DB.cur = {key:key, label:dbLabel(el), pin:dbPinInfo(el), cfg:dbCleanCfg(dbBtn()[key]) || {}};
  var c = DB.cur.cfg, vis = c.h==='all' ? 'none' : (c.h ? 'roles' : 'all');
  var hr = Array.isArray(c.h) ? c.h : [], hu = c.hu || [];
  var users = (typeof SB!=='undefined' && SB.users) ? SB.users.filter(function(u){ return u && u.id; }).slice(0,80) : [];
  M.push({
    title: 'إعدادات الزر: ' + DB.cur.label,
    body: function(){
      return '<div id="devbtnsheet"><p class="note" dir="ltr" style="text-align:start">'+esc(key)+'</p>'+
        '<h4 style="margin:10px 0 4px">الظهور</h4>'+
        ['all|ظاهر للجميع','none|مخفي عن الجميع','roles|مخفي عن أدوار محددة'].map(function(o){ var p = o.split('|');
          return '<label style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="radio" name="dbvis" value="'+p[0]+'"'+(vis===p[0]?' checked':'')+'> '+p[1]+'</label>'; }).join('')+
        '<div id="dbroles" style="margin:4px 0 6px;padding-inline-start:22px;display:'+(vis==='roles'?'block':'none')+'">'+
          DB_ROLES.map(function(r){ return '<label style="display:inline-flex;gap:6px;align-items:center;margin:2px 10px 2px 0"><input type="checkbox" data-hr="'+r[0]+'"'+(hr.indexOf(r[0])>=0?' checked':'')+'> '+r[1]+'</label>'; }).join('')+'</div>'+
        '<details style="margin:4px 0"'+(hu.length?' open':'')+'><summary style="cursor:pointer">إخفاء عن مستخدمين بعينهم'+(hu.length?' ('+hu.length+')':'')+'</summary><div style="max-height:150px;overflow:auto;margin-top:4px">'+
          (users.length ? users.map(function(u){ return '<label style="display:flex;gap:6px;align-items:center;padding:3px 0"><input type="checkbox" data-hu="'+esc(u.id)+'"'+(hu.indexOf(u.id)>=0?' checked':'')+'> '+esc(u.name||u.email||u.id)+' <span class="note">'+esc(roleName(u.role))+'</span></label>'; }).join('')
            : '<p class="note">قائمة المستخدمين غير محمّلة (افتح صفحة «المستخدمون» مرة ثم أعد المحاولة).</p>')+'</div></details>'+
        '<h4 style="margin:10px 0 4px">الحجم والموضع</h4>'+
        '<div style="display:flex;gap:10px;flex-wrap:wrap"><label>الحجم <select id="dbz"><option value="">عادي</option><option value="sm"'+(c.z==='sm'?' selected':'')+'>صغير</option><option value="lg"'+(c.z==='lg'?' selected':'')+'>كبير</option></select></label>'+
        '<label>الترتيب <select id="dbp"><option value="keep">'+((c.p||c.b)?'بدون تغيير (مخصّص)':'الافتراضي')+'</option><option value="first">أول مكانه</option><option value="last">آخر مكانه</option><option value="clear">إلغاء الترتيب المخصّص</option></select></label>'+
        '<button type="button" class="btn sm" data-act="devBtnDrag">✋ تحريك بالسحب</button></div>'+
        '<h4 style="margin:10px 0 4px">قائمة منسدلة</h4>'+
        '<input id="dbg" list="dbgl" maxlength="30" placeholder="اسم القائمة (فارغ = بلا قائمة)" value="'+esc(c.g||'')+'" style="width:100%"><datalist id="dbgl">'+dbGroupsList().map(function(g){ return '<option value="'+esc(g)+'">'; }).join('')+'</datalist>'+
        '<p class="note">اكتب نفس الاسم في أكثر من زر لدمجها كلها تحت قائمة واحدة منسدلة.</p>'+
        '<h4 style="margin:10px 0 4px">القائمة الأمامية</h4>'+
        (DB.cur.pin ? '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="dbpin"'+(c.pin?' checked':'')+'> تثبيت هذا الزر في القائمة الجانبية (قسم «اختصارات»)</label>'
                    : '<p class="note">لا يمكن تثبيت هذا الزر: يعتمد على سجل أو سياق محدد.</p>')+
        '<div class="mact" style="margin-top:14px"><button type="button" class="btn pri" data-act="devBtnSave">حفظ</button><button type="button" class="btn" data-act="devBtnReset">إرجاع الافتراضي</button><button type="button" class="btn" data-act="close">إغلاق</button></div></div>';
    }
  });
}
document.addEventListener('change', function(ev){
  if(ev.target && ev.target.name==='dbvis'){ var r = document.getElementById('dbroles'); if(r) r.style.display = ev.target.value==='roles' ? 'block' : 'none'; }
});
function dbPersist(btn, custom, msg){
  var d = Object.assign({}, DV());
  if(Object.keys(btn).length) d.btn = btn; else delete d.btn;
  if(custom){ if(custom.length) d.custom = custom; else delete d.custom; }
  return devReplace(d, null).then(function(){ DEV_SIG = null; toast(msg || 'حُفظت إعدادات الزر — تصل لكل الحسابات'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
}
ACT.devBtnSave = function(){
  if(!isDev() || !DB.cur) return;
  var root = document.getElementById('devbtnsheet'); if(!root) return;
  var cur = DB.cur, old = cur.cfg, cfg = {};
  var vis = (root.querySelector('input[name=dbvis]:checked')||{}).value;
  if(vis==='none') cfg.h = 'all';
  else if(vis==='roles'){ var rs = [].map.call(root.querySelectorAll('input[data-hr]:checked'), function(c){ return c.getAttribute('data-hr'); }); if(rs.length) cfg.h = rs; }
  var us = [].map.call(root.querySelectorAll('input[data-hu]:checked'), function(c){ return c.getAttribute('data-hu'); }); if(us.length) cfg.hu = us;
  // مستخدمون محدّدون سابقاً لم تُعرض قائمتهم: نحافظ عليهم
  if(!root.querySelector('input[data-hu]') && old.hu) cfg.hu = old.hu;
  var z = root.querySelector('#dbz').value; if(z) cfg.z = z;
  var p = root.querySelector('#dbp').value;
  if(p==='first' || p==='last') cfg.p = p; else if(p==='keep'){ if(old.p) cfg.p = old.p; if(old.b) cfg.b = old.b; }
  var g = root.querySelector('#dbg').value; if(g) cfg.g = g;
  var pin = root.querySelector('#dbpin'); if(pin && pin.checked) cfg.pin = 1;
  cfg = dbCleanCfg(cfg);
  var btn = Object.assign({}, dbBtn()); if(cfg) btn[cur.key] = cfg; else delete btn[cur.key];
  M.pop();
  dbPersist(btn, dbPinSync(cur, cfg && cfg.pin));
};
function dbPinSync(cur, wantPin){
  var custom = (DV().custom || []).slice(), id = dbPinId(cur.key);
  var has = custom.some(function(c){ return c.id===id; });
  if(wantPin && cur.pin && !has) custom.push({id:id, label:cur.label.slice(0,40), type:cur.pin.type, value:cur.pin.value, where:'nav', roles:[]});
  else if(!wantPin && has) custom = custom.filter(function(c){ return c.id!==id; });
  else return null;
  return custom;
}
ACT.devBtnReset = function(){
  if(!isDev() || !DB.cur) return;
  var btn = Object.assign({}, dbBtn()); delete btn[DB.cur.key];
  M.pop(); dbPersist(btn, dbPinSync(DB.cur, false), 'أُرجع الزر للوضع الافتراضي');
};

/* ---------- تحريك بالسحب ---------- */
ACT.devBtnDrag = function(){
  if(!isDev() || !DB.cur) return;
  var cur = DB.cur, el = document.querySelector(dbSel(cur.key));
  M.pop();
  setTimeout(function(){
    el = [].filter.call(document.querySelectorAll(dbSel(cur.key)), function(x){ return !x.closest('.modal,#mroot'); })[0] || el;
    if(!el){ toast('لا يوجد الزر في هذه الشاشة'); return; }
    DB.drag = {key:cur.key, el:el, par:el.parentNode};
    var bar = document.createElement('div'); bar.id = 'devdragbar';
    bar.innerHTML = '<span>اسحب الزر «'+esc(cur.label)+'» وأفلته في مكانه الجديد (داخل نفس الصف/القائمة).</span><button type="button" class="btn sm" id="devdragx">إلغاء</button>';
    document.body.appendChild(bar);
    el.classList.add('dev-dragging');
    document.getElementById('devdragx').onclick = dbDragEnd;
    el.addEventListener('pointerdown', dbDragStart);
  }, 60);
};
function dbDragEnd(){
  var d = DB.drag; DB.drag = null;
  var bar = document.getElementById('devdragbar'); if(bar) bar.remove();
  if(d && d.el){ d.el.classList.remove('dev-dragging'); d.el.removeEventListener('pointerdown', dbDragStart); }
  [].forEach.call(document.querySelectorAll('.dev-droptgt'), function(x){ x.classList.remove('dev-droptgt'); });
}
function dbDragStart(ev){
  var d = DB.drag; if(!d) return;
  ev.preventDefault(); ev.stopPropagation();
  var el = d.el, tgt = null, before = true;
  try{ el.setPointerCapture(ev.pointerId); }catch(e){}
  var sibs = function(){ return [].filter.call(d.par.children, function(x){ return x!==el && dbVisible(x); }); };
  var mv = function(e){
    var hit = null;
    sibs().forEach(function(s){ var r = s.getBoundingClientRect(); s.classList.remove('dev-droptgt');
      if(e.clientX>=r.left && e.clientX<=r.right && e.clientY>=r.top && e.clientY<=r.bottom){ hit = s; before = (r.width > r.height*1.4) ? (e.clientY < r.top + r.height/2) : (e.clientX > r.left + r.width/2); } });
    // الصفحة عربية RTL: «قبل» في الصف = جهة اليمين
    var dir = getComputedStyle(d.par).direction; if(hit){ var r2 = hit.getBoundingClientRect(); if(r2.width <= r2.height*1.4) before = (dir==='rtl') ? (e.clientX > r2.left + r2.width/2) : (e.clientX < r2.left + r2.width/2); hit.classList.add('dev-droptgt'); }
    tgt = hit;
    el.style.transform = 'translate('+(e.clientX-ev.clientX)+'px,'+(e.clientY-ev.clientY)+'px)'; el.style.zIndex = 100002; el.style.position = 'relative';
  };
  var up = function(e){
    el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    el.style.transform = ''; el.style.zIndex = ''; el.style.position = '';
    var t = tgt; var key = d.key;
    if(!t){ toast('أفلته فوق زر آخر في نفس الصف'); return; }
    var ref = before ? t : t.nextElementSibling;
    d.par.insertBefore(el, ref);
    var nxt = el.nextElementSibling, nk = nxt && nxt.getAttribute ? dbKey(nxt) : null;
    var btn = Object.assign({}, dbBtn()), c = Object.assign({}, dbCleanCfg(btn[key]) || {});
    delete c.p; delete c.b;
    if(nk) c.b = nk; else c.p = 'last';
    btn[key] = c;
    dbDragEnd();
    dbPersist(btn, null, 'حُفظ الموضع الجديد للزر');
  };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* ---------- تبويب «الأزرار» في لوحة المبرمج ---------- */
function devBtnsCard(){
  var btn = dbBtn(), keys = Object.keys(btn).filter(function(k){ return DB_KEYRX.test(k); });
  var h = '<div class="card"><h2>إعدادات الأزرار</h2><p class="note">اضغط مطولاً (أو انقر بالزر الأيمن) على <b>أي زر</b> في التطبيق لفتح إعداداته: إخفاء عن دور أو مستخدم، حجم، ترتيب، تحريك بالسحب، دمج في قائمة منسدلة، تثبيت في القائمة الجانبية. الزر المخفي يبقى ظاهراً لك بإطار متقطع.</p>';
  if(!keys.length) return h+'<p class="note">لا توجد أزرار معدَّلة بعد.</p></div>';
  h += '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الزر</th><th>التعديل</th><th></th></tr></thead><tbody>'+
    keys.map(function(k){
      var c = dbCleanCfg(btn[k]) || {}, s = [];
      if(c.h==='all') s.push('مخفي عن الجميع'); else if(c.h) s.push('مخفي عن: '+c.h.map(function(r){ return (DB_ROLES.filter(function(x){return x[0]===r;})[0]||[r,r])[1]; }).join('، '));
      if(c.hu) s.push('مخفي عن '+c.hu.length+' مستخدم'); if(c.z) s.push(c.z==='sm'?'صغير':'كبير'); if(c.p||c.b) s.push('موضع مخصص');
      if(c.g) s.push('قائمة «'+c.g+'»'); if(c.pin) s.push('مثبّت بالقائمة');
      return '<tr><td dir="ltr">'+esc(k)+'</td><td>'+esc(s.join(' · '))+'</td><td><button type="button" class="btn sm" data-act="devBtnDel" data-k="'+esc(k)+'">حذف</button></td></tr>';
    }).join('')+'</tbody></table></div><div class="btns" style="margin-top:10px"><button type="button" class="btn" data-act="devBtnAllReset">إرجاع كل الأزرار للافتراضي</button></div></div>';
  return h;
}
ACT.devBtnDel = function(d){
  if(!isDev() || !d || !DB_KEYRX.test(String(d.k||''))) return;
  var btn = Object.assign({}, dbBtn()); delete btn[d.k];
  var custom = (DV().custom||[]).filter(function(c){ return c.id !== dbPinId(d.k); });
  dbPersist(btn, custom, 'حُذف إعداد الزر');
};
ACT.devBtnAllReset = function(){
  if(!isDev() || !hbOk('إرجاع كل الأزرار المعدَّلة للافتراضي؟ (التثبيتات في القائمة تُزال أيضاً)', function(){ ACT.devBtnAllReset(); })) return;
  var custom = (DV().custom||[]).filter(function(c){ return String(c.id||'').indexOf('pin_')!==0; });
  dbPersist({}, custom, 'أُرجعت كل الأزرار للافتراضي');
};
