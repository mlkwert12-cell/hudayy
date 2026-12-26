/* ============================================================
   التصدير إلى Excel — لكل مشرف (مدير مركز فما فوق) بيانات نطاقه فقط
   البيانات المحمَّلة في التطبيق مقيَّدة أصلاً بنطاق المستخدم (RLS + العزل في الواجهة)،
   فما يُصدَّر هو ما يراه فقط. تُسجَّل كل عملية تصدير في audit_log (log_export).
   المنطق في دوال نقية (expBuild*) تستقبل X من expBuildX.
   ============================================================ */
var EXP_MAX_ROWS=250000;
var EXP_ATT={p:'حاضر',l:'متأخر',a:'غائب',e:'بعذر'};
function expSheetName(n){return String(n).replace(/[\[\]:*?\/\\]/g,'').slice(0,31)||'ورقة';}
function expPct(a,b){return b>0?Math.round(a/b*1000)/10:'';}
function expBuildX(){
  var X=govBuildX();
  X.students=S.students||[]; X.certificates=S.certificates||[]; X.rashidiExams=S.rashidiExams||[];
  X.tevals=S.tevals||[]; X.tevalsPriv=S.tevalsPriv||[]; X.pg=D.pg||{};
  X.hMap={}; (S.halaqat||[]).forEach(function(h){X.hMap[h.id]=h;});
  X.certName=certName; X.crit=ED_CRIT; X.me=ed_me();
  X.canPriv=function(v){return myLevel()>=6||v.by===X.me;};
  X.pointsOf=pointsOf; X.risksFn=computeInactivityRisk; X.compareFn=expCompareData;
  return X;
}
function expMaps(X){
  var enr={}, act=(X.enrollments||[]).filter(function(e){return (!X.year||e.year===X.year)&&e.status==='نشط';});
  (X.enrollments||[]).forEach(function(e){if(!enr[e.studentId])enr[e.studentId]=e;});
  act.forEach(function(e){enr[e.studentId]=e;});
  function cn(id){var c=(X.cMap&&X.cMap[id])||(X.centers||[]).filter(function(x){return x.id===id;})[0];return c?c.name:'';}
  function hn(id){var h=(X.hMap&&X.hMap[id])||null;return h?h.name:'';}
  function sCenter(sid){var e=enr[sid];return e?cn(e.centerId):'';}
  function tCenter(tid){var t=X.tMap&&X.tMap[tid];return t?cn(t.centerId):'';}
  return {enr:enr,cn:cn,hn:hn,sCenter:sCenter,tCenter:tCenter};
}
function expIn(d,from,to){return !!d&&d>=from&&d<=to;}
function expCap(rows){return rows.length>EXP_MAX_ROWS?rows.slice(0,EXP_MAX_ROWS):rows;}

/* ---- بُناة الأوراق: كلٌّ يعيد {name, head, rows} ---- */
var EXP_B={};
EXP_B.sessions=function(X,from,to){
  var M=expMaps(X),rows=[];
  X.sessions.forEach(function(x){
    if(!expIn(x.date,from,to))return;
    var h=X.hMap&&X.hMap[x.halaqaId], c=h?M.cn(h.centerId):M.tCenter(x.teacherId), ac=x.attendanceCount||{}, pn=x.pn||{};
    rows.push([x.date,x.time||'',x.round||'',X.tName(x.teacherId),c,h?h.name:'',x.type||'',x.title||'',x.stage||'',x.section||'',x.shift||'',x.status||'',x.approved?'نعم':'لا',
      ac.p||0,ac.l||0,ac.a||0,x.recitationsCount||0,x.pageFrom||'',x.pageTo||'',x.content||'',x.notes||'',pn.kind?(pn.delay!=null?pn.delay:''):'',pn.kind||'']);
  });
  rows.sort(function(a,b){return a[0]<b[0]?1:(a[0]>b[0]?-1:0);});
  return {name:'الحصص',head:['التاريخ','الوقت','الحصة','المعلم','المركز','الحلقة','النوع','العنوان','المرحلة','القسم','الفئة','الحالة','معتمدة','حاضر','متأخر','غائب','عدد التسميع','من صفحة','إلى صفحة','المحتوى','الملاحظات','تأخر البدء (د)','حكم الوقت'],rows:expCap(rows)};
};
EXP_B.attendance=function(X,from,to){
  var M=expMaps(X),rows=[];
  Object.keys(X.att||{}).sort().forEach(function(d){
    if(!expIn(d,from,to))return;
    var m=X.att[d];
    Object.keys(m).forEach(function(sid){
      var s=X.sMap[sid]; if(!s)return;
      var e=M.enr[sid]||{};
      rows.push([d,s.name,M.cn(e.centerId),M.hn(e.halaqaId),e.teacherId?X.tName(e.teacherId):'',EXP_ATT[m[sid]]||m[sid]]);
    });
  });
  return {name:'حضور الطلاب',head:['التاريخ','الطالب','المركز','الحلقة','المعلم','الحالة'],rows:expCap(rows)};
};
EXP_B.teacherAtt=function(X,from,to){
  var M=expMaps(X),rows=[],tl={};
  (X.tlate||[]).forEach(function(r){tl[r.date+'|'+r.teacherId]=r;});
  Object.keys(X.tatt||{}).sort().forEach(function(d){
    if(!expIn(d,from,to))return;
    var m=X.tatt[d];
    Object.keys(m).forEach(function(tid){
      var r=tl[d+'|'+tid]||{};
      rows.push([d,X.tName(tid),M.tCenter(tid),EXP_ATT[m[tid]]||m[tid],m[tid]==='l'?(+r.mins||''):'',r.earlyReason?(+r.earlyMins||0):'',r.earlyReason||'']);
    });
  });
  return {name:'تفقد المعلمين',head:['التاريخ','المعلم','المركز','الحالة','دقائق التأخر','دقائق الخروج المبكر','سبب الخروج المبكر'],rows:expCap(rows)};
};
EXP_B.teacherStats=function(X,from,to){
  var M=expMaps(X),st={};
  (X.teachers||[]).forEach(function(t){st[t.id]={p:0,l:0,a:0,e:0,min:0,ea:0,eaMin:0};});
  Object.keys(X.tatt||{}).forEach(function(d){
    if(!expIn(d,from,to))return;
    var m=X.tatt[d]; Object.keys(m).forEach(function(tid){if(st[tid]&&st[tid][m[tid]]!=null)st[tid][m[tid]]++;});
  });
  (X.tlate||[]).forEach(function(r){
    if(!expIn(r.date,from,to)||!st[r.teacherId])return;
    var mk=(X.tatt[r.date]||{})[r.teacherId];
    if(mk==='l')st[r.teacherId].min+=+r.mins||0;
    if(r.earlyReason&&(mk==='p'||mk==='l')){st[r.teacherId].ea++;st[r.teacherId].eaMin+=+r.earlyMins||0;}
  });
  var rows=(X.teachers||[]).filter(function(t){var s=st[t.id];return s.p+s.l+s.a+s.e>0;}).map(function(t){
    var s=st[t.id];return [t.name,M.cn(t.centerId),s.p,s.l,s.min,s.ea,s.eaMin,s.a,s.e,expPct(s.p+s.l,s.p+s.l+s.a)];
  }).sort(function(a,b){return a[0]<b[0]?-1:1;});
  return {name:'إحصاء المعلمين',head:['المعلم','المركز','حاضر','متأخر','دقائق التأخر','خروج مبكر','دقائق الخروج المبكر','غائب','بعذر','نسبة الحضور %'],rows:rows};
};
EXP_B.visits=function(X,from,to){
  var M=expMaps(X),priv={},rows=[];
  (X.tevalsPriv||[]).forEach(function(p){priv[p.visitId]=p;});
  X.tevals.forEach(function(v){
    if(v.kind!=='visit'||!expIn(v.date,from,to))return;
    var p=priv[v.id];
    rows.push([v.date,v.time||'',X.tName(v.teacherId),M.tCenter(v.teacherId),v.byName||'',Math.round((+v.pct||0)/20*10)/10,v.pct||0,v.lesson||'',v.noteShared||'',(p&&X.canPriv(v))?(p.notePriv||''):'']);
  });
  rows.sort(function(a,b){return a[0]<b[0]?1:(a[0]>b[0]?-1:0);});
  return {name:'الزيارات الإشرافية',head:['التاريخ','الوقت','المعلم','المركز','المشرف','التقييم (من 5)','النسبة %','الدرس','الملاحظة المشتركة','الملاحظة الخاصة (لكاتبها والمدير العام فقط)'],rows:rows};
};
EXP_B.evals=function(X,from,to){
  var M=expMaps(X),crit=X.crit||[],rows=[];
  X.tevals.forEach(function(v){
    if(v.kind!=='eval'||!expIn(v.date,from,to))return;
    var sc=v.scores||{};
    rows.push([v.date,v.period||'',X.tName(v.teacherId),M.tCenter(v.teacherId),v.byName||''].concat(crit.map(function(c){return sc[c[0]]!=null?sc[c[0]]:'';})).concat([v.pct||0,v.note||'']));
  });
  rows.sort(function(a,b){return a[0]<b[0]?1:(a[0]>b[0]?-1:0);});
  return {name:'تقييم المعلمين',head:['التاريخ','الفترة','المعلم','المركز','المقيّم'].concat(crit.map(function(c){return c[1];})).concat(['النسبة %','ملاحظات']),rows:rows};
};
EXP_B.students=function(X){
  var M=expMaps(X),rows=(X.students||[]).map(function(s){
    var e=M.enr[s.id]||{};
    return [s.no||'',s.self_no||'',s.name,s.status||'',s.gender||'',M.cn(e.centerId),M.hn(e.halaqaId),e.teacherId?X.tName(e.teacherId):'',s.city||'',s.guardian||'',s.guardianPhone||'',s.phone||'',s.address||'',s.track||'',s.notes||''];
  }).sort(function(a,b){return String(a[2])<String(b[2])?-1:1;});
  return {name:'الطلاب',head:['الرقم','الرقم الذاتي','الاسم','الحالة','الجنس','المركز','الحلقة','المعلم','المدينة','ولي الأمر','هاتف ولي الأمر','هاتف الطالب','العنوان','المسار','ملاحظات'],rows:rows};
};
EXP_B.teachers=function(X){
  var M=expMaps(X),byT={};
  (X.halaqat||[]).forEach(function(h){if(h.teacherId)(byT[h.teacherId]=byT[h.teacherId]||[]).push(h.name);});
  var rows=(X.teachers||[]).map(function(t){return [t.no||'',t.self_no||'',t.name,t.status||'',t.phone||'',M.cn(t.centerId),(byT[t.id]||[]).length,(byT[t.id]||[]).join('، ')];})
    .sort(function(a,b){return String(a[2])<String(b[2])?-1:1;});
  return {name:'المعلمون',head:['الرقم','الرقم الذاتي','الاسم','الحالة','الهاتف','المركز','عدد الحلقات','الحلقات'],rows:rows};
};
EXP_B.halaqat=function(X){
  var M=expMaps(X),DN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var rows=(X.halaqat||[]).map(function(h){
    var s=X.pnSched(h)||{};
    return [h.name,M.cn(h.centerId),h.teacherId?X.tName(h.teacherId):'',s.plan?(s.plan==='5'?'صيفي (5 أيام)':'شتوي (3 أيام)'):'',(s.days||[]).map(function(d){return DN[d];}).join('، '),s.start||'',s.graceMin||'',s.windowMin||''];
  }).sort(function(a,b){return String(a[0])<String(b[0])?-1:1;});
  return {name:'الحلقات',head:['الحلقة','المركز','المعلم','الدوام','الأيام','وقت البداية','مهلة البداية (د)','نافذة الإدخال (د)'],rows:rows};
};
EXP_B.enrollments=function(X){
  var M=expMaps(X),rows=(X.enrollments||[]).map(function(e){
    return [e.year||'',X.sName(e.studentId),e.stage||'',e.section||'',e.shift||'',M.cn(e.centerId),M.hn(e.halaqaId),e.level||'',e.teacherId?X.tName(e.teacherId):'',e.status||'',e.date||''];
  });
  return {name:'التسجيلات',head:['السنة','الطالب','المرحلة','القسم','الفئة','المركز','الحلقة','المستوى','المعلم','الحالة','التاريخ'],rows:expCap(rows)};
};
EXP_B.exams=function(X,from,to){
  var M=expMaps(X),rows=[];
  (X.exams||[]).forEach(function(x){
    if(!expIn(x.date,from,to))return;
    var m=+x.max||0,s=+x.score;
    rows.push([x.date,X.sName(x.studentId),M.sCenter(x.studentId),x.subject||x.type||'',s,m,m?Math.round(s/m*1000)/10:'',x.status==='candidate'?'مرشَّح':'تم',govExamPassed(x)?'نعم':'لا',x.note||'']);
  });
  (X.rashidiExams||[]).forEach(function(x){
    if(!expIn(x.date,from,to))return;
    var m=+x.max||0,s=+x.score;
    rows.push([x.date,X.sName(x.studentId),M.sCenter(x.studentId),'الرشيدي — '+(x.type==='trial'?'تجريبي':'نهائي'),s,m,m?Math.round(s/m*1000)/10:'','تم',govExamPassed(x)?'نعم':'لا',x.note||'']);
  });
  rows.sort(function(a,b){return a[0]<b[0]?1:(a[0]>b[0]?-1:0);});
  return {name:'الاختبارات',head:['التاريخ','الطالب','المركز','المادة/النوع','العلامة','من','النسبة %','الحالة','ناجح','ملاحظات'],rows:expCap(rows)};
};
EXP_B.recitation=function(X,from,to){
  var M=expMaps(X),rows=[];
  Object.keys(X.pg||{}).forEach(function(sid){
    var s=X.sMap[sid]; if(!s)return;
    (X.pg[sid].rec||[]).forEach(function(r){
      if(!expIn(r.d,from,to))return;
      rows.push([r.d,s.name,M.sCenter(sid),r.juz||'',r.page||'',r.t||'',r.g||'',r.src||'',r.note||'']);
    });
  });
  rows.sort(function(a,b){return a[0]<b[0]?1:(a[0]>b[0]?-1:0);});
  return {name:'التسميع',head:['التاريخ','الطالب','المركز','الجزء','الصفحة','النوع','التقدير','المصدر','ملاحظة'],rows:expCap(rows)};
};
EXP_B.points=function(X,from,to){
  var M=expMaps(X),rows=[];
  Object.keys(X.pg||{}).forEach(function(sid){
    var s=X.sMap[sid]; if(!s)return;
    (X.pg[sid].adds||[]).forEach(function(a){
      if(!expIn(a.d,from,to))return;
      rows.push([a.d,s.name,M.sCenter(sid),+a.points||0,a.reason||'']);
    });
  });
  rows.sort(function(a,b){return a[0]<b[0]?1:(a[0]>b[0]?-1:0);});
  return {name:'النقاط',head:['التاريخ','الطالب','المركز','النقاط','السبب'],rows:expCap(rows)};
};
EXP_B.progExams=function(X,from,to){
  var M=expMaps(X),rows=[];
  Object.keys(X.pg||{}).forEach(function(sid){
    var s=X.sMap[sid]; if(!s)return;
    (X.pg[sid].exams||[]).forEach(function(e){
      if(!expIn(e.d,from,to))return;
      var m=+e.max||0,k=+e.mark;
      rows.push([e.d,s.name,M.sCenter(sid),e.title||'',k,m,m?Math.round(k/m*1000)/10:'']);
    });
  });
  rows.sort(function(a,b){return a[0]<b[0]?1:(a[0]>b[0]?-1:0);});
  return {name:'درجات المذاكرات',head:['التاريخ','الطالب','المركز','العنوان','الدرجة','من','النسبة %'],rows:expCap(rows)};
};
EXP_B.certificates=function(X,from,to){
  var rows=(X.certificates||[]).filter(function(c){return !c.date||expIn(c.date,from,to);}).sort(function(a,b){return (+a.certNo||0)-(+b.certNo||0);}).map(function(c){
    return [+c.certNo||'',X.certName(c),c.recipientType==='teacher'?'معلم':'طالب',c.kind||'',c.juz||'',c.date||'',c.note||''];
  });
  return {name:'الشهادات',head:['رقم الشهادة','المستلم','نوع المستلم','نوع الشهادة','الجزء','التاريخ','ملاحظة'],rows:rows};
};
EXP_B.leaves=function(X,from,to){
  var M=expMaps(X),rows=[];
  (X.leaveReqs||[]).forEach(function(r){
    var d=r.from||(r.ts?new Date(r.ts).toISOString().slice(0,10):''); if(!expIn(d,from,to)&&!expIn(r.to||'',from,to))return;
    var who=r.kind==='teacher'?X.tName(r.teacherId):(r.studentName||X.sName(r.studentId));
    var c=r.centerId?M.cn(r.centerId):(r.kind==='teacher'?M.tCenter(r.teacherId):M.sCenter(r.studentId));
    rows.push([r.kind==='teacher'?'معلم':'طالب',who,c,r.from||'',r.to||'',r.reason||'',r.status||'',r.byName||'',r.ts?new Date(r.ts).toISOString().slice(0,10):'']);
  });
  return {name:'الإجازات والأعذار',head:['النوع','الاسم','المركز','من','إلى','السبب','الحالة','مقدِّم الطلب','تاريخ الطلب'],rows:rows};
};
EXP_B.kpis=function(X,from,to){
  var rows=govKpis(X,from,to).map(function(r){return [r.name,r.actual,r.planned,r.completion==null?'':r.completion,r.attRate==null?'':r.attRate,r.avgDelay==null?'':r.avgDelay,r.punct==null?'':r.punct,r.exams,r.passRate==null?'':r.passRate];});
  return {name:'مؤشرات المراكز',head:['المركز','حصص منفذة','حصص مخططة','الإنجاز %','الحضور %','متوسط التأخر (د)','التزام المعلمين %','عدد الاختبارات','نجاح الاختبارات %'],rows:rows};
};


/* ---- إحصائيات إضافية (كانت شاشات بلا تصدير): إحصاءات الحصص، ترتيب النقاط، المهددون بالانقطاع، مقارنة المراكز ---- */
function expCompareData(){
  var Y=curYear();
  return (S.centers||[]).map(function(c){
    var cs=computeCenterStats(c.id);
    var en=S.enrollments.filter(function(e){return e.centerId===c.id&&e.year===Y&&e.status==='نشط';});
    var sids={}; en.forEach(function(e){sids[e.studentId]=true;});
    var totalP=0,totalA=0,pointsSum=0,recCount=0;
    Object.keys(sids).forEach(function(sid){
      var pt=pointsOf(sid,'','');
      totalP+=pt.p; totalA+=pt.p+pt.l+pt.a; pointsSum+=pt.total; recCount+=memoOf(sid).count;
    });
    var ts=S.teachers.filter(function(t){return t.centerId===c.id;}).map(function(t){return tStats(t.id).avg;}).filter(function(x){return x!=null;});
    return {center:c,students:cs.students,teachers:cs.teachers,halaqat:cs.halaqat,
      attRate:totalA?Math.round(totalP/totalA*100):null,avgPoints:en.length?Math.round(pointsSum/en.length):0,totalRec:recCount,
      avgTeacher:ts.length?Math.round(ts.reduce(function(a,b){return a+b;},0)/ts.length):null};
  }).sort(function(a,b){return (b.avgPoints||0)-(a.avgPoints||0);});
}
EXP_B.sessStats=function(X,from,to){
  var M=expMaps(X),g={},rn={};
  (X.regions||[]).forEach(function(r){rn[r.id]=r.name;});
  X.sessions.forEach(function(x){
    if(!expIn(x.date,from,to))return;
    var h=X.hMap&&X.hMap[x.halaqaId],cid=h?h.centerId:((X.tMap[x.teacherId]||{}).centerId||'');
    var k=cid+'|'+(h?h.id:'')+'|'+(h?'':(x.teacherId||''));
    var o=g[k]||(g[k]={cid:cid,hid:h?h.id:'',tid:h?h.teacherId:(x.teacherId||''),n:0,done:0,appr:0,p:0,l:0,a:0,dS:0,dN:0});
    o.n++; if(x.status==='تمت'||x.status==='مغلقة')o.done++; if(x.approved)o.appr++;
    var ac=x.attendanceCount||{}; o.p+=+ac.p||0; o.l+=+ac.l||0; o.a+=+ac.a||0;
    if(x.pn&&(x.pn.kind==='on'||x.pn.kind==='late')){o.dS+=+x.pn.delay||0;o.dN++;}
  });
  var T={n:0,done:0,appr:0,p:0,l:0,a:0};
  var rows=Object.keys(g).map(function(k){
    var o=g[k],c=(X.centers||[]).filter(function(y){return y.id===o.cid;})[0]||{};
    ['n','done','appr','p','l','a'].forEach(function(f){T[f]+=o[f];});
    return [rn[c.regionId]||'',M.cn(o.cid),o.hid?M.hn(o.hid):'(بلا حلقة)',o.tid?X.tName(o.tid):'',o.n,o.done,o.appr,o.p,o.l,o.a,expPct(o.p+o.l,o.p+o.l+o.a),o.dN?Math.round(o.dS/o.dN*10)/10:''];
  }).sort(function(a,b){return String(a[0]+a[1]+a[2])<String(b[0]+b[1]+b[2])?-1:1;});
  if(rows.length)rows.push(['','','المجموع','',T.n,T.done,T.appr,T.p,T.l,T.a,expPct(T.p+T.l,T.p+T.l+T.a),'']);
  return {name:'إحصاءات الحصص',head:['المنطقة','المركز','الحلقة','المعلم','الحصص','تمت','معتمدة','حاضر','متأخر','غائب','الحضور %','متوسط التأخر (د)'],rows:expCap(rows)};
};
EXP_B.pointsRank=function(X,from,to){
  var M=expMaps(X),seen={},list=[];
  govActiveEnrolls(X).forEach(function(e){
    if(seen[e.studentId]||!X.sMap[e.studentId])return; seen[e.studentId]=1;
    list.push({sid:e.studentId,e:e,p:X.pointsOf(e.studentId,from,to)});
  });
  list.sort(function(a,b){return b.p.total-a.p.total;});
  var rows=list.map(function(o,i){var p=o.p;
    return [i+1,X.sName(o.sid),M.cn(o.e.centerId),M.hn(o.e.halaqaId),o.e.teacherId?X.tName(o.e.teacherId):'',p.total,p.att,p.rec,p.exam,p.add,p.streak,p.p,p.l,p.a,p.nRec,p.nExam,p.nAdd];});
  return {name:'ترتيب النقاط',head:['الترتيب','الطالب','المركز','الحلقة','المعلم','المجموع','الحضور','التسميع','الاختبارات','إضافات المعلم','الحضور المتواصل','حضور','تأخر','غياب','عدد التسميع','عدد الاختبارات','عدد الإضافات'],rows:expCap(rows)};
};
EXP_B.atRisk=function(X){
  var M=expMaps(X),rs=X.risks||X.risksFn();
  var rows=rs.map(function(r){var e=M.enr[r.sid]||{};
    return [r.name,r.no||'',M.cn(e.centerId),M.hn(e.halaqaId),e.teacherId?X.tName(e.teacherId):'',r.score,r.attRate,
      r.daysSinceRec>=999?'لا يوجد':r.daysSinceRec,r.daysSinceSess>=999?'لا يوجد':r.daysSinceSess,(r.reasons||[]).filter(Boolean).join('، ')];});
  return {name:'مهددون بالانقطاع',head:['الطالب','الرقم','المركز','الحلقة','المعلم','درجة الخطر','الحضور %','أيام منذ آخر تسميع','أيام منذ آخر حصة','الأسباب'],rows:rows};
};
EXP_B.compare=function(X){
  var rows=(X.compare||X.compareFn()).map(function(d){return [d.center.name,d.students,d.teachers,d.halaqat,d.attRate==null?'':d.attRate,d.avgPoints,d.totalRec,d.avgTeacher==null?'':d.avgTeacher];});
  return {name:'مقارنة المراكز',head:['المركز','الطلاب','المعلمون','الحلقات','نسبة الحضور %','متوسط النقاط للطالب','صفحات محفوظة','تقييم المعلمين %'],rows:rows};
};

var EXP_SETS=[
  ['sessions','الحصص',1,'الحصص'],['attendance','حضور الطلاب',1,'الحصص'],['recitation','التسميع',1,'الحصص'],['points','النقاط',1,'الحصص'],
  ['visits','الزيارات الإشرافية',1,'المعلمون'],['evals','تقييم المعلمين',1,'المعلمون'],['teacherAtt','تفقد المعلمين',1,'المعلمون'],['teacherStats','إحصاء المعلمين',1,'المعلمون'],
  ['exams','الاختبارات',1,'الطلاب'],['progExams','درجات المذاكرات',1,'الطلاب'],['certificates','الشهادات',1,'الطلاب'],['leaves','الإجازات والأعذار',1,'الطلاب'],
  ['kpis','مؤشرات المراكز (إحصائيات)',1,'الإحصائيات'],
  ['sessStats','إحصاءات الحصص (لكل حلقة)',1,'الإحصائيات'],['pointsRank','ترتيب الطلاب بالنقاط',1,'الإحصائيات'],['atRisk','طلاب مهددون بالانقطاع',0,'الإحصائيات'],['compare','مقارنة المراكز (متوسط النقاط)',0,'الإحصائيات',4],
  ['students','الطلاب',0,'البيانات الأساسية'],['teachers','المعلمون',0,'البيانات الأساسية'],['halaqat','الحلقات والدوام',0,'البيانات الأساسية'],['enrollments','التسجيلات',0,'البيانات الأساسية']
];
function expRange(){
  var td=today(),to=S.ui.expTo||td,from=S.ui.expFrom||(function(){var d=new Date();d.setDate(d.getDate()-29);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);})();
  if(from>to){var x=from;from=to;to=x;}
  return {from:from,to:to};
}
function expScopeLabel(){
  var r=myRole(),cid=typeof myCenterId==='function'?myCenterId():'';
  if(r==='cs'&&cid&&D.cMap[cid])return D.cMap[cid].name;
  return r==='gm'||r==='admin'?'الكل':(ROLES[r]?ROLES[r].ar:'النطاق');
}
function expLog(keys,rows,rg){
  try{ if(SB.client&&S.mode==='shared')SB.client.rpc('log_export',{p_dataset:keys.join(','),p_rows:rows,p_from:rg.from,p_to:rg.to}).then(function(){},function(){}); }catch(e){}
}
function expRun(keys,fileName){
  if(myLevel()<3){toast('التصدير للمشرفين فقط.');return;}
  keys=keys.filter(function(k){var d=EXP_SETS.filter(function(x){return x[0]===k;})[0];return d&&(d[4]||0)<=myLevel();});
  var X=expBuildX(),rg=expRange(),sheets=[],total=0,seen={};
  keys.forEach(function(k){
    var b=EXP_B[k]; if(!b)return;
    var sh=b(X,rg.from,rg.to);
    sh.name=expSheetName(sh.name); while(seen[sh.name])sh.name=expSheetName(sh.name.slice(0,28)+'_'+(Object.keys(seen).length+1)); seen[sh.name]=1;
    total+=sh.rows.length; sheets.push(sh);
  });
  if(!sheets.length||sheets.every(function(s){return !s.rows.length;})){toast('لا توجد بيانات في هذه الفترة ضمن نطاقك.');return;}
  var capped=sheets.some(function(s){return s.rows.length>=EXP_MAX_ROWS;});
  downloadXlsx(fileName+'-'+expScopeLabel()+'-'+rg.from+'_'+rg.to,sheets,{scope:expScopeLabel(),range:rg,summary:{X:X,rg:rg,scope:expScopeLabel()}});
  expLog(keys,total,rg);
  if(capped)toast('تنبيه: قُصّت بعض الأوراق عند '+EXP_MAX_ROWS+' صف. ضيّق الفترة للحصول على الكل.');
}
VIEWS.export=function(){
  if(myLevel()<3)return vh('التصدير إلى Excel','')+'<div class="card"><p class="note">للمشرفين فقط.</p></div>';
  var rg=expRange(),sel=S.ui.expSel||{},groups=[],gm={};
  EXP_SETS.forEach(function(s){if(!gm[s[3]]){gm[s[3]]=[];groups.push(s[3]);}gm[s[3]].push(s);});
  var h=vh('التصدير إلى Excel','بيانات نطاقك فقط: '+expScopeLabel())+
    '<div class="card"><div class="filters"><label>من <input type="date" '+bindAttr('expFrom')+' value="'+esc(rg.from)+'" max="'+esc(today())+'"></label>'+
    '<label>إلى <input type="date" '+bindAttr('expTo')+' value="'+esc(rg.to)+'" max="'+esc(today())+'"></label>'+
    '<button type="button" class="btn" data-act="expPreset" data-n="7">آخر 7 أيام</button><button type="button" class="btn" data-act="expPreset" data-n="30">آخر 30 يوماً</button>'+
    '<button type="button" class="btn" data-act="expPreset" data-n="90">آخر 90 يوماً</button><button type="button" class="btn" data-act="expPreset" data-n="365">سنة</button></div>'+
    '<p class="note">الفترة تسري على الأقسام المؤرَّخة (الحصص، الحضور، الزيارات...). أما «البيانات الأساسية» فتُصدَّر كاملة. الحد '+EXP_MAX_ROWS+' صف للورقة. كل تصدير يُسجَّل في سجل التدقيق.</p></div>';
  groups.forEach(function(g){
    h+='<div class="card"><h3>'+esc(g)+'</h3>'+gm[g].filter(function(s){return (s[4]||0)<=myLevel();}).map(function(s){
      return '<div class="lv-dec"><label class="chk"><input type="checkbox" data-expsel="'+s[0]+'"'+(sel[s[0]]?' checked':'')+'> <b>'+esc(s[1])+'</b></label> '+
        '<button type="button" class="btn" data-act="expOne" data-k="'+s[0]+'">'+ico('dl')+'تحميل</button></div>';
    }).join('')+'</div>';
  });
  h+='<div class="card"><div class="btns"><button type="button" class="btn pri" data-act="expSelected">'+ico('dl')+'تحميل المحدد في ملف واحد</button>'+
    '<button type="button" class="btn" data-act="expAll">'+ico('dl')+'تحميل كل شيء في ملف واحد</button></div></div>';
  return h;
};
document.addEventListener('change',function(ev){
  var t=ev.target,k=t&&t.getAttribute&&t.getAttribute('data-expsel'); if(!k)return;
  S.ui.expSel=S.ui.expSel||{}; S.ui.expSel[k]=!!t.checked;
});
ACT.expOne=function(d){var s=EXP_SETS.filter(function(x){return x[0]===d.k;})[0]; if(s)expRun([d.k],s[1]);};
ACT.expSelected=function(){
  var keys=EXP_SETS.map(function(s){return s[0];}).filter(function(k){return (S.ui.expSel||{})[k];});
  if(!keys.length){toast('حدّد قسماً واحداً على الأقل.');return;}
  expRun(keys,'تصدير');
};
ACT.expAll=function(){expRun(EXP_SETS.map(function(s){return s[0];}),'كل-البيانات');};
ACT.expPreset=function(d){
  var n=+d.n||30,x=new Date(); x.setDate(x.getDate()-(n-1));
  S.ui.expTo=today(); S.ui.expFrom=x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2); render();
};
(function(){
  var i=NAV.map(function(n){return n[0];}).indexOf('gov');
  NAV.splice(i>=0?i+1:NAV.length,0,['export','التصدير إلى Excel','التصدير','rep','التقارير']);
})();
/* ============================================================
   XW — كاتب XLSX خفيف بلا مكتبات خارجية (يعمل دون اتصال)
   يدعم: أنماط (خط/تعبئة/حدود/تنسيق أرقام)، RTL، تجميد الصفوف، فلتر تلقائي،
   دمج خلايا، أشرطة بيانات (dataBar)، صيغ بقيمة مخزّنة، إعداد الطباعة.
   لا يعتمد على أي دالة في التطبيق (دوال نقية).
   ============================================================ */
var XW_LOGOS={list:[],wm:null};  /* wm: {u8,w,h} علامة مائية تُطبع في منتصف كل صفحة */
  /* [{u8:Uint8Array(PNG), w, h}] تُضبط قبل إنشاء المصنَّف فيظهر الشعاران في كل ورقة */
var XW=(function(){
  var enc=new TextEncoder();
  function xe(s){
    return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g,'')
      .replace(/[&<>"]/g,function(c){return c==='&'?'&amp;':c==='<'?'&lt;':c==='>'?'&gt;':'&quot;';});
  }
  function colL(n){var s='';n++;while(n>0){var m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;}
  function ref(r,c){return colL(c)+(r+1);}
  function qn(name){return "'"+String(name).replace(/'/g,"''")+"'";}

  /* ---------- ZIP (deflate إن توفّر CompressionStream وإلا تخزين) ---------- */
  var CRC=(function(){var t=new Uint32Array(256);for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?(0xEDB88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return t;})();
  function crc32(u8){var c=0xFFFFFFFF;for(var i=0;i<u8.length;i++)c=CRC[(c^u8[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
  function deflateRaw(u8){
    if(typeof CompressionStream==='undefined'||typeof Response==='undefined')return Promise.resolve(null);
    try{
      var cs=new CompressionStream('deflate-raw'),w=cs.writable.getWriter();
      w.write(u8);w.close();
      return new Response(cs.readable).arrayBuffer().then(function(b){return new Uint8Array(b);},function(){return null;});
    }catch(e){return Promise.resolve(null);}
  }
  function zip(files){
    var now=new Date(),dt=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))&0xFFFF,
        dd=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xFFFF;
    return Promise.all(files.map(function(f){
      var raw=f.data,crc=crc32(raw);
      return deflateRaw(raw).then(function(d){
        var useD=d&&d.length<raw.length;
        return {name:enc.encode(f.name),crc:crc,usize:raw.length,data:useD?d:raw,csize:useD?d.length:raw.length,method:useD?8:0};
      });
    })).then(function(ents){
      var size=22,i;
      ents.forEach(function(e){size+=30+e.name.length+e.csize+46+e.name.length;});
      var out=new Uint8Array(size),dv=new DataView(out.buffer),p=0,cd=[];
      ents.forEach(function(e){
        e.off=p;
        dv.setUint32(p,0x04034b50,true);dv.setUint16(p+4,20,true);dv.setUint16(p+6,0x0800,true);dv.setUint16(p+8,e.method,true);
        dv.setUint16(p+10,dt,true);dv.setUint16(p+12,dd,true);dv.setUint32(p+14,e.crc,true);dv.setUint32(p+18,e.csize,true);
        dv.setUint32(p+22,e.usize,true);dv.setUint16(p+26,e.name.length,true);dv.setUint16(p+28,0,true);
        out.set(e.name,p+30);out.set(e.data,p+30+e.name.length);p+=30+e.name.length+e.csize;
      });
      var cds=p;
      ents.forEach(function(e){
        dv.setUint32(p,0x02014b50,true);dv.setUint16(p+4,20,true);dv.setUint16(p+6,20,true);dv.setUint16(p+8,0x0800,true);
        dv.setUint16(p+10,e.method,true);dv.setUint16(p+12,dt,true);dv.setUint16(p+14,dd,true);dv.setUint32(p+16,e.crc,true);
        dv.setUint32(p+20,e.csize,true);dv.setUint32(p+24,e.usize,true);dv.setUint16(p+28,e.name.length,true);
        dv.setUint16(p+30,0,true);dv.setUint16(p+32,0,true);dv.setUint16(p+34,0,true);dv.setUint16(p+36,0,true);
        dv.setUint32(p+38,0,true);dv.setUint32(p+42,e.off,true);out.set(e.name,p+46);p+=46+e.name.length;
      });
      dv.setUint32(p,0x06054b50,true);dv.setUint16(p+4,0,true);dv.setUint16(p+6,0,true);
      dv.setUint16(p+8,ents.length,true);dv.setUint16(p+10,ents.length,true);dv.setUint32(p+12,p-cds,true);dv.setUint32(p+16,cds,true);dv.setUint16(p+20,0,true);
      return out;
    });
  }

  /* ---------- الأنماط ---------- */
  function argb(c){c=String(c||'000000').replace('#','');return 'FF'+c.toUpperCase();}
  function StyleBook(){
    this.fonts=['<font><sz val="11"/><color rgb="FF27403F"/><name val="Calibri"/><family val="2"/></font>'];
    this.fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'];
    this.borders=['<border><left/><right/><top/><bottom/><diagonal/></border>'];
    this.fmts=[];this.xfs=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];this.cache={};this.idx={};
  }
  StyleBook.prototype._u=function(list,xml){var i=list.indexOf(xml);if(i<0){list.push(xml);i=list.length-1;}return i;};
  StyleBook.prototype.get=function(o){
    if(!o)return 0;
    var key=JSON.stringify(o);if(this.cache[key]!==undefined)return this.cache[key];
    var f=o.f||{},fid=0,fl=0,bd=0,nf=0;
    if(o.f){
      fid=this._u(this.fonts,'<font>'+(f.b?'<b/>':'')+(f.i?'<i/>':'')+'<sz val="'+(f.sz||11)+'"/><color rgb="'+argb(f.c||'27403F')+'"/><name val="'+xe(f.n||'Calibri')+'"/><family val="2"/></font>');
    }
    if(o.fill)fl=this._u(this.fills,'<fill><patternFill patternType="solid"><fgColor rgb="'+argb(o.fill)+'"/><bgColor indexed="64"/></patternFill></fill>');
    if(o.bd||o.bb||o.bt){
      var s=function(side,col,style){return col?'<'+side+' style="'+(style||'thin')+'"><color rgb="'+argb(col)+'"/></'+side+'>':'<'+side+'/>';};
      bd=this._u(this.borders,'<border>'+s('left',o.bd)+s('right',o.bd)+s('top',o.bt||o.bd,o.bt?'medium':'thin')+s('bottom',o.bb||o.bd,o.bb?'medium':'thin')+'<diagonal/></border>');
    }
    if(o.fmt){
      if(this.idx[o.fmt]===undefined){this.fmts.push(o.fmt);this.idx[o.fmt]=164+this.fmts.length-1;}
      nf=this.idx[o.fmt];
    }
    var al='';
    if(o.h||o.v||o.wrap||o.ind||o.rtl!==0){
      al='<alignment'+(o.h?' horizontal="'+o.h+'"':'')+' vertical="'+(o.v||'center')+'"'+(o.wrap?' wrapText="1"':'')+(o.ind?' indent="'+o.ind+'"':'')+(o.rtl===0?'':' readingOrder="2"')+'/>';
    }
    var xf='<xf numFmtId="'+nf+'" fontId="'+fid+'" fillId="'+fl+'" borderId="'+bd+'" xfId="0"'+(nf?' applyNumberFormat="1"':'')+(fid?' applyFont="1"':'')+(fl?' applyFill="1"':'')+(bd?' applyBorder="1"':'')+(al?' applyAlignment="1">'+al+'</xf>':'/>');
    this.xfs.push(xf);var id=this.xfs.length-1;this.cache[key]=id;return id;
  };
  StyleBook.prototype.xml=function(){
    var nf=this.fmts.length?'<numFmts count="'+this.fmts.length+'">'+this.fmts.map(function(c,i){return '<numFmt numFmtId="'+(164+i)+'" formatCode="'+xe(c)+'"/>';}).join('')+'</numFmts>':'';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+nf+
      '<fonts count="'+this.fonts.length+'">'+this.fonts.join('')+'</fonts><fills count="'+this.fills.length+'">'+this.fills.join('')+'</fills>'+
      '<borders count="'+this.borders.length+'">'+this.borders.join('')+'</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
      '<cellXfs count="'+this.xfs.length+'">'+this.xfs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  };

  /* ---------- الورقة ---------- */
  function Sheet(wb,name,opts){
    this.wb=wb;this.name=name;this.o=opts||{};this.rows=[];this.rh={};this.cols=[];this.merges=[];this.cf=[];
    this.freeze=null;this.filter=null;this.printRow=null;
  }
  Sheet.prototype.set=function(r,c,v,s){(this.rows[r]=this.rows[r]||[])[c]=[v,this.wb.st.get(s)];return this;};
  Sheet.prototype.style=function(r,c,s){return this.set(r,c,null,s);};
  Sheet.prototype.merge=function(r1,c1,r2,c2,v,s){
    for(var r=r1;r<=r2;r++)for(var c=c1;c<=c2;c++)this.set(r,c,(r===r1&&c===c1)?v:null,s);
    if(r2>r1||c2>c1)this.merges.push(ref(r1,c1)+':'+ref(r2,c2));
    return this;
  };
  Sheet.prototype.rowH=function(r,h){this.rh[r]=h;return this;};
  Sheet.prototype.colW=function(c,w){this.cols[c]=w;return this;};
  Sheet.prototype.bar=function(r1,c,r2,color,max){this.cf.push({sq:ref(r1,c)+':'+ref(r2,c),color:color||'8FD3CE',max:max==null?100:max});return this;};
  Sheet.prototype.hasHF=function(){return !this.o.noLogo&&((this.wb.logos&&this.wb.logos.length>0)||!!this.wb.wm);};
  /* على الشاشة: شعاران في الزاوية + علامة مائية (لا تُطبع: fPrintsWithSheet=0)، وللطباعة: نفس الصور في ترويسة كل صفحة */
  Sheet.prototype.hasLogos=function(){return this.hasHF();};
  /* ترويسة الطباعة: شعار يمين/يسار + علامة مائية في الوسط — VML قديم تقرؤه Excel وLibreOffice */
  Sheet.prototype.hfParts=function(){
    var L=this.wb.logos||[],parts=[],hp=38,port=!!this.o.portrait,pageH=port?842:595,i;
    function sz(g,h){return {w:Math.max(8,Math.round(h*g.w/g.h)),h:h};}
    if(L[0]){var a=sz(L[0],hp);parts.push({id:'RH',sec:'R',img:'logo1.png',w:a.w,h:a.h,top:0,left:0});}
    if(this.wb.wm){var g=this.wb.wm,wh=Math.round(Math.min(340,(port?420:300))),b=sz(g,wh);
      if(b.w>(port?420:520)){b.w=port?420:520;b.h=Math.round(b.w*g.h/g.w);}
      parts.push({id:'CH',sec:'C',img:'wm1.png',w:b.w,h:b.h,top:Math.max(0,Math.round(pageH/2-b.h/2-30)),left:0});}
    if(L[1]){var c=sz(L[1],hp);parts.push({id:'LH',sec:'L',img:'logo2.png',w:c.w,h:c.h,top:0,left:0});}
    return parts;
  };
  Sheet.prototype.hfText=function(){
    var m={};this.hfParts().forEach(function(p){m[p.sec]=1;});
    return (m.L?'&amp;L&amp;G':'')+(m.C?'&amp;C&amp;G':'')+(m.R?'&amp;R&amp;G':'');
  };
  Sheet.prototype.vmlXml=function(){
    var parts=this.hfParts(),n=1024;
    var sh=parts.map(function(p,k){
      return '<v:shape id="'+p.id+'" o:spid="_x0000_s'+(++n)+'" type="#_x0000_t75" style="position:absolute;margin-left:'+p.left+'pt;margin-top:'+p.top+'pt;width:'+p.w+'pt;height:'+p.h+'pt;z-index:'+(p.id==='CH'?-1:1)+'"><v:imagedata o:relid="rId'+(k+1)+'" o:title="'+p.img+'"/><o:lock v:ext="edit" rotation="t"/></v:shape>';
    }).join('');
    return '<xml xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><o:shapelayout v:ext="edit"><o:idmap v:ext="edit" data="1"/></o:shapelayout>'+
      '<v:shapetype id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m@4@5l@4@11@9@11@9@5xe" filled="f" stroked="f"><v:stroke joinstyle="miter"/><v:formulas><v:f eqn="if lineDrawn pixelLineWidth 0"/><v:f eqn="sum @0 1 0"/><v:f eqn="sum 0 0 @1"/><v:f eqn="prod @2 1 2"/><v:f eqn="prod @3 21600 pixelWidth"/><v:f eqn="prod @3 21600 pixelHeight"/><v:f eqn="sum @0 0 1"/><v:f eqn="prod @6 1 2"/><v:f eqn="prod @7 21600 pixelWidth"/><v:f eqn="sum @8 21600 0"/><v:f eqn="prod @7 21600 pixelHeight"/><v:f eqn="sum @10 21600 0"/></v:formulas><v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/><o:lock v:ext="edit" aspectratio="t"/></v:shapetype>'+sh+'</xml>';
  };
  /* الشعاران في أعلى الورقة: الأول عند أول عمود والثاني عند آخر عمود، بارتفاع صف العنوان */
  Sheet.prototype.drawingXml=function(){
    var L=this.wb.logos,maxC=0,i;for(i=0;i<this.rows.length;i++){var rw=this.rows[i];if(rw&&rw.length>maxC)maxC=rw.length;}
    var hpt=this.rh[0]||24,hpx=Math.max(22,Math.min(64,Math.round(hpt*4/3)-6)),p=[];
    L.slice(0,2).forEach(function(g,k){
      var w=Math.round(hpx*(g.w/g.h)),cx=w*9525,cy=hpx*9525,col=k===0?0:Math.max(maxC-1,0);
      var cw=(this.cols[col]||13)*7+5,off=Math.round(Math.max(0,(k===0?4:cw-w-4))*9525);
      p.push('<xdr:oneCellAnchor><xdr:from><xdr:col>'+col+'</xdr:col><xdr:colOff>'+off+'</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>'+3*9525+'</xdr:rowOff></xdr:from><xdr:ext cx="'+cx+'" cy="'+cy+'"/>'+
        '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+(k+2)+'" name="Logo '+(k+1)+'" descr="شعار"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>'+
        '<xdr:blipFill><a:blip r:embed="rId'+(k+1)+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'+
        '<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData fPrintsWithSheet="0"/></xdr:oneCellAnchor>');
    },this);
    if(this.wb.wm){
      var wg=this.wb.wm,wp=Math.round(Math.min(300,Math.max(160,(maxC||4)*60))),wq=Math.round(wp*wg.h/wg.w),c0=Math.max(0,Math.floor((maxC||4)/2)-1),ex=wp*9525,ey=wq*9525,rid=L.slice(0,2).length+1;
      p.push('<xdr:oneCellAnchor><xdr:from><xdr:col>'+c0+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>5</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="'+ex+'" cy="'+ey+'"/>'+
        '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="9" name="Watermark" descr="علامة مائية"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1" noSelect="1"/></xdr:cNvPicPr></xdr:nvPicPr>'+
        '<xdr:blipFill><a:blip r:embed="rId'+rid+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'+
        '<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+ex+'" cy="'+ey+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData fPrintsWithSheet="0"/></xdr:oneCellAnchor>');
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+p.join('')+'</xdr:wsDr>';
  };
  function serial(d){return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5+25569;}
  Sheet.prototype.xml=function(sst,first){
    var maxR=this.rows.length,maxC=0,i,j;
    for(i=0;i<maxR;i++){var rw=this.rows[i];if(rw&&rw.length>maxC)maxC=rw.length;}
    var p=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'];
    p.push('<sheetPr>'+(this.o.tab?'<tabColor rgb="'+argb(this.o.tab)+'"/>':'')+'<pageSetUpPr fitToPage="1"/></sheetPr>');
    p.push('<dimension ref="A1:'+ref(Math.max(maxR-1,0),Math.max(maxC-1,0))+'"/>');
    var pane='';
    if(this.freeze){var fr=this.freeze;pane='<pane'+(fr.c?' xSplit="'+fr.c+'"':'')+(fr.r?' ySplit="'+fr.r+'"':'')+' topLeftCell="'+ref(fr.r,fr.c)+'" activePane="'+(fr.r&&fr.c?'bottomRight':fr.r?'bottomLeft':'topRight')+'" state="frozen"/>'+
      '<selection pane="'+(fr.r&&fr.c?'bottomRight':fr.r?'bottomLeft':'topRight')+'" activeCell="'+ref(fr.r,fr.c)+'" sqref="'+ref(fr.r,fr.c)+'"/>';}
    p.push('<sheetViews><sheetView'+(this.o.ltr?'':' rightToLeft="1"')+' showGridLines="0"'+(first?' tabSelected="1"':'')+' workbookViewId="0">'+pane+'</sheetView></sheetViews>');
    p.push('<sheetFormatPr defaultRowHeight="18" customHeight="1"/>');
    if(this.cols.length){
      p.push('<cols>');
      for(i=0;i<this.cols.length;i++)if(this.cols[i])p.push('<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+this.cols[i]+'" customWidth="1"/>');
      p.push('</cols>');
    }
    p.push('<sheetData>');
    for(i=0;i<maxR;i++){
      var row=this.rows[i];if(!row&&this.rh[i]===undefined)continue;
      p.push('<row r="'+(i+1)+'"'+(this.rh[i]!==undefined?' ht="'+this.rh[i]+'" customHeight="1"':'')+'>');
      if(row)for(j=0;j<row.length;j++){
        var cell=row[j];if(!cell)continue;
        var v=cell[0],s=cell[1],r=ref(i,j),sa=s?' s="'+s+'"':'';
        if(v===null||v===undefined||v===''){p.push('<c r="'+r+'"'+sa+'/>');}
        else if(typeof v==='number'){p.push(isFinite(v)?'<c r="'+r+'"'+sa+'><v>'+v+'</v></c>':'<c r="'+r+'"'+sa+'/>');}
        else if(Object.prototype.toString.call(v)==='[object Date]'){p.push('<c r="'+r+'"'+sa+'><v>'+serial(v)+'</v></c>');}
        else if(typeof v==='object'&&v.f){
          var cv=v.v;
          p.push('<c r="'+r+'"'+sa+(typeof cv==='string'?' t="str"':'')+'><f>'+xe(v.f)+'</f>'+(cv!==undefined&&cv!==null?'<v>'+(typeof cv==='string'?xe(cv):cv)+'</v>':'')+'</c>');
        }
        else{p.push('<c r="'+r+'"'+sa+' t="s"><v>'+sst.idx(String(v).slice(0,32000))+'</v></c>');}
      }
      p.push('</row>');
    }
    p.push('</sheetData>');
    if(this.filter)p.push('<autoFilter ref="'+this.filter+'"/>');
    if(this.merges.length)p.push('<mergeCells count="'+this.merges.length+'">'+this.merges.map(function(m){return '<mergeCell ref="'+m+'"/>';}).join('')+'</mergeCells>');
    this.cf.forEach(function(c,k){
      p.push('<conditionalFormatting sqref="'+c.sq+'"><cfRule type="dataBar" priority="'+(k+1)+'"><dataBar><cfvo type="num" val="0"/><cfvo type="num" val="'+c.max+'"/><color rgb="'+argb(c.color)+'"/></dataBar></cfRule></conditionalFormatting>');
    });
    p.push('<pageMargins left="0.4" right="0.4" top="'+(this.hasHF()?'1.05':'0.5')+'" bottom="0.6" header="'+(this.hasHF()?'0.25':'0.3')+'" footer="0.3"/><pageSetup paperSize="9" orientation="'+(this.o.portrait?'portrait':'landscape')+'" fitToWidth="1" fitToHeight="0"/>');
    p.push('<headerFooter>'+(this.hasHF()?'<oddHeader>'+this.hfText()+'</oddHeader>':'')+'<oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter>'+(this.hasHF()?'<drawing r:id="rId1"/><legacyDrawingHF r:id="rId2"/>':'')+'</worksheet>');
    return p.join('');
  };

  /* ---------- المصنَّف ---------- */
  function Workbook(props){this.st=new StyleBook();this.sheets=[];this.props=props||{};this.names={};this.logos=(XW_LOGOS.list||[]).slice(0,2);this.wm=XW_LOGOS.wm||null;}
  Workbook.prototype.addSheet=function(name,opts){
    var n=String(name).replace(/[\[\]:*?\/\\]/g,'').slice(0,31)||'ورقة',base=n,k=2;
    while(this.names[n.toLowerCase()]){n=base.slice(0,28)+'_'+(k++);}
    this.names[n.toLowerCase()]=1;
    var s=new Sheet(this,n,opts);this.sheets.push(s);return s;
  };
  Workbook.prototype.toBytes=function(){
    var sst={list:[],map:{},idx:function(s){var i=this.map[s];if(i===undefined){i=this.list.length;this.list.push(s);this.map[s]=i;}return i;}};
    var self=this,files=[],NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var sheetXml=this.sheets.map(function(s,i){return s.xml(sst,i===0);});
    var n=this.sheets.length,dn=[];
    this.sheets.forEach(function(s,i){
      if(s.printRow!==null&&s.printRow!==undefined)dn.push('<definedName name="_xlnm.Print_Titles" localSheetId="'+i+'">'+xe(qn(s.name))+'!$'+(s.printRow+1)+':$'+(s.printRow+1)+'</definedName>');
      if(s.filter){var m=/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(s.filter);if(m)dn.push('<definedName name="_xlnm._FilterDatabase" localSheetId="'+i+'" hidden="1">'+xe(qn(s.name))+'!$'+m[1]+'$'+m[2]+':$'+m[3]+'$'+m[4]+'</definedName>');}
    });
    files.push({name:'[Content_Types].xml',data:enc.encode(H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+((this.logos&&this.logos.length)||this.wm?'<Default Extension="png" ContentType="image/png"/><Default Extension="vml" ContentType="application/vnd.openxmlformats-officedocument.vmlDrawing"/>':'')+'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
      this.sheets.map(function(s,i){return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';}).join('')+
      ((this.logos&&this.logos.length)||this.wm?this.sheets.map(function(s,i){return s.hasLogos()?'<Override PartName="/xl/drawings/drawing'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>':'';}).join(''):'')+
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>')});
    files.push({name:'_rels/.rels',data:enc.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')});
    files.push({name:'docProps/core.xml',data:enc.encode(H+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+xe(this.props.title||'')+'</dc:title><dc:creator>'+xe(this.props.creator||'')+'</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+new Date().toISOString().replace(/\.\d+Z$/,'Z')+'</dcterms:created></cp:coreProperties>')});
    files.push({name:'xl/workbook.xml',data:enc.encode(H+'<workbook '+NS+' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><workbookPr/><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+
      this.sheets.map(function(s,i){return '<sheet name="'+xe(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';}).join('')+'</sheets>'+(dn.length?'<definedNames>'+dn.join('')+'</definedNames>':'')+'<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>')});
    files.push({name:'xl/_rels/workbook.xml.rels',data:enc.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
      this.sheets.map(function(s,i){return '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>';}).join('')+
      '<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId'+(n+2)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>')});
    sheetXml.forEach(function(x,i){files.push({name:'xl/worksheets/sheet'+(i+1)+'.xml',data:enc.encode(x)});});
    var LG=this.logos||[],RT='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    if(LG.length||this.wm){
      this.sheets.forEach(function(s,i){
        if(!s.hasLogos())return;
        files.push({name:'xl/drawings/drawing'+(i+1)+'.xml',data:enc.encode(s.drawingXml())});
        files.push({name:'xl/drawings/_rels/drawing'+(i+1)+'.xml.rels',data:enc.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+LG.slice(0,2).map(function(g,k){return '<Relationship Id="rId'+(k+1)+'" Type="'+RT+'/image" Target="../media/logo'+(k+1)+'.png"/>';}).join('')+(self.wm?'<Relationship Id="rId'+(LG.slice(0,2).length+1)+'" Type="'+RT+'/image" Target="../media/wm1.png"/>':'')+'</Relationships>')});
        files.push({name:'xl/worksheets/_rels/sheet'+(i+1)+'.xml.rels',data:enc.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+RT+'/drawing" Target="../drawings/drawing'+(i+1)+'.xml"/><Relationship Id="rId2" Type="'+RT+'/vmlDrawing" Target="../drawings/vmlDrawing'+(i+1)+'.vml"/></Relationships>')});
      });
    }
    if((LG.length||this.wm)&&this.sheets.some(function(s){return s.hasHF();})){
      LG.slice(0,2).forEach(function(g,k){files.push({name:'xl/media/logo'+(k+1)+'.png',data:g.u8});});
      if(this.wm)files.push({name:'xl/media/wm1.png',data:this.wm.u8});
      this.sheets.forEach(function(s,i){
        if(!s.hasHF())return;
        var ps=s.hfParts();
        files.push({name:'xl/drawings/vmlDrawing'+(i+1)+'.vml',data:enc.encode(s.vmlXml())});
        files.push({name:'xl/drawings/_rels/vmlDrawing'+(i+1)+'.vml.rels',data:enc.encode(H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+ps.map(function(p,k){return '<Relationship Id="rId'+(k+1)+'" Type="'+RT+'/image" Target="../media/'+p.img+'"/>';}).join('')+'</Relationships>')});
      });
    }
    files.push({name:'xl/styles.xml',data:enc.encode(this.st.xml())});
    files.push({name:'xl/sharedStrings.xml',data:enc.encode(H+'<sst '+NS+' count="'+sst.list.length+'" uniqueCount="'+sst.list.length+'">'+sst.list.map(function(s){return '<si><t xml:space="preserve">'+xe(s)+'</t></si>';}).join('')+'</sst>')});
    return zip(files);
  };
  Workbook.prototype.toBlob=function(){
    return this.toBytes().then(function(u8){return new Blob([u8],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});});
  };
  return {Workbook:Workbook,colL:colL,ref:ref,serial:serial,LOGOS:XW_LOGOS,zip:zip};
})();
/* ============================================================
   تصدير Excel احترافي — يعتمد XW (22c2)
   • ورقة «الملخص»: مؤشرات + جداول إحصائية + مقارنة الأسبوع الحالي/السابق والشهر الحالي/السابق (عامّة ولكل مركز)
   • أوراق البيانات: كل البيانات بتنسيق موحّد، رأس مجمّد، فلتر تلقائي، عدّاد سجلات يتبع الفلتر، اتجاه RTL
   دوال التجميع والمقارنة نقية (تستقبل X) فيسهل اختبارها.
   الأسبوع: من السبت إلى الجمعة (XP_WEEK_START). الحالي «حتى اليوم»، ويُقارن بالسابق لنفس عدد الأيام (وتُعرض قيمة السابق الكامل أيضاً).
   ============================================================ */
var XP={ACC:'12958F',SOFT:'E1F5F3',INK:'27403F',INK2:'5C7977',LINE:'D5E3E1',ZEBRA:'F5FAF9',
  GOOD:'2E9460',GOODS:'E2F4EA',BAD:'C9473E',BADS:'FCE8E5',GOLD:'B8892B',GOLDS:'FBF3DF',WHITE:'FFFFFF'};
var XP_WEEK_START=6;              /* 6 = السبت */
var XP_STYLE_ROWS_MAX=250000;
function xpIso(ms){return new Date(ms).toISOString().slice(0,10);}
function xpShift(iso,n){return xpIso(Date.parse(iso+'T00:00:00Z')+n*864e5);}
function xpDow(iso){return new Date(iso+'T00:00:00Z').getUTCDay();}
function xpR1(v){return Math.round(v*10)/10;}
function xpMin(a,b){return a<b?a:b;}
function xpMax(a,b){return a>b?a:b;}
function xpPeriods(today){
  var el=(xpDow(today)-XP_WEEK_START+7)%7, ws=xpShift(today,-el), wp=xpShift(ws,-7);
  var ms=today.slice(0,8)+'01', pme=xpShift(ms,-1), pms=pme.slice(0,8)+'01', dn=+today.slice(8,10);
  return {
    week:{cur:[ws,today],prev:[wp,xpShift(ws,-1)],prevSame:[wp,xpShift(wp,el)],name:'الأسبوع'},
    month:{cur:[ms,today],prev:[pms,pme],prevSame:[pms,xpMin(xpShift(pms,dn-1),pme)],name:'الشهر'}
  };
}
/* ---- تجميع يومي حسب المركز: A[cid][date] = {sd,p,l,a,e,rec,adds,ex,exs,tp,tl,ta,te} ---- */
function xpAgg(X,minD,maxD){
  var M=expMaps(X),A={'*':{}};
  function add(cid,d,k,v){
    var ks=[cid||'',"*"];
    for(var i=0;i<2;i++){
      var b=A[ks[i]]||(A[ks[i]]={}),m=b[d]||(b[d]={sd:0,p:0,l:0,a:0,e:0,rec:0,adds:0,ex:0,exs:0,tp:0,tl:0,ta:0,te:0});
      m[k]+=v;
    }
  }
  function inR(d){return !!d&&d>=minD&&d<=maxD;}
  (X.sessions||[]).forEach(function(x){
    if(!inR(x.date)||(x.status!=='تمت'&&x.status!=='مغلقة'))return;
    var h=X.hMap&&X.hMap[x.halaqaId];
    add(h?h.centerId:((X.tMap[x.teacherId]||{}).centerId||''),x.date,'sd',1);
  });
  Object.keys(X.att||{}).forEach(function(d){
    if(!inR(d))return;
    var m=X.att[d];
    Object.keys(m).forEach(function(sid){
      var k=m[sid]; if(k!=='p'&&k!=='l'&&k!=='a'&&k!=='e')return;
      add((M.enr[sid]||{}).centerId,d,k,1);
    });
  });
  Object.keys(X.tatt||{}).forEach(function(d){
    if(!inR(d))return;
    var m=X.tatt[d];
    Object.keys(m).forEach(function(tid){
      var k=m[tid]; if(k!=='p'&&k!=='l'&&k!=='a'&&k!=='e')return;
      add((X.tMap[tid]||{}).centerId,d,'t'+k,1);
    });
  });
  Object.keys(X.pg||{}).forEach(function(sid){
    var p=X.pg[sid]||{},cid=(M.enr[sid]||{}).centerId;
    (p.rec||[]).forEach(function(r){if(inR(r.d))add(cid,r.d,'rec',1);});
    (p.adds||[]).forEach(function(a){if(inR(a.d))add(cid,a.d,'adds',+a.points||0);});
  });
  function exam(x){
    if(!inR(x.date))return;
    var mx=+x.max||0,sc=+x.score; if(!(mx>0)||!isFinite(sc))return;
    var cid=(M.enr[x.studentId]||{}).centerId;
    add(cid,x.date,'ex',1); add(cid,x.date,'exs',sc/mx*100);
  }
  (X.exams||[]).forEach(exam); (X.rashidiExams||[]).forEach(exam);
  return A;
}
function xpSum(A,cid,from,to){
  var o={sd:0,p:0,l:0,a:0,e:0,rec:0,adds:0,ex:0,exs:0,tp:0,tl:0,ta:0,te:0},b=A[cid]||{},d=from,g=0,k;
  while(d<=to&&g++<800){var m=b[d]; if(m)for(k in o)o[k]+=m[k]; d=xpShift(d,1);}
  o.att=o.p+o.l+o.a+o.e;
  o.attRate=(o.p+o.l+o.a)>0?xpR1((o.p+o.l)/(o.p+o.l+o.a)*100):null;
  o.exAvg=o.ex>0?xpR1(o.exs/o.ex):null;
  o.tAttRate=(o.tp+o.tl+o.ta)>0?xpR1((o.tp+o.tl)/(o.tp+o.tl+o.ta)*100):null;
  o.rec=Math.round(o.rec); o.adds=Math.round(o.adds*10)/10;
  return o;
}
/* t: n عدد | p نسبة؛ g: 1 الأعلى أفضل، -1 الأقل أفضل، 0 محايد */
var XP_MET=[
  {k:'sd',l:'الحصص المنفذة',t:'n',g:1},
  {k:'att',l:'سجلات حضور الطلاب',t:'n',g:0},
  {k:'p',l:'حاضر',t:'n',g:1,sub:1},{k:'l',l:'متأخر',t:'n',g:-1,sub:1},{k:'a',l:'غائب',t:'n',g:-1,sub:1},{k:'e',l:'بعذر',t:'n',g:0,sub:1},
  {k:'attRate',l:'نسبة حضور الطلاب %',t:'p',g:1},
  {k:'rec',l:'إدخالات التسميع (صفحات)',t:'n',g:1},
  {k:'adds',l:'نقاط الإضافة',t:'n',g:1},
  {k:'ex',l:'الاختبارات',t:'n',g:1},
  {k:'exAvg',l:'متوسط نتيجة الاختبارات %',t:'p',g:1},
  {k:'tAttRate',l:'نسبة حضور المعلمين %',t:'p',g:1},
  {k:'tl',l:'تأخر المعلمين (مرات)',t:'n',g:-1}
];
/* تغيّر قيمة: الفرق المطلق، النسبة (للأعداد فقط)، الاتجاه (+1 تحسّن / -1 تراجع / 0) */
function xpDelta(def,cur,prev){
  if(cur==null||prev==null)return {d:null,pct:null,dir:0,sign:0};
  var d=def.t==='p'?xpR1(cur-prev):Math.round((cur-prev)*10)/10,sign=d>0?1:(d<0?-1:0);
  return {d:d,pct:(def.t==='n'&&prev>0)?(cur-prev)/prev:null,sign:sign,dir:def.g*sign};
}

/* ---- الأنماط ---- */
var XS={
  title:{f:{b:1,sz:20,c:XP.WHITE},fill:XP.ACC,h:'center'},
  meta:{f:{sz:10,c:XP.INK2},fill:XP.SOFT,h:'center',wrap:1},
  sect:{f:{b:1,sz:13,c:XP.INK},fill:XP.SOFT,h:'right',ind:1,bb:XP.ACC},
  note:{f:{i:1,sz:9,c:XP.INK2},h:'right',wrap:1,v:'top'},
  th:{f:{b:1,c:XP.WHITE},fill:XP.ACC,h:'center',wrap:1,bd:XP.WHITE},
  grp:{f:{b:1,c:XP.INK},fill:XP.GOLDS,h:'center',bd:XP.WHITE},
  tileL:{f:{sz:10,c:XP.INK2},fill:XP.SOFT,h:'center',wrap:1,bt:XP.ACC},
  tileV:{f:{b:1,sz:20,c:XP.ACC},fill:XP.SOFT,h:'center',fmt:'#,##0.##'},
  tileP:{f:{b:1,sz:20,c:XP.ACC},fill:XP.SOFT,h:'center',fmt:'0.0"%"'},
  tot:{f:{b:1},fill:XP.SOFT,bt:XP.ACC,bd:XP.LINE}
};
function xpCell(z,type,extra){
  var o={bd:XP.LINE,fill:z?XP.ZEBRA:null};
  if(type==='t'){o.h='right';}
  else if(type==='n'){o.h='center';o.fmt='#,##0';}
  else if(type==='i'){o.h='center';o.fmt='0';}
  else if(type==='d'){o.h='center';o.fmt='0.0#';}
  else if(type==='p'){o.h='center';o.fmt='0.0';}
  else if(type==='pp'){o.h='center';o.fmt='0.0"%"';}
  else if(type==='r'){o.h='center';o.fmt='0.0%';}
  else if(type==='D'){o.h='center';o.fmt='yyyy-mm-dd';}
  else{o.h='center';}
  if(extra)for(var k in extra)o[k]=extra[k];
  if(!o.fill)delete o.fill;
  return o;
}
var XP_DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
function xpTypes(head,rows){
  return head.map(function(h,c){
    var ne=0,allN=true,allD=true,allI=true;
    for(var i=0;i<rows.length;i++){
      var v=rows[i][c]; if(v===''||v==null)continue; ne++;
      if(typeof v==='number'&&isFinite(v)){allD=false;if(v%1!==0)allI=false;}
      else{allN=false;if(!(typeof v==='string'&&XP_DATE_RE.test(v)))allD=false;}
    }
    if(!ne)return 't';
    if(allD&&!allN)return 'D';
    if(allN){return (/%|نسبة/.test(h))?'p':(allI?(/^(الرقم|الرقم الذاتي|السنة|الترتيب|رقم الشهادة|من صفحة|إلى صفحة|الصفحة|الجزء)$/.test(h)?'i':'n'):'d');}
    var anyN=false;for(var j=0;j<rows.length;j++){if(typeof rows[j][c]==='number'){anyN=true;break;}}
    return anyN?'m':'t';
  });
}
function xpWidths(head,rows,types){
  return head.map(function(h,c){
    var w=String(h).length*1.25+4,n=Math.min(rows.length,400);
    for(var i=0;i<n;i++){var v=rows[i][c];if(v==null||v==='')continue;var l=(typeof v==='number')?String(v).length+2:String(v).length*1.15+2;if(l>w)w=l;}
    if(types[c]==='D')w=Math.max(w,12.5);
    return Math.max(9,Math.min(46,Math.round(w*10)/10));
  });
}
/* يكتب جدولاً (رأس + صفوف) ابتداءً من الصف r0؛ يعيد {last, ref} */
function xpWriteTable(ws,r0,head,rows,o){
  o=o||{};
  var types=o.types||xpTypes(head,rows),nc=head.length,i,c;
  for(c=0;c<nc;c++)ws.set(r0,c,head[c],XS.th);
  ws.rowH(r0,o.headH||30);
  for(i=0;i<rows.length;i++){
    var z=o.zebra!==false&&(i%2===1),row=rows[i],wrap=!!o.wrap;
    for(c=0;c<nc;c++){
      var v=row[c],t=types[c];
      if(t==='D'&&typeof v==='string'&&XP_DATE_RE.test(v))v=new Date(+v.slice(0,4),+v.slice(5,7)-1,+v.slice(8,10));
      ws.set(r0+1+i,c,(v===undefined?null:v),xpCell(z,t,(t==='t'&&wrap)?{wrap:1}:null));
    }
  }
  var last=r0+rows.length;
  return {last:last,types:types,ref:XW.ref(r0,0)+':'+XW.ref(Math.max(last,r0),nc-1)};
}
function xpIsTotal(row){for(var i=0;i<Math.min(4,row.length);i++)if(row[i]==='المجموع')return true;return false;}

/* ---- ورقة بيانات ---- */
function xpDataSheet(wb,sh,meta){
  meta=meta||{};
  var head=sh.head,rows=sh.rows.slice(),nc=head.length,tot=null;
  if(rows.length&&xpIsTotal(rows[rows.length-1]))tot=rows.pop();
  var ws=wb.addSheet(sh.name,{tab:XP.ACC});
  var title=sh.title||sh.name;
  ws.merge(0,0,0,nc-1,title+(meta.scope?'  —  '+meta.scope:''),{f:{b:1,sz:15,c:XP.WHITE},fill:XP.ACC,h:'center'}).rowH(0,32);
  var info=(meta.range?'الفترة: '+meta.range.from+' إلى '+meta.range.to+'   |   ':'')+'أُنشئ: '+(meta.today||'')+'   |   للفلترة استخدم أزرار ▼ في رأس الجدول';
  var types=xpTypes(head,rows),hr=2;
  var cntCol=-1,nonEmpty;
  for(var c=0;c<nc&&cntCol<0;c++){nonEmpty=0;for(var i=0;i<rows.length;i++){var v=rows[i][c];if(v!==''&&v!=null)nonEmpty++;}if(rows.length&&nonEmpty===rows.length)cntCol=c;}
  var cl=XW.colL(cntCol<0?0:cntCol),first=hr+2,lastData=hr+1+rows.length;
  if(nc>=4){
    ws.merge(1,0,1,nc-3,info,XS.meta);
    ws.set(1,nc-2,'عدد السجلات المعروضة',{f:{b:1,sz:10,c:XP.INK},fill:XP.SOFT,h:'center',wrap:1});
    ws.set(1,nc-1,cntCol>=0&&rows.length?{f:'SUBTOTAL(103,'+cl+first+':'+cl+lastData+')',v:rows.length}:rows.length,{f:{b:1,sz:12,c:XP.ACC},fill:XP.SOFT,h:'center',fmt:'#,##0'});
  }else{ws.merge(1,0,1,nc-1,info+'   |   السجلات: '+rows.length,XS.meta);}
  ws.rowH(1,24);
  var t=xpWriteTable(ws,hr,head,rows,{types:types,wrap:true});
  var w=xpWidths(head,rows,types);
  if(tot){
    for(var k=0;k<nc;k++){
      var tv=tot[k];ws.set(t.last+1,k,(tv===undefined?null:tv),{f:{b:1},fill:XP.SOFT,bt:XP.ACC,bd:XP.LINE,h:types[k]==='t'?'right':'center',fmt:(types[k]==='D'?undefined:(types[k]==='p'?'0.0':(types[k]==='d'?'0.0#':'#,##0')))});
    }
  }
  w.forEach(function(x,i){ws.colW(i,x);});
  ws.freeze={r:hr+1,c:0}; ws.printRow=hr;
  if(rows.length)ws.filter=t.ref;
  if(rows.length&&rows.length<=20000)types.forEach(function(ty,i){if(ty==='p'&&/%/.test(head[i]))ws.bar(hr+1,i,hr+rows.length,'9ED9D4',100);});
  return ws;
}

/* ---- ورقة الملخص ---- */
function xpSummary(wb,c){
  var X=c.X,rg=c.rg,td=X.today,per=xpPeriods(td),NC=13,r=0;
  var minD=xpMin(rg.from,xpMin(per.month.prev[0],per.week.prev[0])),maxD=xpMax(rg.to,td);
  var A=xpAgg(X,minD,maxD),ws=wb.addSheet('الملخص',{tab:XP.GOLD}),i,j;
  ws.colW(0,30);for(i=1;i<NC;i++)ws.colW(i,13.5);
  var inst=(S.settings&&S.settings.institution)||brandApp();
  ws.merge(r,0,r,NC-1,inst+' — تقرير الأداء والإحصاءات',XS.title).rowH(r,42);r++;
  ws.merge(r,0,r,NC-1,'النطاق: '+(c.scope||'—')+'     |     الفترة المختارة: '+rg.from+' إلى '+rg.to+'     |     تاريخ الإنشاء: '+td,XS.meta).rowH(r,24);r+=2;
  function sect(txt){ws.merge(r,0,r,NC-1,txt,XS.sect).rowH(r,28);r++;}
  function note(txt,h){ws.merge(r,0,r,NC-1,txt,XS.note).rowH(r,h||30);r++;}

  /* 1) مؤشرات الفترة المختارة */
  sect('ملخص الفترة المختارة');
  var S0=xpSum(A,'*',rg.from,rg.to);
  var tiles=[['الحصص المنفذة',S0.sd,0],['نسبة حضور الطلاب',S0.attRate,1],['إدخالات التسميع (صفحات)',S0.rec,0],['نقاط الإضافة',S0.adds,0],['الاختبارات',S0.ex,0],['متوسط الاختبارات',S0.exAvg,1],['حضور المعلمين',S0.tAttRate,1]];
  var spans=[[0,0],[1,2],[3,4],[5,6],[7,8],[9,10],[11,12]];
  tiles.forEach(function(t,k){
    var sp=spans[k];
    ws.merge(r,sp[0],r,sp[1],t[0],XS.tileL);
    ws.merge(r+1,sp[0],r+1,sp[1],t[1]==null?'—':t[1],t[2]?XS.tileP:XS.tileV);
  });
  ws.rowH(r,30);ws.rowH(r+1,40);r+=3;

  /* 2) مقارنة الأسبوع والشهر (إجمالي النطاق) */
  function dirCell(def,dl){
    var good=dl.dir>0,bad=dl.dir<0,col=good?XP.GOOD:(bad?XP.BAD:XP.INK2),fill=good?XP.GOODS:(bad?XP.BADS:null);
    var base=function(extra){var o={f:{b:1,c:col},bd:XP.LINE,h:'center'};if(fill)o.fill=fill;for(var k in extra)o[k]=extra[k];return o;};
    return base;
  }
  function cmpTable(pk){
    var p=per[pk],cur=xpSum(A,'*',p.cur[0],p.cur[1]),prv=xpSum(A,'*',p.prev[0],p.prev[1]),ps=xpSum(A,'*',p.prevSame[0],p.prevSame[1]);
    sect('مقارنة '+p.name+' الحالي ب'+p.name+' السابق');
    note('الحالي: '+p.cur[0]+' إلى '+p.cur[1]+'   |   السابق (كامل): '+p.prev[0]+' إلى '+p.prev[1]+'   |   السابق لنفس الأيام: '+p.prevSame[0]+' إلى '+p.prevSame[1]+'.   التغيّر محسوب مقابل «السابق لنفس الأيام» ليكون عادلاً.',32);
    var H=['المؤشر','الحالي (حتى اليوم)','السابق (كامل)','السابق (لنفس الأيام)','التغيّر','التغيّر %','الاتجاه'];
    H.forEach(function(h,k){ws.set(r,k,h,XS.th);});ws.rowH(r,32);r++;
    XP_MET.forEach(function(def,n){
      var z=n%2===1,cv=cur[def.k],pv=prv[def.k],sv=ps[def.k],dl=xpDelta(def,cv,sv),vt=def.t==='p'?'pp':'n';
      if(def.k==='adds')vt=[cv,pv,sv].every(function(v){return v==null||v%1===0;})?'n':'d';
      ws.set(r,0,def.l,xpCell(z,'t',{ind:def.sub?2:0,f:{b:def.sub?0:1,c:XP.INK}}));
      ws.set(r,1,cv==null?'—':cv,xpCell(z,vt,{f:{b:1}}));
      ws.set(r,2,pv==null?'—':pv,xpCell(z,vt));
      ws.set(r,3,sv==null?'—':sv,xpCell(z,vt));
      var mk=dirCell(def,dl);
      ws.set(r,4,dl.d==null?'—':dl.d,mk({fmt:def.t==='p'?'+0.0" نقطة";-0.0" نقطة";0.0':'+#,##0.##;-#,##0.##;0'}));
      ws.set(r,5,dl.pct==null?'—':dl.pct,mk({fmt:'+0.0%;-0.0%;0.0%'}));
      ws.set(r,6,dl.d==null?'—':(dl.sign>0?'▲ ارتفاع':(dl.sign<0?'▼ انخفاض':'■ ثابت')),mk({}));
      r++;
    });
    r++;
  }
  cmpTable('week');cmpTable('month');

  /* 3) مقارنة المراكز */
  var cents=(X.centers||[]).slice().sort(function(a,b){return String(a.name)<String(b.name)?-1:1;});
  if(cents.length){
    sect('مقارنة المراكز: الأسبوع والشهر (الحصص المنفذة ونسبة حضور الطلاب)');
    note('الحالي حتى اليوم مقابل السابق لنفس عدد الأيام. الأخضر تحسّن والأحمر تراجع.',20);
    ws.set(r,0,'',XS.grp);
    ws.merge(r,1,r,6,'الأسبوع',XS.grp);ws.merge(r,7,r,12,'الشهر',XS.grp);ws.rowH(r,24);r++;
    var sub=['المركز'];['week','month'].forEach(function(){sub.push('حصص (حالي)','حصص (سابق)','تغيّر','حضور % (حالي)','حضور % (سابق)','تغيّر (نقطة)');});
    sub.forEach(function(h,k){ws.set(r,k,h,XS.th);});ws.rowH(r,34);r++;
    var rowsC=cents.map(function(ct){return [ct.name,ct.id];}).concat([['الإجمالي','*']]);
    var cm=[XP_MET[0],XP_MET[6]];
    rowsC.forEach(function(rc,n){
      var z=n%2===1,isT=rc[1]==='*';
      ws.set(r,0,rc[0],isT?{f:{b:1},fill:XP.SOFT,bt:XP.ACC,bd:XP.LINE,h:'right',ind:1}:xpCell(z,'t',{f:{b:1,c:XP.INK}}));
      ['week','month'].forEach(function(pk,g){
        var p=per[pk],a=xpSum(A,rc[1],p.cur[0],p.cur[1]),b=xpSum(A,rc[1],p.prevSame[0],p.prevSame[1]),o=1+g*6;
        cm.forEach(function(def,q){
          var cv=a[def.k],pv=b[def.k],dl=xpDelta(def,cv,pv),vt=def.t==='p'?'pp':'n',cc=o+q*3;
          var st=function(t,ex){var s=xpCell(z,t,ex);if(isT){s.fill=XP.SOFT;s.bt=XP.ACC;s.f={b:1};}return s;};
          ws.set(r,cc,cv==null?'—':cv,st(vt,{f:{b:1}}));
          ws.set(r,cc+1,pv==null?'—':pv,st(vt));
          var good=dl.dir>0,bad=dl.dir<0;
          ws.set(r,cc+2,dl.d==null?'—':dl.d,st('n',{fmt:def.t==='p'?'+0.0;-0.0;0.0':'+#,##0;-#,##0;0',f:{b:1,c:good?XP.GOOD:(bad?XP.BAD:XP.INK2)},fill:good?XP.GOODS:(bad?XP.BADS:(isT?XP.SOFT:(z?XP.ZEBRA:undefined)))}));
        });
      });
      r++;
    });
    r++;
  }

  /* 4) جداول إحصائية للفترة المختارة */
  sect('جداول إحصائية للفترة المختارة ('+rg.from+' إلى '+rg.to+')');
  var stc={},stT=0;
  (X.sessions||[]).forEach(function(x){if(x.date&&x.date>=rg.from&&x.date<=rg.to){var k=x.status||'غير محدد';stc[k]=(stc[k]||0)+1;stT++;}});
  var stRows=Object.keys(stc).sort(function(a,b){return stc[b]-stc[a];}).map(function(k){return [k,stc[k],stT?xpR1(stc[k]/stT*100):0];});
  var atRows=[['حاضر',S0.p],['متأخر',S0.l],['غائب',S0.a],['بعذر',S0.e]].map(function(x){return [x[0],x[1],S0.att?xpR1(x[1]/S0.att*100):0];});
  var tr=r;
  ws.merge(tr,0,tr,2,'حالة الحصص',XS.grp);ws.merge(tr,4,tr,6,'توزيع حضور الطلاب',XS.grp);r++;
  ['الحالة','العدد','النسبة %'].forEach(function(h,k){ws.set(r,k,h,XS.th);ws.set(r,4+k,h,XS.th);});ws.rowH(r,24);r++;
  var nmax=Math.max(stRows.length,atRows.length,1);
  for(i=0;i<nmax;i++){
    var z2=i%2===1,a1=stRows[i],a2=atRows[i];
    [[a1,0],[a2,4]].forEach(function(pp){
      var row=pp[0],o=pp[1];
      if(row){ws.set(r+i,o,row[0],xpCell(z2,'t'));ws.set(r+i,o+1,row[1],xpCell(z2,'n'));ws.set(r+i,o+2,row[2],xpCell(z2,'pp'));}
    });
  }
  if(stRows.length)ws.bar(r,2,r+stRows.length-1,'9ED9D4',100);
  if(atRows.length)ws.bar(r,6,r+atRows.length-1,'9ED9D4',100);
  r+=nmax+1;
  try{
    var kp=EXP_B.kpis(X,rg.from,rg.to);
    if(kp.rows.length){
      ws.merge(r,0,r,kp.head.length-1,'مؤشرات المراكز للفترة المختارة',XS.grp);r++;
      var kt=xpWriteTable(ws,r,kp.head,kp.rows,{wrap:false});
      r=kt.last+2;
    }
  }catch(e){}
  note('الأسبوع من السبت إلى الجمعة. «الحصص المنفذة» = الحصص المكتملة والمغلقة. نسبة الحضور = (حاضر + متأخر) ÷ (حاضر + متأخر + غائب)، ولا يُحسب «بعذر» في المقام. أوراق البيانات التالية تحوي كل السجلات مع فلتر.',34);
  ws.printRow=null;
  return ws;
}

/* ---- التنزيل ---- */
function xpDownloadBlob(name,blob){
  var url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},60000);
}
/* sheets: [{name, head, rows, title?}] ؛ opts: {summary:{X,rg,scope}, scope, range} */
function xpExport(name,sheets,opts){
  opts=opts||{};
  var wb,td=today();
  try{
    wb=new XW.Workbook({title:name,creator:(S.settings&&S.settings.institution)||brandApp()});
    if(opts.summary)xpSummary(wb,opts.summary);
    sheets.forEach(function(sh){xpDataSheet(wb,sh,{scope:opts.scope,range:opts.range,today:td});});
  }catch(e){
    try{console.error(e);}catch(_){}
    return Promise.reject(e);
  }
  return wb.toBlob().then(function(blob){xpDownloadBlob(name+'-'+td+'.xlsx',blob);});
}
