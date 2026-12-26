/* ============================================================
   v89) مكتبة الفيديو داخل التطبيق · تتبّع المشاهدة · الإحصائيات
   - قسم «مكتبة الفيديو»: شروح الكتب مرتّبة حسب الفن، تُشاهَد كلها داخل التطبيق.
   - المشغّل يستخدم YouTube IFrame API فيحسب المدة الفعلية والنسبة المشاهَدة من كل مقطع
     (يُحتسب التشغيل المتصل فقط؛ القفز للأمام لا يُحتسب مشاهدة).
   - السجل: المجموعة vwatch — معرّف السجل «uid~videoId» (ملف SQL رقم 51).
   - قائمة الاستبعاد LIB_BLOCK: أي عنصر يحمل أحد هذه الأسماء يُرفض عند الإضافة والاستيراد.
   ============================================================ */
var LIB_BLOCK = ['البوطي', 'عدنان إبراهيم'];   /* أضف هنا أسماء من لا تريد ظهور شروحهم */
var VT_BUCKET = 2, VT_DONE = 90;              /* دقّة التتبّع بالثواني · نسبة اعتبار المقطع «مكتملاً» */
function vNorm(s){ return String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(); }
function libBlocked(d){ if(!d) return false; var t = vNorm([d.title, d.author, d.group].join(' ')); return LIB_BLOCK.some(function(n){ return t.indexOf(vNorm(n)) >= 0; }); }
(function(){
  var dp = Data.put;
  Data.put = function(col, id, d){ if(col === 'library' && libBlocked(d)){ return Promise.reject(new Error('هذا الاسم ضمن قائمة الاستبعاد (محتوى مثير للجدل).')); } return dp.apply(Data, arguments); };
  var bp = batchPut;
  batchPut = function(col, items){ if(col === 'library') items = (items || []).filter(function(i){ return !libBlocked(i && i.data); }); return bp.call(this, col, items); };
  /* ترتيب الأقسام: مكتبة الفيديو أولاً */
  var map = {}; LIB_SEC.forEach(function(s){ map[s[0]] = s; });
  LIB_SEC.length = 0;
  [['video', 'مكتبة الفيديو', 'الفنون', 'الفن', 'quranbook', 'video']].concat(['ilm', 'quran', 'tajweed', 'audio', 'books'].map(function(k){ return map[k]; })).forEach(function(s){ LIB_SEC.push(s); });
})();

/* ---------- شروح مقترحة (تُستورد «قيد الاعتماد» وتُراجَع قبل الإظهار) ---------- */
var VID_SEED = [
  {group: 'الحديث — الصحاح والسنن', title: 'الأربعون النووية', author: 'د. محمود خليفة الأزهري', url: 'https://www.youtube.com/playlist?list=PLoOM3_tUanQmlT03TSpujLUkpIVCUbuLs'},
  {group: 'العقيدة', title: 'جوهرة التوحيد', author: 'الشيخ مصطفى زغلول', url: 'https://www.youtube.com/playlist?list=PLyKSKLsF2ArS83DCNWvtxWK6YTiKuvl23'},
  {group: 'الفقه الشافعي', title: 'سفينة النجاة', author: 'السيد عبد الله الجفري', url: 'https://www.youtube.com/playlist?list=PLTHB4OPW4lBt3yYmQN99AIabyo9GEDNab'},
  {group: 'النحو', title: 'الأجرومية', author: 'د. طارق حمدي', url: 'https://www.youtube.com/playlist?list=PLBY2Qlgtu-LoteZ70o4MQA6HY2i6yz4aT'},
  {group: 'أصول الفقه وقواعده', title: 'الورقات', author: 'د. محمد سرور', url: 'https://www.youtube.com/playlist?list=PLzBn1rTQyOqV569eqHzkbNXb05tUF_3lI'},
  {group: 'علوم الحديث', title: 'المنظومة البيقونية', author: 'الشيخ ماجد الحموي', url: 'https://www.youtube.com/playlist?list=PLg2p65v55oBljlpfmHINqBPTs4uhZdqW0'},
  {group: 'الفقه المالكي', title: 'متن الأخضري', author: 'د. حسن بن داود بوقليل', url: 'https://www.youtube.com/playlist?list=PLMlO00UlW40MCpUL4mPfTZ_PtzS5EINHP'},
  {group: 'التزكية والأخلاق', title: 'الحكم العطائية', author: 'الشيخ محمد صالح المرابع', url: 'https://www.youtube.com/playlist?list=PLQtPEQcFOMBb-l7FRBPMRQY_yyMDI99Xu'},
  {group: 'العقيدة', title: 'متن السنوسية', author: 'د. علي صالح', url: 'https://www.youtube.com/playlist?list=PL5004EFE9760BCBED'},
  {group: 'الحديث — الصحاح والسنن', title: 'رياض الصالحين', author: 'د. محمد الصغير', url: 'https://www.youtube.com/playlist?list=PLqm4eKZ6hGSAtDi1dU0F3usgWZcB4A8d-'}
];
function vidSeedList(){
  var out = VID_SEED.slice();
  ilmList().forEach(function(r){ var i = r.url && libParse(r.url); if(i && i.type === 'yt') out.push({group: r.group, title: r.title.replace(/\s*[—-]\s*مرئي\s*$/, ''), author: r.author, url: r.url}); });
  return out.filter(function(x){ return !libBlocked(x); });
}
function vidSeedTodo(){ var have = {}; libAll().forEach(function(x){ if(x.section === 'video') have[x.url] = 1; }); return vidSeedList().filter(function(x){ return !have[libParse(x.url).url]; }); }
function vidPending(){ return libAll().filter(function(x){ return x && x.section === 'video' && x.active === false; }); }
ACT.vidSeed = function(){
  if(!ilmGm()) return;
  var todo = vidSeedTodo(); if(!todo.length){ toast('كل الشروح المقترحة مستوردة'); return; }
  confirmBox('استيراد الشروح المرئية', 'سيُضاف ' + todo.length + ' شرحًا بحالة «قيد الاعتماد»، ولا يظهر لأحد قبل أن تراجع الشيخ والمحتوى وتعتمده.', 'استيراد', function(){
    var me = SB.user ? SB.user.id : 'local', base = Date.now();
    batchPut('library', todo.map(function(r, i){ return {id: uid(), data: {section: 'video', group: r.group, title: r.title, author: r.author, url: libParse(r.url).url, order: i + 1, active: false, by: me, ts: base}}; }))
      .then(function(){ toast('أُضيف ' + todo.length + ' — راجع ثم اعتمد'); S.ui.libSec = 'video'; S.ui.libG = ''; render(); }, function(e){ toast(errMsg(e)); });
  });
};
ACT.vidApproveAll = function(){
  var its = vidPending(); if(!its.length) return;
  confirmBox('اعتماد الشروح', 'اعتماد ' + its.length + ' شرحًا وإظهارها للجميع؟', 'اعتماد الكل', function(){ ilmSetActive(its, true).then(function(){ toast('اعتُمد ' + its.length); render(); }, function(e){ toast(errMsg(e)); }); });
};
ACT.vidAdd = function(d){ if(libMgr()) libForm(null, {section: 'video', group: d.g || ''}); };

/* ---------- سجلات المشاهدة ---------- */
function vtMe(){ return SB.user ? SB.user.id : 'local'; }
function vwAll(){ return Array.isArray(S.vwatch) ? S.vwatch : []; }
function vwMine(){ var me = vtMe(); return vwAll().filter(function(x){ return x.createdBy === me || x.uid === me; }); }
function vtCount(c){ var n = 0; c = String(c || ''); for(var i = 0; i < c.length; i++) if(c.charCodeAt(i) === 49) n++; return n; }
function vwUniq(x){ var u = vtCount(x.cov) * VT_BUCKET, d = num(x.dur); return d ? Math.min(d, u) : u; }
function vtMins(s){ s = Math.round(num(s)); if(s < 60) return s + ' ث'; var m = Math.round(s / 60); return m < 60 ? m + ' د' : (Math.floor(m / 60) + ' س' + (m % 60 ? ' ' + (m % 60) + ' د' : '')); }
function vtDate(t){ try{ return new Date(num(t)).toLocaleDateString('ar'); }catch(e){ return ''; } }
function vtName(){ var m = S.me || {}, st = m.studentId ? find('students', m.studentId) : null; return (st && st.name) || (S.profile && S.profile.name) || (SB.user && SB.user.email) || '—'; }
function vtPut(id, rec){
  var a = S.vwatch = Array.isArray(S.vwatch) ? S.vwatch : [], k = -1;
  a.forEach(function(x, i){ if(x.id === id) k = i; });
  var row = Object.assign({id: id}, rec); if(k >= 0) a[k] = row; else a.push(row);
  if(Data.db && SB.client && SB.user){   /* حفظ مباشر دون إعادة رسم الصفحة حتى لا يُقطع المشغّل */
    return SB.client.from('docs').upsert({col: 'vwatch', id: id, data: rec, updated_at: new Date().toISOString(), updated_by: SB.user.id}).then(function(r){ if(r.error) throw r.error; });
  }
  try{ if(!Data.local.vwatch) Data.local.vwatch = {}; Data.local.vwatch[id] = Object.assign({}, rec); Data.saveLocal(); }catch(e){}
  return Promise.resolve();
}

/* ---------- المشغّل المتتبَّع ---------- */
var VT = null, _vtLph = libPlayerHtml, _vtLom = libOpenModal;
libPlayerHtml = function(it){
  var i = libInfoOf(it);
  if(i && i.type === 'yt') return '<div class="lib-frame"><div id="vtBox"></div></div><p id="vtInfo" class="note vt-info">تُسجَّل مشاهدتك تلقائيًا (المدة ونسبة ما شاهدته).</p>';
  return _vtLph(it);
};
libOpenModal = function(it){ _vtLom(it); var i = libInfoOf(it); if(i && i.type === 'yt') vtInit(it, i); else vtStop(); };
var _vtApiP = null;
function vtApi(){
  if(window.YT && window.YT.Player) return Promise.resolve();
  if(_vtApiP) return _vtApiP;
  _vtApiP = new Promise(function(res, rej){
    var to = setTimeout(function(){ rej(new Error('timeout')); }, 9000), prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function(){ clearTimeout(to); try{ if(prev) prev(); }catch(e){} res(); };
    var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api';
    sc.onerror = function(){ clearTimeout(to); rej(new Error('load')); };
    document.head.appendChild(sc);
  });
  _vtApiP.catch(function(){ _vtApiP = null; });
  return _vtApiP;
}
function vtStop(){ if(!VT) return; clearInterval(VT.tick); try{ vtSave(); }catch(e){} VT = null; }
function vtInit(it, info){
  vtStop();
  VT = {it: it, info: info, rec: {}, cur: '', last: -1, dirty: 0, lastSave: 0, player: null, tick: 0, n: 0};
  var V = VT;
  vtApi().then(function(){
    if(VT !== V || !document.getElementById('vtBox')) return;
    var pv = {rel: 0, modestbranding: 1, playsinline: 1, enablejsapi: 1, hl: 'ar', origin: location.origin}, o = {host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', playerVars: pv,
      events: {onStateChange: function(e){ if(VT === V && (e.data === 2 || e.data === 0)){ V.last = -1; vtSave(); } }}};
    if(info.list && !info.v){ pv.listType = 'playlist'; pv.list = info.list; } else { o.videoId = info.v; if(info.list) pv.list = info.list; }
    V.player = new YT.Player('vtBox', o);
    V.tick = setInterval(vtTick, 1000);
  }, function(){
    var b = document.getElementById('vtBox'); if(b && b.parentNode) b.parentNode.outerHTML = _vtLph(it);
    var n = document.getElementById('vtInfo'); if(n) n.textContent = 'تعذّر تفعيل تسجيل المشاهدة على هذا الجهاز.';
    VT = null;
  });
}
function vtTick(){
  var V = VT; if(!V) return;
  var el = document.getElementById('vtBox');
  if(!el){ vtStop(); return; }
  var p = V.player; if(!p || !p.getPlayerState) return;
  if(p.getIframe && p.getIframe() !== el){ var it = V.it, inf = V.info; vtInit(it, inf); return; }   /* أُعيد رسم النافذة */
  if(p.getPlayerState() !== 1 || document.hidden){ V.last = -1; return; }
  var vd = p.getVideoData ? p.getVideoData() : {}, vid = vd && vd.video_id, dur = Math.round(p.getDuration() || 0);
  if(!vid || !dur) return;
  if(vid !== V.cur){
    vtSave(); V.cur = vid; V.last = -1; V.title = vd.title || '';
    var old = vwAll().filter(function(x){ return x.id === vtMe() + '~' + vid; })[0] || {};
    V.rec = {cov: old.cov || '', secs: num(old.secs), first: old.first || 0, pos: num(old.pos), dur: dur};
  }
  var r = V.rec, len = Math.ceil(dur / VT_BUCKET), c = r.cov || '';
  if(c.length !== len){ while(c.length < len) c += '0'; r.cov = c.slice(0, len); }
  r.dur = dur;
  var t = p.getCurrentTime();
  if(V.last >= 0 && t >= V.last && t - V.last <= 3){
    r.secs += t - V.last;
    var b = Math.floor(t / VT_BUCKET);
    if(b < len && r.cov.charAt(b) !== '1') r.cov = r.cov.slice(0, b) + '1' + r.cov.slice(b + 1);
    V.dirty = 1;
  }
  V.last = t; r.pos = t;
  if(V.dirty && Date.now() - V.lastSave > 20000) vtSave();
  if(++V.n % 3 === 0){ var n = document.getElementById('vtInfo'); if(n) n.textContent = 'شاهدتَ ' + Math.min(100, Math.round(vwUniq(r) / dur * 100)) + '% من هذا المقطع · تُسجَّل مشاهدتك تلقائيًا.'; }
}
function vtSave(){
  var V = VT; if(!V || !V.cur || !V.dirty) return;
  V.dirty = 0; V.lastSave = Date.now();
  var r = V.rec, me = vtMe(), m = S.me || {}, pct = r.dur ? Math.min(100, Math.round(vwUniq(r) / r.dur * 100)) : 0;
  if(!r.first) r.first = Date.now();
  vtPut(me + '~' + V.cur, {uid: me, createdBy: me, name: vtName(), role: myRole(), studentId: m.studentId || '', centerId: m.centerId || '', lid: V.it.id, lt: String(V.it.title || ''), lg: String(V.it.group || ''),
    vid: V.cur, vt: V.title || '', dur: r.dur, cov: r.cov, secs: Math.round(r.secs), pct: pct, done: pct >= VT_DONE, pos: Math.round(r.pos || 0), first: r.first, last: Date.now()}).catch(function(){});
}
document.addEventListener('visibilitychange', function(){ if(document.hidden) try{ vtSave(); }catch(e){} });
window.addEventListener('pagehide', function(){ try{ vtSave(); }catch(e){} });

/* ---------- واجهة مكتبة الفيديو ---------- */
function vidMine(it){
  var rows = vwMine().filter(function(x){ return x.lid === it.id; });
  return {n: rows.length, done: rows.filter(function(x){ return x.done; }).length, secs: rows.reduce(function(s, x){ return s + vwUniq(x); }, 0), last: rows.reduce(function(m, x){ return Math.max(m, num(x.last)); }, 0)};
}
function vidCard(it){
  var gm = ilmGm(), mgr = libMgr(), me = vidMine(it), info = libInfoOf(it), pend = it.active === false;
  return '<div class="vl-card' + (pend ? ' off' : '') + '"><div class="vl-top"><span class="vl-play">▶</span><span class="vl-tag">' + esc(it.group || '') + '</span></div>' +
    '<b class="vl-t">' + esc(it.title || '') + '</b><small class="vl-a">' + esc(it.author || '') + (pend ? ' · <span class="vl-pend">قيد الاعتماد</span>' : '') + (!info ? ' · <span style="color:var(--bad)">رابط غير صالح</span>' : '') + '</small>' +
    '<div class="vl-meta">' + (me.secs ? '<span>⏱ ' + vtMins(me.secs) + '</span>' : '<span class="vl-new">لم تبدأ بعد</span>') + (me.done ? '<span class="vl-ok">✓ ' + me.done + ' مكتمل</span>' : '') + '</div>' +
    '<div class="vl-act"><button type="button" class="btn pri" data-act="libOpen" data-id="' + esc(it.id) + '">' + (me.secs ? 'تابع المشاهدة' : 'مشاهدة') + '</button>' +
    (gm && pend ? '<button type="button" class="btn" data-act="ilmApprove" data-id="' + esc(it.id) + '">اعتماد</button>' : '') +
    (mgr ? '<button type="button" class="btn" data-act="libVis" data-id="' + esc(it.id) + '" aria-label="من يراها" title="من يراها">' + ico('eye') + '</button><button type="button" class="btn" data-act="libEdit" data-id="' + esc(it.id) + '" aria-label="تعديل">' + ico('edit') + '</button><button type="button" class="btn" data-act="libDel" data-id="' + esc(it.id) + '" aria-label="حذف">' + ico('trash') + '</button>' : '') + '</div></div>';
}
function vidBar(){
  if(!ilmGm()) return '';
  var seed = vidSeedTodo().length, pend = vidPending().length;
  if(!seed && !pend) return '';
  return '<div class="card"><h2>إدارة الشروح المرئية</h2><p class="note">كل شرح يُضاف يبقى «قيد الاعتماد» ولا يراه غيرك حتى تراجع الشيخ والمحتوى. الأسماء المثيرة للجدل تُرفض تلقائيًا (القائمة LIB_BLOCK).</p><div class="btns">' +
    (seed ? '<button type="button" class="btn pri" data-act="vidSeed">استيراد الشروح المقترحة (' + seed + ')</button>' : '') +
    (pend ? '<button type="button" class="btn" data-act="vidApproveAll">اعتماد الكل (' + pend + ')</button>' : '') + '</div></div>';
}
function vidSubTabs(cur){
  var lab = myLevel() >= 2 ? 'الإحصائيات' : 'مشاهداتي';
  return '<div class="tabs vl-sub" role="group">' + [['browse', 'شروح الكتب'], ['stats', lab]].map(function(t){ return '<button type="button" data-act="vidTab" data-k="' + t[0] + '" aria-pressed="' + (cur === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
}
ACT.vidTab = function(d){ S.ui.vTab = d.k || 'browse'; render(); };
var VWL = {t: 0};
function vwLoad(){
  try{
    if(S.mode === 'shared' && SB.client && SB.user){
      if(Date.now() - VWL.t < 60000) return; VWL.t = Date.now();
      var me = SB.user.id, full = (myRole() === 'gm' || myRole() === 'admin');
      SB.client.from('docs').select('id,data').eq('col', 'vwatch').limit(5000).then(function(r){
        if(!r || r.error || !r.data) return;
        var rows = r.data.map(function(x){ return Object.assign({id: x.id}, x.data); }).filter(function(x){ return full || x.createdBy === me || (x.studentId && D.sMap[x.studentId]); });
        var before = vwAll().length; S.vwatch = rows;
        if(rows.length !== before && S.view === 'library') render();
      }, function(){});
    } else if(Data.local && Data.local.vwatch){ S.vwatch = Object.keys(Data.local.vwatch).map(function(k){ return Object.assign({id: k}, Data.local.vwatch[k]); }); }
  }catch(e){}
}
function vidView(){
  vwLoad();
  var mgr = libMgr(), q = String(S.ui.libq || '').trim().toLowerCase(), g = S.ui.libG || '', tab = S.ui.vTab || 'browse';
  var btns = mgr ? '<button type="button" class="btn pri" data-act="vidAdd" data-g="' + esc(g) + '">+ شرح مرئي</button> <button type="button" class="btn" data-act="libBulk" data-g="' + esc(g) + '">+ عدة روابط</button>' : '';
  var h = vh('المكتبة العلمية', 'شروح الكتب بالفيديو، مرتّبة حسب الفن — تُشاهَد داخل التطبيق وتُحتسب مشاهدتك تلقائيًا', btns) + libSecTabs('video') + vidSubTabs(tab);
  if(tab === 'stats') return h + vidStatsView();
  h += vidBar();
  var items = libItems('video');
  h += '<div class="lib-search"><input type="search" ' + bindAttr('libq') + ' value="' + esc(S.ui.libq || '') + '" placeholder="ابحث عن كتاب أو شيخ أو فن…" aria-label="بحث"></div>';
  if(q){
    var rs = items.filter(function(x){ return vNorm([x.title, x.author, x.group].join(' ')).toLowerCase().indexOf(vNorm(q)) >= 0; });
    return h + '<div class="card">' + (rs.length ? '<div class="vl-grid">' + rs.map(vidCard).join('') + '</div>' : emptyBox('لا نتائج', 'جرّب كلمة أخرى.')) + '</div>';
  }
  if(g){
    var gi = items.filter(function(x){ return String(x.group || 'بدون تصنيف') === g; });
    return h + '<div class="card"><div class="lib-crumb"><button type="button" class="btn" data-act="libGroup" data-g="">‹ الفنون</button><h2>' + esc(g) + '</h2></div>' +
      (gi.length ? '<div class="vl-grid">' + gi.map(vidCard).join('') + '</div>' : emptyBox('لا توجد شروح بعد', 'سيُضاف المحتوى قريبًا.')) + '</div>';
  }
  if(!items.length) return h + '<div class="card">' + emptyBox('لا توجد شروح مرئية بعد', ilmGm() ? 'اضغط «استيراد الشروح المقترحة» أو «+ شرح مرئي».' : (mgr ? 'ابدأ بـ «+ شرح مرئي».' : 'سيضيف المسؤول الشروح قريبًا.')) + '</div>';
  var map = {}, order = [], gi2 = ilmGroupIdx();
  items.forEach(function(x){ var k = String(x.group || 'بدون تصنيف'); if(!map[k]){ map[k] = 0; order.push(k); } map[k]++; });
  order.sort(function(a, b){ return (gi2[a] == null ? 99 : gi2[a]) - (gi2[b] == null ? 99 : gi2[b]) || a.localeCompare(b, 'ar'); });
  var mine = items.map(function(x){ return {it: x, m: vidMine(x)}; }).filter(function(o){ return o.m.last; }).sort(function(a, b){ return b.m.last - a.m.last; }).slice(0, 4);
  return h + (mine.length ? '<div class="card"><h2>تابع المشاهدة</h2><div class="vl-grid">' + mine.map(function(o){ return vidCard(o.it); }).join('') + '</div></div>' : '') +
    '<div class="card"><h2>الفنون</h2><div class="lib-grid">' + order.map(function(k){
      return '<button type="button" class="lib-card" data-act="libGroup" data-g="' + esc(k) + '"><span class="lib-ico">' + ico('quranbook') + '</span><b>' + esc(k) + '</b><small>' + map[k] + ' شرح</small></button>';
    }).join('') + '</div></div>';
}
(function(){
  var vl = VIEWS.library;
  VIEWS.library = function(){ if(!S.ui.libSec) S.ui.libSec = 'video'; return S.ui.libSec === 'video' ? vidView() : vl.apply(this, arguments); };
  var ir = ilmRow;
  ilmRow = function(it, wg){
    var h = ir(it, wg), k = vNorm(it.title), v = libAll().filter(function(x){ return x.section === 'video' && x.active !== false && vNorm(x.title) === k; })[0];
    if(!v || h.slice(-12) !== '</div></div>') return h;
    return h.slice(0, -12) + '<button type="button" class="btn pri" data-act="libOpen" data-id="' + esc(v.id) + '">▶ شرح مرئي</button></div></div>';
  };
})();

/* ---------- الإحصائيات ---------- */
function vwByUser(rows){
  var m = {}, out = [];
  rows.forEach(function(x){ var a = m[x.uid]; if(!a){ a = m[x.uid] = {uid: x.uid, name: x.name || '—', role: x.role, n: 0, secs: 0, done: 0, pct: 0, last: 0}; out.push(a); }
    a.n++; a.secs += vwUniq(x); a.pct += num(x.pct); if(x.done) a.done++; a.last = Math.max(a.last, num(x.last)); });
  out.forEach(function(a){ a.avg = a.n ? Math.round(a.pct / a.n) : 0; });
  return out.sort(function(a, b){ return b.secs - a.secs; });
}
function vwByVideo(rows){
  var m = {}, out = [];
  rows.forEach(function(x){ var a = m[x.vid]; if(!a){ a = m[x.vid] = {vid: x.vid, title: x.vt || x.lt || x.vid, book: x.lt || '', n: 0, secs: 0, done: 0, pct: 0}; out.push(a); }
    a.n++; a.secs += vwUniq(x); a.pct += num(x.pct); if(x.done) a.done++; });
  out.forEach(function(a){ a.avg = a.n ? Math.round(a.pct / a.n) : 0; });
  return out.sort(function(a, b){ return b.n - a.n; });
}
function vsBar(p){ return '<span class="vs-bar"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></span><b class="vs-p">' + p + '%</b>'; }
function vidStatsView(){
  var staff = myLevel() >= 2, rows = staff ? vwAll() : vwMine(), tab = S.ui.vsTab || 'users', q = vNorm(S.ui.vsq || '').toLowerCase();
  var users = vwByUser(rows), vids = vwByVideo(rows), secs = rows.reduce(function(s, x){ return s + vwUniq(x); }, 0), done = rows.filter(function(x){ return x.done; }).length;
  var avg = rows.length ? Math.round(rows.reduce(function(s, x){ return s + num(x.pct); }, 0) / rows.length) : 0;
  var cards = '<div class="vs-cards"><div><b>' + (staff ? users.length : rows.length) + '</b><small>' + (staff ? 'مشاهِد' : 'مقطع شاهدته') + '</small></div><div><b>' + vtMins(secs) + '</b><small>مدة المشاهدة</small></div><div><b>' + done + '</b><small>مقطع مكتمل</small></div><div><b>' + avg + '%</b><small>متوسط الإكمال</small></div></div>';
  if(!rows.length) return '<div class="card">' + cards + emptyBox('لا توجد مشاهدات مسجّلة بعد', 'تظهر هنا بعد أن يبدأ المستخدمون مشاهدة الشروح.') + '</div>';
  if(!staff){
    return '<div class="card">' + cards + '<div class="lib-list">' + rows.slice().sort(function(a, b){ return num(b.last) - num(a.last); }).map(function(x){
      return '<div class="lib-item"><div class="lib-main"><b>' + esc(x.vt || x.lt || '') + '</b><small>' + esc(x.lt || '') + ' · ' + vtMins(vwUniq(x)) + ' · ' + vtDate(x.last) + (x.done ? ' · ✓ مكتمل' : '') + '</small></div><div class="vs-row">' + vsBar(num(x.pct)) + '</div></div>';
    }).join('') + '</div></div>';
  }
  var tabs = '<div class="tabs vl-sub" role="group">' + [['users', 'الطلاب والمشاهدون'], ['vids', 'المقاطع']].map(function(t){ return '<button type="button" data-act="vsTab" data-k="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
  var tools = '<div class="lib-search"><input type="search" ' + bindAttr('vsq') + ' value="' + esc(S.ui.vsq || '') + '" placeholder="بحث بالاسم أو المقطع…" aria-label="بحث"></div><div class="btns"><button type="button" class="btn" data-act="vsXlsx">' + ico('dl') + ' تصدير Excel</button></div>';
  var list;
  if(tab === 'vids'){
    list = vids.filter(function(a){ return !q || vNorm(a.title + ' ' + a.book).toLowerCase().indexOf(q) >= 0; }).map(function(a){
      return '<div class="lib-item"><div class="lib-main"><b>' + esc(a.title) + '</b><small>' + esc(a.book) + ' · ' + a.n + ' مشاهِد · ' + a.done + ' أكملوه · ' + vtMins(a.secs) + '</small></div><div class="vs-row">' + vsBar(a.avg) + '</div><button type="button" class="btn" data-act="vsVid" data-v="' + esc(a.vid) + '">من شاهد؟</button></div>';
    });
  } else {
    list = users.filter(function(a){ return !q || vNorm(a.name).toLowerCase().indexOf(q) >= 0; }).map(function(a){
      return '<div class="lib-item"><div class="lib-main"><b>' + esc(a.name) + '</b><small>' + a.n + ' مقطع · ' + vtMins(a.secs) + ' · ' + a.done + ' مكتمل · آخر مشاهدة ' + vtDate(a.last) + '</small></div><div class="vs-row">' + vsBar(a.avg) + '</div><button type="button" class="btn" data-act="vsUser" data-u="' + esc(a.uid) + '">التفاصيل</button></div>';
    });
  }
  return '<div class="card">' + cards + tabs + tools + (list.length ? '<div class="lib-list">' + list.join('') + '</div>' : emptyBox('لا نتائج', 'جرّب كلمة أخرى.')) + '</div>';
}
ACT.vsTab = function(d){ S.ui.vsTab = d.k || 'users'; render(); };
function vsModal(title, rows, nameFirst){
  M.push({title: title, wide: 1, body: function(){
    return '<div class="lib-list">' + rows.map(function(x){
      return '<div class="lib-item"><div class="lib-main"><b>' + esc(nameFirst ? (x.name || '—') : (x.vt || x.lt || '')) + '</b><small>' + (nameFirst ? '' : esc(x.lt || '') + ' · ') + vtMins(vwUniq(x)) + ' من ' + vtMins(x.dur) + ' · ' + vtDate(x.last) + (x.done ? ' · ✓ مكتمل' : '') + '</small></div><div class="vs-row">' + vsBar(num(x.pct)) + '</div></div>';
    }).join('') + '</div><div class="mact"><button type="button" class="btn" data-act="close">إغلاق</button></div>';
  }});
}
ACT.vsUser = function(d){ var rows = vwAll().filter(function(x){ return x.uid === d.u; }).sort(function(a, b){ return num(b.last) - num(a.last); }); if(rows.length) vsModal(rows[0].name || 'التفاصيل', rows, false); };
ACT.vsVid = function(d){ var rows = vwAll().filter(function(x){ return x.vid === d.v; }).sort(function(a, b){ return num(b.pct) - num(a.pct); }); if(rows.length) vsModal(rows[0].vt || rows[0].lt || 'المقطع', rows, true); };
ACT.vsXlsx = function(){
  if(typeof XLSX === 'undefined'){ toast('مكتبة Excel غير محمّلة.'); return; }
  var rows = vwAll(), mn = function(s){ return Math.round(num(s) / 6) / 10; };
  downloadXlsx('إحصائيات مشاهدة المكتبة', [
    {name: 'ملخص المشاهدين', head: ['الاسم', 'عدد المقاطع', 'مدة المشاهدة (دقيقة)', 'متوسط الإكمال %', 'مقاطع مكتملة', 'آخر مشاهدة'],
      rows: vwByUser(rows).map(function(a){ return [a.name, a.n, mn(a.secs), a.avg, a.done, vtDate(a.last)]; })},
    {name: 'التفاصيل', head: ['الاسم', 'الكتاب / السلسلة', 'المقطع', 'مدة المقطع (دقيقة)', 'المُشاهَد (دقيقة)', 'النسبة %', 'مكتمل', 'آخر مشاهدة'],
      rows: rows.map(function(x){ return [x.name || '', x.lt || '', x.vt || '', mn(x.dur), mn(vwUniq(x)), num(x.pct), x.done ? 'نعم' : 'لا', vtDate(x.last)]; })}
  ]);
};


/* ============================================================
   v91) تقييم المعلم لتسجيلات الطلاب الصوتية (ملاحظة + نجوم)
   ============================================================ */
function recStars(n){ n = Math.max(0, Math.min(5, num(n))); return n ? '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n) : ''; }
function recFbHtml(r){
  if(!r || !r.fbTs) return '';
  return '<div class="note" style="margin-top:4px">' + (r.fbRate ? '<b style="color:#B7791F">' + recStars(r.fbRate) + '</b> ' : '') + (r.fbNote ? esc(r.fbNote) : '') + ' <small>— المعلم · ' + esc(vtDate(r.fbTs)) + '</small></div>';
}
function recPendingHtml(){
  var me = SB.user ? SB.user.id : 'local';
  var rows = (S.recordings || []).filter(function(r){ return !r.fbTs && r.by && r.by !== me; }).sort(function(a, b){ return (b.ts || 0) - (a.ts || 0); }).slice(0, 20);
  if(!rows.length) return '';
  return '<div class="card"><h2>تسجيلات الطلاب بانتظار تقييمك (' + rows.length + ')</h2><div class="list">' + rows.map(function(r){
    return '<div class="li"><div><b>' + esc(sName(r.studentId)) + '</b>' + (r.page ? ' · صفحة ' + esc(r.page) : '') + '<small>' + esc(r.date) + ' · ' + esc(r.duration) + ' ثانية</small></div>' +
      '<div class="btns"><audio controls preload="none" style="max-width:200px"><source src="' + esc(r.dataUrl) + '"></audio>' +
      '<button type="button" class="btn pri" data-act="recFb" data-id="' + esc(r.id) + '">ملاحظة / تقييم</button></div></div>';
  }).join('') + '</div></div>';
}
ACT.recFb = function(d){
  var r = find('recordings', d.id); if(!r) return;
  M.push({title: 'ملاحظة وتقييم على التسجيل', values: {rate: String(r.fbRate || ''), note: r.fbNote || ''},
    fields: [
      {k: 'rate', l: 'التقييم', t: 'select', o: [['', 'بدون تقييم'], ['5', 'ممتاز ★★★★★'], ['4', 'جيد جدًا ★★★★'], ['3', 'جيد ★★★'], ['2', 'يحتاج تحسينًا ★★'], ['1', 'يحتاج إعادة ★']]},
      {k: 'note', l: 'ملاحظتك للطالب', t: 'textarea', full: 1}
    ],
    submit: function(x){
      var rate = num(x.rate) || 0, note = String(x.note || '').trim();
      if(!rate && !note) return 'اكتب ملاحظة أو اختر تقييمًا.';
      var nd = Object.assign({}, r); delete nd.id;
      nd.fbRate = rate; nd.fbNote = note; nd.fbBy = SB.user ? SB.user.id : 'local'; nd.fbTs = Date.now();
      return Data.put('recordings', r.id, nd).then(function(){ toast('أُرسل تقييمك للطالب'); });
    }});
};

/* ============================================================
   نهاية التطبيق
   ============================================================ */
/* أعلى الأرقام من الخادم (أرقام الشهادات والذاتية) تُحدَّث دورياً لمن يكتب سجلات: لا من نطاق المستخدم المحدود */
try{ var _nxT=function(){ var r=myRole(); if(r&&r!=='student'&&r!=='parent'&&S.mode==='shared')srvNextRefresh(); }; setTimeout(_nxT,5000); setInterval(_nxT,300000); }catch(e){}
console.log('%c✓ فرسان الأمة — جاهز','color:#106E6E;font-weight:bold;font-size:14px');
console.log('الدور:', myRole(), '· الوضع:', S.mode, '· الصفحة:', S.view);
})();
