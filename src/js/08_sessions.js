/* ============================================================
   saveProg — مساعد تعديل سجل prog لطالب
   ============================================================ */
function saveProg(studentId, mutator){
  var p = clone(D.pg[studentId] || {});
  delete p.id;
  p.rec   = p.rec   || [];
  p.exams = p.exams || [];
  p.adds  = p.adds  || [];
  p.rash  = p.rash  || [];
  mutator(p);
  return Data.put('prog', studentId, p);
}
/* ============================================================
   refresh — معدّل: تجميد أثناء تحرير الحصة
   ============================================================ */
refresh = function(){
  if(rq) return;
  if(S.ui.session && S.ui.openSessionId){
    derive();
    return;
  }
  rq = requestAnimationFrame(function(){
    rq = 0;
    render();
    var t = S.modals[S.modals.length-1];
    if(t && t.live) M.draw();
  });
};
/* ============================================================
   newSessionState — حالة حصة جديدة
   ============================================================ */
function newSessionState(){
  var tid = myTeacherId();
  return {
    id:'',
    type:'talqeen',
    types:['talqeen'],
    date:today(),
    time:nowTime(),
    round:1,
    title:'',
    teacherId:tid,
    halaqaId:pnDefaultHalaqa(tid),
    stage:'',
    section:'',
    shift:'',
    status:'جارية',
    openedAt:Date.now(),
    bookId:'',
    lessonId:'',
    lessonOrder:0,
    pageFrom:0,
    pageTo:0,
    content:'',
    attendance:{},
    recitations:[],
    recStatus:{},
    notes:{},
    creditToStudents:false
  };
}
/* التسميع الفردي يظهر فقط في «متابعة فردية» (أو في حصة قديمة فيها تسميع محفوظ) */
function sessNeedRec(x){
  return ed_hasBase(x,'fardi') || !!((x&&x.recitations)||[]).length || !!Object.keys((x&&x.recStatus)||{}).length;
}
/* ============================================================
   sessionEnrolls — الطلاب المستهدفون بالحصة
   ============================================================ */
function sessGuardMsg(doc){
  var n=sessionEnrolls(doc).length, c=doc.attendanceCount||{}, p=num(c.p)+num(c.l), m=p+num(c.a);
  if(n&&m<n) return 'لا يمكن إغلاق الحصة: '+(n-m)+' طالب لم تُستكمل سجلات حضورهم.';
  if(ed_hasBase(doc,'fardi') && p>num(doc.recitationsCount)+num(doc.statusCount)) return 'لا يمكن إغلاق الحصة: '+(p-num(doc.recitationsCount)-num(doc.statusCount))+' طالب حاضر بلا تقييم تسميع.';
  return '';
}
function sessSnapKey(st){return JSON.stringify([st.attendance,st.recitations,st.recStatus,st.notes,st.content,st.title]);}
function lockMin(){return Math.max(0,num((S.settings||{}).sessionLockMin));}
/* ===== مدة السماح بتعديل الحصة بعد اكتمالها =====
   تُضبط لكل مركز (mgrades/sesscfg|<centerId>) ويحدّدها مشرف المركز، وإلا القيمة العامة (settings.sessionEditHours)، وإلا 24 ساعة.
   بعد انتهائها لا يعدّل المعلم إلا بطلب تعديل يوافق عليه مشرف مركزه (editGrant). */
var SESS_EDIT_DEFAULT_H=24;
function sessDone(s){return !!s&&(s.status==='تمت'||s.status==='مغلقة');}
function sessCenterId(s){
  if(!s) return '';
  var h=s.halaqaId&&find('halaqat',s.halaqaId); if(h&&h.centerId) return h.centerId;
  var t=s.teacherId&&find('teachers',s.teacherId); if(t&&t.centerId) return t.centerId;
  return s.centerId||'';
}
function sessEditHoursFor(centerId){
  var g=centerId&&(S.mgrades||[]).filter(function(x){return x.id==='sesscfg|'+centerId;})[0];
  if(g&&g.sessionEditHours!==undefined&&g.sessionEditHours!==''&&g.sessionEditHours!==null) return Math.max(0,num(g.sessionEditHours));
  var d=(S.settings||{}).sessionEditHours;
  if(d!==undefined&&d!==''&&d!==null) return Math.max(0,num(d));
  return SESS_EDIT_DEFAULT_H;
}
function sessDoneAt(s){return num(s&&s.doneAt)||num(s&&s.closedAt)||num(s&&s.savedAt)||0;}
function sessEditDeadline(s){return sessDoneAt(s)+sessEditHoursFor(sessCenterId(s))*3600000;}
function sessLocked(s){
  if(!s||s.editGrant||!sessDone(s)) return false;
  return Date.now()>sessEditDeadline(s);
}
function fmtDeadline(ms){
  var d=new Date(ms),p=function(n){return (n<10?'0':'')+n;};
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());
}
function canLockCfg(){return ['gm','admin','rm'].indexOf(myRole())>=0;}
function lockedSessionModal(s){
  M.push({
    title:'انتهت مدة تعديل الحصة',
    body:function(){
      var pend=S.editRequests.filter(function(r){return r.sessionId===s.id&&r.status==='pending';})[0];
      var h=sessEditHoursFor(sessCenterId(s));
      return '<p>انتهت مدة التعديل ('+esc(h)+' ساعة من اكتمال الحصة، حتى '+esc(fmtDeadline(sessEditDeadline(s)))+'). لا يمكن تعديلها الآن إلا بطلب تعديل يوافق عليه مشرف المركز.</p>'+
        (pend?'<p class="note">يوجد طلب تعديل قيد المراجعة.</p>':'')+
        '<div class="mact">'+(pend?'':'<button type="button" class="btn pri" data-act="reqEdit" data-id="'+esc(s.id)+'">طلب تعديل</button>')+
        '<button type="button" class="btn" data-act="close">إغلاق</button></div>';
    }
  });
}
ACT.reqEdit=function(d){
  var s=find('sessions',d.id); if(!s) return;
  M.push({
    title:'طلب تعديل حصة',
    values:{reason:''},
    fields:[{k:'reason',l:'سبب طلب التعديل',t:'textarea',req:1,full:1}],
    submitLabel:'إرسال الطلب',
    submit:function(x){
      var why=String(x.reason||'').trim();
      if(!why) return 'اكتب سبب طلب التعديل.';
      if(!sessLocked(s)) return 'الحصة ما زالت ضمن مدة التعديل أو مسموح بتعديلها.';
      if(S.editRequests.some(function(r){return r.sessionId===s.id&&r.status==='pending';})) return 'يوجد طلب قيد المراجعة لهذه الحصة.';
      return Data.put('editRequests',uid(),{sessionId:s.id,sessionTitle:s.title||'',date:s.date||'',teacherId:s.teacherId||myTeacherId()||'',
        by:SB.user?SB.user.id:'local',reason:why,status:'pending',ts:Date.now()}).then(function(){toast('أُرسل طلب التعديل إلى مشرف المركز');});
    }
  });
};
/* لا جدول لهذا الوقت: بدل الرفض الصامت يعرض التطبيق «اطلب فتح حصة» فيصل الطلب لمشرف المركز */
function openReqPending(tid,halaqaId){
  return (S.editRequests||[]).filter(function(r){
    return r.kind==='open'&&r.status==='pending'&&r.teacherId===tid&&r.date===today()&&(!halaqaId||!r.halaqaId||r.halaqaId===halaqaId);
  })[0];
}
function openRequestModal(msg,tid,halaqaId){
  M.push({
    title:'لا يمكن فتح الحصة الآن',
    body:function(){
      var pend=openReqPending(tid,halaqaId);
      return '<p>'+esc(msg)+'</p><p>يمكنك طلب فتح حصة، فيصل الطلب إلى مشرف مركزك ليوافق أو يرفض.</p>'+
        (pend?'<p class="note">طلبك قيد المراجعة من المشرف — ستصلك نتيجته في الإشعارات.</p>':'')+
        '<div class="mact">'+(pend?'':'<button type="button" class="btn pri" data-act="reqOpen" data-tid="'+esc(tid||'')+'" data-h="'+esc(halaqaId||'')+'">طلب فتح حصة</button>')+
        '<button type="button" class="btn" data-act="close">إغلاق</button></div>';
    }
  });
}
ACT.reqOpen=function(d){
  var tid=d.tid||myTeacherId()||'', ha=d.h?find('halaqat',d.h):null;
  M.push({
    title:'طلب فتح حصة',
    values:{reason:''},
    fields:[{k:'reason',l:'سبب طلب فتح الحصة',t:'textarea',req:1,full:1}],
    submitLabel:'إرسال الطلب',
    submit:function(x){
      var why=String(x.reason||'').trim();
      if(!why) return 'اكتب سبب طلب فتح الحصة.';
      if(openReqPending(tid,d.h||'')) return 'يوجد طلب قيد المراجعة.';
      return Data.put('editRequests',uid(),{kind:'open',sessionTitle:'طلب فتح حصة'+(ha?' — '+ha.name:''),halaqaId:d.h||'',halaqaName:ha?ha.name:'',
        date:today(),teacherId:tid,by:SB.user?SB.user.id:'local',reason:why,status:'pending',ts:Date.now()}).then(function(){toast('أُرسل طلب فتح الحصة إلى مشرف المركز');});
    }
  });
};
function decideEdit(d,ok,note){
  var r=find('editRequests',d.id), s=r&&find('sessions',r.sessionId);
  if(!r||myLevel()<3) return Promise.resolve();
  var ps=[Data.put('editRequests',r.id,Object.assign({},r,{status:ok?'approved':'rejected',decidedBy:SB.user?SB.user.id:'local',decidedAt:Date.now(),decisionNote:note||''}))];
  if(ok&&s) ps.push(Data.put('sessions',s.id,Object.assign({},s,{editGrant:true,editGrantAt:Date.now(),editGrantBy:SB.user?SB.user.id:'local'})));
  return Promise.all(ps).then(function(){toast(ok?(r.kind==='open'?'تمت الموافقة — يمكن للمعلم فتح الحصة':'تمت الموافقة — يمكن للمعلم تعديل الحصة'):'رُفض الطلب');},function(e){toast('فشل الحفظ: '+errMsg(e));});
}
ACT.approveEdit=function(d){decideEdit(d,true);};
ACT.rejectEdit=function(d){
  M.push({title:'رفض طلب التعديل',values:{note:''},fields:[{k:'note',l:'سبب الرفض (اختياري)',t:'textarea',full:1}],submitLabel:'رفض',
    submit:function(x){return decideEdit(d,false,String(x.note||'').trim());}});
};
VIEWS.editreq=function(){
  var mgr=myLevel()>=3, myId=SB.user&&SB.user.id;
  var rows=S.editRequests.filter(function(r){return mgr||r.by===myId;}).sort(function(a,b){return (b.ts||0)-(a.ts||0);});
  var st={pending:'قيد المراجعة',approved:'موافق عليه',rejected:'مرفوض'};
  return vh('طلبات التعديل','طلبات تعديل الحصص بعد انتهاء المدة، وطلبات فتح حصة خارج الجدول')+'<div class="card">'+(rows.length?tbl([
    {h:'التاريخ',f:function(r){return esc(new Date(r.ts||0).toISOString().slice(0,10));}},
    {h:'الحصة',f:function(r){return esc(r.sessionTitle||r.date||'');}},
    {h:'المعلم',f:function(r){return esc(tName(r.teacherId));}},
    {h:'السبب',f:function(r){return esc(r.reason||'')+(r.decisionNote?'<br><small>'+esc(r.decisionNote)+'</small>':'');}},
    {h:'الحالة',f:function(r){return esc(st[r.status]||r.status);}},
    {h:'',a:1,f:function(r){return (mgr&&r.status==='pending')?'<button type="button" class="btn pri" data-act="approveEdit" data-id="'+esc(r.id)+'">موافقة</button> <button type="button" class="btn" data-act="rejectEdit" data-id="'+esc(r.id)+'">رفض</button>':'';}}
  ],rows):emptyBox('لا توجد طلبات'))+'</div>';
};
ACT.autoCloseSession=function(){
  var st=S.ui.session; if(!st) return;
  if(!st.stage||!st.section||!st.shift||!sessionEnrolls(st).length){
    S.ui.session=null;S.ui.openSessionId='';S.ui.sessSnap=undefined;
    toast('أُغلقت الحصة تلقائياً لانتهاء المدة المحددة'); render(); return;
  }
  S.ui.autoClose=true; ACT.saveSession();
};
var sweepTry={};
setInterval(function(){
  var m=lockMin(); if(!m||!canWrite()) return; var now=Date.now();
  var st=S.ui&&S.ui.session;
  if(st&&st.openedAt&&now-st.openedAt>m*60000){ACT.autoCloseSession();return;}
  var top=S.modals[S.modals.length-1];
  if(top&&top.fields&&top.openedAt&&now-top.openedAt>m*60000){S.modalDirty=false;M.pop();toast('أُغلقت النافذة تلقائياً لانتهاء المدة المحددة');}
  (S.sessions||[]).forEach(function(s){
    if(s.status==='جارية'&&(s.openedAt||s.savedAt)&&now-(s.openedAt||s.savedAt)>m*60000&&!(st&&st.id===s.id)&&!sweepTry[s.id]){
      sweepTry[s.id]=1; Data.put('sessions',s.id,Object.assign({},s,{status:'مغلقة',closedAt:now,closedBy:'auto',doneAt:s.doneAt||now,approved:true,approvedBy:'auto',approvedAt:s.approvedAt||now}));
    }
  });
},30000);
window.__sess={guard:sessGuardMsg,locked:sessLocked};
function supportPhone(){
  var r=(S.me&&S.me.regionId&&find('regions',S.me.regionId))||((S.regions||[]).length===1?S.regions[0]:null);
  return String((r&&r.supportPhone)||(S.settings||{}).supportPhone||'').trim();
}
function mySupportRegion(){return (S.me&&S.me.regionId)||((S.regions||[]).length===1?S.regions[0].id:'');}
ACT.openSupport=function(){
  M.push({
    title:'الدعم الفني',
    body:function(){
      var myId=SB.user?SB.user.id:'local', ph=supportPhone();
      var link=ph?waLink(ph,'السلام عليكم، أحتاج مساعدة في نظام '+brandApp()+'.'):'';
      var mine=S.tickets.filter(function(x){return x.by===myId;}).sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,5);
      return '<div class="mact">'+
        '<button type="button" class="btn pri" data-act="newTicket">إرسال تذكرة</button>'+
        (link?'<a class="btn" href="'+esc(link)+'" target="_blank" rel="noopener">واتساب الدعم</a>':'')+
        '</div>'+(link?'':'<p class="note">لم يُحدَّد رقم واتساب للدعم بعد.</p>')+
        (mine.length?'<h3 style="margin-top:14px">تذاكري</h3>'+tbl([
          {h:'الموضوع',f:function(r){return esc(r.subject||'');}},
          {h:'الحالة',f:function(r){return r.status==='closed'?'مغلقة':'مفتوحة';}}
        ],mine):'');
    }
  });
};
ACT.newTicket=function(){
  M.push({
    title:'تذكرة دعم جديدة',
    values:{},
    fields:[{k:'subject',l:'الموضوع',req:1,full:1},{k:'details',l:'التفاصيل',t:'textarea',req:1,full:1}],
    submitLabel:'إرسال التذكرة',
    submit:function(x){
      var sj=String(x.subject||'').trim(), dt=String(x.details||'').trim();
      if(!sj||!dt) return 'أدخل الموضوع والتفاصيل.';
      return Data.put('tickets',uid(),{subject:sj,details:dt,by:SB.user?SB.user.id:'local',
        byName:(SB.user&&(SB.user.email||SB.user.id))||'local',role:myRole(),regionId:mySupportRegion(),status:'open',ts:Date.now()})
        .then(function(){toast('أُرسلت التذكرة إلى الدعم');});
    }
  });
};
ACT.ticketStatus=function(d){
  var r=find('tickets',d.id); if(!r||myLevel()<4) return;
  Data.put('tickets',r.id,Object.assign({},r,{status:r.status==='closed'?'open':'closed',closedAt:Date.now()}))
    .then(function(){toast('تم تحديث التذكرة');},function(e){toast('فشل الحفظ: '+errMsg(e));});
};
VIEWS.tickets=function(){
  var rows=S.tickets.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);});
  return vh('تذاكر الدعم','التذاكر الواردة من المستخدمين')+'<div class="card">'+(rows.length?tbl([
    {h:'التاريخ',f:function(r){return esc(new Date(r.ts||0).toISOString().slice(0,10));}},
    {h:'المرسل',f:function(r){return esc(r.byName||'')+' <small>'+esc(roleName(r.role))+'</small>';}},
    {h:'الموضوع',f:function(r){return esc(r.subject||'');}},
    {h:'التفاصيل',f:function(r){return '<div style="white-space:pre-wrap;max-width:520px;font-size:12px">'+esc(r.details||'')+'</div>';}},
    {h:'الحالة',f:function(r){return r.status==='closed'?'مغلقة':'مفتوحة';}},
    {h:'',a:1,f:function(r){return '<button type="button" class="btn" data-act="ticketStatus" data-id="'+esc(r.id)+'">'+(r.status==='closed'?'إعادة فتح':'إغلاق')+'</button>';}}
  ],rows):emptyBox('لا توجد تذاكر'))+'</div>';
};
/* ============================================================
   بلاغ تلقائي للدعم: يظهر الزر فقط عند حدوث مشكلة
   ============================================================ */
(function(){
  var PEND='hb_pending_reports',lastSent=0;
  function bar(){
    var b=document.getElementById('probBar');
    if(b)return b;
    b=document.createElement('div');b.id='probBar';b.className='noprint';b.hidden=true;
    b.setAttribute('role','alert');
    b.style.cssText='position:fixed;inset-inline-start:10px;bottom:calc((var(--tbh,64px)) + env(safe-area-inset-bottom,0px));z-index:120;max-width:calc(100vw - 20px);'+
      'display:flex;gap:6px;align-items:center;padding:3px 4px 3px 10px;border-radius:999px;'+
      'background:#7a1f1f;color:#fff;box-shadow:0 3px 10px rgba(0,0,0,.25);font-size:12px';
    b.innerHTML='<span id="probMsg">⚠ مشكلة</span>'+
      '<span style="display:flex;gap:4px;align-items:center"><button type="button" data-act="reportProblem" style="border:0;border-radius:999px;padding:4px 10px;background:#fff;color:#7a1f1f;font-weight:700;font-size:12px;cursor:pointer">تواصل مع الدعم</button>'+
      '<button type="button" data-act="dismissProblem" aria-label="إغلاق" style="border:0;background:none;color:#fff;font-size:16px;line-height:1;padding:0 4px;cursor:pointer">×</button></span>';
    document.body.appendChild(b);
    return b;
  }
  function show(){var b=bar();b.hidden=false;var e=(window.__hbErrs||[]).slice(-1)[0],m=document.getElementById('probMsg');if(m&&e)m.textContent='⚠ '+String(e.m).slice(0,80);}
  window.addEventListener('hb-error',function(){if(document.body)show();});
  // شاشة تحميل عالقة
  setTimeout(function(){
    var a=document.getElementById('authroot');
    if(a&&/جارٍ التحميل/.test(a.textContent||'')){
      if(window.__hbAddErr)window.__hbAddErr('hang','شاشة التحميل لم تنتهِ خلال 20 ثانية','');
    }
  },20000);
  function report(){
    var errs=(window.__hbErrs||[]).slice();
    var lines=[
      'بلاغ تلقائي من التطبيق',
      'الصفحة: '+pageLabel()+' ('+(S.view||'')+') | الوضع: '+(S.mode||'')+' | الدور: '+myRole(),
      'الجهاز: '+navigator.userAgent,
      'الشاشة: '+screen.width+'x'+screen.height+' | متصل: '+(navigator.onLine?'نعم':'لا'),
      'الرابط: '+location.href,
      'الأخطاء:'
    ].concat(errs.length?errs.map(function(e){return '- ['+e.t+'] '+e.k+': '+e.m+(e.s?' ('+e.s+')':'');}):['- لا أخطاء مسجّلة']);
    return {
      subject:'بلاغ تلقائي: '+(errs.length?errs[errs.length-1].m.slice(0,60):'مشكلة في التطبيق'),
      details:lines.join('\n'),
      auto:true,
      by:SB.user?SB.user.id:'local',
      byName:(S.profile&&S.profile.name)||(SB.user&&(SB.user.email||SB.user.id))||'local',
      role:myRole(),
      regionId:(function(){try{return mySupportRegion();}catch(e){return '';}})(),
      status:'open',ts:Date.now()
    };
  }
  function queue(r){try{var q=JSON.parse(localStorage.getItem(PEND)||'[]');q.push(r);localStorage.setItem(PEND,JSON.stringify(q.slice(-5)));}catch(e){}}
  function flush(){
    try{
      var q=JSON.parse(localStorage.getItem(PEND)||'[]');
      if(!q.length||!(S.mode==='shared'||S.mode==='local'))return;
      localStorage.removeItem(PEND);
      q.forEach(function(r){Data.put('tickets',uid(),r).catch(function(){queue(r);});});
    }catch(e){}
  }
  window.addEventListener('online',flush);
  setInterval(flush,60000);
  ACT.reportProblem=function(){
    var b=document.getElementById('probBar');
    if(Date.now()-lastSent<30000){toast('تم إرسال البلاغ، شكراً لك.');if(b)b.hidden=true;return;}
    lastSent=Date.now();
    var r=report();
    var done=function(){toast('تم إرسال البلاغ إلى الدعم، شكراً لك.');};
    try{
      Promise.resolve(Data.put('tickets',uid(),r)).then(done,function(){queue(r);done();});
    }catch(e){queue(r);done();}
    // رسالة واتساب تلقائية: مكان الخطأ + السبب + بيانات المرسل والجهاز
    try{
      var ph=(function(){try{return String(supportPhone()||'963994701950').replace(/\D/g,'');}catch(e){return '963994701950';}})();
      var msg=waMessage();
      window.open('https://wa.me/'+ph+'?text='+encodeURIComponent(msg),'_blank','noopener');
    }catch(e){}
    window.__hbErrs=[];
    if(b)b.hidden=true;
  };
  ACT.dismissProblem=function(){var b=document.getElementById('probBar');if(b)b.hidden=true;};
})();
function syncSupTeacher(sid,sup,hid){
  var tr=ALL('teachers').filter(function(o){return o.supId===sid;})[0];
  var ps=[];
  if(tr) ALL('halaqat').filter(function(h){return h.teacherId===tr.id&&h.id!==hid;}).forEach(function(h){ps.push(Data.put('halaqat',h.id,Object.assign({},h,{teacherId:''})));});
  var h=hid&&find('halaqat',hid);
  if(h){
    var tid=tr?tr.id:uid();
    ps.push(Data.put('teachers',tid,Object.assign({},tr||{},{name:sup.name,phone:sup.phone||'',self_no:sup.self_no,centerId:h.centerId,status:'نشط',supId:sid,asSupervisor:true})));
    ps.push(Data.put('halaqat',hid,Object.assign({},h,{teacherId:tid})));
  }
  return Promise.all(ps);
}
function curHalaqaOfSup(sid){
  var tr=sid&&ALL('teachers').filter(function(o){return o.supId===sid;})[0];
  var h=tr&&ALL('halaqat').filter(function(x){return x.teacherId===tr.id;})[0];
  return h?h.id:'';
}
function sessionEnrolls(st){
  if(!st.teacherId && !st.stage && !st.section && !st.shift) return [];
  var Y = curYear();
  return S.enrollments.filter(function(e){
    return e.year===Y && e.status==='نشط' &&
      (!st.stage || e.stage===st.stage) && (!st.section || e.section===st.section) && (!st.shift || e.shift===st.shift) &&
      (st.halaqaId ? e.halaqaId===st.halaqaId : (!st.teacherId || e.teacherId===st.teacherId));
  }).sort(byName).filter(function(e,i,a){return a.findIndex(function(x){return x.studentId===e.studentId;})===i;});
}
/* ============================================================
   fieldInline / fieldInlineSelect — مساعدات داخل النموذج
   ============================================================ */
function fieldInline(k,label,type,val){
  return '<div class="fld">'+
    '<label>'+esc(label)+'</label>'+
    '<input data-sess="'+esc(k)+'" type="'+esc(type)+'" value="'+esc(val||'')+'">'+
  '</div>';
}
function fieldInlineSelect(k,label,opts,val){
  return '<div class="fld">'+
    '<label>'+esc(label)+'</label>'+
    '<select data-sess="'+esc(k)+'">'+selOpts(opts,val)+'</select>'+
  '</div>';
}
/* ============================================================
   vSessions — الموزّع
   ============================================================ */
function vSessions(){
  if(S.ui.session) return vSessionForm();
  return vSessionList();
}
VIEWS.sessions = vSessions;
/* ============================================================
   vSessionList — قائمة الحصص
   ============================================================ */
function vSessionList(){
  var from = S.ui.sf || '';
  var to   = S.ui.s2 || '';
  var tc   = S.ui.stc || '';
  var ty   = S.ui.stype || '';
  var rows = S.sessions.filter(function(x){
    if(!inR(x.date, from, to)) return false;
    if(tc && x.teacherId !== tc) return false;
    if(ty && !ed_hasType(x,ty)) return false;
    return true;
  }).sort(function(a,b){
    return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.time < b.time ? 1 : -1);
  });
  var todayN = S.sessions.filter(function(x){
    return x.date===today() && x.status!=='ملغاة';
  }).length;
  var h = vh('الحصص',
    'حصص اليوم: '+todayN,
    W('<button type="button" class="btn pri" data-act="newSession">'+ico('plus')+'حصة جديدة</button>'));
  h += '<div class="filters">'+
    '<label class="note" style="display:flex;gap:6px;align-items:center">من <input id="sf" type="date" data-bind="sf" value="'+esc(from)+'"></label>'+
    '<label class="note" style="display:flex;gap:6px;align-items:center">إلى <input id="s2" type="date" data-bind="s2" value="'+esc(to)+'"></label>'+
    '<select id="stype" data-bind="stype">'+
      selOpts(ed_sessKeys().map(function(k){return [k, SESS_TYPES[k].ar];}), ty, 'كل الأنواع')+
    '</select>'+
    (S.teachers.length?
      '<select id="stc" data-bind="stc">'+
        selOpts(S.teachers.map(function(t){return [t.id, t.name];}), tc, 'كل المعلمين')+
      '</select>':'')+
  '</div>';
  if(!rows.length){
    h += emptyBox('لا توجد حصص',
      'اضغط «حصة جديدة» لفتح شاشة موحدة للحضور والتسميع والملاحظات.',
      W('<button type="button" class="btn pri" data-act="newSession">فتح حصة</button>'));
    return h;
  }
  h += tbl([
    {h:'التاريخ', f:function(x){
      return esc(x.date)+'<span class="sub">'+esc(x.time||'')+'</span>';
    }},
    {h:'النوع', f:function(x){
      return '<span class="pill acc">'+esc(ed_sessNames(x))+'</span>';
    }},
    {h:'العنوان', f:function(x){return esc(x.title);}},
    {h:'المعلم', f:function(x){return esc(x.teacherId ? tName(x.teacherId) : '—');}},
    {h:'الصف', f:function(x){
      return x.stage ? esc(x.stage+' '+x.section)+'<span class="sub">'+esc(x.shift||'')+'</span>' : '—';
    }},
    {h:'حضور', n:1, f:function(x){
      var a = x.attendanceCount || {p:0,l:0,a:0};
      var t = (a.p||0)+(a.l||0)+(a.a||0);
      return (a.p||0)+'/'+t;
    }},
    {h:'تسميع', n:1, f:function(x){return x.recitationsCount || 0;}},
    {h:'التعديل', f:function(x){
      if(!sessDone(x)) return '<span class="pill">مفتوحة</span>';
      if(x.editGrant) return '<span class="pill good">مسموح (بموافقة)</span>';
      return sessLocked(x) ? '<span class="pill warn">مقفلة</span>' : '<span class="pill good">حتى '+esc(fmtDeadline(sessEditDeadline(x)))+'</span>';
    }},
    {h:'', a:1, f:function(x){
      return '<button type="button" class="btn sm" data-act="openSession" data-id="'+x.id+'">فتح</button>'+
        W(' <button type="button" class="ibtn" data-act="delSession" data-id="'+x.id+'" aria-label="حذف">'+ico('trash')+'</button>');
    }}
  ], rows.slice(0,LIMIT)) + limitNote(rows.length);
  return h;
}
/* ============================================================
   vSessionForm — نموذج الحصة الموحدة
   ============================================================ */
function vSessionForm(){
  var st = S.ui.session;
  if(!st) return vSessionList();
  var students = sessionEnrolls(st);
  var counts = {p:0,l:0,a:0,u:0};
  students.forEach(function(e){
    var m = st.attendance[e.studentId];
    if(m) counts[m]++; else counts.u++;
  });
  var ti = {ar:ed_sessNames(st)};
  var h = vh('حصة — '+ti.ar,
    'اليوم '+esc(st.date)+' · '+esc(SESS_ROUNDS[st.round-1]||''),
    '<button type="button" class="btn" data-act="closeSession">'+ico('x')+'رجوع</button>'+
    W('<button type="button" class="btn pri" data-act="saveSession">'+ico('check')+'حفظ الحصة</button>'));
  // نوع الحصة
  h += '<div class="card"><h2>نوع الحصة <small class="note">(يمكن اختيار أكثر من نوع)</small></h2><div class="sess-type">'+
    ed_sessKeys().map(function(k){
      return '<button type="button" data-act="setSessionType" data-t="'+k+'" aria-pressed="'+ed_hasType(st,k)+'">'+
        ico('sess')+
        '<b>'+SESS_TYPES[k].ar+'</b>'+
        '<small>'+SESS_TYPES[k].desc+'</small>'+
      '</button>';
    }).join('')+
  '</div></div>';
  // بيانات الحصة
  h += '<div class="card"><h2>بيانات الحصة</h2><div class="cfg">'+
    fieldInline('date','التاريخ','date',st.date)+
    fieldInline('time','الوقت','time',st.time)+
    fieldInlineSelect('round','الحصة رقم',
      SESS_ROUNDS.map(function(r,i){return [String(i+1), r];}), String(st.round))+
    fieldInline('title','عنوان الحصة','text',st.title)+
    fieldInlineSelect('teacherId','المعلم',
      [['','—']].concat(S.teachers.map(function(t){return [t.id,t.name];})), st.teacherId)+
    pnHalaqaField(st)+
    fieldInlineSelect('stage','المرحلة',
      [['','—']].concat(stageList().map(function(x){return [x,x];})), st.stage)+
    fieldInlineSelect('section','القسم',
      [['','—']].concat(S.settings.sections.map(function(x){return [x,x];})), st.section)+
    fieldInlineSelect('shift','ذكور / إناث',
      [['','—']].concat(SHIFTS.map(function(x){return [x,x];})), st.shift)+
  '</div></div>';
  h += pnSessionCards(st);
  // حقول النوع
  if(ed_hasBase(st,'talqeen')){
    h += '<div class="card"><h2>نطاق التلقين</h2><div class="cfg">'+
      fieldInline('pageFrom','من صفحة','number',st.pageFrom||'')+
      fieldInline('pageTo','إلى صفحة','number',st.pageTo||'')+
    '</div>'+
    '<label class="chk" style="margin-top:10px">'+
      '<input type="checkbox" data-sess="creditToStudents"'+(st.creditToStudents?' checked':'')+'> '+
      'تسجيل هذه الصفحات في خانة «التلقين» لكل طالب حاضر (دون نقاط ودون خريطة الحفظ). تسميع كل طالب يُسجَّل له وحده من زر «تسميع» بجانب اسمه'+
    '</label></div>';
  }
  if(ed_hasBase(st,'manhaj') || ed_hasBase(st,'musahib')){
    var t = st.teacherId ? D.tMap[st.teacherId] : null;
    var myBooks = S.books.filter(function(b){
      if(t && (t.selectedBooks||[]).length) return t.selectedBooks.indexOf(b.id) >= 0;
      return true;
    }).sort(byName);
    var lessonOpts = st.bookId
      ? S.lessons.filter(function(l){return l.bookId===st.bookId;})
          .sort(function(a,b){return num(a.order)-num(b.order);})
          .map(function(l){return [l.id, 'درس '+l.order+': '+(l.title||'—')];})
      : [];
    h += '<div class="card"><h2>الكتاب والدرس</h2><div class="cfg">'+
      '<div class="fld"><label>الكتاب</label><select data-sess="bookId">'+
        selOpts([['','اختر…']].concat(myBooks.map(function(b){return [b.id,b.name];})), st.bookId)+
      '</select></div>'+
      '<div class="fld"><label>الدرس</label><select data-sess="lessonId">'+
        selOpts([['','اختر…']].concat(lessonOpts), st.lessonId)+
      '</select></div>'+
      fieldInline('pageFrom','من صفحة','number',st.pageFrom||'')+
      fieldInline('pageTo','إلى صفحة','number',st.pageTo||'')+
    '</div>';
    if(st.lessonId){
      var lesson = D.lessonMap[st.lessonId];
      if(lesson && lesson.objectives){
        h += '<div style="margin-top:12px;padding:12px;background:var(--surface-2);border-radius:10px">'+
          '<b>أهداف الدرس:</b>'+
          '<p class="note" style="margin-top:6px;white-space:pre-wrap">'+esc(lesson.objectives)+'</p>'+
        '</div>';
      }
    }
    h += '</div>';
  }
  // الطلاب
  if(!students.length){
    h += '<div class="card">'+emptyBox(st.teacherId?'لا يوجد طلاب':'اختر المعلم',
      st.teacherId?'لا يوجد طلاب نشطون لهذا المعلم في السنة الحالية (أو لا يطابقون المرحلة/القسم المختارة). سجّل الطلاب في حلقته من «التسجيلات».':'اختر المعلم من «بيانات الحصة» لتظهر طلاب حلقته.',
      W('<button type="button" class="btn" data-act="nav" data-v="enroll">التسجيلات</button>'))+'</div>';
    return h;
  }
  h += '<div class="card"><h2>الطلاب والحضور ('+students.length+')</h2>'+
    '<div class="sumpills" style="margin-bottom:12px">'+
      '<span class="pill good">حاضر '+counts.p+'</span>'+
      '<span class="pill warn">متأخر '+counts.l+'</span>'+
      '<span class="pill bad">غائب '+counts.a+'</span>'+
      '<span class="pill">غير محدد '+counts.u+'</span>'+
      W('<button type="button" class="btn sm pri" data-act="sessAllPresent">'+ico('att')+'تسجيل الكل حضور</button>')+
    '</div>';
  var needRec = sessNeedRec(st);
  h += students.map(function(e){
    var sid = e.studentId;
    var m = st.attendance[sid];
    var isR = (D.sMap[sid] && D.sMap[sid].track) === 'الرشيدي';
    var lastPage = 0, suggest = 1;
    if(isR){
      lastPage = rashOf(sid).reached;
      suggest = Math.min(RASHIDI_PAGES, lastPage + 1);
    } else {
      var last = lastOf(sid);
      lastPage = last.mem
        ? absPage(last.mem.juz, last.mem.page)
        : (last.read ? absPage(last.read.juz, last.read.page) : 0);
      suggest = Math.min(604, lastPage + 1);
    }
    var sessRecs = st.recitations.filter(function(r){return r.sid===sid;});
    var recsTxt = sessRecs.map(function(r){
      return 'ص '+r.fromPage+(r.toPage>r.fromPage?'–'+r.toPage:'')+' · '+GRADES[r.g]+(r.part&&PARTS[r.part]?' ('+PARTS[r.part].l+')':'');
    }).join(' | ');
    var row = '<div class="sess-row">'+
      '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">'+
        '<button type="button" class="linkb" data-act="profile" data-id="'+esc(sid)+'">'+esc(sName(sid))+'</button>'+
        '<div class="seg3">'+
          Object.keys(ATT).map(function(k){
            return '<button type="button" class="s-'+k+'" data-act="sessMark" data-sid="'+esc(sid)+'" data-st="'+k+'" aria-pressed="'+(m===k)+'">'+ATT[k]+'</button>';
          }).join('')+
        '</div>'+
      '</div>';
    var rst = (st.recStatus||{})[sid] || '';
    row += '<div class="sess-grid" style="margin-top:8px">'+
      (m === 'a'
        ? '<span class="note">'+(needRec?'غائب — لا تسميع':'غائب')+'</span>'
        : (needRec
          ? '<button type="button" class="btn sm" data-act="sessAddRec" data-sid="'+esc(sid)+'" data-suggest="'+suggest+'">'+
              ico(isR?'quranbook':'quran')+(sessRecs.length?'تعديل التسميع':(isR?'تسميع (رشيدي)':'تسميع'))+
            '</button>'+
            Object.keys(REC_ST).map(function(k){
              return '<button type="button" class="btn sm" data-act="sessRecStatus" data-sid="'+esc(sid)+'" data-k="'+k+'" aria-pressed="'+(rst===k)+'"'+(rst===k?' style="background:var(--warn-bg,#fff3cd);border-color:var(--warn,#c98a00)"':'')+'>'+REC_ST[k]+'</button>';
            }).join('')
          : ''))+
      '<input type="text" data-sess-note="'+esc(sid)+'" value="'+esc(st.notes[sid]||'')+'" placeholder="ملاحظة الطالب في الحصة">'+
    '</div>';
    if(rst && m !== 'a') row += '<div class="note" style="margin-top:6px"><b>'+REC_ST[rst]+'</b> — لا تسميع في هذه الحصة</div>';
    if(recsTxt && m !== 'a' && needRec) row += '<div class="note" style="margin-top:6px">'+esc(recsTxt)+
      ' <button type="button" class="ibtn" data-act="sessDelRec" data-sid="'+esc(sid)+'" aria-label="حذف التسميع">'+ico('trash')+'</button></div>';
    if(lastPage && m !== 'a' && needRec) row += '<div class="note" style="margin-top:2px">آخر صفحة سمعها ('+(isR?'الرشيدي':'القرآن')+'): '+lastPage+' — المقترح: '+suggest+'</div>';
    row += '</div>';
    return row;
  }).join('');
  h += '</div>';
  // محتوى الحصة
  h += '<div class="card"><h2>محتوى الحصة / ملاحظات عامة</h2>'+
    '<textarea data-sess="content" style="width:100%;min-height:100px;padding:9px 11px;border:1px solid var(--line);border-radius:9px;background:var(--surface)">'+esc(st.content||'')+'</textarea>'+
  '</div>';
  // حفظ
  h += '<div class="btns" style="justify-content:center;margin-top:14px">'+
    W('<button type="button" class="btn pri" data-act="saveSession" style="font-size:16px;padding:12px 24px">'+ico('check')+'حفظ الحصة كاملة</button>')+
  '</div>';
  return h;
}
/* ============================================================
   ACT — فتح/إغلاق حصة
   ============================================================ */
ACT.newSession = function(d){
  if(!canWrite()) return;
  var gm0 = pnOpenGateFor(myTeacherId(), today(), ''); if(gm0){ openRequestModal(gm0, myTeacherId(), ''); return; }
  if(S.ui.session && Object.keys(S.ui.session.attendance||{}).length && S.view==='sessions'){
    if(!hbOk('لديك حصة مفتوحة لم تُحفظ. هل تريد إغلاقها وفتح حصة جديدة؟', function(){ ACT.newSession(d); })) return;
  }
  var st = newSessionState();
  if(d && d.halaqa){ st.halaqaId = d.halaqa; }
  if(d && d.round){ st.round = +d.round || st.round; }
  if(d && d.kind === 'talqeen'){ st.type = 'talqeen'; st.types = ['talqeen']; }
  if(d && d.book){
    st.bookId = d.book;
    st.type = 'musahib'; st.types = ['musahib'];
    if(st.teacherId){
      var next = nextLessonFor(st.teacherId, d.book);
      if(next){
        st.lessonId = next.id;
        st.lessonOrder = num(next.order);
        st.title = next.title || '';
      }
    }
  }
  S.ui.session = st;
  S.ui.sessSnap = sessSnapKey(st);
  S.ui.openSessionId = 'new';
  S.view = 'sessions';
  render();
  window.scrollTo(0,0);
};
ACT.openSession = function(d){
  if(S.ui.session && S.ui.session.id !== d.id && Object.keys(S.ui.session.attendance||{}).length){
    if(!hbOk('لديك حصة مفتوحة لم تُحفظ. هل تريد إغلاقها وفتح حصة أخرى؟', function(){ ACT.openSession(d); })) return;
  }
  var s = find('sessions', d.id);
  if(!s) return;
  if(s.status==='مجدولة'){ var gm1 = pnOpenGateFor(s.teacherId||myTeacherId(), s.date, s.halaqaId||''); if(gm1){ openRequestModal(gm1, s.teacherId||myTeacherId(), s.halaqaId||''); return; } }
  if(myLevel()<3 && sessLocked(s)){ lockedSessionModal(s); return; }
  var st = {
    openedAt:Date.now(),
    id:s.id,
    type:s.type || 'talqeen',
    types:(s.types&&s.types.length?s.types:[s.type||'talqeen']),
    date:s.date,
    time:s.time || '',
    round:s.round || 1,
    title:s.title || '',
    teacherId:s.teacherId || '',
    halaqaId:s.halaqaId || '',
    pn:s.pn || null,
    stage:s.stage || '',
    section:s.section || '',
    shift:s.shift || '',
    status:s.status || 'مجدولة',
    bookId:s.bookId || '',
    lessonId:s.lessonId || '',
    lessonOrder:s.lessonOrder || 0,
    pageFrom:s.pageFrom || 0,
    pageTo:s.pageTo || 0,
    content:s.content || '',
    attendance:{},
    recitations:[],
    recStatus:Object.assign({},s.recStatus||{}),
    notes:Object.assign({},s.notes||{}),
    creditToStudents:!!s.creditToStudents
  };
  // فلترة الحضور للطلاب الحاليين فقط
  var valid = {};
  sessionEnrolls(st).forEach(function(e){valid[e.studentId]=true;});
  var allMarks = D.att[s.date] || {};
  Object.keys(allMarks).forEach(function(sid){
    if(valid[sid]) st.attendance[sid] = allMarks[sid];
  });
  sessionEnrolls(st).forEach(function(e){
    var p = D.pg[e.studentId];
    if(!p) return;
    var q = (p.rec || []).filter(function(x){return x.sessionId === s.id && x.src !== 'talqeen';});
    var r = (p.rash || []).filter(function(x){return x.sessionId === s.id;});
    if(q.length){
      var pgs = q.map(function(x){return absPage(x.juz, x.page);});
      st.recitations.push({sid:e.studentId, fromPage:Math.min.apply(null,pgs), toPage:Math.max.apply(null,pgs), g:q[0].g, note:q[0].note||'', track:'quran'});
    } else if(r.length){
      var pr = r.map(function(x){return num(x.page);});
      st.recitations.push({sid:e.studentId, fromPage:Math.min.apply(null,pr), toPage:Math.max.apply(null,pr), g:r[0].g, note:r[0].note||'', track:'rash'});
    }
  });
  S.ui.session = st;
  S.ui.sessSnap = sessSnapKey(st);
  S.ui.openSessionId = s.id;
  render();
  window.scrollTo(0,0);
};
ACT.closeSession = function(){
  if(S.ui.session && S.ui.sessSnap!==undefined && sessSnapKey(S.ui.session)!==S.ui.sessSnap && !hbOk('توجد تغييرات غير محفوظة في الحصة. هل تريد المغادرة دون حفظ؟', function(){ ACT.closeSession(); })) return;
  S.ui.sessSnap = undefined;
  S.ui.session = null;
  S.ui.openSessionId = '';
  render();
};
ACT.delSession = function(d){
  var s = find('sessions', d.id);
  if(!s) return;
  if(myLevel()<3 && sessLocked(s)){ lockedSessionModal(s); return; }
  confirmBox('حذف الحصة',
    'ستُحذف حصة «'+s.title+'» بتاريخ '+s.date+' نهائياً.',
    'حذف',
    function(){
      Data.del('sessions', s.id).then(function(){
        toast('حُذفت');
      },function(e){toast(errMsg(e));});
    });
};
/* ============================================================
   ACT — نوع الحصة
   ============================================================ */
ACT.setSessionType = function(d){
  if(!S.ui.session) return;
  S.ui.session.type = d.t;
  if(d.t !== 'talqeen' && d.t !== 'manhaj' && d.t !== 'musahib'){
    S.ui.session.bookId = '';
    S.ui.session.lessonId = '';
    S.ui.session.lessonOrder = 0;
    S.ui.session.pageFrom = 0;
    S.ui.session.pageTo = 0;
    S.ui.session.creditToStudents = false;
  }
  if(d.t === 'talqeen'){
    S.ui.session.bookId = '';
    S.ui.session.lessonId = '';
    S.ui.session.lessonOrder = 0;
  }
  render();
};
/* ============================================================
   ACT — الحضور
   ============================================================ */
function sessSuggest(sid){
  var isR = (D.sMap[sid] && D.sMap[sid].track) === 'الرشيدي', lp = 0;
  if(isR) return Math.min(RASHIDI_PAGES, rashOf(sid).reached + 1);
  var last = lastOf(sid);
  lp = last.mem ? absPage(last.mem.juz, last.mem.page) : (last.read ? absPage(last.read.juz, last.read.page) : 0);
  return Math.min(604, lp + 1);
}
ACT.sessMark = function(d){
  if(!S.ui.session) return;
  var st = S.ui.session;
  if(st.attendance[d.sid] === d.st) delete st.attendance[d.sid];
  else st.attendance[d.sid] = d.st;
  if(d.st === 'a'){ st.recitations = st.recitations.filter(function(r){return r.sid!==d.sid;}); if(st.recStatus) delete st.recStatus[d.sid]; }
  render();
  // عند تسجيل الحضور تُفتح نافذة التسميع (من صفحة إلى صفحة) تلقائياً
  if((d.st === 'p' || d.st === 'l') && st.attendance[d.sid] === d.st &&
     sessNeedRec(st) && !(st.recStatus||{})[d.sid] &&
     !st.recitations.some(function(r){return r.sid===d.sid;}) && canWrite()){
    ACT.sessAddRec({sid:d.sid, suggest:sessSuggest(d.sid)});
  }
};
ACT.sessAllPresent = function(){
  if(!S.ui.session) return;
  var st = S.ui.session;
  var students = sessionEnrolls(st);
  if(!students.length){toast('لا يوجد طلاب.');return;}
  students.forEach(function(e){st.attendance[e.studentId]='p';});
  render();
  toast('سُجّل الجميع حاضرين — عدّل الحالات الفردية إن لزم');
};
/* ============================================================
   ACT — التسميع
   ============================================================ */
ACT.sessAddRec = function(d){
  if(!S.ui.session) return;
  var st = S.ui.session;
  var isR = (D.sMap[d.sid] && D.sMap[d.sid].track) === 'الرشيدي';
  var maxP = isR ? RASHIDI_PAGES : 604;
  var existing = st.recitations.find(function(r){return r.sid===d.sid;});
  var suggested = num(d.suggest) || 1;
  M.push({
    title:(isR?'تسميع الرشيدي — ':'تسميع — ')+sName(d.sid),
    values: existing ? Object.assign({}, existing, {isPart: existing.part?'1':'', pagePart: existing.fromPage, part: existing.part||'h'}) : {fromPage:suggested, toPage:'', t:'new', g:'good', note:'', isPart:'', pagePart:suggested, part:'h'},
    fields:[
      {k:'isPart',l:'جزء من الصفحة',t:'chk',full:1},
      {k:'fromPage',l:'من صفحة',t:'number',req:1,min:1,max:maxP,hideIf:'isPart'},
      {k:'toPage',l:'إلى صفحة',t:'number',min:1,max:maxP,hint:'اتركه فارغاً لصفحة واحدة.',hideIf:'isPart'},
      {k:'pagePart',l:'رقم الصفحة',t:'number',req:1,min:1,max:maxP,showIf:'isPart'},
      {k:'part',l:'المقدار',t:'select',o:PART_OPTS,showIf:'isPart'}
    ].concat(isR ? [] : [{k:'t',l:'نوع التسميع',t:'select',o:[['new','حفظ جديد'],['review','مراجعة'],['tilawa','تلاوة']]}]).concat([
      {k:'g',l:'التقدير',t:'select',o:[['good','جيد'],['vgood','جيد جداً'],['excellent','ممتاز'],['redo','إعادة']]},
      {k:'note',l:'ملاحظة على التسميع',full:1}
    ]),
    submit:function(x){
      var isP = !!x.isPart;
      var from = Math.round(num(isP ? x.pagePart : x.fromPage));
      var to = isP ? from : ((x.toPage === '' || x.toPage == null) ? from : Math.round(num(x.toPage)));
      if(from < 1 || from > maxP) return 'الصفحة بين 1 و'+maxP+'.';
      if(to < from || to > maxP) return 'الصفحة الأخيرة غير صحيحة.';
      if(to - from >= 60) return 'الحد 60 صفحة في الجلسة.';
      if(st.recStatus) delete st.recStatus[d.sid];
      st.recitations = st.recitations.filter(function(r){return r.sid!==d.sid;});
      st.recitations.push(withPart({sid:d.sid, fromPage:from, toPage:to, g:x.g, t:isR?'new':(x.t||'new'), note:x.note||'', track:isR?'rash':'quran'}, isP ? {part:x.part} : null));
      toast('أُضيف التسميع — لا تنسَ حفظ الحصة');
      setTimeout(render,0);
    }
  });
};
ACT.sessRecStatus = function(d){
  var st = S.ui.session; if(!st || !REC_ST[d.k]) return;
  st.recStatus = st.recStatus || {};
  if(st.recStatus[d.sid] === d.k) delete st.recStatus[d.sid];
  else { st.recStatus[d.sid] = d.k; st.recitations = st.recitations.filter(function(r){return r.sid!==d.sid;}); }
  render();
};
ACT.sessDelRec = function(d){
  if(!S.ui.session) return;
  S.ui.session.recitations = S.ui.session.recitations.filter(function(r){return r.sid!==d.sid;});
  render();
};
/* ============================================================
   ACT — حفظ الحصة الشامل (حضور + تسميع + ملاحظات)
   ============================================================ */
ACT.saveSession = function(){
  if(!canWrite()) return;
  var st = S.ui.session;
  if(!st) return;
  var auto = !!S.ui.autoClose; S.ui.autoClose = false;
  if(!auto && !(st.id && find('sessions', st.id))){ var gm2 = pnOpenGateFor(st.teacherId||myTeacherId(), st.date, st.halaqaId||''); if(gm2){ openRequestModal(gm2, st.teacherId||myTeacherId(), st.halaqaId||''); return; } }
  var ex0 = st.id && find('sessions', st.id);
  if(ex0 && myLevel()<3 && sessLocked(ex0)){ toast('انتهت مدة التعديل: يلزم طلب تعديل بموافقة مشرف المركز.'); return; }
  if(!st.teacherId && (!st.stage || !st.section || !st.shift)){
    toast('اختر المعلم، أو المرحلة والقسم والفئة.');
    return;
  }
  if(!st.title){
    st.title = (SESS_ROUNDS[st.round-1]||'حصة') + ' — ' + st.date;
  }
  var students = sessionEnrolls(st);
  if(!students.length){
    toast('لا يوجد طلاب في هذه الحصة.');
    return;
  }
  if(!st.stage) st.stage = students[0].stage || '';
  if(!st.section) st.section = students[0].section || '';
  if(!st.shift) st.shift = students[0].shift || '';
  var valid = {};
  students.forEach(function(e){valid[e.studentId]=true;});
  var marks = {};
  Object.keys(st.attendance).forEach(function(sid){
    if(st.attendance[sid] && valid[sid]) marks[sid] = st.attendance[sid];
  });
  var sessionId = st.id || uid();
  var recBy = {};
  var needRecS = sessNeedRec(st), statBy = {};
  if(needRecS){
    st.recitations.forEach(function(r){
      if(valid[r.sid] && marks[r.sid] !== 'a') recBy[r.sid] = r;
    });
    Object.keys(st.recStatus||{}).forEach(function(sid){
      if(valid[sid] && (marks[sid]==='p'||marks[sid]==='l') && REC_ST[st.recStatus[sid]] && !recBy[sid]) statBy[sid] = st.recStatus[sid];
    });
  }
  var outcome = {};
  Object.keys(recBy).forEach(function(sid){outcome[sid]='rec';});
  Object.keys(statBy).forEach(function(sid){outcome[sid]=statBy[sid];});
  var notes = {};
  Object.keys(st.notes || {}).forEach(function(k){
    if(valid[k] && String(st.notes[k]||'').trim()) notes[k] = String(st.notes[k]).trim();
  });
  var unm = students.filter(function(e){return !marks[e.studentId];});
  var nrc = students.filter(function(e){return needRecS && (marks[e.studentId]==='p'||marks[e.studentId]==='l') && !recBy[e.studentId] && !statBy[e.studentId];});
  var incomplete = unm.length>0 || nrc.length>0;
  /* اعتماد تلقائي دون موافقة مشرف؛ وبداية مدة التعديل (doneAt) تُثبَّت عند أول اكتمال ولا تتجدد بإعادة الحفظ */
  var sStatus = incomplete?(auto?'مغلقة':'جارية'):'تمت';
  var sDone = sStatus==='تمت'||sStatus==='مغلقة';
  var sDoneAt = (ex0&&sessDone(ex0)) ? sessDoneAt(ex0) : (num(ex0&&ex0.doneAt)||(sDone?Date.now():0));
  var sessionDoc = {
    type:st.type,
    types:(st.types&&st.types.length?st.types:[st.type]),
    date:st.date,
    time:st.time,
    round:st.round,
    title:st.title,
    teacherId:st.teacherId,
    stage:st.stage,
    section:st.section,
    shift:st.shift,
    status:sStatus,
    editGrant:false,
    approved:sDone, approvedBy:sDone?'auto':'', approvedAt:sDone?((ex0&&ex0.approvedAt)||Date.now()):0,
    doneAt:sDoneAt,
    openedAt:st.openedAt||Date.now(),
    bookId:st.bookId||'',
    lessonId:st.lessonId||'',
    lessonOrder: st.lessonId && D.lessonMap[st.lessonId] ? num(D.lessonMap[st.lessonId].order) : 0,
    pageFrom:st.pageFrom||0,
    pageTo:st.pageTo||0,
    content:st.content||'',
    notes:notes,
    creditToStudents:!!st.creditToStudents,
    attendanceCount:{p:0,l:0,a:0},
    recitationsCount:Object.keys(recBy).length,
    statusCount:Object.keys(statBy).length,
    recStatus:statBy,
    recOutcome:outcome,
    savedAt:Date.now(),
    savedBy:SB.user ? SB.user.id : 'local'
  };
  pnStamp(sessionDoc,st,ex0);
  Object.keys(marks).forEach(function(sid){
    sessionDoc.attendanceCount[marks[sid]] = (sessionDoc.attendanceCount[marks[sid]]||0) + 1;
  });
  /* [2.3] نبني إدخالات التسميع والواجب أولاً، ثم تُحفظ كلها في معاملة واحدة (أو بالمسار القديم إن لم تتوفر الدالة) */
  var plan = {}, hwPlan = {};
  students.forEach(function(e){
    var sid = e.studentId;
    var r = recBy[sid];
    var isR = (D.sMap[sid] && D.sMap[sid].track) === 'الرشيدي';
    var prev = D.pg[sid];
    var had = prev && (prev.rec || []).concat(prev.rash || []).some(function(x){return x.sessionId === sessionId;});
    var talq = st.creditToStudents && st.pageFrom && st.pageTo && !isR &&
      (marks[sid] === 'p' || marks[sid] === 'l');
    if(!r && !had && !talq) return;
    var ent = {rec: [], rash: []};
    var base = Date.now();
    if(r){
      if(r.track !== 'rash' && (r.t||'new')==='new' && !r.part) hwPlan[sid] = homeworkDoc(sid, r.fromPage, r.toPage, r.g, st.date).doc;
      for(var pn = r.fromPage; pn <= r.toPage; pn++){
        if(r.track === 'rash'){
          ent.rash.push(withPart({id:uid(), d:st.date, page:pn, g:r.g, note:r.note||'', sessionId:sessionId, ts:base+pn}, r));
        } else {
          var jp = absToJP(pn);
          ent.rec.push(withPart({id:uid(), d:st.date, juz:jp.juz, page:jp.page, g:r.g, t:r.t||'new', note:r.note||'', sessionId:sessionId, ts:base+pn}, r));
        }
      }
    }
    if(talq){
      for(var tn = st.pageFrom; tn <= st.pageTo; tn++){
        var jq = absToJP(tn);
        ent.rec.push({id:uid(), d:st.date, juz:jq.juz, page:jq.page, g:'good', t:'new', note:'', sessionId:sessionId, src:'talqeen', ts:base+tn});
      }
    }
    plan[sid] = ent;
  });
  if(incomplete && !st.id){ st.id = sessionId; S.ui.openSessionId = sessionId; }
  function legacySave(){
    var ps = [];
    if(Object.keys(marks).length) ps.push(Data.mergeMarks('attendance', st.date, marks));
    Object.keys(plan).forEach(function(sid){
      ps.push(saveProg(sid, function(p){
        p.rec  = p.rec.filter(function(x){return x.sessionId !== sessionId;}).concat(plan[sid].rec);
        p.rash = (p.rash || []).filter(function(x){return x.sessionId !== sessionId;}).concat(plan[sid].rash);
      }));
    });
    Object.keys(hwPlan).forEach(function(sid){ ps.push(Data.put('homework', sid, hwPlan[sid])); });
    ps.push(Data.put('sessions', sessionId, sessionDoc));
    return Promise.all(ps);
  }
  Data.saveSessionAtomic(sessionId, sessionDoc, st.date, marks, plan, hwPlan).then(function(res){
    return (res && res.legacy) ? legacySave() : res;
  }).then(function(){
    try{ rashAutoMoveAll(plan); }catch(e){ console.error(e); }
    if(incomplete && !auto){
      S.ui.sessSnap = sessSnapKey(st);
      toast('حُفظت البيانات دون إغلاق الحصة'+(unm.length?' — '+unm.length+' طالب بلا حضور/غياب':'')+(nrc.length?' — '+nrc.length+' حاضر بلا تقييم تسميع':''));
      render();
      return;
    }
    S.ui.sessSnap = undefined;
    toast((auto?'أُغلقت الحصة تلقائياً — ':'')+'حُفظت الحصة: حضور' + (Object.keys(recBy).length?' وتسميع':'') + ' وملاحظات');
    S.ui.session = null;
    S.ui.openSessionId = '';
    S.view = 'dash';
    render();
    window.scrollTo(0,0);
  },function(e){
    toast(errMsg(e));
  });
};
/* ============================================================
   مستمع input لبيانات الحصة
   ============================================================ */
document.addEventListener('input',function(ev){
  if(!S.ui.session) return;
  var t = ev.target;
  var k = t.getAttribute && t.getAttribute('data-sess');
  if(k){
    if(t.type === 'checkbox') S.ui.session[k] = t.checked;
    else if(k === 'round') S.ui.session[k] = num(t.value) || 1;
    else S.ui.session[k] = t.value;
    if(k === 'teacherId') S.ui.session.halaqaId = pnDefaultHalaqa(t.value);
    var needsRender = ['teacherId','halaqaId','stage','section','shift','round','bookId','lessonId'].indexOf(k) >= 0;
    if(k === 'bookId'){
      S.ui.session.lessonId = '';
      S.ui.session.lessonOrder = 0;
      if(t.value && S.ui.session.teacherId){
        var next = nextLessonFor(S.ui.session.teacherId, t.value);
        if(next){
          S.ui.session.lessonId = next.id;
          S.ui.session.lessonOrder = num(next.order);
          if(!S.ui.session.title) S.ui.session.title = next.title || '';
        }
      }
      needsRender = true;
    }
    if(k === 'lessonId' && t.value){
      var l = D.lessonMap[t.value];
      if(l){
        S.ui.session.lessonOrder = num(l.order);
        if(!S.ui.session.pageFrom && l.pageFrom) S.ui.session.pageFrom = l.pageFrom;
        if(!S.ui.session.pageTo && l.pageTo) S.ui.session.pageTo = l.pageTo;
      }
    }
    if(needsRender) render();
    return;
  }
  var nk = t.getAttribute && t.getAttribute('data-sess-note');
  if(nk){
    S.ui.session.notes[nk] = t.value;
  }
});
// ✅ نهاية الجزء 12 من 20 (بعد التحقق)
 // [الجزء 13: الحضور المستقل + النقاط + الشارات]
