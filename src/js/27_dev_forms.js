/* ============================================================
   32_dev_forms.js — تحكّم المبرمج بالحقول الإجبارية/الاختيارية في كل نوافذ التسجيل والإضافة
   • كل النوافذ (طالب، حصة/تسميع، تسجيل، معلم، مركز، شهادة، إجازة، اختبار...) تمر عبر M.push({fields}) فيُطبَّق التحكم عليها كلها من نقطة واحدة.
   • الإعداد يُحفظ في settings.dev.req = { توقيع_النافذة: { الحقل: 1|0 } } فيصل لكل الحسابات (والخادم يمنع غير المبرمج من تغييره: SQL 32).
   • توقيع النافذة = بصمة أسماء حقولها، فتسري القاعدة على نافذة «إضافة» و«تعديل» معاً.
   • حقول يفرض الكود نفسه وجودها (مثل اسم الطالب) تظهر بقفل 🔒 ولا يمكن جعلها اختيارية دون كسر الحفظ؛ لكن يمكن دائماً جعل أي حقل اختياري «إجبارياً».
   • يرى المبرمج في كل نافذة زر «⚙ الحقول الإجبارية» لتبديلها فوراً، وتبويباً مركزياً في لوحة المبرمج (النماذج).
   ============================================================ */
var FRM_SEED = [{"t":"طالب جديد / تعديل بيانات الطالب","g":"الطلاب","s":["name","halaqaId","self_no","no","status","gender","birth","nationalId","city","track","admDate","guardian","guardianPhone","phone","address","notes"],"f":[["name","اسم الطالب الكامل","text",1,1],["halaqaId","الحلقة","select",0,1],["status","حالة القبول","select",0,0],["gender","الجنس","select",0,0],["birth","تاريخ الميلاد","date",0,0],["nationalId","الرقم الوطني","text",0,0],["city","المدينة / المحافظة","text",0,0],["track","نوع الدراسة","select",0,0],["admDate","تاريخ التقديم","date",0,0],["guardian","اسم ولي الأمر","text",0,0],["guardianPhone","هاتف ولي الأمر","tel",0,0],["phone","هاتف الطالب","tel",0,0],["address","العنوان","text",0,0],["notes","ملاحظات","textarea",0,0]]},{"t":"تسجيل جديد / تعديل التسجيل","g":"التسجيل والمراكز والحلقات","s":["studentId","year","status","centerId","teacherId","halaqaId","level","stage","section","shift","date","notes"],"f":[["studentId","الطالب","select",1,1],["year","السنة الدراسية","select",0,0],["status","حالة التسجيل","select",0,0],["centerId","المركز","select",0,0],["teacherId","المعلم","select",0,0],["halaqaId","الحلقة","select",0,1],["level","المستوى","select",0,0],["stage","المرحلة","select",0,0],["section","القسم","select",0,0],["shift","ذكور / إناث","select",0,0],["date","تاريخ التسجيل","date",0,0],["notes","ملاحظات","textarea",0,0]]},{"t":"منطقة جديدة / تعديل المنطقة","g":"التسجيل والمراكز والحلقات","s":["name","code","deptId","rmId","notes"],"f":[["name","اسم المنطقة","text",1,1],["code","رمز مختصر (اختياري)","text",0,0],["deptId","الإدارة","select",0,1],["rmId","مدير المنطقة (اختياري)","select",0,0],["notes","ملاحظات","textarea",0,0]]},{"t":"مركز جديد / تعديل المركز","g":"التسجيل والمراكز والحلقات","s":["name","regionId","supervisorId","area","notes"],"f":[["name","اسم المركز","text",1,1],["regionId","المنطقة","select",0,1],["supervisorId","مشرف المركز","select",0,0],["area","الحي / العنوان","text",0,0],["notes","ملاحظات","textarea",0,0]]},{"t":"حلقة جديدة / تعديل الحلقة","g":"التسجيل والمراكز والحلقات","s":["name","centerId","teacherId","level","capacity","notes"],"f":[["name","اسم الحلقة","text",1,1],["centerId","المركز","select",1,1],["teacherId","المعلم المسؤول","select",1,1],["level","المستوى","select",1,1],["capacity","سعة الحلقة (اختياري)","number",0,0],["notes","ملاحظات","textarea",0,0]]},{"t":"مدير جديد / تعديل المدير","g":"التسجيل والمراكز والحلقات","s":["name","self_no","phone","level","deptId","regionId","centerId","halaqaId","status","notes"],"f":[["name","الاسم","text",1,1],["phone","الهاتف","tel",0,0],["level","المستوى","select",0,0],["deptId","الإدارة (لمدير الإدارة)","select",0,1],["regionId","المنطقة (لمدير المنطقة)","select",0,1],["centerId","المركز (لمدير المركز)","select",0,1],["halaqaId","تدريس حلقة (يعمل كمعلم)","select",0,0],["status","الحالة","select",0,0],["notes","ملاحظات","textarea",0,0]]},{"t":"معلم جديد / تعديل المعلم","g":"المعلمون والكتب والدروس","s":["name","self_no","phone","centerId","specialty","status","notes"],"f":[["name","اسم المعلم","text",1,1],["phone","الهاتف","tel",0,0],["centerId","المركز","select",0,0],["specialty","الحلقة / التخصص","text",0,0],["status","الحالة","select",0,0],["notes","ملاحظات","textarea",0,0]]},{"t":"كتاب جديد / تعديل الكتاب","g":"المعلمون والكتب والدروس","s":["name","centerId","author","pagesCount","description"],"f":[["name","اسم الكتاب","text",1,1],["centerId","المركز","select",1,1],["author","المؤلف","text",0,0],["pagesCount","عدد الصفحات","number",0,0],["description","وصف","textarea",0,0]]},{"t":"درس جديد / تعديل الدرس","g":"المعلمون والكتب والدروس","s":["order","title","pageFrom","pageTo","objectives"],"f":[["order","رقم الدرس","number",1,0],["title","عنوان الدرس","text",1,1],["pageFrom","من صفحة","number",0,0],["pageTo","إلى صفحة","number",0,0],["objectives","الأهداف","textarea",0,0]]},{"t":"طلب تعديل حصة","g":"الحصص والدعم","s":["reason"],"f":[["reason","سبب طلب التعديل","textarea",1,0]]},{"t":"طلب فتح حصة","g":"الحصص والدعم","s":["reason"],"f":[["reason","سبب طلب فتح الحصة","textarea",1,0]]},{"t":"رفض طلب التعديل","g":"الحصص والدعم","s":["note"],"f":[["note","سبب الرفض (اختياري)","textarea",0,0]]},{"t":"تذكرة دعم جديدة","g":"الحصص والدعم","s":["subject","details"],"f":[["subject","الموضوع","text",1,0],["details","التفاصيل","textarea",1,0]]},{"t":"تسميع الحصة (طالب)","g":"الحصص والدعم","s":["isPart","fromPage","toPage","pagePart","part"],"f":[["fromPage","من صفحة","number",1,0],["toPage","إلى صفحة","number",0,0],["pagePart","رقم الصفحة","number",1,0],["part","المقدار","select",0,0]]},{"t":"إضافة نقاط","g":"النقاط والاختبارات","s":["studentId","points","d","reason"],"f":[["studentId","الطالب","select",1,1],["points","النقاط (سالبة للخصم)","number",1,0],["d","التاريخ","date",1,0],["reason","السبب","text",1,0]]},{"t":"درجة اختبار أو مذاكرة","g":"النقاط والاختبارات","s":["studentId","title","mark","max","d"],"f":[["studentId","الطالب","select",1,1],["title","عنوان الاختبار","text",1,0],["mark","العلامة","number",1,0],["max","من","number",1,0],["d","التاريخ","date",1,0]]},{"t":"تسميع الرشيدي","g":"الرشيدي والقرآن","s":["studentId","isPart","page","to","pagePart","part","g","d","note"],"f":[["studentId","الطالب","select",1,1],["page","من صفحة (1–","number",1,0],["to","إلى صفحة","number",0,0],["pagePart","رقم الصفحة","number",1,0],["part","المقدار","select",0,0],["g","النتيجة","select",0,0],["d","التاريخ","date",1,0],["note","ملاحظة المعلم","text",0,0]]},{"t":"اختبار الرشيدي (تجريبي/نهائي)","g":"الرشيدي والقرآن","s":["score","max","date","note"],"f":[["score","العلامة","number",1,0],["max","من","number",1,0],["date","التاريخ","date",1,0],["note","ملاحظات (اختياري)","textarea",0,0]]},{"t":"تسميع القرآن","g":"الرشيدي والقرآن","s":["studentId","isPart","from","to","pagePart","part","t","g","d","note"],"f":[["studentId","الطالب","select",1,1],["from","من صفحة","number",1,0],["to","إلى صفحة","number",0,0],["pagePart","رقم الصفحة","number",1,0],["part","المقدار","select",0,0],["t","نوع الأداء","select",0,0],["g","التقدير","select",0,0],["d","التاريخ","date",1,0],["note","ملاحظات","text",0,0]]},{"t":"إضافة مذاكرة","g":"الشهادات والمذاكرات","s":["name"],"f":[["name","اسم المادة / المذاكرة","text",1,0]]},{"t":"شهادة جديدة","g":"الشهادات والمذاكرات","s":["recipient","kind","juz","date","signer","note"],"f":[["recipient","المستلم","select",1,1],["kind","نوع الشهادة","select",0,0],["juz","الجزء (اختياري)","number",0,0],["date","التاريخ","date",1,0],["signer","اسم الموقِّع (اختياري)","text",0,0],["note","عبارة إضافية","text",0,0]]},{"t":"تسجيل إجازة","g":"الإجازات والاختبارات","s":["enrollmentId","from","to","reason"],"f":[["enrollmentId","الطالب","select",1,1],["from","من تاريخ","date",1,1],["to","إلى تاريخ (اختياري)","date",0,0],["reason","السبب","text",0,0]]},{"t":"اختبار قرآني جديد","g":"الإجازات والاختبارات","s":["studentId","type","subject","score","max","date","note"],"f":[["studentId","الطالب","select",1,1],["type","نوع الاختبار","select",0,0],["subject","الموضوع (سورة/جزء/باب)","text",0,0],["score","العلامة","number",1,0],["max","من","number",1,0],["date","التاريخ","date",1,0],["note","ملاحظات","textarea",0,0]]},{"t":"إدارة جديدة / تعديل الإدارة","g":"الإدارات","s":["name","notes"],"f":[["name","اسم الإدارة","text",1,1],["notes","ملاحظات","textarea",0,0]]},{"t":"زيارة إشرافية جديدة","g":"الزيارات والاختبارات","s":["teacherId","date","time","lesson","rating","noteShared","notePriv"],"f":[["teacherId","المعلم","select",1,1],["date","تاريخ الزيارة","date",1,0],["time","وقت الزيارة","text",0,0],["lesson","الدرس","text",0,0],["rating","تقييم الأداء","select",1,0],["noteShared","ملاحظات يراها المعلم","textarea",0,0],["notePriv","ملاحظات خاصة — لا يراها المعلم (تُحفظ في ملفه للمشرفين)","textarea",0,0]]},{"t":"اختبار طالب","g":"الزيارات والاختبارات","s":["studentId","subjKey","score","date","note"],"f":[["studentId","الطالب","select",1,1],["subjKey","الجزء المختبَر أو الرشيدي","select",1,1],["score","العلامة (من 100)","number",1,0],["date","التاريخ","date",1,0],["note","ملاحظات","textarea",0,0]]},{"t":"اختبار ترشيحي","g":"الزيارات والاختبارات","s":["info","date","score","note"],"f":[["info","معلومات الاختبار (المختبَر/اللجنة…)","text",1,0],["date","تاريخ الاختبار","date",1,0],["score","علامة الاختبار (من 100)","number",1,0],["note","ملاحظات (تصل للمعلم)","textarea",0,0]]},{"t":"طلب إجازة (عذر)","g":"الإجازات والأعذار","s":["from","to","reason"],"f":[["from","من تاريخ","date",1,0],["to","إلى تاريخ","date",1,0],["reason","سبب الإجازة","textarea",1,0]]},{"t":"طلب إجازة (عذر) — ولي الأمر","g":"الإجازات والأعذار","s":["from","to","reason"],"f":[["from","من تاريخ","date",1,0],["to","إلى تاريخ","date",1,0],["reason","سبب الإجازة","textarea",1,0]]},{"t":"تسجيل عذر لطالب / لمعلم","g":"الإجازات والأعذار","s":["from","to","reason"],"f":[["from","من تاريخ","date",1,0],["to","إلى تاريخ","date",1,0],["reason","سبب العذر","textarea",1,0]]}];
var FRM = {cat:{}};
function frmSig(fields){
  var ks = fields.map(function(f){return f.k;}).sort().join(','), h = 5381;
  for(var i=0;i<ks.length;i++) h = ((h<<5)+h+ks.charCodeAt(i))|0;
  return 'f'+(h>>>0).toString(36);
}
(function(){
  FRM_SEED.forEach(function(o){
    var sig = frmSig((o.s||[]).map(function(k){return {k:k};}));
    FRM.cat[sig] = {t:o.t, g:o.g, seed:1, f:o.f.map(function(a){return {k:a[0],l:a[1],t:a[2],r:a[3],h:a[4]};})};
  });
  try{ var c = JSON.parse(localStorage.getItem('devFormCat')||'{}')||{};
    Object.keys(c).forEach(function(s){ if(!FRM.cat[s]) FRM.cat[s] = c[s]; else c[s].f.forEach(function(x){ var y = FRM.cat[s].f.filter(function(z){return z.k===x.k;})[0]; if(y && x.h) y.h = 1; }); });
  }catch(e){}
})();
/* حفظ إعدادات المبرمج بالاستبدال الكامل (devSave القديمة تدمج فلا تحذف المفاتيح الملغاة) */
function devReplace(d){
  if(!isDev() || !canWrite()) return Promise.reject(new Error('غير مصرّح'));
  return saveSettings({dev:d});
}
function frmReq(){ return DV().req || {}; }
/* هل يفرض كود الحفظ وجود الحقل؟ (فحص نص الدالة submit عن !x.الحقل) */
function frmHard(def, k){
  if(!/^\w+$/.test(k)) return false;
  try{
    var src = String(def.submit||''), am = /function\s*\(\s*(\w+)/.exec(src), a = am ? am[1] : '';
    return !!a && new RegExp('!\\s*'+a+'\\.'+k+'\\b').test(src);
  }catch(e){ return false; }
}
function frmTitle(def){ try{ return String(typeof def.title==='function' ? def.title() : def.title||'').split(' — ')[0]; }catch(e){ return ''; } }
function frmLearn(def){
  if(!isDev()) return;
  var sig = def._sig, ent = FRM.cat[sig], dirty = false;
  if(!ent){ ent = FRM.cat[sig] = {t:frmTitle(def), g:'نوافذ أخرى', f:[]}; dirty = true; }
  def._orig.forEach(function(f){
    if(f.ro || f.t==='chk') return;
    var x = ent.f.filter(function(z){return z.k===f.k;})[0], h = (f.req && frmHard(def,f.k)) ? 1 : 0;
    if(!x){ ent.f.push({k:f.k,l:f.l,t:f.t||'text',r:f.req?1:0,h:h}); dirty = true; }
    else if(h && !x.h){ x.h = 1; dirty = true; }
  });
  if(dirty){ try{ var s = {}; Object.keys(FRM.cat).forEach(function(k){ if(!FRM.cat[k].seed || FRM.cat[k].f.some(function(z){return z.h;})) s[k] = FRM.cat[k]; }); localStorage.setItem('devFormCat', JSON.stringify(s)); }catch(e){} }
}
function frmPrepare(def){
  if(def._sig) return;
  def._orig = def.fields.map(function(f){ return Object.assign({}, f); });
  def._sig = frmSig(def.fields);
  frmLearn(def);
  var ov = frmReq()[def._sig];
  if(!ov) return;
  def.fields = def.fields.map(function(f){
    if(f.ro || f.t==='chk' || !(f.k in ov)) return f;
    var v = ov[f.k] ? 1 : 0;
    if(!v && f.req && frmHard(def, f.k)) return f;            // يفرضه الكود: لا يُجعل اختيارياً
    return Object.assign({}, f, {req:v});
  });
}
var _push_p27 = M.push;
M.push = function(def){
  try{ if(def && typeof def==='object' && def.fields && def.fields.length) frmPrepare(def); }catch(e){}
  return _push_p27.apply(M, arguments);
};

/* ---------- زر المبرمج داخل كل نافذة ---------- */
var _formBody_p27 = formBody;
formBody = function(def){
  var h = _formBody_p27.apply(this, arguments);
  try{
    if(isDev() && def._sig && h.indexOf('data-act="close">إلغاء</button>')>0)
      h = h.replace('<button type="button" class="btn" data-act="close">إلغاء</button>', '<button type="button" class="btn" data-act="close">إلغاء</button><button type="button" class="btn sm" data-act="devReqOpen" title="للمبرمج: تحديد الحقول الإجبارية في هذه النافذة">⚙ الحقول الإجبارية</button>');
  }catch(e){}
  return h;
};
function frmRows(def, cur){
  var ov = frmReq()[def._sig] || {};
  return def._orig.filter(function(f){ return !f.ro && f.t!=='chk'; }).map(function(f){
    var hard = f.req && frmHard(def, f.k), on = (f.k in ov) ? !!ov[f.k] : !!f.req;
    return '<label style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)">'+
      '<input type="checkbox" data-rq="'+esc(f.k)+'" data-def="'+(f.req?1:0)+'"'+((hard||on)?' checked':'')+(hard?' disabled':'')+'> '+
      '<span style="flex:1">'+esc(f.l)+'</span>'+(hard?'<span class="note" title="يفرضه كود الحفظ">🔒 إجباري دائماً</span>':'')+'</label>';
  }).join('');
}
ACT.devReqOpen = function(){
  if(!isDev()) return;
  var top = S.modals[S.modals.length-1]; if(!top || !top._sig) return;
  var def = top;
  M.push({
    title: 'الحقول الإجبارية — ' + (frmTitle(def) || 'النافذة'),
    body: function(){
      return '<p class="note">حدّد الحقول الإجبارية (تظهر بنجمة *). يسري على نوافذ الإضافة والتعديل لهذا النموذج وفي كل الحسابات.</p>'+
        '<div id="devreqrows">'+frmRows(def)+'</div>'+
        '<div class="mact" style="margin-top:14px"><button type="button" class="btn pri" data-act="devReqSave">حفظ</button>'+
        '<button type="button" class="btn" data-act="devReqReset">إرجاع الافتراضي</button>'+
        '<button type="button" class="btn" data-act="close">إغلاق</button></div>';
    }
  });
  S._reqDef = def;
};
function frmCollect(root){
  var o = {};
  [].forEach.call(root.querySelectorAll('input[data-rq]'), function(c){
    if(c.disabled) return;
    var v = c.checked ? 1 : 0; if(v !== num(c.getAttribute('data-def'))) o[c.getAttribute('data-rq')] = v;
  });
  return o;
}
function frmSave(sig, ov){
  var req = Object.assign({}, frmReq());
  if(ov && Object.keys(ov).length) req[sig] = ov; else delete req[sig];
  var d = Object.assign({}, DV()); if(Object.keys(req).length) d.req = req; else delete d.req;
  return devReplace(d, null).then(function(){ DEV_SIG = null; });
}
function frmLive(def, ov){
  /* تحديث النافذة المفتوحة فوراً (النجمة وخاصية required) */
  def._orig.forEach(function(f){
    if(f.ro || f.t==='chk') return;
    var v = (f.k in ov) ? !!ov[f.k] : !!f.req;
    if(f.req && frmHard(def, f.k)) v = true;
    var el = document.getElementById('f_'+f.k); if(!el) return;
    el.required = v;
    var lb = el.parentNode && el.parentNode.querySelector('label');
    if(lb) lb.textContent = lb.textContent.replace(/\s\*$/,'') + (v?' *':'');
  });
  def.fields.forEach(function(f){ if(!(f.ro||f.t==='chk')){ var o = def._orig.filter(function(x){return x.k===f.k;})[0]; f.req = (f.k in ov) ? (ov[f.k]?1:0) : (o.req?1:0); } });
}
ACT.devReqSave = function(){
  var def = S._reqDef; if(!def || !isDev()) return;
  var root = document.getElementById('devreqrows'); if(!root) return;
  var ov = frmCollect(root);
  frmSave(def._sig, ov).then(function(){ M.pop(); frmLive(def, ov); toast('حُفظت الحقول الإجبارية — تصل لكل الحسابات'); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
};
ACT.devReqReset = function(){
  var def = S._reqDef; if(!def || !isDev()) return;
  frmSave(def._sig, {}).then(function(){ M.pop(); frmLive(def, {}); toast('أُرجع الافتراضي لهذه النافذة'); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
};

/* ---------- تبويب «النماذج» في لوحة المبرمج ---------- */
function devFormsCard(){
  var req = frmReq(), groups = {}, order = [];
  Object.keys(FRM.cat).forEach(function(sig){
    var e = FRM.cat[sig], g = e.g || 'نوافذ أخرى';
    if(!groups[g]){ groups[g] = []; order.push(g); }
    groups[g].push(sig);
  });
  var h = '<form class="card" id="devforms" novalidate><h2>الحقول الإجبارية في نوافذ التسجيل</h2>'+
    '<p class="note">ضع علامة على الحقل ليصير <b>إجبارياً</b> (نجمة *) وأزلها ليصير اختيارياً. يسري فوراً على نوافذ الإضافة والتعديل لكل الحسابات. '+
    '🔒 = يفرضه كود الحفظ نفسه فلا يمكن جعله اختيارياً. النوافذ التي لا تظهر هنا تظهر تلقائياً بعد أن تفتحها أنت مرة واحدة (وفي كل نافذة زر «⚙ الحقول الإجبارية»). المعدَّل مؤشَّر بنقطة ●.</p>';
  order.forEach(function(g){
    h += '<h3 style="margin:14px 0 6px">'+esc(g)+'</h3>';
    groups[g].forEach(function(sig){
      var e = FRM.cat[sig], ov = req[sig] || {}, ch = Object.keys(ov).length;
      h += '<details style="margin:4px 0;border:1px solid var(--line);border-radius:10px;padding:6px 10px"'+(ch?' open':'')+'><summary style="cursor:pointer;font-weight:600">'+esc(e.t)+(ch?' <span style="color:var(--amber)">●</span>':'')+'</summary><div style="margin-top:6px">'+
        e.f.map(function(f){
          var on = (f.k in ov) ? !!ov[f.k] : !!f.r, hard = f.r && f.h;
          return '<label style="display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line)">'+
            '<input type="checkbox" name="rq|'+esc(sig)+'|'+esc(f.k)+'" data-def="'+(f.r?1:0)+'"'+((hard||on)?' checked':'')+(hard?' disabled':'')+'> <span style="flex:1">'+esc(f.l)+'</span>'+
            (hard?'<span class="note">🔒</span>':'')+'</label>';
        }).join('')+'</div></details>';
    });
  });
  return h+'<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ كل التغييرات</button><button type="button" class="btn" data-act="devFormsReset">إرجاع كل النوافذ للافتراضي</button></div></form>';
}
ACT.devFormsReset = function(){
  if(!hbOk('إرجاع الحقول الإجبارية في كل النوافذ إلى الافتراضي؟', function(){ ACT.devFormsReset(); })) return;
  var d = Object.assign({}, DV()); delete d.req;
  devReplace(d, null).then(function(){ DEV_SIG = null; toast('أُرجعت كل النوافذ للافتراضي'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
};
document.addEventListener('submit', function(ev){
  if(!ev.target || ev.target.id!=='devforms') return;
  ev.preventDefault();
  if(!isDev() || !canWrite()) return;
  var req = {};
  [].forEach.call(ev.target.querySelectorAll('input[type=checkbox][name^="rq|"]'), function(c){
    if(c.disabled) return;
    var p = c.name.split('|'), v = c.checked ? 1 : 0;
    if(v !== num(c.getAttribute('data-def'))){ (req[p[1]] = req[p[1]] || {})[p[2]] = v; }
  });
  var d = Object.assign({}, DV()); if(Object.keys(req).length) d.req = req; else delete d.req;
  devReplace(d, null).then(function(){ DEV_SIG = null; toast('حُفظت الحقول الإجبارية — تصل لكل الحسابات'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
});

/* ============================================================
   الشهادة والباركود (dev.certQr) — تشغيل/إيقاف، الحجم، اللون، الموضع، الشعار، العبارة، شكل الوحدات
   ============================================================ */
function devCertQrCard(){
  var g = certQrCfg(), raw = DV().certQr || {};
  var sel = function(name, label, opts, cur){
    return '<div class="fld"><label>'+label+'</label><select name="'+name+'">'+opts.map(function(o){ return '<option value="'+o[0]+'"'+(String(cur)===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select></div>';
  };
  var prev = QR.svg('https://example.org/#v=sample1234ab', {px:124, color:g.color, logo:g.logo?certQrLogo():'', shape:g.shape});
  return '<form class="card" id="devcertqr" novalidate><h2>الشهادة والباركود</h2>'+
    '<p class="note">باركود التحقق يظهر في ركن كل شهادة وعند مسحه تُفتح الشهادة الأصلية نفسها في المتصفح على أي جهاز دون تثبيت التطبيق.  داخل هامشها الجانبي (لا يمسّ النص ولا الشعارات). تصحيح الأخطاء عالٍ (H) فيبقى مقروءاً مع الشعار في المنتصف. اللون الفاتح جداً يُستبدل تلقائياً باللون الافتراضي حفاظاً على المسح.</p>'+
    '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start"><div style="padding:8px;border:1px solid #C8B27F;border-radius:12px;background:#fff;line-height:0">'+prev+'</div><div class="cfg" style="flex:1;min-width:230px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px">'+
    sel('on','إظهار الباركود',[['1','مفعّل'],['0','معطّل']], g.on?'1':'0')+
    sel('logo','الشعار في منتصف الباركود',[['1','شعار الوزارة (أو شعار الهوية)'],['0','بدون شعار']], g.logo?'1':'0')+
    sel('pos','الموضع',[['bl','أسفل اليسار'],['br','أسفل اليمين']], g.pos)+
    sel('shape','شكل الوحدات',[['square','مربع (هوية الوزارة)'],['round','مستدير']], g.shape)+
    sel('caption','عبارة «امسح للتحقق»',[['1','تظهر'],['0','تُخفى']], g.caption?'1':'0')+
    devNumField('size','الحجم (بكسل، 70–130)', raw.size, 'الافتراضي 92',70,130)+
    '<div class="fld"><label>لون الوحدات</label><input type="color" name="color" value="'+esc(g.color)+'"></div>'+
    '<div class="fld" style="grid-column:1/-1"><label>رابط الموقع العام (اختياري)</label><input type="url" name="base" dir="ltr" placeholder="https://اسم-موقعك.vercel.app/" value="'+esc(g.base)+'"><small class="note">الرابط الذي يفتحه الباركود. اتركه فارغاً لاستعمال عنوان الصفحة الحالي. يجب أن يبدأ بـ https.</small></div></div></div>'+
    '<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ</button><button type="button" class="btn" data-act="devCertQrReset">إرجاع الافتراضي</button></div></form>';
}
document.addEventListener('submit', function(ev){
  if(!ev.target || ev.target.id!=='devcertqr') return;
  ev.preventDefault();
  if(!isDev() || !canWrite()) return;
  var o = {}; new FormData(ev.target).forEach(function(v,k){ o[k] = String(v==null?'':v); });
  var q = {};
  if(o.on==='0') q.on = false;
  if(o.logo==='0') q.logo = false;
  if(o.caption==='0') q.caption = false;
  if(o.pos==='br') q.pos = 'br';
  if(o.shape==='round') q.shape = 'round';
  var sz = parseFloat(o.size); if(isFinite(sz) && sz>=70 && sz<=130 && Math.round(sz)!==92) q.size = Math.round(sz);
  var bs = String(o.base||'').trim(); if(/^https:\/\/[^\s"'<>#]+$/.test(bs)) q.base = bs;
  var col = String(o.color||'').toUpperCase(); if(/^#[0-9A-F]{6}$/.test(col) && col!=='#8C6D31') q.color = QR.safeDark(col);
  var d = Object.assign({}, DV()); if(Object.keys(q).length) d.certQr = q; else delete d.certQr;
  devReplace(d, null).then(function(){ DEV_SIG = null; toast('حُفظت إعدادات الباركود'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
});
ACT.devCertQrReset = function(){
  var d = Object.assign({}, DV()); delete d.certQr;
  devReplace(d, null).then(function(){ DEV_SIG = null; toast('أُرجع الباركود للوضع الافتراضي'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
};

/* ============================================================
   صلاحيات الأدوار: إخفاء أقسام القائمة لكل دور على حدة (dev.navRole) — فوق إخفاء الأقسام عن الجميع
   ============================================================ */
var DEV_NAV_ROLES = [['teacher','المعلم'],['cs','مشرف المركز'],['rm','مدير المنطقة'],['am','المدير'],['gm','المدير العام'],['student','الطالب'],['parent','ولي الأمر']];
function devRolesCard(){
  var nr = DV().navRole || {};
  var h = '<form class="card" id="devroles" novalidate><h2>أقسام القائمة لكل دور</h2>'+
    '<p class="note">علامة = القسم ظاهر لهذا الدور. ألغِ العلامة لإخفائه عن هذا الدور فقط (حساب المبرمج يرى كل شيء دائماً، ولوحة التحكم لا تُخفى). الإخفاء هنا لتبسيط الواجهة؛ الحماية الفعلية للبيانات تبقى في قواعد الخادم (RLS).</p>'+
    '<div style="overflow-x:auto"><table class="tbl" style="min-width:560px"><thead><tr><th>القسم</th>'+DEV_NAV_ROLES.map(function(r){return '<th>'+r[1]+'</th>';}).join('')+'</tr></thead><tbody>';
  NAV_ALL.filter(function(n){return n[0]!=='dash' && n[0]!=='dev';}).forEach(function(n){
    h += '<tr><td>'+esc(n[1])+'</td>'+DEV_NAV_ROLES.map(function(r){
      var hid = (nr[r[0]]||[]).indexOf(n[0])>=0;
      return '<td style="text-align:center"><input type="checkbox" name="nr|'+r[0]+'|'+esc(n[0])+'"'+(hid?'':' checked')+'></td>';
    }).join('')+'</tr>';
  });
  return h+'</tbody></table></div><div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ</button></div></form>';
}
document.addEventListener('submit', function(ev){
  if(!ev.target || ev.target.id!=='devroles') return;
  ev.preventDefault();
  if(!isDev() || !canWrite()) return;
  var nr = {};
  [].forEach.call(ev.target.querySelectorAll('input[type=checkbox][name^="nr|"]'), function(c){
    if(c.checked) return; var p = c.name.split('|'); (nr[p[1]] = nr[p[1]] || []).push(p[2]);
  });
  var d = Object.assign({}, DV()); if(Object.keys(nr).length) d.navRole = nr; else delete d.navRole;
  devReplace(d, null).then(function(){ DEV_SIG = null; toast('حُفظت أقسام الأدوار'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
});

/* ============================================================
   السجل (من غيّر ماذا ومتى) + تصدير/استعادة إعدادات المبرمج
   ============================================================ */
var _put_p27 = Data.put;
Data.put = function(col, id, data){
  try{
    if(col==='settings' && id==='main' && isDev() && data && data.dev){
      var old = DV(), nw = data.dev, keys = [];
      Object.keys(Object.assign({}, old, nw)).forEach(function(k){ if(k!=='log' && JSON.stringify(old[k])!==JSON.stringify(nw[k])) keys.push(k); });
      if(keys.length){
        var who = (S.profile && S.profile.name) || (S.user && S.user.email) || 'المبرمج';
        var log = (old.log || []).concat([{t:Date.now(), by:String(who).slice(0,40), k:keys}]).slice(-60);
        data = Object.assign({}, data, {dev:Object.assign({}, nw, {log:log})});
      } else if(old.log && !nw.log){ data = Object.assign({}, data, {dev:Object.assign({}, nw, {log:old.log})}); }
    }
  }catch(e){}
  return _put_p27.call(Data, col, id, data);
};
var DEV_KEY_AR = {asst:'المساعد التحليلي', btn:'الأزرار', brand:'الهوية والألوان', rules:'القواعد والتوقيتات', layout:'حجم ومكان الأزرار', custom:'أزرار ووظائف', labels:'النصوص', hiddenNav:'إخفاء الأقسام', req:'الحقول الإجبارية', certQr:'باركود الشهادة', navRole:'أقسام الأدوار'};
function devToolsCard(){
  var log = (DV().log || []).slice().reverse();
  var h = '<div class="card"><h2>سجل تعديلات المبرمج</h2>'+
    (log.length ? '<div style="max-height:320px;overflow:auto"><table class="tbl"><thead><tr><th>الوقت</th><th>بواسطة</th><th>ما تغيّر</th></tr></thead><tbody>'+
      log.map(function(e){ var d = new Date(e.t); return '<tr><td dir="ltr">'+esc(d.toLocaleString('en-GB'))+'</td><td>'+esc(e.by||'')+'</td><td>'+esc((e.k||[]).map(function(k){return DEV_KEY_AR[k]||k;}).join('، '))+'</td></tr>'; }).join('')+'</tbody></table></div>'
      : '<p class="note">لا تعديلات مسجّلة بعد.</p>')+'</div>';
  h += '<div class="card"><h2>نسخة احتياطية لإعدادات المبرمج</h2><p class="note">تصدير كل ما ضبطته هنا (الهوية، القواعد، الحقول الإجبارية، الباركود، الأزرار، الأقسام...) إلى ملف JSON، واستعادته لاحقاً أو على نظام آخر.</p>'+
    '<div class="btns" style="margin-top:10px"><button type="button" class="btn pri" data-act="devExport">تصدير الإعدادات</button>'+
    '<label class="btn" style="cursor:pointer">استيراد من ملف<input type="file" id="devimportfile" accept="application/json,.json" style="display:none"></label></div></div>';
  return h;
}
ACT.devExport = function(){
  var d = Object.assign({}, DV()); delete d.log;
  var blob = new Blob([JSON.stringify({app:'fursan-dev', v:1, dev:d, institution:(S.settings||{}).institution||''}, null, 1)], {type:'application/json'});
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dev-settings-'+today()+'.json';
  document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 60000);
};
document.addEventListener('change', function(ev){
  if(!ev.target || ev.target.id!=='devimportfile') return;
  var f = ev.target.files && ev.target.files[0]; if(!f || !isDev()) return;
  var fr = new FileReader();
  fr.onload = function(){
    try{
      var j = JSON.parse(fr.result);
      if(!j || (j.app!=='fursan-dev' && j.app!=='hudayy-dev') || !j.dev || typeof j.dev!=='object' || Array.isArray(j.dev)) throw new Error('ملف غير صالح');
      if(!hbOk('استبدال كل إعدادات المبرمج الحالية بمحتوى الملف؟', function(){ fr.onload(); })) return;
      var d = Object.assign({}, j.dev); delete d.log; d.log = (DV().log || []);
      devReplace(d, null).then(function(){ DEV_SIG = null; toast('استُعيدت إعدادات المبرمج'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
    }catch(e){ toast('تعذّرت القراءة: '+(e.message||e)); }
  };
  fr.readAsText(f);
});
