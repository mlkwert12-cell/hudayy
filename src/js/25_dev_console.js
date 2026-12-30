/* ============================================================
   30_dev_console.js — «حساب المبرمج» ولوحة التحكم الكاملة
   • الدور: role='admin' في قاعدة البيانات يظهر باسم «مبرمج» ومستواه فوق المدير العام.
   • كل ما يُعدَّل هنا يُحفظ في settings/main (الحقل dev + حقول موجودة) فيصل لكل الحسابات تلقائياً:
       dev.brand   {logo, colors}      الهوية والألوان والشعار
       dev.rules   {recStreak, tattDefault, openGate}
       dev.labels  {أصل: بديل}         تغيير نصوص الواجهة العربية
       dev.hiddenNav [ids]             إخفاء أقسام من القائمة
   • الخادم (SQL 32) يمنع غير المبرمج من تغيير settings.dev.
   ============================================================ */
ROLES.admin = {ar:'مبرمج', level:7, color:'gold', icon:'sup'};
function isDev(){ return myRole()==='admin'; }
function DV(){ return (S.settings && S.settings.dev) || {}; }
var DEV_DEFAULT_NAME = 'فرسان الأمة';
var NAV_ALL = NAV.slice();

/* ---------- مرجع الهوية: كل شعار/اسم/لون يُقرأ من هنا (يعدّله المبرمج) ---------- */
function brandB(){ try{ return (S.settings && S.settings.dev && S.settings.dev.brand) || {}; }catch(e){ return {}; } }
function brandImgOk(x){ return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(x||'')) ? String(x) : ''; }
function brandApp(){ return (S.settings && S.settings.institution) || DEV_DEFAULT_NAME; }
function brandOrg2(){ var b = brandB(); return (b.org2 !== undefined && b.org2 !== null) ? String(b.org2) : 'للقرآن الكريم وعلومه'; }
function brandLogo2(){            /* الشعار الثاني: لا شعار افتراضي له؛ يظهر فقط إن رفعه المبرمج من لوحة الهوية */
  var b = brandB(), l2 = brandImgOk(b.logo2); if(l2 && !b.logo2Off) return l2;
  return '';
}
function brandWm(){ var b = brandB(); return brandImgOk(b.wm) || brandImgOk(b.logo) || ((typeof LOGO_WM === 'string') ? LOGO_WM : ''); }
function brandSyncC(C){           /* ألوان بطاقات الإنجاز (canvas) تتبع ألوان المبرمج */
  var c = brandB().colors || {}, ac = devHex(c.accent), am = devHex(c.amber), ik = devHex(c.sideInk);
  if(ac){ C.teal = ac; C.tealD = devMix(ac,'#000000',.3); C.mint = devMix(ac,'#FFFFFF',.82); C.cream = devMix(ac,'#FFFFFF',.95); }
  if(am){ C.gold = am; C.goldL = devMix(am,'#FFFFFF',.45); }
  if(ik){ C.ink = ik; }
}

/* ---------- ألوان ---------- */
var DEV_COLORS = [
  ['accent',   'اللون الأساسي',            '#04403F'],
  ['accentSoft','اللون الأساسي الفاتح',     '#E3ECEA'],
  ['side',     'خلفية القائمة الجانبية',    '#E6F6F4'],
  ['sideInk',  'نص القائمة الجانبية',       '#0E3B3A'],
  ['amber',    'لون التمييز (الذهبي)',      '#A68B52'],
  ['good',     'لون النجاح',                '#2E9460'],
  ['bad',      'لون الخطأ والتنبيه',        '#C9473E']
];
function devHex(x){ return /^#[0-9a-fA-F]{6}$/.test(String(x||'')) ? String(x).toUpperCase() : ''; }
function devRgb(h){ h=devHex(h); return h?[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]:[0,0,0]; }
function devMix(a,b,t){ // t من 0 (a) إلى 1 (b)
  var x=devRgb(a), y=devRgb(b), r=[0,1,2].map(function(i){return Math.round(x[i]+(y[i]-x[i])*t);});
  return '#'+r.map(function(v){return ('0'+v.toString(16)).slice(-2);}).join('').toUpperCase();
}
function devThemeCss(brand, layout){
  brand = brand || {};
  var c = brand.colors || {}, L = '', D = '';
  var ac = devHex(c.accent), soft = devHex(c.accentSoft), side = devHex(c.side), sInk = devHex(c.sideInk);
  var am = devHex(c.amber), go = devHex(c.good), ba = devHex(c.bad);
  if(ac){
    L += '--accent:'+ac+';--s2:'+ac+';';
    L += '--accent-soft:'+(soft||devMix(ac,'#FFFFFF',.88))+';';
    L += '--side:'+(side||devMix(ac,'#FFFFFF',.9))+';--side-ink:'+(sInk||devMix(ac,'#000000',.55))+';';
    L += '--side-on:'+devMix(ac,'#FFFFFF',.78)+';--side-dim:'+devMix(ac,'#000000',.2)+';';
    D += '--accent:'+devMix(ac,'#FFFFFF',.3)+';--s2:'+devMix(ac,'#FFFFFF',.5)+';--accent-soft:'+devMix(ac,'#244240',.6)+';';
    D += '--side:'+devMix(ac,'#000000',.72)+';--side-ink:#EAF5F3;--side-on:'+devMix(ac,'#000000',.5)+';';
  } else {
    if(soft) L += '--accent-soft:'+soft+';';
    if(side) L += '--side:'+side+';';
    if(sInk) L += '--side-ink:'+sInk+';';
  }
  if(am){ L += '--amber:'+am+';--amber-soft:'+devMix(am,'#FFFFFF',.85)+';'; D += '--amber:'+devMix(am,'#FFFFFF',.3)+';--amber-soft:'+devMix(am,'#000000',.7)+';'; }
  if(go){ L += '--good:'+go+';--good-soft:'+devMix(go,'#FFFFFF',.86)+';'; D += '--good:'+devMix(go,'#FFFFFF',.3)+';--good-soft:'+devMix(go,'#000000',.7)+';'; }
  if(ba){ L += '--bad:'+ba+';--bad-soft:'+devMix(ba,'#FFFFFF',.88)+';'; D += '--bad:'+devMix(ba,'#FFFFFF',.3)+';--bad-soft:'+devMix(ba,'#000000',.7)+';'; }
  var lg = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(brand.logo||'')) ? brand.logo : '';
  var wmg = brandImgOk(brand.wm) || lg;
  if(lg){ var u='url("'+lg+'")'; L += '--logo-img:'+u+';'; D += '--logo-img:'+u+';'; }
  if(wmg){ var uw='url("'+wmg+'")'; L += '--wm-img:'+uw+';'; D += '--wm-img:'+uw+';'; }
  L += devFontVarsCss(brand);
  var sz = brand.sizes || {};
  if(num(sz.body) >= .8 && num(sz.body) <= 1.6 && num(sz.body) !== 1) L += '--fs:'+num(sz.body)+';';
  if(num(sz.quran) >= .8 && num(sz.quran) <= 2 && num(sz.quran) !== 1) L += '--fsq:'+num(sz.quran)+';';
  var ex = devLayoutCss(layout);
  if(!L && !D && !ex) return '';
  return (L||D ? ':root{'+L+'}\n:root[data-theme="dark"]{'+D+'}' : '') + (ex ? '\n'+ex : '');
}
/* ---------- الخطوط (Google Fonts العربية) ---------- */
/* [الاسم, الوصف, 1 = وزن واحد فقط] */
var DEV_FONTS = [
  ['Cairo','هوية فرسان الأمة (الافتراضي)'],['IBM Plex Sans Arabic','عصري هادئ'],['Reem Kufi','كوفي للعناوين'],['Amiri Quran','مصحف (الافتراضي لنص القرآن)',1],
  ['Tajawal','عصري خفيف'],['Almarai','مدوّر ناعم'],['Noto Kufi Arabic','كوفي حديث'],['Noto Sans Arabic','سان سيرف محايد'],
  ['Noto Naskh Arabic','نسخ للقراءة الطويلة'],['Amiri','نسخ تراثي'],['Scheherazade New','نسخ مصحفي'],['Lateef','نسخ مفتوح'],['Harmattan','نسخ مدوّر'],
  ['El Messiri','عناوين أنيقة'],['Changa','عريض حديث'],['Lalezar','عناوين ثقيلة',1],['Markazi Text','نسخ كتابي'],['Mada','واضح للشاشات'],
  ['Katibeh','كتابة يدوية',1],['Jomhuria','عناوين مكثّفة',1],['Rakkas','عناوين زخرفية',1],['Lemonada','مرح'],['Baloo Bhaijaan 2','مدوّر مرح'],
  ['Readex Pro','قراءة مريحة'],['Vazirmatn','حديث نظيف'],['Aref Ruqaa','رقعة'],['Aref Ruqaa Ink','رقعة بحبر'],['Mirza','تعليق'],['Rubik','مربّع الزوايا'],
  ['Kufam','كوفي عريض'],['Blaka','عناوين عريضة',1],['Gulzar','نستعليق',1],['Alexandria','عصري'],['Marhey','مرح مدوّر'],['Qahiri','فني',1],
  ['Ruwudu','نسخ قوي'],['Reem Kufi Fun','كوفي مرح'],['Reem Kufi Ink','كوفي بحبر',1],['Zain','عصري ثقيل'],['Vibes','زخرفي',1],
  ['Cairo Play','القاهرة المرح'],['Playpen Sans Arabic','خط يد مرح'],['Handjet','بكسلي']
];
var DEV_FONT_ROLES = [
  ['body','خط النصوص والجداول والأزرار','Cairo',"system-ui,'Segoe UI',Tahoma,sans-serif"],
  ['display','خط العناوين والأرقام الكبيرة','Cairo',"system-ui,sans-serif"],
  ['quran','خط نص القرآن (مكتبة التلاوة)','Amiri Quran',"'Amiri',serif"]
];
function devFontOk(n){ n = String(n||'').trim(); return /^[A-Za-z][A-Za-z0-9 ]{1,39}$/.test(n) ? n : ''; }
function devFontsOf(brand){
  var f = (brand && brand.fonts) || {}, o = {};
  DEV_FONT_ROLES.forEach(function(r){ var n = devFontOk(f[r[0]]); if(n && n !== r[2]) o[r[0]] = n; });
  return o;
}
function devFontSingle(n){ var e = DEV_FONTS.filter(function(x){return x[0]===n;})[0]; return e ? !!e[2] : true; }
function devFontsHref(fonts){
  var names = [], fm = [];
  Object.keys(fonts||{}).forEach(function(k){ var n = fonts[k]; if(n && names.indexOf(n)<0) names.push(n); });
  names.forEach(function(n){
    var known = DEV_FONTS.filter(function(x){return x[0]===n;})[0];
    fm.push('family='+n.replace(/ /g,'+')+((known && !known[2]) ? ':wght@400;700' : ''));
  });
  return fm.length ? 'https://fonts.googleapis.com/css2?'+fm.join('&')+'&display=swap' : '';
}
function devFontsLinksHtml(brand){   /* لنوافذ الطباعة/PDF: رابط مستقل لكل خط بلا أوزان (يعمل دائماً) */
  var f = devFontsOf(brand), names = [];
  Object.keys(f).forEach(function(k){ if(names.indexOf(f[k]) < 0) names.push(f[k]); });
  return names.map(function(n){ return '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+n.replace(/ /g,'+')+'&display=swap">'; }).join('');
}
function devFontVarsCss(brand){
  var f = devFontsOf(brand), o = '';
  DEV_FONT_ROLES.forEach(function(r){
    if(!f[r[0]]) return;
    if(r[0]==='body') o += "--f-body:'"+f.body+"',"+r[3]+";";
    else if(r[0]==='display') o += "--f-display:'"+f.display+"',"+(f.body?"'"+f.body+"'":"'Cairo'")+",system-ui,sans-serif;";
    else o += "--f-quran:'"+f.quran+"',"+r[3]+";";
  });
  return o;
}
function devFontsLink(href){
  /* رابط مستقل لكل خط: فشل خط واحد (اسم خاطئ أو وزن غير متوفر) لا يُسقط البقية؛ وعند فشل طلب الأوزان يُعاد الطلب بلا أوزان.
     غير حاجب للعرض: يُحمَّل بوضع print ثم يُفعَّل عند الوصول. */
  Array.prototype.slice.call(document.querySelectorAll('link[data-devfont]')).forEach(function(e){ e.remove(); });
  var old = document.getElementById('devfonts'); if(old) old.remove();
  if(!href) return;
  var fams = []; String(href).split(/[?&]/).forEach(function(p){ if(p.indexOf('family=') === 0) fams.push(p.slice(7)); });
  fams.forEach(function(f){
    var plain = f.split(':')[0], tried = false, el = document.createElement('link');
    el.rel = 'stylesheet'; el.crossOrigin = 'anonymous'; el.media = 'print'; el.setAttribute('data-devfont', plain);
    el.onload = function(){ el.media = 'all'; };
    el.onerror = function(){
      if(!tried && f !== plain){ tried = true; el.setAttribute('href', 'https://fonts.googleapis.com/css2?family='+plain+'&display=swap'); return; }
      try{ toast('تعذّر تحميل الخط «'+plain.replace(/\+/g,' ')+'» من Google Fonts — تحقق من اسمه بالإنجليزية ومن الاتصال بالإنترنت'); }catch(e){}
    };
    el.setAttribute('href', 'https://fonts.googleapis.com/css2?family='+f+'&display=swap');
    document.head.appendChild(el);
  });
}
try{ var _f0 = localStorage.getItem('devFontsHref'); if(_f0 && /^https:\/\/fonts\.googleapis\.com\//.test(_f0)) devFontsLink(_f0); }catch(e){}

/* ---------- حجم ومكان الأزرار ---------- */
var DEV_ROLES = ['teacher','cs','rm','am','gm','admin','student','parent'];
var DEV_ALIGN = {start:'flex-start', center:'center', end:'flex-end', between:'space-between'};
function devLayoutCss(ly){
  ly = ly || {}; var o = '';
  var sc = num(ly.scale), rd = ly.radius, gp = ly.gap;
  if(sc >= .7 && sc <= 1.8 && sc !== 1) o += '.btn{padding:'+(9*sc).toFixed(1)+'px '+(14*sc).toFixed(1)+'px;font-size:'+(15*sc).toFixed(1)+'px}.btn.sm{padding:'+(5*sc).toFixed(1)+'px '+(10*sc).toFixed(1)+'px;font-size:'+(13*sc).toFixed(1)+'px}.btn svg{width:'+(16*sc).toFixed(1)+'px;height:'+(16*sc).toFixed(1)+'px}';
  if(rd !== undefined && rd !== '' && num(rd) >= 0 && num(rd) <= 40) o += '.btn{border-radius:'+Math.round(num(rd))+'px}';
  if(gp !== undefined && gp !== '' && num(gp) >= 0 && num(gp) <= 40) o += '.btns,.mact{gap:'+Math.round(num(gp))+'px}';
  if(DEV_ALIGN[ly.align]) o += '.btns,.mact{justify-content:'+DEV_ALIGN[ly.align]+'}';
  if(ly.stickyBar) o += '.modal .mact,.card>.mact{position:sticky;bottom:0;background:var(--surface,var(--bg));padding:8px 0;z-index:2}';
  var per = ly.per || {};
  Object.keys(per).forEach(function(k){
    if(!/^[A-Za-z0-9_]+$/.test(k)) return;
    var v = per[k], rl = '', sel0 = '[data-act="'+k+'"]';
    var at = String(v).split('@'); v = at[0];
    if(at[1]){ rl = at[1].split(',').filter(function(r){return DEV_ROLES.indexOf(r)>=0;}).map(function(r){return 'body.role-'+r+' ';}); }
    var sel = rl.length ? rl.map(function(r){return r+sel0;}).join(',') : sel0;
    if(v==='hide') o += sel+'{display:none!important}';
    else if(v==='sm') o += sel+'{padding:4px 9px!important;font-size:12px!important}';
    else if(v==='lg') o += sel+'{padding:14px 22px!important;font-size:18px!important}';
    else if(v==='first') o += sel+'{order:-1}';
    else if(v==='last') o += sel+'{order:99}';
    else if(v==='end') o += sel+'{margin-inline-start:auto}';
  });
  return o;
}
function devInjectCss(css){
  var el = document.getElementById('devtheme');
  if(!css){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('style'); el.id = 'devtheme'; document.head.appendChild(el); }
  if(el.textContent !== css) el.textContent = css;
}
try{ var _c0 = window.__HB_SAFE ? '' : localStorage.getItem('devThemeCss'); if(_c0) devInjectCss(_c0); }catch(e){}

/* ---------- تغيير النصوص العربية ---------- */
var DL = {rx:null, map:{}, busy:false, obs:null, seen:(window.WeakMap?new WeakMap():null)};
var DEV_SAFE = !!window.__HB_SAFE || /[?&]safe=1(&|$)/.test(location.search||'');   /* رابط الطوارئ: ?safe=1 يعطّل النصوص المخصصة */
function devLabelMap(){
  var m = {}; if(DEV_SAFE) return m; var lb = DV().labels || {};
  Object.keys(lb).forEach(function(k){ if(k && lb[k]!==undefined && String(lb[k]).length) m[k] = String(lb[k]); });
  var nm = String((S.settings&&S.settings.institution)||'').trim();
  if(nm && nm !== DEV_DEFAULT_NAME && !m[DEV_DEFAULT_NAME]) m[DEV_DEFAULT_NAME] = nm;
  return m;
}
function devLabelsSet(map){
  DL.map = map;
  var ks = Object.keys(map).sort(function(a,b){return b.length-a.length;});
  DL.rx = ks.length ? new RegExp(ks.map(function(k){return k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}).join('|'),'g') : null;
  if(!DL.rx){ if(DL.obs){DL.obs.disconnect();DL.obs=null;} return; }
  devLabelsApply(document.body);
  if(!DL.obs && window.MutationObserver){
    DL.obs = new MutationObserver(function(ms){
      if(DL.busy || !DL.rx) return;
      DL.busy = true;
      try{ ms.slice(0,400).forEach(function(m){
        if(m.type==='characterData') devTextNode(m.target);
        else m.addedNodes.forEach(function(n){ devLabelsApply(n); });
      }); }finally{ DL.busy = false; try{ if(DL.obs) DL.obs.takeRecords(); }catch(e){} }   /* نتجاهل تغييراتنا نحن: هي سبب التجمّد السابق */
    });
    DL.obs.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
}
function devRepl(v){ return v.replace(DL.rx, function(k){ return DL.map[k]; }); }
function devTextNode(n){
  if(!DL.rx || !n || n.nodeType!==3) return;
  var p = n.parentNode; if(!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
  if(p.closest && p.closest('#devlabels')) return;        // لا نغيّر حقل التعديل نفسه
  var v = n.nodeValue; if(DL.seen && DL.seen.get(n) === v) return;   /* هذا نصٌّ ناتجٌ عن استبدال سابق */
  DL.rx.lastIndex = 0;
  if(!DL.rx.test(v)) return;
  DL.rx.lastIndex = 0;
  var nv = devRepl(v);
  if(DL.seen) DL.seen.set(n, nv);
  if(nv !== v) n.nodeValue = nv;
}
function devLabelsApply(root){
  if(!DL.rx || !root) return;
  var was = DL.busy; DL.busy = true;
  try{
    if(root.nodeType===3){ devTextNode(root); return; }
    if(root.nodeType!==1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while((n = w.nextNode())) list.push(n);
    list.forEach(devTextNode);
    (root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : []).forEach(function(el){
      ['placeholder','title','aria-label'].forEach(function(a){
        var v = el.getAttribute(a); if(!v) return;
        if(el.__dlA && el.__dlA[a] === v) return;
        DL.rx.lastIndex = 0; if(!DL.rx.test(v)) return; DL.rx.lastIndex = 0;
        var nv = devRepl(v);
        (el.__dlA = el.__dlA || {})[a] = nv;
        el.setAttribute(a, nv);
      });
    });
  } finally { DL.busy = was; }
}


/* ---------- أيقونة التبويب/الشاشة الرئيسية، لون المتصفح، العنوان، المانيفست ---------- */
var DEV_HEAD_SIG = null, DEV_MANIFEST_URL = '';
function devHeadSync(brand){
  try{
    brand = brand || {};
    var ic = brandImgOk(brand.icon) || brandImgOk(brand.logo), ac = devHex((brand.colors||{}).accent), nm = brandApp(), o2 = brandOrg2();
    var sig = [ic.length, ic.slice(-40), ac, nm, o2].join('|');
    if(sig === DEV_HEAD_SIG) return; DEV_HEAD_SIG = sig;
    function link(rel){ var l = document.querySelector('link[rel="'+rel+'"]'); return l; }
    var i1 = link('icon'), i2 = link('apple-touch-icon');
    if(ic){ if(i1){ i1.setAttribute('href', ic); i1.setAttribute('type','image/png'); } if(i2) i2.setAttribute('href', ic); }
    var tc = document.querySelector('meta[name="theme-color"]'); if(tc && ac) tc.setAttribute('content', ac);
    document.title = nm + (o2 ? ' — ' + o2 : '');
    var mf = link('manifest');
    if(mf && (ic || ac || nm !== DEV_DEFAULT_NAME)){
      var m = {name: nm, short_name: nm.slice(0,12), start_url: './', scope: './', display: 'standalone', dir: 'rtl', lang: 'ar',
        background_color: '#FFFFFF', theme_color: ac || '#04403F',
        icons: ic ? [{src: ic, sizes: '192x192', type: 'image/png', purpose: 'any'}, {src: ic, sizes: '512x512', type: 'image/png', purpose: 'any'}] : [{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'}]};
      var base = location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, '');
      m.start_url = base; m.scope = base;
      if(DEV_MANIFEST_URL){ try{ URL.revokeObjectURL(DEV_MANIFEST_URL); }catch(e){} }
      DEV_MANIFEST_URL = URL.createObjectURL(new Blob([JSON.stringify(m)], {type:'application/manifest+json'}));
      mf.setAttribute('href', DEV_MANIFEST_URL);
    }
  }catch(e){}
}

/* ---------- مزامنة الإعدادات (هوية/قواعد/قائمة/نصوص) ---------- */
var DEV_SIG = null;
function devSync(){
  try{
    var d = DV(), sig = JSON.stringify([d, S.settings && S.settings.institution, myRole()]);
    if(sig === DEV_SIG) return;
    DEV_SIG = sig;
    var css = DEV_SAFE ? '' : devThemeCss(d.brand, d.layout);
    devInjectCss(css);
    var fh = devFontsHref(devFontsOf(d.brand)); devFontsLink(fh);
    try{ if(fh) localStorage.setItem('devFontsHref', fh); else localStorage.removeItem('devFontsHref'); }catch(e){}
    try{ if(css) localStorage.setItem('devThemeCss', css); else localStorage.removeItem('devThemeCss'); }catch(e){}
    devHeadSync(d.brand);
    var r = d.rules || {};
    REC_STREAK = (num(r.recStreak) >= 2) ? Math.round(num(r.recStreak)) : 3;
    TATT_DEFAULT_DAYS = (r.tattDefault !== undefined && r.tattDefault !== '' && num(r.tattDefault) >= 0) ? Math.round(num(r.tattDefault)) : 3;
    // القائمة: إخفاء أقسام (لغير المبرمج) + إظهار «لوحة المبرمج» للمبرمج
    var hid = (d.hiddenNav || []), dev = isDev();
    NAV.length = 0;
    var hr = (d.navRole||{})[myRole()] || [];
    NAV_ALL.forEach(function(n){ if(dev || n[0]==='dash' || (hid.indexOf(n[0]) < 0 && hr.indexOf(n[0]) < 0)) NAV.push(n); });
    if(dev) NAV.push(['dev','لوحة المبرمج','المبرمج','set','الإدارة']);
    cxRegister();
    cxList().forEach(function(c){ if(cxVisible(c) && (c.where==='nav'||c.where==='both')) NAV.push(['cx_'+c.id, c.label, c.label, 'msg', 'اختصارات']); });
    if(document.body){ DEV_ROLES.forEach(function(r){ document.body.classList.toggle('role-'+r, myRole()===r); }); }
    devLabelsSet(devLabelMap());
  }catch(e){}
}
var _render_p25 = render;
render = function(){ devSync(); return _render_p25.apply(this, arguments); };

/* ---------- حفظ ---------- */
function devSave(patchDev, patchTop){
  if(!isDev() || !canWrite()) return Promise.reject(new Error('غير مصرّح'));
  var top = Object.assign({}, patchTop || {});
  top.dev = Object.assign({}, DV(), patchDev || {});
  return saveSettings(top);
}
function devImgResize(file, max){
  return new Promise(function(res, rej){
    var fr = new FileReader();
    fr.onerror = function(){ rej(new Error('تعذّرت قراءة الملف')); };
    fr.onload = function(){
      var im = new Image();
      im.onerror = function(){ rej(new Error('الملف ليس صورة صالحة')); };
      im.onload = function(){
        var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/png'));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ---------- الواجهة ---------- */
function devTab(){ return (S.ui && S.ui.devTab) || 'brand'; }
ACT.devTab = function(d){ S.ui.devTab = d.t || 'brand'; render(); };
function vDev(){
  if(!isDev()) return vh('لوحة المبرمج','غير مصرّح');
  var t = devTab(), tabs = [['ai','مساعد المبرمج ✨'],['brand','الهوية والألوان'],['rules','القواعد والتوقيتات'],['layout','حجم ومكان الأزرار'],['custom','أزرار ووظائف جديدة'],['plans','الخطط والملفات'],['text','النصوص والميزات'],['forms','حقول النماذج'],['btns','الأزرار'],['asst','المساعد التحليلي'],['certqr','الشهادة والباركود'],['reports','التقارير والطباعة'],['system','الإعلان والنظام'],['roles','أقسام الأدوار'],['tools','السجل والنسخ']];
  var h = vh('لوحة المبرمج','تحكّم كامل بالتطبيق دون تعديل الكود — كل تغيير يصل لكل الحسابات تلقائياً');
  h += '<div class="btns" style="margin:0 0 12px">'+tabs.map(function(x){
    return '<button type="button" class="btn'+(t===x[0]?' pri':'')+'" data-act="devTab" data-t="'+x[0]+'">'+x[1]+'</button>';
  }).join('')+'</div>';
  if(t==='brand') h += devBrandCard();
  else if(t==='rules') h += devRulesCard();
  else if(t==='layout') h += devLayoutCard();
  else if(t==='custom') h += devCustomCard();
  else if(t==='plans') h += devPlansCard();
  else if(t==='ai') h += devAiCard();
  else if(t==='forms') h += devFormsCard();
  else if(t==='btns') h += devBtnsCard();
  else if(t==='asst') h += devAsstCard();
  else if(t==='certqr') h += devCertQrCard();
  else if(t==='reports') h += devReportsCard();
  else if(t==='system') h += devSystemCard();
  else if(t==='roles') h += devRolesCard();
  else if(t==='tools') h += devToolsCard();
  else h += devTextCard();
  return h;
}
VIEWS.dev = vDev;

function devBrandCard(){
  var b = DV().brand || {}, c = b.colors || {}, lg = (S.ui.devLogo !== undefined) ? S.ui.devLogo : (b.logo || '');
  var lg2 = (S.ui.devLogo2 !== undefined) ? S.ui.devLogo2 : (b.logo2 || ''), wmv = (S.ui.devWm !== undefined) ? S.ui.devWm : (b.wm || '');
  var h = '<form class="card" id="devbrand" novalidate><h2>الهوية البصرية</h2><div class="cfg">'+
    '<div class="fld"><label>اسم المؤسسة</label><input name="institution" value="'+esc((S.settings&&S.settings.institution)||DEV_DEFAULT_NAME)+'"></div>'+
    '<div class="fld"><label>الشعار (صورة PNG/JPG — يُصغَّر تلقائياً ويظهر في كل الشاشات والشهادات)</label>'+
      '<input type="file" id="devlogofile" accept="image/png,image/jpeg,image/webp">'+
      '<div style="margin-top:8px;display:flex;gap:10px;align-items:center">'+
        (lg?'<img src="'+esc(lg)+'" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--line);border-radius:12px;background:#fff">':'<span class="note">الشعار الأصلي</span>')+
        (lg?'<button type="button" class="btn sm" data-act="devLogoClear">إزالة الشعار الجديد</button>':'')+
      '</div></div>'+
    '<div class="fld"><label>اسم الجهة (السطر الأعلى في الشهادات وبطاقات الإنجاز — اتركه فارغاً لإخفائه)</label><input name="org2" value="'+esc(b.org2 !== undefined ? b.org2 : 'للقرآن الكريم وعلومه')+'"></div>'+
    '<div class="fld"><label>الشعار الثاني (يظهر بجانب الرئيسي في الشهادات والتقارير)</label>'+
      '<input type="file" id="devlogo2file" accept="image/png,image/jpeg,image/webp">'+
      '<div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">'+
        (lg2?'<img src="'+esc(lg2)+'" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--line);border-radius:12px;background:#fff">':'<span class="note">'+(b.logo2Off?'مخفي':'الأصلي (يختفي إن غيّرت الشعار الرئيسي ولم ترفع ثانياً)')+'</span>')+
        (lg2?'<button type="button" class="btn sm" data-act="devLogo2Clear">إزالة</button>':'')+
        '<label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" name="logo2Off" value="1"'+(b.logo2Off?' checked':'')+'> إخفاء الشعار الثاني</label>'+
      '</div></div>'+
    '<div class="fld"><label>العلامة المائية (اختياري — الافتراضي هو الشعار الرئيسي)</label>'+
      '<input type="file" id="devwmfile" accept="image/png,image/jpeg,image/webp">'+
      (wmv?'<div style="margin-top:8px;display:flex;gap:10px;align-items:center"><img src="'+esc(wmv)+'" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--line);border-radius:12px;background:#fff"><button type="button" class="btn sm" data-act="devWmClear">إزالة</button></div>':'')+
    '</div>'+
    '<p class="note">الشعار الرئيسي يُستخدم أيضاً أيقونةً للتطبيق وللتبويب وللشاشة الرئيسية (تُحدَّث تلقائياً عند الفتح التالي).</p>'+
    '</div><h3 style="margin:14px 0 8px">الألوان</h3><div class="cfg" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px">'+
    DEV_COLORS.map(function(x){
      return '<div class="fld"><label>'+x[1]+'</label><input type="color" name="c_'+x[0]+'" value="'+esc(devHex(c[x[0]])||x[2])+'"></div>';
    }).join('')+
    '</div>'+(lg?'<div style="margin-top:8px"><button type="button" class="btn sm" data-act="devColorsFromLogo">🎨 استخراج ألوان الهوية من الشعار</button></div>':'')+'<p class="note" style="margin-top:8px">اللون الأساسي يولّد تلقائياً ألوان الوضع الليلي والقائمة إن لم تحدّدها يدوياً. الألوان الافتراضية لا تُحفظ.</p>'+
    '<h3 style="margin:14px 0 8px">الخطوط</h3><p class="note">اختر من القائمة أو اكتب اسم أي خط من fonts.google.com (يدعم العربية). اتركه فارغاً للخط الأصلي. يصل لكل الحسابات.</p>'+
    '<datalist id="devfontlist">'+DEV_FONTS.map(function(x){ return '<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>'; }).join('')+'</datalist>'+
    '<div class="cfg" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px">'+
    DEV_FONT_ROLES.map(function(r){
      var cur = (b.fonts||{})[r[0]] || '';
      return '<div class="fld"><label>'+r[1]+'</label><input name="f_'+r[0]+'" list="devfontlist" dir="ltr" autocomplete="off" placeholder="'+esc(r[2])+' (الأصلي)" value="'+esc(cur)+'">'+
        '<div class="devfp" data-role="'+r[0]+'" style="margin-top:6px;font-size:20px;line-height:1.8'+(cur?";font-family:'"+esc(cur)+"',"+r[3]:'')+'">بسم الله الرحمن الرحيم — فرسان الأمة ١٢٣</div></div>';
    }).join('')+
    '</div><h3 style="margin:14px 0 8px">أحجام الخطوط</h3><div class="cfg" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px">'+
    devNumField('s_body','حجم كل النصوص (1 = الحالي، 1.15 = أكبر، 0.9 = أصغر)', (b.sizes||{}).body, 'من 0.8 إلى 1.6',0.8,1.6)+
    devNumField('s_quran','حجم نص القرآن في مكتبة التلاوة (يُضرب في حجم النصوص)', (b.sizes||{}).quran, 'من 0.8 إلى 2',0.8,2)+
    '</div><p class="note" style="margin-top:6px">الخطوط تُحمَّل من Google Fonts مرة واحدة ثم تُحفظ على الجهاز بشكل دائم فتعمل دون اتصال وبسرعة. تغيير الخط يحتاج اتصالاً مرة واحدة لتنزيله.</p>'+
    '<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ الهوية</button>'+
    '<button type="button" class="btn" data-act="devBrandReset">إرجاع الهوية الأصلية</button></div></form>';
  return h;
}
function devNumField(name, label, val, hint, min, max){
  return '<div class="fld"><label>'+label+'</label><input type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="any" value="'+esc(val===undefined||val===null?'':val)+'">'+(hint?'<span class="note">'+hint+'</span>':'')+'</div>';
}
function devRulesCard(){
  var st = S.settings || {}, r = DV().rules || {}, pr = st.rules || {};
  var h = '<form class="card" id="devrules" novalidate><h2>التوقيتات وقواعد الحصص</h2><div class="cfg">'+
    devNumField('sessionEditHours','مدة تعديل الحصة بعد اكتمالها (ساعات)', st.sessionEditHours, 'فارغ = 24 ساعة، 0 = قفل فوري. يُطبَّق في الخادم.',0,1440)+
    devNumField('sessionLockMin','الإغلاق التلقائي للحصة المفتوحة (دقائق)', st.sessionLockMin, '0 = معطّل',0,1440)+
    '<div class="fld"><label>قيد وقت فتح الحصة (قبل بدء الدوام)</label><select name="openGate">'+
      '<option value="on"'+(r.openGate==='off'?'':' selected')+'>مفعّل (حسب جدول الحلقة)</option>'+
      '<option value="off"'+(r.openGate==='off'?' selected':'')+'>معطّل — يستطيع المعلم فتح الحصة في أي وقت</option></select></div>'+
    devNumField('tattDefault','أيام السماح الافتراضية لتسجيل تفقد الحضور الفائت', r.tattDefault, 'الافتراضي 3',0,60)+
    devNumField('recStreak','عدد مرات «لم يسمع/عنده اختبار» المتتالية قبل التنبيه', r.recStreak, 'الافتراضي 3',2,20)+
    '</div><h3 style="margin:14px 0 8px">نقاط الطلاب</h3><div class="cfg" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px">'+
    [['present','حاضر'],['late','متأخر'],['absent','غائب'],['good','جيد'],['vgood','جيد جداً'],['excellent','ممتاز'],['redo','إعادة'],['streakDays','أيام سلسلة الحضور'],['streakBonus','مكافأة السلسلة'],['examFactor','معامل الاختبار']].map(function(x){
      return devNumField('pr_'+x[0], x[1], pr[x[0]], '', -1000, 1000);
    }).join('')+
    '</div><div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ القواعد</button></div></form>';
  return h;
}
function devLayoutCard(){
  var ly = DV().layout || {}, per = ly.per || {};
  var lines = Object.keys(per).map(function(k){ return k+' => '+per[k]; }).join('\n');
  var opt = function(v,t,cur){ return '<option value="'+v+'"'+(cur===v?' selected':'')+'>'+t+'</option>'; };
  var acts = Object.keys(ACT).filter(function(k){return /^[A-Za-z0-9_]+$/.test(k);}).sort();
  return '<form class="card" id="devlayout" novalidate><h2>حجم ومكان الأزرار</h2><div class="cfg">'+
    devNumField('scale','حجم كل الأزرار (1 = الحالي، 1.3 = أكبر، 0.85 = أصغر)', ly.scale, 'من 0.7 إلى 1.8',0.7,1.8)+
    devNumField('radius','استدارة الزوايا (بكسل)', ly.radius, '0 = حادة، 20 = دائرية',0,40)+
    devNumField('gap','المسافة بين الأزرار (بكسل)', ly.gap, '',0,40)+
    '<div class="fld"><label>مكان صفوف الأزرار</label><select name="align">'+opt('','كما هو',ly.align||'')+opt('start','بداية السطر',ly.align)+opt('center','الوسط',ly.align)+opt('end','نهاية السطر',ly.align)+opt('between','موزّعة على العرض',ly.align)+'</select></div>'+
    '<div class="fld"><label>أزرار الحفظ في النوافذ والنماذج</label><select name="stickyBar">'+opt('','كما هي',ly.stickyBar?'on':'')+opt('on','ثابتة أسفل الشاشة أثناء التمرير',ly.stickyBar?'on':'')+'</select></div>'+
    '</div><h3 style="margin:14px 0 8px">زر بعينه</h3>'+
    '<p class="note">سطر لكل زر بصيغة: <b>اسم الزر =&gt; الإجراء</b>. الإجراءات: <span dir="ltr">hide, sm, lg, first, last, end</span> ويمكن حصرها بأدوار: <span dir="ltr">hide @teacher,student</span> (إخفاء، صغير، كبير، أول الصف، آخر الصف، يُدفع لنهاية السطر). اسم الزر هو قيمة data-act (القائمة أدناه).</p>'+
    '<details style="margin:6px 0"><summary>أسماء الأزرار المتاحة</summary><div dir="ltr" style="font-size:12px;columns:3 150px;margin-top:6px">'+acts.map(esc).join('<br>')+'</div></details>'+
    '<textarea name="per" rows="5" style="width:100%;font:inherit" placeholder="saveSession => lg">'+esc(lines)+'</textarea>'+
    '<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ</button><button type="button" class="btn" data-act="devLayoutReset">إرجاع الافتراضي</button></div></form>';
}
ACT.devLayoutReset = function(){
  var d = Object.assign({}, DV()); delete d.layout;
  var top = Object.assign({}, S.settings, {dev:d}); delete top.id;
  Data.put('settings','main',top).then(function(){ DEV_SIG=null; toast('أُرجعت الأزرار للوضع الافتراضي'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
};
/* ---------- أزرار ووظائف جديدة ---------- */
var CX_TYPES = ['link','wa','tel','page','view','act'];
function cxList(){ return (DV().custom || []).filter(function(c){ return c && c.id && c.label; }); }
function cxVisible(c){
  var r = myRole(); if(r==='admin') return true;
  return !c.roles || !c.roles.length || c.roles.indexOf(r) >= 0;
}
function cxUrl(c){
  var v = String(c.value||'').trim();
  if(c.type==='wa'){ v = v.replace(/[^0-9]/g,''); return v ? 'https://wa.me/'+v : ''; }
  if(c.type==='tel'){ v = v.replace(/[^0-9+]/g,''); return v ? 'tel:'+v : ''; }
  if(c.type==='link') return /^(https?:\/\/|mailto:|tel:)/i.test(v) ? v : '';
  return '';
}
function cxRun(c){
  if(c.type==='view'){ if(VIEWS[c.value]) { S.view = c.value; render(); } else toast('القسم غير موجود'); return; }
  if(c.type==='act'){ if(typeof ACT[c.value]==='function') ACT[c.value]({}); else toast('الإجراء غير موجود'); return; }
  if(c.type==='page'){ S.view = 'cx_'+c.id; render(); return; }
  var u = cxUrl(c); if(u) window.open(u, '_blank', 'noopener'); else toast('الرابط غير صالح');
}
ACT.cxRun = function(d){ var c = cxList().filter(function(x){return x.id===d.i;})[0]; if(c) cxRun(c); };
function cxButtons(where){
  var l = cxList().filter(function(c){ return cxVisible(c) && (c.where==='both' || c.where===where); });
  return l.map(function(c){ return '<button type="button" class="btn" data-act="cxRun" data-i="'+esc(c.id)+'">'+esc(c.label)+'</button>'; }).join('');
}
function cxPage(c){
  var h = vh(c.label, '');
  var txt = String(c.text||'').trim();
  h += '<div class="card">'+(txt ? '<p style="white-space:pre-wrap">'+esc(txt)+'</p>' : '')+
       (cxUrl(c)||c.type==='act'||c.type==='view' ? '<div class="btns"><button type="button" class="btn pri" data-act="cxGo" data-i="'+esc(c.id)+'">'+esc(c.label)+'</button></div>' : '')+'</div>';
  return h;
}
ACT.cxGo = function(d){ var c = cxList().filter(function(x){return x.id===d.i;})[0]; if(c){ var t=c.type; c = Object.assign({},c,{type:(t==='page'?'link':t)}); cxRun(c); } };
function cxRegister(){
  Object.keys(VIEWS).forEach(function(k){ if(k.indexOf('cx_')===0) delete VIEWS[k]; });
  cxList().forEach(function(c){ VIEWS['cx_'+c.id] = function(){ return cxVisible(c) ? cxPage(c) : vh('غير مصرّح',''); }; });
}
function devCustomCard(){
  var lines = cxList().map(function(c){ return [c.label, c.type, c.value||'', c.where||'dash', (c.roles||[]).join(',')||'all'].join(' | '); }).join('\n');
  return '<form class="card" id="devcustom" novalidate><h2>أزرار ووظائف جديدة</h2>'+
    '<p class="note">سطر لكل زر بصيغة: <b dir="ltr">الاسم | النوع | القيمة | المكان | الأدوار</b></p>'+
    '<ul class="note" style="margin:6px 0 10px;padding-inline-start:18px">'+
    '<li><b dir="ltr">link</b> فتح رابط (https:// أو mailto:)</li><li><b dir="ltr">wa</b> محادثة واتساب (القيمة رقم الهاتف بالصيغة الدولية)</li><li><b dir="ltr">tel</b> اتصال هاتفي</li>'+
    '<li><b dir="ltr">page</b> صفحة نصية جديدة (القيمة: النص)</li><li><b dir="ltr">view</b> فتح قسم موجود في التطبيق (القيمة: اسم القسم)</li><li><b dir="ltr">act</b> تشغيل وظيفة موجودة في التطبيق (القيمة: اسمها)</li>'+
    '<li>المكان: <b dir="ltr">nav</b> القائمة الجانبية، <b dir="ltr">dash</b> لوحة التحكم، <b dir="ltr">both</b> الاثنان</li>'+
    '<li>الأدوار: <b dir="ltr">all</b> أو قائمة مفصولة بفواصل من <span dir="ltr">teacher, cs, rm, am, gm, student, parent</span></li></ul>'+
    '<textarea name="custom" rows="8" style="width:100%;font:inherit" placeholder="واتساب الدعم | wa | 963912345678 | dash | teacher,student">'+esc(lines)+'</textarea>'+
    '<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ</button></div></form>';
}
function devPlansCard(){
  return '<div class="card"><h2>الخطط والمناهج</h2>'+
    '<p class="note">استورد خطط الكتب والدروس والأهداف من ملف Excel، أو عدّلها من شاشة الكتب. تظهر الخطط فوراً للمعلمين حسب مستوى حلقاتهم.</p>'+
    '<div class="btns" style="margin-top:10px">'+
    '<button type="button" class="btn pri" data-act="nxTemplate">'+ico('dl')+'تنزيل قالب Excel لخطط الكتب</button>'+
    '<button type="button" class="btn" data-act="plImport">'+ico('up')+'رفع ملف خطط (Excel)</button>'+
    '<button type="button" class="btn" data-act="importBooksExcel">'+ico('up')+'استيراد كتب (Excel)</button>'+
    '<button type="button" class="btn" data-act="nav" data-v="books">'+ico('books')+'تعديل الكتب والدروس</button>'+
    '</div><p class="note" style="margin-top:10px">ملفات PDF: لا يقرؤها التطبيق مباشرة. أرسل الملف لـClaude في المحادثة ليحوّله إلى Excel جاهز للاستيراد.</p></div>';
}
function devTextCard(){
  var d = DV(), lb = d.labels || {}, hid = d.hiddenNav || [];
  var lines = Object.keys(lb).map(function(k){ return k+' => '+lb[k]; }).join('\n');
  return '<form class="card" id="devtext" novalidate><h2>النصوص والمسميات</h2>'+
    '<p class="note">سطر لكل تغيير بصيغة: <b>النص الحالي =&gt; النص الجديد</b>. يُستبدل في كل الشاشات (باللغة العربية). مثال: <span dir="ltr">حصة =&gt; جلسة</span></p>'+
    '<textarea id="devlabels" name="labels" rows="8" style="width:100%;font:inherit" placeholder="النص الحالي => النص الجديد">'+esc(lines)+'</textarea>'+
    '<h3 style="margin:14px 0 8px">الأقسام الظاهرة في القائمة</h3><p class="note">ألغِ التحديد لإخفاء قسم عن كل الحسابات (لا يتأثر حساب المبرمج).</p>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px">'+
    NAV_ALL.filter(function(n){return n[0]!=='dash';}).map(function(n){
      return '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" name="nav_'+esc(n[0])+'"'+(hid.indexOf(n[0])<0?' checked':'')+'> '+esc(n[1])+'</label>';
    }).join('')+'</div>'+
    '<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ</button></div></form>';
}

/* ---------- الأحداث ---------- */
document.addEventListener('change', function(ev){
  var id = ev.target && ev.target.id;
  if(id !== 'devlogofile' && id !== 'devlogo2file' && id !== 'devwmfile') return;
  var f = ev.target.files && ev.target.files[0]; if(!f) return;
  if(f.size > 8*1024*1024){ toast('الصورة كبيرة (الحد 8 ميغابايت)'); return; }
  var fail = function(e){ toast((e && e.message) || 'تعذّر قراءة الصورة'); };
  if(id === 'devlogofile'){
    devImgResize(f, 112).then(function(q){ S.ui.devLogoQr = q; });
    devImgResize(f, 512).then(function(u){ S.ui.devLogo = u; S.ui.devIcon = null; devImgResize(f, 192).then(function(i){ S.ui.devIcon = i; }); render(); }, fail);
  } else if(id === 'devlogo2file'){
    devImgResize(f, 320).then(function(u){ S.ui.devLogo2 = u; render(); }, fail);
  } else {
    devImgResize(f, 512).then(function(u){ S.ui.devWm = u; render(); }, fail);
  }
});
ACT.devLogoClear = function(){ S.ui.devLogo = ''; S.ui.devLogoQr = ''; S.ui.devIcon = ''; render(); };
ACT.devLogo2Clear = function(){ S.ui.devLogo2 = ''; render(); };
ACT.devWmClear = function(){ S.ui.devWm = ''; render(); };
/* استخراج لون أساسي ولون تمييز من الشعار (أكثر لونين تشبّعاً وتكراراً) */
ACT.devColorsFromLogo = function(){
  var src = (S.ui.devLogo !== undefined) ? S.ui.devLogo : (brandB().logo || ''); if(!src){ toast('ارفع شعاراً أولاً'); return; }
  var im = new Image();
  im.onerror = function(){ toast('تعذّر قراءة الشعار'); };
  im.onload = function(){
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.drawImage(im, 0, 0, 64, 64);
    var px = g.getImageData(0,0,64,64).data, bins = {}, i;
    for(i=0;i<px.length;i+=4){
      if(px[i+3] < 200) continue;
      var r = px[i], gg = px[i+1], b = px[i+2], mx = Math.max(r,gg,b), mn = Math.min(r,gg,b), sat = mx ? (mx-mn)/mx : 0;
      if(sat < .25 || mx < 50 || mn > 235) continue;
      var k = (r>>5)+','+(gg>>5)+','+(b>>5), o = bins[k] || (bins[k] = {n:0,r:0,g:0,b:0,s:0});
      o.n++; o.r += r; o.g += gg; o.b += b; o.s += sat;
    }
    var arr = Object.keys(bins).map(function(k){ var o = bins[k]; return {n:o.n, s:o.s/o.n, hex:'#'+[o.r/o.n,o.g/o.n,o.b/o.n].map(function(v){ return ('0'+Math.round(v).toString(16)).slice(-2); }).join('').toUpperCase(), rgb:[o.r/o.n,o.g/o.n,o.b/o.n]}; });
    if(!arr.length){ toast('لم أجد ألواناً واضحة في الشعار'); return; }
    arr.sort(function(a,b){ return b.n*(0.5+b.s) - a.n*(0.5+a.s); });
    var p1 = arr[0], p2 = arr.filter(function(x){ var d = Math.abs(x.rgb[0]-p1.rgb[0])+Math.abs(x.rgb[1]-p1.rgb[1])+Math.abs(x.rgb[2]-p1.rgb[2]); return d > 120; })[0];
    var form = document.getElementById('devbrand'); if(!form) return;
    function setC(n, v){ var el = form.elements['c_'+n]; if(el && v) el.value = v.toLowerCase(); }
    setC('accent', p1.hex); setC('accentSoft', devMix(p1.hex,'#FFFFFF',.88)); setC('side', devMix(p1.hex,'#FFFFFF',.9)); setC('sideInk', devMix(p1.hex,'#000000',.55));
    if(p2) setC('amber', p2.hex);
    toast('استُخرجت الألوان — راجعها ثم اضغط «حفظ الهوية»');
  };
  im.src = src;
};
ACT.devBrandReset = function(){
  if(!hbOk('إرجاع الهوية (الشعار والألوان والاسم) إلى الأصل؟', function(){ ACT.devBrandReset(); })) return;
  var d = Object.assign({}, DV()); delete d.brand; delete S.ui.devLogo; delete S.ui.devLogo2; delete S.ui.devWm; delete S.ui.devIcon;
  var top = Object.assign({}, S.settings, {dev:d, institution:DEV_DEFAULT_NAME}); delete top.id;
  Data.put('settings','main',top).then(function(){ toast('أُرجعت الهوية الأصلية'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
};
document.addEventListener('submit', function(ev){
  var id = ev.target && ev.target.id;
  if(id!=='devbrand' && id!=='devrules' && id!=='devtext' && id!=='devlayout' && id!=='devcustom') return;
  ev.preventDefault();
  if(!isDev() || !canWrite()) return;
  var f = ev.target, o = {};
  new FormData(f).forEach(function(v,k){ o[k] = String(v==null?'':v); });
  var p;
  if(id==='devbrand'){
    var colors = {};
    DEV_COLORS.forEach(function(x){ var v = devHex(o['c_'+x[0]]); if(v && v !== x[2]) colors[x[0]] = v; });
    var logo = (S.ui.devLogo !== undefined) ? S.ui.devLogo : ((DV().brand||{}).logo || '');
    var brand = {}; if(Object.keys(colors).length) brand.colors = colors; var fnt = {}; DEV_FONT_ROLES.forEach(function(r){ var n = devFontOk(o['f_'+r[0]]); if(n && n !== r[2]) fnt[r[0]] = n; }); if(Object.keys(fnt).length) brand.fonts = fnt; var szs = {}; [['body',.8,1.6],['quran',.8,2]].forEach(function(x){ var v = String(o['s_'+x[0]]||'').trim(); if(v !== ''){ var nv = Math.max(x[1],Math.min(x[2],num(v))); if(nv !== 1) szs[x[0]] = nv; } }); if(Object.keys(szs).length) brand.sizes = szs; var org2 = String(o.org2 === undefined ? 'للقرآن الكريم وعلومه' : o.org2).trim().slice(0,80); if(org2 !== 'للقرآن الكريم وعلومه') brand.org2 = org2;
    var lg2s = (S.ui.devLogo2 !== undefined) ? S.ui.devLogo2 : ((DV().brand||{}).logo2 || ''); if(brandImgOk(lg2s)) brand.logo2 = lg2s; if(o.logo2Off === '1') brand.logo2Off = true;
    var wms = (S.ui.devWm !== undefined) ? S.ui.devWm : ((DV().brand||{}).wm || ''); if(brandImgOk(wms)) brand.wm = wms;
    if(logo){ var ic = (S.ui.devIcon !== undefined && S.ui.devIcon !== null) ? S.ui.devIcon : ((DV().brand||{}).icon || ''); if(brandImgOk(ic)) brand.icon = ic; }
    if(logo){ brand.logo = logo; var ql = (S.ui.devLogoQr !== undefined) ? S.ui.devLogoQr : ((DV().brand||{}).qrLogo || ''); if(ql) brand.qrLogo = ql; }
    var d2 = Object.assign({}, DV()); if(Object.keys(brand).length) d2.brand = brand; else delete d2.brand;
    var top = Object.assign({}, S.settings, {dev:d2, institution:(o.institution||'').trim()||DEV_DEFAULT_NAME}); delete top.id;
    p = Data.put('settings','main',top).then(function(){ delete S.ui.devLogo; delete S.ui.devLogoQr; delete S.ui.devLogo2; delete S.ui.devWm; delete S.ui.devIcon; toast('حُفظت الهوية — تظهر لكل الحسابات'); });
  } else if(id==='devrules'){
    var top2 = {}, rr = Object.assign({}, (DV().rules||{}));
    function numOrDel(obj,k,v,min,max){ if(String(v).trim()===''){ delete obj[k]; return; } obj[k] = Math.max(min,Math.min(max,num(v))); }
    numOrDel(top2,'sessionEditHours',o.sessionEditHours,0,1440); numOrDel(top2,'sessionLockMin',o.sessionLockMin,0,1440);
    var merged = Object.assign({}, S.settings);
    ['sessionEditHours','sessionLockMin'].forEach(function(k){ if(k in top2) merged[k] = top2[k]; else delete merged[k]; });
    rr.openGate = (o.openGate==='off') ? 'off' : 'on'; if(rr.openGate==='on') delete rr.openGate;
    numOrDel(rr,'tattDefault',o.tattDefault,0,60); numOrDel(rr,'recStreak',o.recStreak,2,20);
    var pr = Object.assign({}, (S.settings||{}).rules||{});
    ['present','late','absent','good','vgood','excellent','redo','streakDays','streakBonus','examFactor'].forEach(function(k){
      if(String(o['pr_'+k]||'').trim()!=='') pr[k] = num(o['pr_'+k]);
    });
    merged.rules = pr; merged.dev = Object.assign({}, DV(), {rules:rr}); delete merged.id;
    p = Data.put('settings','main',merged).then(function(){ toast('حُفظت القواعد'); });
  } else if(id==='devcustom'){
    var cl = [], seen = {};
    String(o.custom||'').split(/\r?\n/).forEach(function(line, i){
      var a = line.split('|').map(function(x){return x.trim();}); if(a.length<2 || !a[0]) return;
      if(CX_TYPES.indexOf(a[1])<0) return;
      var id2 = 'b'+(i+1), val = a[2]||'';
      var c = {id:id2, label:a[0].slice(0,60), type:a[1], where:(['nav','dash','both'].indexOf(a[3])>=0?a[3]:'dash')};
      if(a[1]==='page') c.text = val.slice(0,2000); else c.value = val.slice(0,500);
      var rs = (a[4]||'all').split(',').map(function(x){return x.trim();}).filter(function(x){return DEV_ROLES.indexOf(x)>=0;});
      if(rs.length) c.roles = rs;
      if(a[1]==='link' && !cxUrl(c)) return;
      cl.push(c);
    });
    var d5 = Object.assign({}, DV()); if(cl.length) d5.custom = cl; else delete d5.custom;
    var top5 = Object.assign({}, S.settings, {dev:d5}); delete top5.id;
    p = Data.put('settings','main',top5).then(function(){ toast('حُفظت الأزرار والوظائف — تصل لكل الحسابات'); });
  } else if(id==='devlayout'){
    var ly = {};
    [['scale',.7,1.8],['radius',0,40],['gap',0,40]].forEach(function(x){ if(String(o[x[0]]||'').trim()!=='') ly[x[0]] = Math.max(x[1],Math.min(x[2],num(o[x[0]]))); });
    if(DEV_ALIGN[o.align]) ly.align = o.align;
    if(o.stickyBar==='on') ly.stickyBar = true;
    var per = {};
    String(o.per||'').split(/\r?\n/).forEach(function(line){
      var i = line.indexOf('=>'); if(i<1) return;
      var a = line.slice(0,i).trim(), b = line.slice(i+2).trim();
      var bb = b.split('@'); if(/^[A-Za-z0-9_]+$/.test(a) && ['hide','sm','lg','first','last','end'].indexOf(bb[0].trim())>=0) per[a] = bb[0].trim() + (bb[1] && bb[1].trim() ? '@'+bb[1].replace(/\s/g,'') : '');
    });
    if(Object.keys(per).length) ly.per = per;
    var d4 = Object.assign({}, DV()); if(Object.keys(ly).length) d4.layout = ly; else delete d4.layout;
    var top4 = Object.assign({}, S.settings, {dev:d4}); delete top4.id;
    p = Data.put('settings','main',top4).then(function(){ toast('حُفظ حجم ومكان الأزرار — يصل لكل الحسابات'); });
  } else {
    var lbl = {};
    String(o.labels||'').split(/\r?\n/).forEach(function(line){
      var i = line.indexOf('=>'); if(i<1) return;
      var a = line.slice(0,i).trim(), b = line.slice(i+2).trim();
      if(a && b && a !== b) lbl[a] = b;
    });
    var hid = []; NAV_ALL.forEach(function(n){ if(n[0]!=='dash' && !('nav_'+n[0] in o)) hid.push(n[0]); });
    var d3 = Object.assign({}, DV()); if(Object.keys(lbl).length) d3.labels = lbl; else delete d3.labels;
    if(hid.length) d3.hiddenNav = hid; else delete d3.hiddenNav;
    var top3 = Object.assign({}, S.settings, {dev:d3}); delete top3.id;
    p = Data.put('settings','main',top3).then(function(){ toast('حُفظت النصوص والقائمة'); });
  }
  p.then(function(){ DEV_SIG = null; render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
});

/* بطاقة اختصارات في لوحة التحكم */
var _dash_p25 = VIEWS.dash;
VIEWS.dash = function(){
  var h = _dash_p25.apply(this, arguments);
  try{ var b = cxButtons('dash'); if(b) h += '<div class="card"><h2>اختصارات</h2><div class="btns">'+b+'</div></div>'; }catch(e){}
  return h;
};
/* السماح بصفحات الأزرار الجديدة لكل المستويات */
var _navAllowed_p25 = navAllowed;
navAllowed = function(v){
  if(String(v).indexOf('cx_')===0){ var c = cxList().filter(function(x){return 'cx_'+x.id===v;})[0]; return !!(c && cxVisible(c)); }
  return _navAllowed_p25.apply(this, arguments);
};

/* معاينة حيّة لاختيار الخط داخل لوحة المبرمج */
document.addEventListener('input', function(ev){
  var t = ev.target; if(!t || !/^f_(body|display|quran)$/.test(t.name||'')) return;
  var n = devFontOk(t.value), role = t.name.slice(2);
  var pv = document.querySelector('.devfp[data-role="'+role+'"]'); if(!pv) return;
  var rr = DEV_FONT_ROLES.filter(function(r){return r[0]===role;})[0];
  if(!n){ pv.style.fontFamily = ''; return; }
  var id = 'devfp_'+role, el = document.getElementById(id);
  if(!el){ el = document.createElement('link'); el.id = id; el.rel = 'stylesheet'; document.head.appendChild(el); }
  el.onerror = function(){ pv.style.fontFamily = ''; pv.setAttribute('title','تعذّر تحميل هذا الخط من Google Fonts — تحقق من اسمه بالإنجليزية'); toast('الخط «'+n+'» غير موجود في Google Fonts أو تعذّر تحميله'); };
  el.onload = function(){ pv.removeAttribute('title'); };
  el.href = 'https://fonts.googleapis.com/css2?family='+n.replace(/ /g,'+')+'&display=swap';
  pv.style.fontFamily = "'"+n+"',"+rr[3];
});
