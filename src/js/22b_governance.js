/* ============================================================
   المتابعة والحوكمة — لوحة «لم يُنجز»، المؤشرات، مراجعة البيانات، تقرير الأسبوع،
   الاعتماد والقفل، الصلاحيات وسجل التدقيق.
   المنطق في دوال نقية (govFollowUp / govKpis / govAnomalies / govQuality / govWeekText) تستقبل X
   (يبنيه govBuildX من بيانات التطبيق) ليسهل اختباره.
   ============================================================ */
var GOV_PASS_PCT=0.6;                         /* نجاح الاختبار تقريبياً: ≥ 60% من الدرجة (إن لم يحمل السجل passed) */
function govAr(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.charAt(+d);});}
function govPct(a,b){return b>0?Math.round(a/b*1000)/10:null;}
function govFmtPct(v){return v==null?'—':v+'%';}
function govDates(X,from,to){var o=[],d=from,g=0;while(d<=to&&g++<400){o.push(d);d=X.shift(d,1);}return o;}
function govActiveEnrolls(X){
  return (X.enrollments||[]).filter(function(e){return (!X.year||e.year===X.year)&&e.status==='نشط';});
}
function govExamPassed(x){
  if(typeof x.passed==='boolean')return x.passed;
  if(x.status==='passed'||x.status==='ناجح')return true;
  var m=+x.max||0,s=+x.score;
  return m>0&&isFinite(s)&&s/m>=GOV_PASS_PCT;
}
function govBuildX(){
  var n=new Date();
  return {today:today(),nowMin:n.getHours()*60+n.getMinutes(),year:curYear(),
    halaqat:S.halaqat||[],teachers:S.teachers||[],enrollments:S.enrollments||[],sessions:S.sessions||[],tlate:S.tlate||[],
    tatt:D.tatt||{},att:D.att||{},classDates:D.classDates||[],centers:S.centers||[],regions:S.regions||[],exams:S.exams||[],
    editRequests:S.editRequests||[],leaveReqs:S.leaveReqs||[],sMap:D.sMap||{},tMap:D.tMap||{},cMap:D.cMap||{},
    pnSched:pnSched,pnMin:pnMin,dow:pnDow,shift:lvShift,excused:lvTeaExcused,
    tName:tName,sName:function(id){var s=(D.sMap||{})[id];return s?s.name:'—';},hName:hName};
}

/* ---------- 1) لم يُنجز ---------- */
function govFollowUp(X){
  var td=X.today,wd=X.dow(td),R={noSession:[],noCheck:[],streaks:[],lateRepeat:[],earlyRepeat:[],oldEdit:[],oldLeave:[]};
  var tm=X.tatt[td]||{};
  /* حلقات مجدولة اليوم ولم تُفتح بعد انقضاء مهلة البداية */
  X.halaqat.forEach(function(h){
    var s=X.pnSched(h); if(!s||s.days.indexOf(wd)<0)return;
    var tid=h.teacherId; if(!tid)return;
    if(X.nowMin<=X.pnMin(s.start)+(+s.graceMin||10))return;
    var mk=tm[tid]; if(mk==='a'||mk==='e'||X.excused(tid,td))return;
    var has=X.sessions.some(function(x){return x.date===td&&x.status!=='ملغاة'&&(x.halaqaId===h.id||(!x.halaqaId&&x.teacherId===tid));});
    if(!has)R.noSession.push({halaqaId:h.id,halaqa:h.name,teacherId:tid,teacher:X.tName(tid),start:s.start,lateMin:X.nowMin-X.pnMin(s.start)});
  });
  R.noSession.sort(function(a,b){return b.lateMin-a.lateMin;});
  /* معلمون لم يُفقدوا (بعد أول بداية +30 دقيقة) */
  var first={};
  X.halaqat.forEach(function(h){var s=X.pnSched(h);if(!s||s.days.indexOf(wd)<0||!h.teacherId)return;var m=X.pnMin(s.start);if(first[h.teacherId]==null||m<first[h.teacherId])first[h.teacherId]=m;});
  Object.keys(first).forEach(function(tid){
    if(X.nowMin<first[tid]+30||tm[tid]||X.excused(tid,td))return;
    R.noCheck.push({teacherId:tid,teacher:X.tName(tid),start:first[tid]});
  });
  /* طلاب غابوا 3 أيام مسجَّلة متتالية */
  var dates=(X.classDates||[]).slice().sort(),lim=X.shift(td,-21),seen={};
  govActiveEnrolls(X).forEach(function(e){
    if(seen[e.studentId])return; seen[e.studentId]=1;
    var got=[];
    for(var i=dates.length-1;i>=0&&got.length<3;i--){
      var m=(X.att[dates[i]]||{})[e.studentId];
      if(m!=null)got.push({d:dates[i],m:m});
    }
    if(got.length===3&&got.every(function(g){return g.m==='a'&&g.d>=lim;}))
      R.streaks.push({studentId:e.studentId,student:X.sName(e.studentId),halaqaId:e.halaqaId||'',dates:got.map(function(g){return g.d;}).reverse()});
  });
  /* تأخر/خروج مبكر متكرر في آخر 7 أيام */
  var wk=govDates(X,X.shift(td,-6),td),lc={},ec={};
  wk.forEach(function(d){var m=X.tatt[d]||{};Object.keys(m).forEach(function(t){if(m[t]==='l')lc[t]=(lc[t]||0)+1;});});
  (X.tlate||[]).forEach(function(r){
    if(!r.earlyReason||wk.indexOf(r.date)<0)return;
    var mk=(X.tatt[r.date]||{})[r.teacherId]; if(mk==='p'||mk==='l')ec[r.teacherId]=(ec[r.teacherId]||0)+1;
  });
  Object.keys(lc).forEach(function(t){if(lc[t]>=2)R.lateRepeat.push({teacherId:t,teacher:X.tName(t),n:lc[t]});});
  Object.keys(ec).forEach(function(t){if(ec[t]>=2)R.earlyRepeat.push({teacherId:t,teacher:X.tName(t),n:ec[t]});});
  R.lateRepeat.sort(function(a,b){return b.n-a.n;}); R.earlyRepeat.sort(function(a,b){return b.n-a.n;});
  /* الحصص تُعتمد تلقائياً عند اكتمالها: لا قائمة «بانتظار الاعتماد» */
  /* طلبات معلّقة قديمة */
  var now=X.nowMs||Date.now();
  (X.editRequests||[]).forEach(function(r){if(r.status==='pending'&&r.ts&&now-r.ts>864e5)R.oldEdit.push({id:r.id,date:r.date,teacher:X.tName(r.teacherId),days:Math.floor((now-r.ts)/864e5)});});
  (X.leaveReqs||[]).forEach(function(r){if(r.status==='pending'&&r.ts&&now-r.ts>2*864e5)R.oldLeave.push({id:r.id,kind:r.kind,days:Math.floor((now-r.ts)/864e5)});});
  return R;
}

/* ---------- 2) المؤشرات ---------- */
function govKpis(X,from,to){
  var td=X.today, end=to>td?td:to, days=govDates(X,from,end);
  var enr=govActiveEnrolls(X), sc={},rows={};
  enr.forEach(function(e){if(e.centerId&&!sc[e.studentId])sc[e.studentId]=e.centerId;});
  X.centers.forEach(function(c){rows[c.id]={centerId:c.id,name:c.name,regionId:c.regionId||'',planned:0,actual:0,delaySum:0,delayN:0,pres:0,abs:0,tOn:0,tAll:0,ex:0,exPass:0};});
  function row(id){return rows[id];}
  X.halaqat.forEach(function(h){
    var r=row(h.centerId),s=X.pnSched(h); if(!r||!s)return;
    var since=s.since&&s.since>from?s.since:from;
    days.forEach(function(d){if(d>=since&&s.days.indexOf(X.dow(d))>=0)r.planned++;});
  });
  var seenS={};
  X.sessions.forEach(function(x){
    if(!x.date||x.date<from||x.date>end||(x.status!=='تمت'&&x.status!=='مغلقة'))return;
    var h=X.halaqat.filter(function(y){return y.id===x.halaqaId;})[0], cid=h?h.centerId:((X.tMap[x.teacherId]||{}).centerId);
    var r=row(cid); if(!r)return;
    var key=(x.halaqaId||x.teacherId||'')+'|'+x.date; if(seenS[key])return; seenS[key]=1;
    r.actual++;
    if(x.pn&&(x.pn.kind==='on'||x.pn.kind==='late')){r.delaySum+=+x.pn.delay||0;r.delayN++;}
  });
  days.forEach(function(d){
    var m=X.att[d]; if(m)Object.keys(m).forEach(function(sid){
      var r=row(sc[sid]); if(!r)return;
      if(m[sid]==='p'||m[sid]==='l')r.pres++; else if(m[sid]==='a')r.abs++;
    });
    var tm=X.tatt[d]; if(tm)Object.keys(tm).forEach(function(tid){
      var t=X.tMap[tid],r=t&&row(t.centerId); if(!r||tm[tid]==='e')return;
      r.tAll++; if(tm[tid]==='p')r.tOn++;
    });
  });
  (X.exams||[]).forEach(function(x){
    if(!x.date||x.date<from||x.date>end||x.status==='candidate')return;
    var r=row(sc[x.studentId]); if(!r)return; r.ex++; if(govExamPassed(x))r.exPass++;
  });
  return Object.keys(rows).map(function(k){
    var r=rows[k];
    return {centerId:r.centerId,name:r.name,regionId:r.regionId,planned:r.planned,actual:r.actual,
      completion:r.planned?Math.min(100,govPct(r.actual,r.planned)):null,
      avgDelay:r.delayN?Math.round(r.delaySum/r.delayN*10)/10:null,
      attRate:govPct(r.pres,r.pres+r.abs),punct:govPct(r.tOn,r.tAll),
      exams:r.ex,passRate:govPct(r.exPass,r.ex)};
  }).filter(function(r){return r.planned||r.actual||r.attRate!=null||r.punct!=null||r.exams;});
}

/* ---------- 3) بيانات تحتاج مراجعة ---------- */
function govAnomalies(X,days){
  days=days||14;
  var td=X.today,from=X.shift(td,-days),out=[];
  var byT={};
  X.sessions.forEach(function(x){
    if(!x.date||x.date<from||x.date>td)return;
    var ac=x.attendanceCount||{},n=(+ac.p||0)+(+ac.l||0)+(+ac.a||0);
    if(n>=8&&!(+ac.a)&&!(+ac.l)&&!(+x.recitationsCount))
      out.push({kind:'حضور كامل بلا تسميع',sev:2,id:x.id,date:x.date,teacher:X.tName(x.teacherId),detail:n+' طالب حاضرون كلهم ولا تسميع مسجَّل'});
    if(x.openedAt&&x.savedAt&&n>=5&&(x.savedAt-x.openedAt)<3*60000)
      out.push({kind:'حصة قصيرة جداً',sev:2,id:x.id,date:x.date,teacher:X.tName(x.teacherId),detail:'سُجّلت خلال '+Math.max(0,Math.round((x.savedAt-x.openedAt)/60000))+' دقيقة لـ '+n+' طلاب'});
    if(x.savedAt){
      var sd=new Date(x.savedAt),iso=sd.getFullYear()+'-'+('0'+(sd.getMonth()+1)).slice(-2)+'-'+('0'+sd.getDate()).slice(-2);
      if(iso>=X.shift(x.date,2))out.push({kind:'حصة سُجّلت متأخرة',sev:1,id:x.id,date:x.date,teacher:X.tName(x.teacherId),detail:'سُجّلت بتاريخ '+iso});
    }
    if(x.pn&&x.pn.kind==='out'&&x.teacherId)byT[x.teacherId]=(byT[x.teacherId]||0)+1;
    if(x.pn&&x.pn.src==='offline'&&x.teacherId)byT['o'+x.teacherId]=(byT['o'+x.teacherId]||0)+1;
  });
  Object.keys(byT).forEach(function(k){
    if(k.charAt(0)==='o'){ if(byT[k]>=4)out.push({kind:'تسجيل متكرر بعد انقطاع',sev:1,teacher:X.tName(k.slice(1)),detail:byT[k]+' حصص مُزامَنة بعد انقطاع خلال '+days+' يوماً'}); }
    else if(byT[k]>=3)out.push({kind:'تسجيل خارج نافذة الوقت',sev:2,teacher:X.tName(k),detail:byT[k]+' حصص خارج نافذة الإدخال خلال '+days+' يوماً'});
  });
  out.sort(function(a,b){return b.sev-a.sev||((a.date||'')<(b.date||'')?1:-1);});
  return out;
}
function govQuality(X){
  var out=[],act=govActiveEnrolls(X);
  var hid={},tid={};
  X.halaqat.forEach(function(h){hid[h.id]=h;});
  X.teachers.forEach(function(t){tid[t.id]=t;});
  var hasH={}; X.halaqat.forEach(function(h){if(h.teacherId)hasH[h.teacherId]=1;});
  X.halaqat.forEach(function(h){
    if(!h.teacherId)out.push({kind:'حلقة بلا معلم',name:h.name});
    else if(!tid[h.teacherId])out.push({kind:'حلقة مرتبطة بمعلم غير موجود',name:h.name});
    if(!X.pnSched(h))out.push({kind:'حلقة بلا جدول',name:h.name});
  });
  X.teachers.forEach(function(t){if(t.status!=='موقوف'&&!hasH[t.id])out.push({kind:'معلم بلا حلقة',name:t.name});});
  act.forEach(function(e){
    if(!X.sMap[e.studentId])out.push({kind:'تسجيل لطالب غير موجود',name:e.studentId});
    if(e.halaqaId&&!hid[e.halaqaId])out.push({kind:'تسجيل في حلقة غير موجودة',name:X.sName(e.studentId)});
    if(!e.halaqaId)out.push({kind:'طالب بلا حلقة',name:X.sName(e.studentId)});
  });
  var enrolled={}; act.forEach(function(e){enrolled[e.studentId]=1;});
  Object.keys(X.sMap).forEach(function(id){var s=X.sMap[id]; if(s&&s.status!=='موقوف'&&!enrolled[id])out.push({kind:'طالب بلا تسجيل نشط',name:s.name});});
  var dup={};
  Object.keys(X.sMap).forEach(function(id){var s=X.sMap[id]; if(!s||!s.name)return; var k=String(s.name).trim()+'|'+String(s.guardianPhone||s.phone||'').replace(/\D/g,''); if(k.length>8)(dup[k]=dup[k]||[]).push(s.name);});
  Object.keys(dup).forEach(function(k){if(dup[k].length>1)out.push({kind:'اسم وهاتف مكرران',name:dup[k][0]+' ('+dup[k].length+')'});});
  return out;
}

/* ---------- 4) تقرير الأسبوع ---------- */
function govWeekText(X,title){
  var td=X.today,from=X.shift(td,-6),pFrom=X.shift(td,-13),pTo=X.shift(td,-7);
  var cur=govKpis(X,from,td),prev=govKpis(X,pFrom,pTo);
  function sum(rs,k){return rs.reduce(function(a,r){return a+(+r[k]||0);},0);}
  function wavg(rs,k,w){var n=0,d=0;rs.forEach(function(r){if(r[k]!=null&&r[w]){n+=r[k]*r[w];d+=r[w];}});return d?Math.round(n/d*10)/10:null;}
  var planned=sum(cur,'planned'),actual=sum(cur,'actual');
  var att=wavg(cur,'attRate','actual')||wavg(cur,'attRate','planned'),attP=wavg(prev,'attRate','actual')||wavg(prev,'attRate','planned');
  var f=govFollowUp(X);
  function arrow(a,b){return (a==null||b==null)?'':(a>b?' ▲':(a<b?' ▼':' ='));}
  var L=['📋 '+(title||'تقرير الأسبوع')+' — '+from+' → '+td,''];
  L.push('• الحصص المنفَّذة: '+actual+' من '+planned+' ('+govFmtPct(govPct(actual,planned))+')');
  L.push('• متوسط الحضور: '+govFmtPct(att)+arrow(att,attP));
  var dl=wavg(cur,'avgDelay','actual'); L.push('• متوسط التأخر عن بداية الدوام: '+(dl==null?'—':dl+' دقيقة'));
  L.push('• التزام المعلمين بالحضور: '+govFmtPct(wavg(cur,'punct','planned')));
  L.push('');
  L.push('⚠ يحتاج متابعة:');
  L.push('- طلبات تعديل/إجازة معلّقة منذ أكثر من يوم: '+(f.oldEdit.length+f.oldLeave.length));
  L.push('- طلاب غابوا 3 أيام متتالية: '+f.streaks.length);
  if(f.lateRepeat.length)L.push('- تأخر متكرر: '+f.lateRepeat.slice(0,3).map(function(x){return x.teacher+' ('+x.n+')';}).join('، '));
  if(f.earlyRepeat.length)L.push('- خروج مبكر متكرر: '+f.earlyRepeat.slice(0,3).map(function(x){return x.teacher+' ('+x.n+')';}).join('، '));
  var rank=cur.filter(function(r){return r.avgDelay!=null;}).sort(function(a,b){return a.avgDelay-b.avgDelay;});
  if(rank.length)L.push('','🏅 الأسرع بدءاً: '+rank.slice(0,3).map(function(r){return r.name+' ('+r.avgDelay+'د)';}).join('، '));
  return L.join('\n');
}

/* ============================================================
   واجهة التطبيق
   ============================================================ */
var GOV_TABS=[['todo','لم يُنجز'],['kpi','المؤشرات'],['review','مراجعة البيانات'],['week','تقرير الأسبوع'],['access','الصلاحيات والتدقيق']];
function govSec(title,count,body,tone){
  return '<div class="card"><h3>'+esc(title)+(count!=null?' <span class="pill'+(count&&tone?' '+tone:'')+'">'+count+'</span>':'')+'</h3>'+body+'</div>';
}
function govRows(list,fn,empty,max){
  if(!list.length)return '<p class="note">'+(empty||'لا شيء — ممتاز.')+'</p>';
  return list.slice(0,max||15).map(fn).join('')+(list.length>(max||15)?'<p class="note">… و'+(list.length-(max||15))+' أخرى</p>':'');
}
function govWaBtn(phone,text,label){
  var u=phone?waLink(phone,text):'';
  return u?'<a class="btn" href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(label||'تذكير واتساب')+'</a>':'';
}
function govTodoHtml(){
  var X=govBuildX(),f=govFollowUp(X),h='';
  h+=govSec('حلقات لم تُفتح حصتها اليوم',f.noSession.length,govRows(f.noSession,function(r){
    var t=X.tMap[r.teacherId]||{};
    return '<div class="lv-dec"><b>'+esc(r.halaqa)+'</b> — '+esc(r.teacher)+' <small>(بدأت '+esc(r.start)+'، متأخرة '+r.lateMin+' د)</small> '+
      govWaBtn(t.phone,'السلام عليكم أستاذ '+r.teacher+'، لم تُسجَّل حصة حلقة «'+r.halaqa+'» اليوم. نرجو فتح الحصة وتسجيلها. جزاكم الله خيراً.')+'</div>';
  },'كل الحلقات المجدولة فُتحت.'),'warn');
  h+=govSec('معلمون لم يُفقدوا اليوم',f.noCheck.length,govRows(f.noCheck,function(r){return '<div class="lv-dec">'+esc(r.teacher)+'</div>';},'تم تفقد الجميع.'),'warn');
  h+=govSec('طلاب غابوا 3 أيام متتالية',f.streaks.length,govRows(f.streaks,function(r){
    var s=D.sMap[r.studentId]||{};
    return '<div class="lv-dec"><b>'+esc(r.student)+'</b> <small>'+esc(r.dates.join(' ، '))+'</small> '+
      govWaBtn(s.guardianPhone||s.phone,'السلام عليكم ورحمة الله، لاحظنا غياب الطالب «'+r.student+'» أيام '+r.dates.join(' و')+'. نرجو الاطمئنان وإفادتنا بالسبب.','تواصل مع ولي الأمر')+'</div>';
  },'لا يوجد.'),'warn');
  h+=govSec('تأخر أو خروج مبكر متكرر (آخر 7 أيام)',f.lateRepeat.length+f.earlyRepeat.length,
    govRows(f.lateRepeat,function(r){return '<div class="lv-dec">'+esc(r.teacher)+' — تأخر '+r.n+' مرات</div>';},'')+
    govRows(f.earlyRepeat,function(r){return '<div class="lv-dec">'+esc(r.teacher)+' — خروج مبكر '+r.n+' مرات</div>';},'')+
    ((f.lateRepeat.length+f.earlyRepeat.length)?'':'<p class="note">لا يوجد.</p>'),'warn');
  h+=govSec('طلبات معلّقة قديمة',f.oldEdit.length+f.oldLeave.length,
    govRows(f.oldEdit,function(r){return '<div class="lv-dec">طلب تعديل حصة '+esc(r.date)+' — '+esc(r.teacher)+' <small>(منذ '+r.days+' يوم)</small></div>';},'')+
    govRows(f.oldLeave,function(r){return '<div class="lv-dec">طلب إجازة/عذر <small>(منذ '+r.days+' يوم)</small></div>';},'')+
    ((f.oldEdit.length+f.oldLeave.length)?'<div class="btns"><button type="button" class="btn" data-act="nav" data-v="editreq">طلبات التعديل</button><button type="button" class="btn" data-act="nav" data-v="leavereq">طلبات الإجازة</button></div>':'<p class="note">لا يوجد.</p>'),'warn');
  return h;
}
function govPeriod(){
  var td=today(),k=S.ui.govKpiP||'month',n=k==='week'?7:(k==='term'?90:30);
  var X=govBuildX();
  return {from:X.shift(td,-(n-1)),to:td,pFrom:X.shift(td,-(2*n-1)),pTo:X.shift(td,-n),n:n};
}
function govDelta(a,b,lowerBetter){
  if(a==null||b==null||a===b)return '';
  var up=a>b,good=lowerBetter?!up:up;
  return ' <small style="color:var(--'+(good?'ok':'bad')+',inherit)">'+(up?'▲':'▼')+Math.abs(Math.round((a-b)*10)/10)+'</small>';
}
function govKpiData(){
  var X=govBuildX(),p=govPeriod(),cur=govKpis(X,p.from,p.to),prev=govKpis(X,p.pFrom,p.pTo),pm={};
  prev.forEach(function(r){pm[r.centerId]=r;});
  return {X:X,p:p,rows:cur.map(function(r){return {r:r,q:pm[r.centerId]||{}};})};
}
function govKpiHtml(){
  var d=govKpiData(),h='<div class="card"><div class="filters"><select data-bind="govKpiP" '+bindAttr('govKpiP')+' aria-label="الفترة">'+
    selOpts([['week','آخر 7 أيام'],['month','آخر 30 يوماً'],['term','آخر 90 يوماً']],S.ui.govKpiP||'month')+'</select>'+
    '<button type="button" class="btn" data-act="govKpiCsv">تصدير CSV</button></div>'+
    '<p class="note">'+esc(d.p.from)+' → '+esc(d.p.to)+' (والأسهم مقارنة بالفترة السابقة المماثلة)</p>';
  if(!d.rows.length)return h+'<p class="note">لا بيانات كافية.</p></div>';
  h+='<div class="tblwrap" style="overflow-x:auto"><table><thead><tr><th>المركز</th><th>الحصص (منفّذ/مخطّط)</th><th>الإنجاز</th><th>الحضور</th><th>التأخر (د)</th><th>التزام المعلمين</th><th>نجاح الاختبارات</th></tr></thead><tbody>'+
    d.rows.map(function(x){var r=x.r,q=x.q;
      return '<tr><td>'+esc(r.name)+'</td><td class="n">'+r.actual+' / '+r.planned+'</td><td class="n">'+govFmtPct(r.completion)+govDelta(r.completion,q.completion)+
        '</td><td class="n">'+govFmtPct(r.attRate)+govDelta(r.attRate,q.attRate)+'</td><td class="n">'+(r.avgDelay==null?'—':r.avgDelay)+govDelta(r.avgDelay,q.avgDelay,true)+
        '</td><td class="n">'+govFmtPct(r.punct)+govDelta(r.punct,q.punct)+'</td><td class="n">'+govFmtPct(r.passRate)+(r.exams?' <small>('+r.exams+')</small>':'')+'</td></tr>';
    }).join('')+'</tbody></table></div></div>';
  return h;
}
function govReviewHtml(){
  var X=govBuildX(),a=govAnomalies(X,14),q=govQuality(X),h=(typeof nxCoverageHtml==='function'?nxCoverageHtml():'');
  h+=govSec('شذوذ في التسجيل (آخر 14 يوماً)',a.length,govRows(a,function(r){
    return '<div class="lv-dec"><span class="pill'+(r.sev>1?' warn':'')+'">'+esc(r.kind)+'</span> '+esc(r.teacher||'')+' <small>'+esc(r.date||'')+' — '+esc(r.detail)+'</small></div>';
  },'لا شذوذ ملحوظ.',25),'warn');
  var g={};q.forEach(function(x){(g[x.kind]=g[x.kind]||[]).push(x.name);});
  h+=govSec('جودة البيانات',q.length,Object.keys(g).length?Object.keys(g).map(function(k){
    return '<div class="lv-dec"><b>'+esc(k)+'</b> <span class="pill">'+g[k].length+'</span><br><small>'+esc(g[k].slice(0,8).join('، '))+(g[k].length>8?' …':'')+'</small></div>';
  }).join(''):'<p class="note">البيانات متسقة.</p>','warn');
  return h;
}
function govWeekHtml(){
  var X=govBuildX(),t=govWeekText(X,'تقرير الأسبوع — '+((S.profile&&S.profile.name)||''));
  S.ui.govWeekTxt=t;
  return '<div class="card"><pre style="white-space:pre-wrap;font:inherit;margin:0">'+esc(t)+'</pre>'+
    '<div class="btns" style="margin-top:10px"><button type="button" class="btn pri" data-act="govWeekCopy">نسخ</button>'+
    '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(t)+'">إرسال بواتساب</a>'+
    '<button type="button" class="btn" data-act="govWeekPrint">طباعة</button></div>'+
    '<p class="note">التقرير يُحسب الآن من بيانات نطاقك. الإرسال الآلي الدوري يحتاج خادماً مجدولاً (Edge Function) — غير مفعَّل.</p></div>';
}
function govAccessHtml(){
  if(myLevel()<6)return '<div class="card"><p class="note">للمدير العام فقط.</p></div>';
  var h='',A=S.ui.govAccess||{};
  h+='<div class="card"><h3>الأمان</h3><div class="btns"><button type="button" class="btn" data-act="govSecNow">فحص أمني الآن</button>'+
    '<button type="button" class="btn" data-act="govUsersLoad">مراجعة المستخدمين</button><button type="button" class="btn" data-act="govAuditLoad">سجل التدقيق</button></div>';
  if(A.sec)h+='<div style="margin-top:8px">'+(A.sec.length?A.sec.map(function(r){return '<div class="lv-dec"><span class="pill warn">'+esc(r.severity)+'</span> '+esc(r.check_name)+' <small>'+esc(r.detail||'')+'</small></div>';}).join(''):'<p class="note">✔ لا مخالفات أمنية.</p>')+'</div>';
  if(A.secErr)h+='<p class="note">'+esc(A.secErr)+'</p>';
  h+='</div>';
  if(A.users){
    var stale=A.users.filter(function(u){return u.role&&u.role!=='pending'&&(!u.last_sign_in_at||(Date.now()-Date.parse(u.last_sign_in_at))>60*864e5);});
    h+=govSec('مراجعة الصلاحيات',A.users.length,'<p class="note">حسابات خاملة 60 يوماً أو لم تدخل أبداً: <b>'+stale.length+'</b></p>'+
      govRows(stale,function(u){
        return '<div class="lv-dec"><b>'+esc(u.name||u.email)+'</b> <small>'+esc(u.role||'')+' — '+(u.last_sign_in_at?'آخر دخول '+esc(String(u.last_sign_in_at).slice(0,10)):'لم يدخل')+'</small> '+
          (u.disabled?'<span class="pill">معطّل</span>':'<button type="button" class="btn" data-act="toggleUserActive" data-id="'+esc(u.id)+'">تعطيل</button>')+'</div>';
      },'لا حسابات خاملة.',30));
  }
  if(A.usersErr)h+='<p class="note">'+esc(A.usersErr)+'</p>';
  if(A.audit){
    h+='<div class="card"><h3>سجل التدقيق</h3><div class="filters"><select '+bindAttr('govAuditCol')+' aria-label="المجموعة">'+
      selOpts([['','كل المجموعات'],['certificates','الشهادات'],['exams','الاختبارات'],['sessions','الحصص'],['profiles','الحسابات'],['teachers','المعلمون'],['supervisors','المشرفون'],['centers','المراكز'],['regions','المناطق'],['settings','الإعدادات'],['export','عمليات التصدير']],S.ui.govAuditCol||'')+'</select>'+
      '<button type="button" class="btn" data-act="govAuditLoad">تحديث</button><button type="button" class="btn" data-act="govAuditCsv">تصدير CSV</button></div>'+
      govRows(A.audit,function(r){
        var u=(SB.users||[]).filter(function(x){return x.id===r.uid;})[0];
        return '<div class="lv-dec"><small>'+esc(String(r.ts).replace('T',' ').slice(0,16))+'</small> <b>'+esc((u&&(u.name||u.email))||String(r.uid||'النظام').slice(0,8))+'</b> '+
          '<span class="pill">'+esc(r.action)+'</span> '+esc(r.col||'')+' <small>'+esc(String(r.doc_id||'').slice(0,24))+'</small><br><small dir="ltr">'+esc(JSON.stringify(r.changes||{}).slice(0,200))+'</small></div>';
      },'لا سجلات.',60)+'</div>';
  }
  if(A.auditErr)h+='<p class="note">'+esc(A.auditErr)+'</p>';
  return h;
}
VIEWS.gov=function(){
  if(myLevel()<3)return vh('المتابعة والحوكمة','')+'<div class="card"><p class="note">للمشرفين فقط.</p></div>';
  var tab=S.ui.govTab||'todo';
  if(tab==='access'&&myLevel()<6)tab='todo';
  var tabs='<div class="tabs" role="group" aria-label="أقسام المتابعة" style="margin:8px 0 12px">'+GOV_TABS.filter(function(t){return t[0]!=='access'||myLevel()>=6;}).map(function(t){
    return '<button type="button" data-act="govTab" data-k="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>';}).join('')+'</div>';
  var body=tab==='kpi'?govKpiHtml():tab==='review'?govReviewHtml():tab==='week'?govWeekHtml():tab==='access'?govAccessHtml():govTodoHtml();
  return vh('المتابعة والحوكمة','ما لم يُنجز، والمؤشرات، ومراجعة البيانات، والاعتماد، والتدقيق')+tabs+body;
};
ACT.govTab=function(d){S.ui.govTab=d.k;render();};
ACT.govWeekCopy=function(){credCopyText(S.ui.govWeekTxt||'');};
ACT.govWeekPrint=function(){window.print();};
function govCsv(rows){
  return '\ufeff'+rows.map(function(r){return r.map(function(c){return '"'+String(c==null?'':c).replace(/"/g,'""')+'"';}).join(',');}).join('\r\n');
}
ACT.govKpiCsv=function(){
  var d=govKpiData(),rows=[['المركز','حصص منفذة','حصص مخططة','الإنجاز%','الحضور%','متوسط التأخر','التزام المعلمين%','اختبارات','نجاح%']];
  d.rows.forEach(function(x){var r=x.r;rows.push([r.name,r.actual,r.planned,r.completion,r.attRate,r.avgDelay,r.punct,r.exams,r.passRate]);});
  downloadBlob('kpi_'+d.p.from+'_'+d.p.to+'.csv',govCsv(rows),'text/csv;charset=utf-8');
};
ACT.govSecNow=function(){
  var A=S.ui.govAccess=S.ui.govAccess||{}; A.secErr='';
  SB.client.rpc('security_check_now').then(function(r){
    if(r.error){A.sec=null;A.secErr=/does not exist|function/i.test(String(r.error.message))?'شغّل ملف SQL رقم 26 أولاً.':'تعذّر: '+r.error.message;}
    else A.sec=r.data||[];
    render();
  });
};
ACT.govUsersLoad=function(){
  var A=S.ui.govAccess=S.ui.govAccess||{}; A.usersErr='';
  SB.client.rpc('admin_users_activity').then(function(r){
    if(r.error){A.users=null;A.usersErr=/does not exist|function/i.test(String(r.error.message))?'شغّل ملف SQL رقم 26 أولاً.':'تعذّر: '+r.error.message;}
    else A.users=r.data||[];
    render();
  });
};
ACT.govAuditLoad=function(){
  var A=S.ui.govAccess=S.ui.govAccess||{}; A.auditErr='';
  var q=SB.client.from('audit_log').select('id,ts,uid,role,action,col,doc_id,changes').order('id',{ascending:false}).limit(200);
  if(S.ui.govAuditCol)q=q.eq('col',S.ui.govAuditCol);
  q.then(function(r){
    if(r.error){A.audit=null;A.auditErr='تعذّر قراءة السجل: '+r.error.message+' (شغّل ملف 24 أولاً).';}
    else A.audit=r.data||[];
    render();
  });
};
ACT.govAuditCsv=function(){
  var A=S.ui.govAccess||{},rows=[['الوقت','المستخدم','الدور','الإجراء','المجموعة','المعرّف','التغييرات']];
  (A.audit||[]).forEach(function(r){
    var u=(SB.users||[]).filter(function(x){return x.id===r.uid;})[0];
    rows.push([r.ts,(u&&(u.name||u.email))||r.uid||'',r.role||'',r.action,r.col||'',r.doc_id||'',JSON.stringify(r.changes||{})]);
  });
  downloadBlob('audit_'+today()+'.csv',govCsv(rows),'text/csv;charset=utf-8');
};

/* ---------- تنبيهات المشرف داخل الإشعارات ---------- */
var __gov_cn=computeNotifs;
computeNotifs=function(){
  var out=__gov_cn.apply(this,arguments);
  try{
    if(myLevel()>=3&&myRole()!=='teacher'){
      var f=govFollowUp(govBuildX()),td=today();
      function add(id,kind,title,desc){out.push({id:id+'_'+td,kind:kind,title:title,desc:desc,link:{act:'nav',v:'gov'},date:td});}
      if(f.noSession.length)add('gov_nosess','متابعة',f.noSession.length+' حلقة لم تُفتح حصتها اليوم','افتح «المتابعة والحوكمة» وأرسل تذكيراً للمعلمين');
      if(f.streaks.length)add('gov_streak','غياب',f.streaks.length+' طالب غابوا 3 أيام متتالية','تواصل مع أولياء أمورهم');
      if(f.lateRepeat.length)add('gov_late','التزام',f.lateRepeat.length+' معلم تأخروا مرتين فأكثر هذا الأسبوع','راجع قسم «لم يُنجز»');
      if(f.oldEdit.length+f.oldLeave.length)add('gov_old','طلبات',(f.oldEdit.length+f.oldLeave.length)+' طلب معلّق منذ مدة','راجع طلبات التعديل والإجازة');
    }
  }catch(e){console.error('gov notifs',e);}
  return out;
};
(function(){
  var i=NAV.map(function(n){return n[0];}).indexOf('certs');
  NAV.splice(i>=0?i+1:NAV.length,0,['gov','المتابعة والحوكمة','المتابعة','rep','التقارير']);
})();
