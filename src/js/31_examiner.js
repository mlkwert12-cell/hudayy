/* ============================================================
   36_examiner.js — «المختبر» (اختبارات الترشيح لكل مركز)
   • المختبر = سجل في «المشرفون» بمستوى «مختبر» مربوط بمركز (يضيفه مدير المنطقة فما فوق). حسابه في قاعدة البيانات بدور cs (نطاق مركزه)،
     وتقتصر واجهته على الاختبارات الترشيحية والإشعارات وإعدادات بسيطة مثل المعلم (نسخ احتياطي وخروج). (فصل صلاحياته في الخادم أكثر: انظر database/generated/37_examiner.sql)
   • المسار: المعلم يختبر الطالب (فوق 85 ← مرشَّح) ← يصل إشعار «يجب اختبار هذا الطالب» إلى مختبري ذلك المركز فقط؛
     فإن لم يكن في المركز مختبر وصل إلى مشرف المركز (ولا يصله شيء إن وُجد مختبر). ← يختبره المختبر: أقل من 80 إعادة (تصل ملاحظاته للمعلم)،
     وإلا ناجح وتُنشأ له شهادة تلقائياً (ed_nomCert).
   • من يستطيع إجراء الاختبار: مختبر المركز؛ أو مشرف المركز إن لم يوجد مختبر؛ أو مدير منطقة فما فوق (تجاوز).
   ============================================================ */
var EX_LEVEL = 'مختبر';
var EX_NAV = ['dash','nomExams','notifs','set'];
var _exMemo = {k:null, v:null};
function exSelfSup(){
  if(S.mode==='local' || myRole()!=='cs') return null;
  var em = String((SB.user && SB.user.email) || (S.profile && S.profile.email) || ''), mm = /^u-(\d+)@/.exec(em);
  if(!mm) return null;
  var list = ALL('supervisors') || [], k = em + '|' + list.length;
  if(_exMemo.k === k) return _exMemo.v;
  var no = num(mm[1]);
  var sp = list.filter(function(x){ return num(String(x.self_no||'').replace(/\D/g,'')) === no; })[0] || null;
  _exMemo = {k:k, v:(sp && supLevelNorm(sp.level)===EX_LEVEL) ? sp : null};
  return _exMemo.v;
}
function exIsMe(){ return !!exSelfSup(); }
function exMyCenter(){ var sp = exSelfSup(); return (sp && sp.centerId) || (S.me && S.me.centerId) || ''; }
function exActive(x){ return supLevelNorm(x.level)===EX_LEVEL && x.status!=='موقوف'; }
function exExaminersOf(cid){ return cid ? (ALL('supervisors')||[]).filter(function(x){ return x.centerId===cid && exActive(x); }) : []; }
function exCenterOf(e){
  var t = e && D.tMap[e.teacherId]; if(t && t.centerId) return t.centerId;
  var en = (S.enrollments||[]).filter(function(x){ return x.studentId===(e&&e.studentId); })[0];
  if(en){ var h = en.halaqaId && find('halaqat', en.halaqaId); return (h && h.centerId) || en.centerId || ''; }
  return '';
}
/* من يختبر طلاب هذا المركز: «المختبر» إن وُجد وإلا «المشرف» */
function exWho(studentId, teacherId){
  var cid = exCenterOf({studentId:studentId, teacherId:teacherId});
  return exExaminersOf(cid).length ? 'المختبر' : 'المشرف';
}
function exCanTest(e){
  if(myLevel() < 3) return false;
  var cid = exCenterOf(e);
  if(exIsMe()) return !!cid && cid === exMyCenter();
  if(myLevel() >= 4) return true;
  return !exExaminersOf(cid).length;
}
function exNotifyMe(e){
  var cid = exCenterOf(e); if(!cid) return false;
  if(exIsMe()) return cid === exMyCenter();
  if(myRole()==='cs') return !exExaminersOf(cid).length && (!(S.me && S.me.centerId) || S.me.centerId === cid);
  return false;
}

/* ---------- الواجهة: المختبر يرى أقسامه فقط ---------- */
/* قبل اكتمال تحميل «المشرفون» لا نعرف بعدُ أهو مختبر؛ فنُقيّد القائمة مؤقتاً لحساب cs كي لا تظهر أقسام المشرف لحظة الفتح الأولى */
function exPending(){ return S.mode==='shared' && myRole()==='cs' && !(S.loaded && S.loaded.supervisors); }
function exRestrict(){ return exIsMe() || exPending(); }
var _ex_na = navAllowed;
navAllowed = function(v){ if(exRestrict()) return EX_NAV.indexOf(v) >= 0; return _ex_na.apply(this, arguments); };
var _ex_ea = ed_allowed;
ed_allowed = function(v){ if(exRestrict()) return EX_NAV.indexOf(v) >= 0; return _ex_ea.apply(this, arguments); };
var _ex_ra = myRoleAr;
myRoleAr = function(){ return exIsMe() ? 'مختبر' : _ex_ra.apply(this, arguments); };
var _ex_dash = VIEWS.dash;
VIEWS.dash = function(){ return exIsMe() ? VIEWS.nomExams() : _ex_dash.apply(this, arguments); };
/* إعدادات المختبر = إعدادات المعلم (نسخة احتياطية + خروج فقط، بلا أي إعداد للمؤسسة) */
var _ex_set = VIEWS.set;
VIEWS.set = function(){
  if(!exIsMe()) return _ex_set.apply(this, arguments);
  return vh('الإعدادات','النسخ الاحتياطي والخروج')+
    '<div class="card"><h2>النسخ الاحتياطي</h2><div class="btns">'+
      '<button type="button" class="btn pri" data-act="backup">'+ico('dl')+'تنزيل نسخة احتياطية</button>'+
    '</div></div>'+
    '<div class="card"><div class="btns">'+
      '<button type="button" class="btn" data-act="logout">'+ico('x')+'خروج</button>'+
    '</div></div>';
};

/* ---------- الاختبارات الترشيحية (بدل نسخة 18) ---------- */
VIEWS.nomExams = function(){
  var all = (S.exams||[]).filter(function(e){ return e.src==='teacher' && (e.status==='candidate'||e.status==='passed'||e.status==='redo'); });
  var pend = all.filter(function(e){ return e.status==='candidate'; }).sort(function(a,b){ return String(a.date)<String(b.date)?-1:1; });
  var mineP = pend.filter(exCanTest);
  var hist = all.filter(function(e){ return e.status!=='candidate'; }).sort(function(a,b){ return String(b.date)<String(a.date)?-1:1; }).slice(0,40);
  var h = vh('الاختبارات الترشيحية', 'الطلاب المرشَّحون من معلميهم (علامة فوق 85) · بانتظار الاختبار '+pend.length+(exIsMe()?'':' · يجريها مختبر المركز'), '');
  h += '<div class="card"><h2>بانتظار الاختبار</h2>'+(pend.length ? tbl([
    {h:'الطالب', f:function(e){ var s=D.sMap[e.studentId]; return esc(s?s.name:'—'); }},
    {h:'المعلم', f:function(e){ return esc(ed_tName2(e.teacherId)); }},
    {h:'المختبَر', f:function(e){ return esc(ed_subjLabel(e.subjKey)); }},
    {h:'علامة المعلم', n:1, f:function(e){ return esc(e.score); }},
    {h:'', a:1, f:function(e){ return exCanTest(e) ? '<button type="button" class="btn sm pri" data-act="nomOpen" data-id="'+esc(e.id)+'">اختبار</button>' : '<span class="note">بانتظار مختبر المركز</span>'; }}
  ], pend) : '<p class="note">لا يوجد مرشَّحون حالياً.</p>')+'</div>';
  if(hist.length) h += '<div class="card"><h2>السجل</h2>'+tbl([
    {h:'الطالب', f:function(e){ var s=D.sMap[e.studentId]; return esc(s?s.name:'—'); }},
    {h:'المختبَر', f:function(e){ return esc((e.nom&&e.nom.info)||ed_subjLabel(e.subjKey)); }},
    {h:'علامة المختبر', n:1, f:function(e){ return esc(e.nom?e.nom.score:'—'); }},
    {h:'المختبِر', f:function(e){ return esc((e.nom&&e.nom.byName)||'—'); }},
    {h:'النتيجة', f:function(e){ return e.status==='redo'?'<span class="pill warn">إعادة</span>':'<span class="pill acc">ناجح</span>'; }}
  ], hist)+'</div>';
  return h;
};
var _ex_nomOpen = ACT.nomOpen;
ACT.nomOpen = function(d){
  var e = (S.exams||[]).filter(function(x){ return x.id===d.id; })[0]; if(!e) return;
  if(!exCanTest(e)){ toast('اختبار هذا الطالب من مهام مختبر المركز.'); return; }
  return _ex_nomOpen.apply(this, arguments);
};

/* ---------- الإشعارات: إلى المختبر وحده، وإلا مشرف المركز ---------- */
var _ex_cn = computeNotifs;
computeNotifs = function(){
  var out = _ex_cn.apply(this, arguments);
  try{
    function isRead(id){ return (S.notifications||[]).some(function(n){ return n.id===id && n.readAt; }); }
    out = out.filter(function(n){ return String(n.id).indexOf('nomc_')!==0; });       // إلغاء بثّ نسخة 18 لكل المشرفين
    var me = exIsMe();
    if(me) out = [];                                                                     // المختبر: إشعارات الاختبار فقط
    (S.exams||[]).filter(function(e){ return e.src==='teacher' && e.status==='candidate' && exNotifyMe(e); }).forEach(function(e){
      var id = 'nomc_'+e.id, st = D.sMap[e.studentId];
      out.unshift({id:id, kind:'ترشيح', title:'يجب اختبار هذا الطالب: '+(st?st.name:''), desc:ed_subjLabel(e.subjKey)+' · علامة المعلم '+e.score+' · المعلم '+ed_tName2(e.teacherId), link:{act:'nav', v:'nomExams'}, date:today(), read:isRead(id)});
    });
    if(myRole()==='teacher'){
      var tid = myTeacherId(), wk = Date.now() - 7*864e5;
      (S.exams||[]).filter(function(e){ return e.src==='teacher' && e.teacherId===tid && e.status==='passed' && num(e.nom&&e.nom.ts) > wk; }).forEach(function(e){
        var id = 'nomp_'+e.id, st = D.sMap[e.studentId];
        out.unshift({id:id, kind:'ترشيح', title:'نجح طالبك في الاختبار الترشيحي: '+(st?st.name:''), desc:ed_subjLabel(e.subjKey)+' · العلامة '+(e.nom&&e.nom.score), link:{act:'nav', v:'tExam'}, date:today(), read:isRead(id)});
      });
    }
  }catch(x){ console.error('examiner notifs', x); }
  return out;
};
