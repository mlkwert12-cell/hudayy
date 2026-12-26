/* ============================================================
   التلقين: يُسجَّل في خانة «التلقين» عند الطالب فقط — دون نقاط ودون خريطة الحفظ
   (تسميع كل طالب يبقى منفصلاً من زر «تسميع» بجانب اسمه)
   ============================================================ */
function ed_isTalq(x){ return x&&x.src==='talqeen'; }
var __ed_derive5=derive;
derive=function(){
  var r=__ed_derive5.apply(this,arguments);
  try{
    var pg=D.pg;
    Object.keys(pg).forEach(function(sid){
      var p=pg[sid];
      if(!p||!p.rec||!p.rec.some(ed_isTalq)) return;
      var q=Object.assign({},p);
      q.rec=p.rec.filter(function(x){return !ed_isTalq(x);});
      q.talq=(p.talq||[]).concat(p.rec.filter(ed_isTalq));
      pg[sid]=q;
    });
  }catch(e){ console.error('ed talq split',e); }
  return r;
};
/* عند أي حفظ لتقدم الطالب نعيد التلقين إلى مصفوفة rec كما يخزّنها الخادم */
var __ed_saveProg=saveProg;
saveProg=function(sid,mut){
  return __ed_saveProg(sid,function(p){
    if(p.talq){ p.rec=(p.rec||[]).concat(p.talq); delete p.talq; }
    mut(p);
  });
};
function ed_talqCard(sid){
  var t=(D.pg[sid]&&D.pg[sid].talq)||[],groups={},total=0;
  t.forEach(function(e){
    var k=(e.sessionId||'')+'|'+e.d,g=groups[k]||(groups[k]={d:e.d,ses:e.sessionId,pages:[]});
    g.pages.push(absPage(e.juz,e.page)); total++;
  });
  var list=Object.keys(groups).map(function(k){return groups[k];}).sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:0;}).slice(0,10);
  var h='<div class="card ed-card"><h2>التلقين</h2>';
  if(!list.length) return h+'<p class="note">لا توجد صفحات تلقين مسجّلة.</p></div>';
  h+='<p class="note">مجموع صفحات التلقين: <b>'+total+'</b> · لا تُحتسب نقاطاً ولا تدخل خريطة الحفظ.</p><div class="list">'+list.map(function(g){
    var mn=Math.min.apply(null,g.pages),mx=Math.max.apply(null,g.pages);
    var ses=g.ses?(S.sessions||[]).filter(function(x){return x.id===g.ses;})[0]:null;
    return '<div class="li"><div><b>'+(mn===mx?'صفحة '+mn:'صفحات '+mn+'–'+mx)+'</b><small>'+esc(g.d)+(ses&&ses.title?' · '+esc(ses.title):'')+'</small></div><span class="pill">'+g.pages.length+' صفحة</span></div>';
  }).join('')+'</div></div>';
  return h;
}
var __ed_se2=ed_studentExtras;
ed_studentExtras=function(sid){
  var h=__ed_se2(sid),k='<div class="card ed-card"><h2>التسجيلات الصوتية</h2>',ix=h.indexOf(k),c=ed_talqCard(sid);
  return ix>=0?h.slice(0,ix)+c+h.slice(ix):h+c;
};
var __ed_vp3=VIEWS.portal;
VIEWS.portal=function(){
  var h=__ed_vp3.apply(this,arguments),sid=ed_sid();
  return sid?h+ed_talqCard(sid):h;
};


/* ============================================================
   قائمة الحصة: منع تكرار الطالب، و«تسجيل الكل حضور» يستثني من عُلِّم غائباً
   ============================================================ */
var __ed_derive6=derive;
derive=function(){
  try{
    var seen={};
    S.enrollments=S.enrollments.filter(function(e){
      var k=[e.studentId,e.year,e.status,e.teacherId,e.stage,e.section,e.shift,e.halaqaId].join('|');
      if(seen[k]) return false; seen[k]=1; return true;
    });
  }catch(e){ console.error('ed dedupe enrollments',e); }
  return __ed_derive6.apply(this,arguments);
};
var __ed_sessMark=ACT.sessMark;
ACT.sessMark=function(d){
  var st=S.ui.session;
  if(st){
    st.absentSet=st.absentSet||{};
    var cur=st.attendance[d.sid];
    if(d.st==='a'&&cur!=='a') st.absentSet[d.sid]=1; else delete st.absentSet[d.sid];
  }
  return __ed_sessMark.apply(this,arguments);
};
ACT.sessAllPresent=function(){
  var st=S.ui.session; if(!st) return;
  var rows=sessionEnrolls(st);
  if(!rows.length){ toast('لا يوجد طلاب.'); return; }
  st.absentSet=st.absentSet||{};
  var n=0,skip=0;
  rows.forEach(function(e){
    if(st.absentSet[e.studentId]&&st.attendance[e.studentId]==='a'){ skip++; return; }
    st.attendance[e.studentId]='p'; n++;
  });
  render();
  toast('سُجّل '+n+' حاضراً'+(skip?' واستُثني '+skip+' غائب':'')+' — عدّل الحالات الفردية إن لزم');
};
/* تنظيف التسجيلات المكررة (للمشرف العام فما فوق) */
function ed_dupEnrolls(){
  var seen={},dups=[];
  (RAW.enrollments||[]).slice().sort(function(a,b){return String(a.id)<String(b.id)?-1:1;}).forEach(function(e){
    var k=[e.studentId,e.year,e.status,e.teacherId,e.stage,e.section,e.shift,e.halaqaId].join('|');
    if(seen[k]) dups.push(e.id); else seen[k]=1;
  });
  return dups;
}
var __ed_vs5=VIEWS.set;
VIEWS.set=function(){
  var h=__ed_vs5.apply(this,arguments);
  if(myLevel()>=5&&myRole()!=='teacher'){
    var n=ed_dupEnrolls().length;
    h+='<div class="card"><h2>تنظيف التسجيلات المكررة</h2><p class="note">يظهر الطالب مرتين أو أكثر في قائمة الحصة إذا تكرر تسجيله بالبيانات نفسها. هذا يحذف النسخ الزائدة ويُبقي واحدة.</p>'+
      '<p>عدد النسخ المكررة الآن: <b>'+n+'</b></p>'+
      '<div class="mact"><button type="button" class="btn pri" data-act="edDupClean"'+(n?'':' disabled')+'>حذف النسخ المكررة</button></div></div>';
  }
  return h;
};
ACT.edDupClean=function(){
  if(myLevel()<5) return;
  var ids=ed_dupEnrolls(); if(!ids.length){ toast('لا توجد نسخ مكررة.'); return; }
  confirmBox('حذف التسجيلات المكررة','سيُحذف '+ids.length+' تسجيلاً مكرراً ويبقى تسجيل واحد لكل طالب.','حذف',function(){
    Promise.all(ids.map(function(id){return Data.del('enrollments',id);})).then(function(){ toast('تم حذف '+ids.length+' تسجيلاً مكرراً'); render(); },function(e){ toast(errMsg(e)); });
  });
};


/* ============================================================
   العمل دون اتصال: الحصص وإضافة الطلاب تُحفظ على الجهاز وتُزامَن عند عودة الاتصال
   ============================================================ */
var ED_QUEUE_PUT={students:1,enrollments:1,exams:1,rashidiExams:1,tevals:1,leaveReqs:1,tlate:1};   /* إنشاء سجلات جديدة دون اتصال */
var ED_QUEUE_PATCH={exams:1,rashidiExams:1,students:1,leaveReqs:1,tlate:1};
var ED_QUEUE_DEL={tlate:1,leaveReqs:1};                                /* حذف آمن: تأخر المعلم، وإلغاء طلب إجازة بانتظار القرار */
var ED_COL_AR={students:'طالب',enrollments:'تسجيل',exams:'اختبار قرآني',rashidiExams:'اختبار رشيدي',tevals:'زيارة/تقييم',leaveReqs:'طلب إجازة أو عذر',tlate:'دقائق تأخر معلم'};                           /* تعديل حقول سجل موجود دون اتصال (دمج حقلي) */
function ed_j(x){ try{ return JSON.stringify(x); }catch(e){ return String(x); } }
/* فرق الحقول بين السجل المحفوظ والنسخة الجديدة (لا يشمل id) */
function ed_diff(base,data){
  var set={},b=base||{};
  Object.keys(data||{}).forEach(function(k){ if(k!=='id'&&ed_j(data[k])!==ed_j(b[k])) set[k]=data[k]; });
  return set;
}
/* تسميع/نقاط/اختبارات الطالب (prog): إضافات فقط لقوائم rec/exams/adds/rash + حقول مفردة؛ الحذف يحتاج اتصالاً */
var ED_PROG_LISTS=['rec','exams','adds','rash'];
function ed_progDiff(base,data){
  var b=base||{},add={set:{}},changed=false;
  for(var i=0;i<ED_PROG_LISTS.length;i++){
    var k=ED_PROG_LISTS[i],bl=b[k]||[],nl=(data&&data[k])||[],nset={},bset={};
    nl.forEach(function(x){ nset[ed_j(x)]=1; });
    bl.forEach(function(x){ bset[ed_j(x)]=1; });
    for(var q=0;q<bl.length;q++){ if(!nset[ed_j(bl[q])]) return null; }   /* حذف أو تعديل عنصر قديم */
    add[k]=nl.filter(function(x){ return !bset[ed_j(x)]; });
    if(add[k].length) changed=true;
  }
  Object.keys(data||{}).forEach(function(k){
    if(k==='id'||ED_PROG_LISTS.indexOf(k)>=0) return;
    if(ed_j(data[k])!==ed_j(b[k])){ add.set[k]=data[k]; changed=true; }
  });
  return changed?add:{};
}
function ed_progMerge(cur,add){
  var o=Object.assign({},cur||{}); delete o.id;
  ED_PROG_LISTS.forEach(function(k){
    var list=(o[k]||[]).slice(),seen={};
    list.forEach(function(x){ seen[ed_j(x)]=1; });
    (add[k]||[]).forEach(function(x){ if(!seen[ed_j(x)]){ seen[ed_j(x)]=1; list.push(x); } });
    o[k]=list;
  });
  return Object.assign(o,add.set||{});
}
function ed_netErr(e){
  if(!e) return false;
  var m=String(e.message||e);
  return e.code==='offline'||/failed to fetch|networkerror|network request|load failed|offline|timeout|econn|fetch/i.test(m);
}
/* --- IndexedDB --- */
var ed_dbp=null;
function ed_idb(){
  if(ed_dbp) return ed_dbp;
  ed_dbp=new Promise(function(res,rej){
    if(!window.indexedDB){ rej(new Error('no indexedDB')); return; }
    var r=indexedDB.open('anwar-offline',1);
    r.onupgradeneeded=function(){
      var d=r.result;
      if(!d.objectStoreNames.contains('snap')) d.createObjectStore('snap');
      if(!d.objectStoreNames.contains('queue')) d.createObjectStore('queue',{keyPath:'seq',autoIncrement:true});
    };
    r.onsuccess=function(){ res(r.result); };
    r.onerror=function(){ rej(r.error); };
  });
  return ed_dbp;
}
function ed_tx(store,mode,fn){
  return ed_idb().then(function(db){
    return new Promise(function(res,rej){
      var t=db.transaction(store,mode),o=fn(t.objectStore(store));
      t.oncomplete=function(){ res(o&&('result' in o)?o.result:undefined); };
      t.onerror=t.onabort=function(){ rej(t.error); };
    });
  });
}
function ed_qAll(){ return ed_tx('queue','readonly',function(s){return s.getAll();}).then(function(a){return (a||[]).sort(function(x,y){return x.seq-y.seq;});}); }
function ed_qAdd(job){ job.ts=Date.now(); return ed_tx('queue','readwrite',function(s){return s.add(job);}).then(function(){ ed_badge(); }); }
function ed_qDel(seq){ return ed_tx('queue','readwrite',function(s){return s.delete(seq);}); }
function ed_qSave(job){ return ed_tx('queue','readwrite',function(s){return s.put(job);}); }
/* مسح بيانات العمل دون اتصال (اللقطة + الطابور) عند الخروج أو تبديل الحساب */
window.ed_wipe=function(){
  return ed_idb().then(function(db){
    return new Promise(function(res){
      try{
        var t=db.transaction(['snap','queue'],'readwrite');
        t.objectStore('snap').clear(); t.objectStore('queue').clear();
        t.oncomplete=t.onerror=t.onabort=function(){ res(); };
      }catch(e){ res(); }
    });
  }).catch(function(){});
};
window.ed_wipeSafe=function(){ try{ return window.ed_wipe?window.ed_wipe():Promise.resolve(); }catch(e){ return Promise.resolve(); } };
/* --- لقطة البيانات للتشغيل دون اتصال --- */
function ed_snapSave(){
  try{
    if(S.mode!=='shared'||!S.profile||!SB.user) return Promise.resolve();
    if(!COLS.concat(['settings']).every(function(c){return S.loaded[c];})) return Promise.resolve();
    var raw={}; COLS.forEach(function(c){ raw[c]=RAW[c]||[]; });
    var snap={v:1,ts:Date.now(),user:{id:SB.user.id,email:SB.user.email},profile:S.profile,role:S.role,raw:raw,settings:S.settings};
    return ed_tx('snap','readwrite',function(s){return s.put(snap,'main');}).catch(function(){});
  }catch(e){ return Promise.resolve(); }
}
var ed_snapT=0;
function ed_snapSoon(){ if(ed_snapT) return; ed_snapT=setTimeout(function(){ ed_snapT=0; ed_snapSave(); },12000); }
function ed_snapLoad(){ return ed_tx('snap','readonly',function(s){return s.get('main');}); }
var __ed_refresh=refresh;
refresh=function(){ var r=__ed_refresh.apply(this,arguments); try{ ed_snapSoon(); }catch(e){} return r; };
document.addEventListener('visibilitychange',function(){ if(document.hidden){ ed_snapSave(); } });
/* --- التطبيق المحلي للعملية المؤجلة (عرض فوري) --- */
function ed_applyLocal(j){
  var db=Data.db; if(!db) return;
  try{
    if(j.type==='put'){ db.cacheSet(j.col,j.id,j.data); db.touch([j.col]); }
    else if(j.type==='patch'){
      var cb=(RAW[j.col]||[]).filter(function(x){return x.id===j.id;})[0]||{};
      var co=Object.assign({},cb,j.set); delete co.id; db.cacheSet(j.col,j.id,co); db.touch([j.col]);
    }
    else if(j.type==='del'){ if(db.cacheDel) db.cacheDel(j.col,j.id); db.touch([j.col]); }
    else if(j.type==='progAdd'){
      var pb=(RAW.prog||[]).filter(function(x){return x.id===j.id;})[0];
      db.cacheSet('prog',j.id,ed_progMerge(pb,j.add)); db.touch(['prog']);
    }
    else if(j.type==='marks'){ db.mergeLocal(j.col,j.id,j.marks); }
    else if(j.type==='session'){
      var a=j.args; // [sessionId,sessionDoc,date,marks,prog,hw]
      db.cacheSet('sessions',a[0],a[1]);
      db.mergeLocal('attendance',a[2],a[3]||{});
      Object.keys(a[4]||{}).forEach(function(sid){
        var inc=a[4][sid],cur=(D.pg[sid]&&D.pg[sid])||{rec:[],rash:[]};
        var base=RAW.prog&&RAW.prog.filter(function(x){return x.id===sid;})[0]||{rec:[],rash:[]};
        var rec=(base.rec||[]).filter(function(x){return x.sessionId!==a[0];}).concat(inc.rec||[]);
        var rash=(base.rash||[]).filter(function(x){return x.sessionId!==a[0];}).concat(inc.rash||[]);
        var o=Object.assign({},base); delete o.id; o.rec=rec; o.rash=rash; db.cacheSet('prog',sid,o);
      });
      Object.keys(a[5]||{}).forEach(function(sid){ db.cacheSet('homework',sid,a[5][sid]); });
      db.touch(['sessions','attendance','prog','homework']);
    }
  }catch(e){ console.error('ed applyLocal',e); }
}
/* --- التفاف على عمليات الكتابة --- */
function ed_isNew(col,id){ return !(RAW[col]||[]).some(function(x){return x.id===id;}); }
var __ed_put3=Data.put;
Data.put=function(col,id,data){
  if(col==='enrollments'&&data&&!data.createdBy&&SB.user){ data=Object.assign({},data,{createdBy:SB.user.id,createdByRole:myRole()}); }
  var args=[col,id,data];
  function needNet(){ var er=new Error('هذا الإجراء يحتاج اتصالاً بالإنترنت.'); er.code='sb'; return Promise.reject(er); }
  function queue(){
    var base=(RAW[col]||[]).filter(function(x){return x.id===id;})[0],job;
    if(ED_QUEUE_PUT[col]&&!base){
      job={type:'put',col:col,id:id,data:data,label:(col==='students'?'إضافة طالب: '+(data.name||''):col==='enrollments'?'تسجيل طالب في حلقة':col==='tevals'?(data&&data.kind==='visit'?'زيارة إشرافية':data&&data.kind==='visitPriv'?'ملاحظة خاصة بزيارة':'تقييم معلم'):col==='leaveReqs'?(data&&data.kind==='teacher'?'طلب إجازة معلم':'طلب إجازة/عذر طالب'):'إضافة '+(ED_COL_AR[col]||col))};
    }else if(col==='prog'){
      var add=ed_progDiff(base,data);
      if(add===null) return needNet();                       /* حذف/تعديل سجل قديم */
      if(!Object.keys(add).some(function(k){return k==='set'?Object.keys(add.set).length:add[k].length;})) return Promise.resolve();
      job={type:'progAdd',id:id,add:add,label:'تسميع / نقاط / اختبار — '+((D.sMap&&D.sMap[id]&&D.sMap[id].name)||id)};
    }else if(ED_QUEUE_PATCH[col]&&base){
      var set=ed_diff(base,data);
      if(!Object.keys(set).length) return Promise.resolve();
      job={type:'patch',col:col,id:id,set:set,label:(col==='leaveReqs'&&set.status?'قرار على طلب إجازة: '+(set.status==='approved'?'موافقة':'رفض'):'تعديل '+(ED_COL_AR[col]||col)+(col==='students'&&base.name?': '+base.name:''))};
      if(col==='leaveReqs') job.guard={status:base.status};   /* لا يُطبَّق إن تغيّر القرار على الخادم */
    }else return needNet();
    return ed_qAdd(job).then(function(){ ed_applyLocal(job); });
  }
  if(S.mode==='shared'&&navigator.onLine===false) return queue();
  return __ed_put3.apply(Data,args).catch(function(e){ if(S.mode==='shared'&&ed_netErr(e)) return queue(); throw e; });
};
var __ed_del3=Data.del;
Data.del=function(col,id){
  function queue(){
    if(!ED_QUEUE_DEL[col]) { var er=new Error('هذا الإجراء يحتاج اتصالاً بالإنترنت.'); er.code='sb'; return Promise.reject(er); }
    var job={type:'del',col:col,id:id,label:'حذف '+(ED_COL_AR[col]||col)};
    return ed_qAdd(job).then(function(){ ed_applyLocal(job); });
  }
  if(S.mode==='shared'&&navigator.onLine===false) return queue();
  return __ed_del3.apply(Data,arguments).catch(function(e){ if(S.mode==='shared'&&ed_netErr(e)) return queue(); throw e; });
};
var __ed_mm=Data.mergeMarks;
Data.mergeMarks=function(col,id,marks){
  function queue(){ var job={type:'marks',col:col,id:id,marks:marks,label:'حضور '+id}; return ed_qAdd(job).then(function(){ ed_applyLocal(job); }); }
  if(S.mode==='shared'&&navigator.onLine===false) return queue();
  return __ed_mm.apply(Data,arguments).catch(function(e){ if(S.mode==='shared'&&ed_netErr(e)) return queue(); throw e; });
};
var __ed_ssa=Data.saveSessionAtomic;
Data.saveSessionAtomic=function(sessionId,sessionDoc,date,marks,prog,hw){
  var args=[sessionId,sessionDoc,date,marks,prog,hw];
  function queue(){
    var job={type:'session',args:args,label:'حصة '+(sessionDoc&&sessionDoc.date||date)+(sessionDoc&&sessionDoc.title?' — '+sessionDoc.title:'')};
    return ed_qAdd(job).then(function(){ ed_applyLocal(job); return {ok:true,queued:true}; });
  }
  if(S.mode==='shared'&&navigator.onLine===false){
    var pre=null; try{ pre=ed_sessGuard(sessionId,sessionDoc); }catch(e){}
    if(pre) return Promise.reject(pre);
    return queue();
  }
  return __ed_ssa.apply(Data,arguments).catch(function(e){ if(S.mode==='shared'&&ed_netErr(e)) return queue(); throw e; });
};
function ed_sessGuard(){ return null; }
var __ed_tca=tryCreateAuthAccount;
tryCreateAuthAccount=function(no,name,role){
  if(S.mode==='shared'&&(!SB.client||navigator.onLine===false)){
    var st=S.students.filter(function(o){return String(o.self_no)===String(no);})[0];
    return ed_qAdd({type:'acct',no:no,name:name,role:role,sid:st?st.id:'',label:'إنشاء حساب دخول: '+name}).then(function(){ toast('سيُنشأ حساب الدخول عند عودة الاتصال.'); return null; });
  }
  return __ed_tca.apply(this,arguments);
};
/* --- المزامنة --- */
var ed_flushing=false;
function ed_fixNumbers(job){
  var d=job.data,list=RAW.students||[];
  if(String(d.self_no||'')&&list.some(function(x){return x.id!==job.id&&String(x.self_no)===String(d.self_no);})){ d.self_no=String(nextSelfNo(1)); job.renum=true; }
  if(String(d.no||'')&&list.some(function(x){return x.id!==job.id&&String(x.no)===String(d.no);})){ d.no=String(nextNo()); job.renum=true; }
}
function ed_runJob(j){
  if(j.type==='put'){
    if(j.col==='students') ed_fixNumbers(j);
    return __ed_put3.call(Data,j.col,j.id,j.data);
  }
  if(j.type==='marks') return __ed_mm.call(Data,j.col,j.id,j.marks);
  if(j.type==='progAdd'){
    var pc=(RAW.prog||[]).filter(function(x){return x.id===j.id;})[0];
    return __ed_put3.call(Data,'prog',j.id,ed_progMerge(pc,j.add));
  }
  if(j.type==='patch'){
    var cc=(RAW[j.col]||[]).filter(function(x){return x.id===j.id;})[0];
    if(!cc) return Promise.reject(new Error('السجل لم يعد موجوداً على الخادم.'));
    if(j.guard){ var gk=Object.keys(j.guard); for(var gi=0;gi<gk.length;gi++){ if(cc[gk[gi]]!==j.guard[gk[gi]]) return Promise.reject(new Error('تغيّر هذا السجل على الخادم (سبق اتخاذ قرار)، لم تُطبَّق العملية.')); } }
    if(j.col==='students'){   /* لا تكرار لرقم الطالب أو رقمه الذاتي */
      var others=(RAW.students||[]).filter(function(x){return x.id!==j.id;});
      if(j.set.no!=null&&others.some(function(x){return String(x.no)===String(j.set.no);})) return Promise.reject(new Error('رقم الطالب صار مستخدماً لطالب آخر.'));
      if(j.set.self_no!=null&&others.some(function(x){return String(x.self_no)===String(j.set.self_no);})) return Promise.reject(new Error('الرقم الذاتي صار مستخدماً لطالب آخر.'));
    }
    var nd=Object.assign({},cc,j.set); delete nd.id;
    return __ed_put3.call(Data,j.col,j.id,nd);
  }
  if(j.type==='del'){
    var dc=(RAW[j.col]||[]).filter(function(x){return x.id===j.id;})[0];
    if(!dc) return Promise.resolve();                                           /* محذوف مسبقاً */
    if(j.col==='leaveReqs'&&dc.status!=='pending') return Promise.reject(new Error('سبق اتخاذ قرار في هذا الطلب، لم يُلغَ.'));
    return __ed_del3.call(Data,j.col,j.id);
  }
  if(j.type==='session') return __ed_ssa.apply(Data,j.args).then(function(r){ if(r&&r.legacy) throw new Error('دالة حفظ الحصة غير متوفرة على الخادم.'); return r; });
  if(j.type==='acct'){
    var st=j.sid?(RAW.students||[]).filter(function(x){return x.id===j.sid;})[0]:null;
    var no=st?st.self_no:j.no;
    var apw=genPw();
    return SB.client.rpc('admin_create_user',{p_self_no:String(no),p_name:j.name||(st&&st.name)||'',p_role:j.role||'student',p_initial_password:apw}).then(function(r){
      if(r&&r.error){ if(ed_netErr(r.error)) throw new Error(r.error.message); toast('تعذّر إنشاء حساب الدخول للرقم '+no+': '+(r.error.message||'')); }
      else credPush(no,j.name||(st&&st.name)||'',j.role||'student',apw);
    });
  }
  return Promise.resolve();
}
function ed_flush(){
  if(ed_flushing||S.offline||!SB.client||navigator.onLine===false||S.mode!=='shared') return Promise.resolve();
  ed_flushing=true;
  var okN=0,renum=0;
  return ed_qAll().then(function(jobs){
    var p=Promise.resolve(),stop=false;
    jobs.filter(function(j){return !j.failed;}).forEach(function(j){
      p=p.then(function(){
        if(stop) return;
        return ed_runJob(j).then(function(){ okN++; if(j.renum) renum++; return ed_qDel(j.seq); },function(e){
          if(ed_netErr(e)){ stop=true; return; }
          j.failed=true; j.err=String((e&&e.message)||e); return ed_qSave(j);
        });
      });
    });
    return p;
  }).then(function(){
    ed_flushing=false; ed_badge();
    if(okN){ toast('تمت مزامنة '+okN+' عملية مع الخادم'+(renum?' — غُيّر رقم '+renum+' طالب لتفادي التكرار':'')); document.dispatchEvent(new Event('visibilitychange')); }
  },function(){ ed_flushing=false; });
}
window.addEventListener('online',function(){
  if(S.offline){ ed_badge(); if(!(S.ui&&S.ui.session)&&!S.modals.length) setTimeout(function(){location.reload();},800); return; }
  setTimeout(ed_flush,1500); ed_badge();
});
window.addEventListener('offline',function(){ ed_badge(); });
setInterval(function(){ ed_flush(); },60000);
function ed_afterLoad(){
  var n=0,iv=setInterval(function(){
    n++;
    if(COLS.concat(['settings']).every(function(c){return S.loaded[c];})){ clearInterval(iv); ed_flush(); ed_snapSave(); }
    else if(n>60) clearInterval(iv);
  },500);
}
var __ed_startApp=startApp;
startApp=function(role){ var r=__ed_startApp.apply(this,arguments); try{ ed_afterLoad(); ed_badge(); }catch(e){} return r; };
/* --- شارة الحالة وقائمة الانتظار --- */
function ed_badge(){
  ed_qAll().then(function(jobs){
    var pend=jobs.filter(function(j){return !j.failed;}).length,fail=jobs.length-pend;
    var el=document.getElementById('offBadge');
    var off=S.offline||navigator.onLine===false;
    if(!off&&!pend&&!fail){ if(el) el.remove(); return; }
    if(!el){ el=document.createElement('button'); el.type='button'; el.id='offBadge'; el.className='off-badge'; el.setAttribute('data-act','edQueue'); document.body.appendChild(el); }
    el.className='off-badge'+(fail?' bad':off?' off':' wait');
    el.textContent=fail?('⚠ تعذّرت مزامنة '+fail+(pend?' · بانتظار '+pend:'')):(off?('● دون اتصال'+(pend?' · بانتظار المزامنة '+pend:'')):('⏳ بانتظار المزامنة '+pend));
  },function(){});
}
ACT.edQueue=function(){
  ed_qAll().then(function(jobs){
    var snapInfo=S.snapTs?('<p class="note">آخر تحديث للبيانات على هذا الجهاز: '+esc(new Date(S.snapTs).toLocaleString('ar'))+'</p>'):'';
    M.push({title:'المزامنة',body:function(){
      var h=snapInfo+(S.offline?'<p class="note">أنت تعمل دون اتصال. ستُرسل العمليات تلقائياً عند عودة الاتصال.</p>':'');
      if(!jobs.length) return h+'<p class="note">لا توجد عمليات معلّقة.</p>';
      return h+'<div class="list">'+jobs.map(function(j){
        return '<div class="li" style="flex-wrap:wrap"><div><b>'+esc(j.label||j.type)+'</b><small>'+esc(new Date(j.ts).toLocaleString('ar'))+(j.failed?' — فشل: '+esc(j.err||''):' — بانتظار الإرسال')+'</small></div>'+
          (j.failed?'<div class="btns"><button type="button" class="btn sm" data-act="edQRetry" data-seq="'+j.seq+'">إعادة</button><button type="button" class="btn sm" data-act="edQDrop" data-seq="'+j.seq+'">حذف</button></div>':'')+'</div>';
      }).join('')+'</div>'+(S.offline&&navigator.onLine?'<div class="mact"><button type="button" class="btn pri" onclick="location.reload()">مزامنة الآن</button></div>':'');
    }});
  });
};
ACT.edQRetry=function(d){ ed_qAll().then(function(js){ var j=js.filter(function(x){return String(x.seq)===String(d.seq);})[0]; if(!j) return; delete j.failed; delete j.err; return ed_qSave(j).then(function(){ if(S.modals.length) M.pop(); ed_flush(); ed_badge(); }); }); };
ACT.edQDrop=function(d){ confirmBox('حذف العملية','ستُحذف هذه العملية ولن تُرسل للخادم.','حذف',function(){ ed_qDel(Number(d.seq)).then(function(){ if(S.modals.length) M.pop(); ed_badge(); toast('حُذفت العملية'); }); }); };
/* --- الإقلاع دون اتصال من اللقطة المحفوظة --- */
function ed_hasAuthKey(){
  try{
    return [localStorage,sessionStorage].some(function(a){ return Object.keys(a).some(function(k){return /^sb-.*-auth-token$/.test(k);}); });
  }catch(e){ return false; }
}
function ed_offAdapter(snap){
  var cache={},subs={},loaded=false;
  function notify(c){(subs[c]||[]).forEach(function(f){try{f();}catch(e){}});}
  Object.keys(snap.raw).forEach(function(c){
    cache[c]={}; (snap.raw[c]||[]).forEach(function(d){ var o=Object.assign({},d),id=o.id; delete o.id; cache[c][id]=o; });
  });
  cache.settings={main:snap.settings||{}};
  function snapOf(c){ var o=cache[c]||{}; return {docs:Object.keys(o).map(function(id){return {id:id,data:function(){return o[id];}};})}; }
  function offErr(){ var e=new Error('Failed to fetch'); e.code='offline'; return Promise.reject(e); }
  return {
    collection:function(c){ return {
      doc:function(id){ return {set:offErr,update:offErr,delete:offErr}; },
      onSnapshot:function(cb){ (subs[c]=subs[c]||[]).push(function(){cb(snapOf(c));}); if(loaded) cb(snapOf(c)); }
    }; },
    doc:function(path){ var p=path.split('/'); return {onSnapshot:function(cb){
      function f(){ var o=(cache[p[0]]||{})[p[1]]; cb({exists:!!o,data:function(){return o;}}); }
      (subs[p[0]]=subs[p[0]]||[]).push(f); if(loaded) f();
    }}; },
    cacheSet:function(c,id,d){ (cache[c]=cache[c]||{})[id]=d; },
    cacheDel:function(c,id){ if(cache[c]) delete cache[c][id]; },
    touch:function(cs){ (cs||[]).forEach(notify); },
    rpc:function(){ return Promise.resolve({error:{code:'offline',message:'offline'}}); },
    mergeLocal:function(c,id,marks){
      var cur=(cache[c]||{})[id]||{date:id};
      (cache[c]=cache[c]||{})[id]=Object.assign({},cur,{marks:Object.assign({},cur.marks||{},marks)});
      notify(c);
    },
    start:function(){ loaded=true; COLS.concat(['settings']).forEach(notify); return Promise.resolve(); }
  };
}
function ed_canOffline(snap){
  if(!snap||!snap.user||!snap.profile||!snap.raw) return false;
  if(!ed_hasAuthKey()) return false;
  var role=snap.role||snap.profile.role;
  if(!role||role==='pending'||snap.profile.must_change) return false;
  try{ var ts=+localStorage.getItem(TS_KEY)||0; if(remOn()&&ts&&(Date.now()-ts>REM_MS)) return false; }catch(e){}
  return true;
}
function ed_offlineBoot(snap){
  authHide();
  SB.on=true; SB.client=null; SB.user=snap.user;
  S.profile=snap.profile; S.role=snap.role||snap.profile.role; S.mode='shared'; S.offline=true; S.snapTs=snap.ts;
  Data.db=ed_offAdapter(snap);
  render();
  Data.subscribe();
  Data.db.start().then(function(){
    return ed_qAll().then(function(jobs){ jobs.forEach(ed_applyLocal); });
  });
  ed_badge();
  toast('أنت تعمل دون اتصال — ستُزامَن حصصك وتسميعك واختباراتك ونقاطك وزياراتك الإشرافية وإجازاتك وتفقد المعلمين وطلابك المضافون عند عودة الاتصال.');
}
window.__edOffline=function(){
  ed_snapLoad().then(function(snap){ if(ed_canOffline(snap)) ed_offlineBoot(snap); else toast('لا توجد بيانات محفوظة على هذا الجهاز. افتح التطبيق بالإنترنت مرة واحدة على الأقل.'); },function(){ toast('تعذّر فتح البيانات المحفوظة.'); });
};
var __ed_boot=boot;
boot=function(){
  if(location.search.indexOf('local=1')>=0||!SB_URL){ return __ed_boot(); }
  if(navigator.onLine===false){
    ed_snapLoad().then(function(snap){
      if(ed_canOffline(snap)) ed_offlineBoot(snap);
      else if(ed_hasAuthKey()) authScreen('لا يوجد اتصال','<p>افتح التطبيق مع الإنترنت مرة واحدة على الأقل ليُحفظ لديك نسخة من البيانات، ثم يعمل دون اتصال.</p><div class="mact"><button type="button" class="btn pri" onclick="location.reload()">إعادة المحاولة</button></div>');
      else __ed_boot();
    },function(){ __ed_boot(); });
    return;
  }
  /* فتح فوري: نعرض آخر نسخة محفوظة (لنفس المستخدم) فورًا ثم يكتمل التحميل الحقيقي في الخلفية */
  var skip=false; try{ skip=sessionStorage.getItem('hb_nofast')==='1'; sessionStorage.removeItem('hb_nofast'); }catch(e){}
  /* الفتح الفوري من اللقطة مفعّل للجميع (قرار المالك): تُعرض آخر نسخة محفوظة ثم تتحدّث في الخلفية. لإيقافه على جهاز: ?fast=0 ولإعادته: ?fast=1 */
  if(window.__HB_SAFE){ if(window.__HB_SAFE_AUTO) setTimeout(function(){ try{ toast('فُتح التطبيق بالوضع الآمن لأن الفتح السابق لم يكتمل. النصوص والألوان المخصصة معطّلة مؤقتاً.'); }catch(e){} },2500); return __ed_boot(); }
  var fastOn=true; try{ var fq=/[?&]fast=([01])(&|$)/.exec(location.search||''); if(fq) localStorage.setItem('hbFast',fq[1]); fastOn=localStorage.getItem('hbFast')!=='0'; }catch(e){}
  if(!fastOn||skip||!ed_hasAuthKey()){ return __ed_boot(); }
  ed_snapLoad().then(function(snap){
    try{
      if(ed_canOffline(snap)&&ed_authUid()===snap.user.id){
        window.__edFastUI=true; window.__edFastSnap=snap;
        S.profile=snap.profile; S.role=snap.role||snap.profile.role; S.mode='shared';
        SB.user=snap.user;
        var ad=ed_offAdapter(snap), busy=function(){ var e=new Error('جارٍ تحميل البيانات، أعد المحاولة بعد لحظات.'); e.code='sb'; return Promise.reject(e); };
        var col=ad.collection;
        ad.collection=function(c){ var o=col(c); o.doc=function(){ return {set:busy,update:busy,delete:busy}; }; return o; };
        ad.rpc=busy;
        Data.db=ad;
        render();
        Data.subscribe();
        ad.start();
        if(window.__splash&&window.__splash.done) window.__splash.done();
      }
    }catch(e){ window.__edFastUI=false; window.__edFastSnap=null; }
  },function(){}).then(function(){ __ed_boot(); });
};
function ed_authUid(){
  try{
    var k=Object.keys(localStorage).filter(function(k){return /^sb-.*-auth-token$/.test(k);})[0];
    if(!k) return '';
    var j=JSON.parse(localStorage.getItem(k)||'{}');
    return (j.user&&j.user.id)||(j.currentSession&&j.currentSession.user&&j.currentSession.user.id)||'';
  }catch(e){ return ''; }
}

