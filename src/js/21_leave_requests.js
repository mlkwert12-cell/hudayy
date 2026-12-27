/* ============================================================
   LV — طلبات الإجازة والأعذار + دقائق تأخر المعلمين + إحصائية حضور المعلمين
   (وحدة مضافة — تعتمد على: S, D, ACT, VIEWS, Data, M, tbl, vh, ico, esc, toast ...)
   ============================================================ */
var LV_ST={pending:'قيد المراجعة',approved:'موافق عليه',rejected:'مرفوض'};
var LV_PILL={pending:'warn',approved:'good',rejected:'bad'};
var LV_MAXDAYS=60, LV_BACKDAYS=14;

function lvT(s){
  try{ return (localStorage.getItem('lang')==='tr'&&window.__i18n)?window.__i18n.tr(s):s; }catch(e){ return s; }
}
function lvMe(){return SB.user?SB.user.id:'local';}
function lvMyName(){return (S.profile&&S.profile.name)||(S.user&&S.user.name)||(SB.user&&SB.user.email)||'';}
function lvIso(ms){var d=new Date(ms);return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());}
function lvShift(iso,n){return lvIso(Date.parse(iso+'T00:00:00Z')+n*864e5);}
function lvSpan(f,t){return Math.round((Date.parse((t||f)+'T00:00:00Z')-Date.parse(f+'T00:00:00Z'))/864e5)+1;}
function lvByTs(a,b){
  var pa=a.status==='pending'?1:0, pb=b.status==='pending'?1:0;
  return (pb-pa)||((b.ts||0)-(a.ts||0));
}
function lvName(r){
  return r.kind==='teacher'?(r.teacherName||tName(r.teacherId)):(r.studentName||sName(r.studentId));
}

/* ---------- فهرس الإجازات المعتمدة (للاستعلام السريع) ---------- */
var LVX={src:null,stu:{},tea:{}};
function lvIndex(){
  var src=S.leaveReqs||[];
  if(LVX.src===src)return LVX;
  LVX={src:src,stu:{},tea:{}};
  src.forEach(function(r){
    if(r.status!=='approved'||!r.from)return;
    var m=r.kind==='teacher'?LVX.tea:LVX.stu, k=r.kind==='teacher'?r.teacherId:r.studentId;
    if(!k)return;
    (m[k]=m[k]||[]).push([r.from,r.to||r.from]);
  });
  return LVX;
}
function lvCovered(map,k,date){
  var a=map[k]; if(!a)return false;
  for(var i=0;i<a.length;i++){ if(a[i][0]<=date&&a[i][1]>=date)return true; }
  return false;
}
function lvStuExcused(sid,date){return lvCovered(lvIndex().stu,sid,date);}
function lvTeaExcused(tid,date){return lvCovered(lvIndex().tea,tid,date);}

/* ---------- صلاحيات ---------- */
function lvCanDecide(r){
  if(!r||r.status!=='pending')return false;
  if(myLevel()>=3)return true;
  return myRole()==='teacher'&&r.kind==='student'&&!!r.teacherId&&r.teacherId===myTeacherId();
}

/* ---------- التحقق من المدخلات ---------- */
function lvCheck(x,opt){
  var from=String(x.from||'').trim(), to=String(x.to||'').trim()||from, why=String(x.reason||'').trim();
  if(!from)return 'اختر تاريخ بداية الإجازة.';
  if(to<from)return 'تاريخ النهاية قبل تاريخ البداية.';
  if(lvSpan(from,to)>LV_MAXDAYS)return 'أقصى مدة للإجازة 60 يوماً.';
  if(!(opt&&opt.direct)&&from<lvShift(today(),-LV_BACKDAYS))return 'لا يمكن طلب إجازة لتاريخ أقدم من 14 يوماً.';
  if(!why)return 'اكتب سبب الإجازة.';
  return {from:from,to:to,reason:why};
}
function lvOverlap(kind,key,from,to){
  return (S.leaveReqs||[]).some(function(r){
    return r.kind===kind&&(kind==='teacher'?r.teacherId:r.studentId)===key&&r.status!=='rejected'&&
           r.from<=to&&(r.to||r.from)>=from;
  });
}
function lvPeriodInline(r){
  var n=lvSpan(r.from,r.to||r.from);
  return '<span class="lv-per">'+esc(r.from)+((r.to&&r.to!==r.from)?' – '+esc(r.to):'')+'</span> <small>('+n+' يوم)</small>';
}
/* ---------- جهة الطالب: إلى أي معلم يُرسل الطلب ---------- */
function lvStuRoutes(sid){
  var Y=curYear();
  var act=S.enrollments.filter(function(e){return e.studentId===sid&&e.status==='نشط';});
  var cur=act.filter(function(e){return e.year===Y;});
  if(cur.length)act=cur;
  var seen={},out=[];
  act.forEach(function(e){
    var h=e.halaqaId&&find('halaqat',e.halaqaId);
    var tid=e.teacherId||(h&&h.teacherId)||'';
    if(tid&&!seen[tid]){seen[tid]=1;out.push({teacherId:tid,centerId:e.centerId||(h&&h.centerId)||''});}
  });
  return out;
}

/* ---------- بطاقة الطالب في «بوابتي» ---------- */
function lvStuCard(){
  var sid=ed_sid(); if(!sid)return '';
  var mine=(S.leaveReqs||[]).filter(function(r){return r.kind==='student'&&r.studentId===sid;}).sort(lvByTs);
  var h='<div class="card lv-card"><div class="lv-hd"><h2>الإجازات والأعذار</h2>'+
    '<button type="button" class="btn pri" data-act="lvStuNew">'+ico('plus')+'طلب إجازة</button></div>'+
    '<p class="note">أرسل عذر غيابك إلى معلمك مع السبب، وسيصلك رده هنا.</p>';
  if(!mine.length)return h+'<p class="note">لا توجد طلبات بعد.</p></div>';
  h+=mine.map(function(r){
    return '<div class="lv-item"><div class="lv-top"><b>'+lvPeriodInline(r)+'</b>'+
      '<span class="pill '+(LV_PILL[r.status]||'')+'">'+esc(LV_ST[r.status]||r.status)+'</span></div>'+
      '<div class="lv-dec"><b>السبب:</b> '+esc(r.reason||'')+'</div>'+
      (r.status!=='pending'&&r.decisionNote?'<div class="lv-dec"><b>الرد:</b> '+esc(r.decisionNote)+'</div>':'')+
      (r.status!=='pending'&&r.decidedByName?'<div class="lv-dec"><small><span>القرار من:</span> '+esc(r.decidedByName)+'</small></div>':'')+
      (r.status==='pending'?'<div class="lv-dec"><button type="button" class="btn" data-act="lvCancel" data-id="'+esc(r.id)+'">إلغاء الطلب</button></div>':'')+
    '</div>';
  }).join('');
  return h+'</div>';
}
ACT.lvStuNew=function(){
  var sid=ed_sid();
  if(!sid){toast('تعذّر تحديد حسابك كطالب.');return;}
  M.push({
    title:'طلب إجازة (عذر)',
    values:{from:today(),to:today(),reason:''},
    fields:[
      {k:'from',l:'من تاريخ',t:'date',req:1},
      {k:'to',l:'إلى تاريخ',t:'date',req:1},
      {k:'reason',l:'سبب الإجازة',t:'textarea',req:1,full:1,hint:'اكتب العذر بوضوح ليصل إلى معلمك'}
    ],
    submitLabel:'إرسال الطلب',
    submit:function(x){
      var v=lvCheck(x); if(typeof v==='string')return v;
      if(lvOverlap('student',sid,v.from,v.to))return 'لديك طلب إجازة يتداخل مع هذه الفترة.';
      var routes=lvStuRoutes(sid);
      if(!routes.length)return 'لا يوجد معلم مرتبط بتسجيلك لإرسال الطلب إليه.';
      var grp=uid();
      return Promise.all(routes.map(function(rt){
        return Data.put('leaveReqs',uid(),{kind:'student',status:'pending',studentId:sid,studentName:sName(sid),
          teacherId:rt.teacherId,centerId:rt.centerId,grp:grp,from:v.from,to:v.to,reason:v.reason,
          by:lvMe(),createdBy:lvMe(),createdByRole:myRole(),byName:lvMyName(),ts:Date.now()});
      })).then(function(){toast('أُرسل طلب الإجازة إلى معلمك');});
    }
  });
};
ACT.lvCancel=function(d){
  var r=find('leaveReqs',d.id);
  if(!r||r.status!=='pending'||r.by!==lvMe())return;
  confirmBox('إلغاء الطلب','سيُحذف طلب الإجازة هذا.','إلغاء الطلب',function(){
    Data.del('leaveReqs',r.id).then(function(){toast('أُلغي الطلب');},function(e){toast(errMsg(e));});
  });
};

/* ---------- طلب إجازة من المعلم (يصل للمشرف) ---------- */
ACT.lvTeaNew=function(){
  var tid=myTeacherId();
  if(!tid){toast('تعذّر تحديد حسابك كمعلم.');return;}
  M.push({
    title:'طلب إجازة (عذر)',
    values:{from:today(),to:today(),reason:''},
    fields:[
      {k:'from',l:'من تاريخ',t:'date',req:1},
      {k:'to',l:'إلى تاريخ',t:'date',req:1},
      {k:'reason',l:'سبب الإجازة',t:'textarea',req:1,full:1,hint:'يصل الطلب إلى مشرفك للموافقة أو الرفض'}
    ],
    submitLabel:'إرسال الطلب',
    submit:function(x){
      var v=lvCheck(x); if(typeof v==='string')return v;
      if(lvOverlap('teacher',tid,v.from,v.to))return 'لديك طلب إجازة يتداخل مع هذه الفترة.';
      var t=find('teachers',tid)||{};
      return Data.put('leaveReqs',uid(),{kind:'teacher',status:'pending',teacherId:tid,teacherName:t.name||tName(tid),
        centerId:t.centerId||(S.me&&S.me.centerId)||'',from:v.from,to:v.to,reason:v.reason,
        by:lvMe(),createdBy:lvMe(),createdByRole:myRole(),byName:lvMyName(),ts:Date.now()}).then(function(){toast('أُرسل طلب الإجازة إلى المشرف');});
    }
  });
};

/* ---------- تسجيل عذر مباشر (المعلم ← طالب، المشرف ← معلم أو طالب) ---------- */
ACT.lvRecord=function(d){
  if(!canWrite())return;
  var kind=d.kind==='teacher'?'teacher':'student';
  if(kind==='teacher'&&myLevel()<3)return;
  var opts=[], enrMap={};
  if(kind==='teacher'){
    (S.teachers||[]).filter(function(t){return t.status!=='موقوف';})
      .sort(function(a,b){return a.name<b.name?-1:1;})
      .forEach(function(t){opts.push([t.id,t.name]);});
  }else{
    var Y=curYear(), tid=myTeacherId(), isT=myRole()==='teacher';
    S.enrollments.filter(function(e){
      return e.status==='نشط'&&e.year===Y&&(!isT||!tid||e.teacherId===tid);
    }).forEach(function(e){ if(!enrMap[e.studentId])enrMap[e.studentId]=e; });
    Object.keys(enrMap).sort(function(a,b){return sName(a)<sName(b)?-1:1;}).forEach(function(sid){opts.push([sid,sName(sid)]);});
  }
  if(!opts.length){toast(kind==='teacher'?'لا يوجد معلمون.':'لا يوجد طلاب نشطون.');return;}
  M.push({
    title:kind==='teacher'?'تسجيل عذر لمعلم':'تسجيل عذر لطالب',
    values:{who:opts[0][0],from:today(),to:today(),reason:''},
    fields:[
      {k:'who',l:kind==='teacher'?'المعلم':'الطالب',t:'select',o:opts,req:1,full:1},
      {k:'from',l:'من تاريخ',t:'date',req:1},
      {k:'to',l:'إلى تاريخ',t:'date',req:1},
      {k:'reason',l:'سبب العذر',t:'textarea',req:1,full:1}
    ].concat(kind==='teacher'?[{k:'subId',l:'المعلم البديل (اختياري)',t:'select',o:sbOptions(opts[0][0]),full:1}]:[]),
    submitLabel:'تسجيل العذر',
    submit:function(x){
      var v=lvCheck(x,{direct:1}); if(typeof v==='string')return v;
      var who=x.who, base={kind:kind,status:'approved',direct:true,from:v.from,to:v.to,reason:v.reason,
        by:lvMe(),createdBy:lvMe(),createdByRole:myRole(),byName:lvMyName(),ts:Date.now(),decidedBy:lvMe(),decidedByName:lvMyName(),decidedAt:Date.now(),decisionNote:''};
      if(lvOverlap(kind,who,v.from,v.to))return 'يوجد إجازة أو طلب يتداخل مع هذه الفترة.';
      if(kind==='teacher'){
        var t=find('teachers',who)||{};
        base.teacherId=who; base.teacherName=t.name||''; base.centerId=t.centerId||'';
        base.subId=(x.subId&&x.subId!==who)?x.subId:''; base.subName=base.subId?tName(base.subId):'';
      }else{
        var e=enrMap[who]||{};
        base.studentId=who; base.studentName=sName(who); base.teacherId=e.teacherId||myTeacherId()||''; base.centerId=e.centerId||'';
      }
      return Data.put('leaveReqs',uid(),base).then(function(){toast('سُجّل العذر');});
    }
  });
};

/* ---------- الموافقة / الرفض مع كتابة السبب ---------- */
function lvDecide(d,ok){
  var r=find('leaveReqs',d.id);
  if(!r||!lvCanDecide(r))return;
  M.push({
    title:ok?'الموافقة على الإجازة':'رفض الإجازة',
    values:{note:''},
    fields:[{k:'note',l:ok?'ملاحظة (اختياري)':'سبب الرفض',t:'textarea',req:ok?0:1,full:1}].concat((ok&&r.kind==='teacher')?[{k:'subId',l:'المعلم البديل (اختياري)',t:'select',o:sbOptions(r.teacherId),full:1,hint:'يرى حلقات المعلم ويأخذ الحضور فيها خلال الإجازة.'}]:[]),
    submitLabel:ok?'موافقة':'رفض',
    submit:function(x){
      var note=String(x.note||'').trim();
      if(!ok&&!note)return 'اكتب سبب الرفض.';
      var cur=find('leaveReqs',r.id)||r;
      if(cur.status!=='pending')return 'سبق اتخاذ قرار في هذا الطلب.';
      return Data.put('leaveReqs',r.id,Object.assign({},cur,{status:ok?'approved':'rejected',
        decidedBy:lvMe(),decidedByName:lvMyName(),decidedAt:Date.now(),decisionNote:note,
        subId:(ok&&r.kind==='teacher')?(x.subId||''):'',subName:(ok&&r.kind==='teacher'&&x.subId)?tName(x.subId):''})).then(function(){
        toast(ok?'تمت الموافقة على الإجازة':'رُفض الطلب');
      });
    }
  });
}
ACT.lvApprove=function(d){lvDecide(d,true);};
ACT.lvReject=function(d){lvDecide(d,false);};

/* ---------- صفحة الإجازات والأعذار (للمعلم والمشرف) ---------- */
ACT.lvTab=function(d){S.ui.lvTab=d.k;S.ui.lvF=undefined;render();};
ACT.lvFilter=function(d){S.ui.lvF=d.k;render();};
VIEWS.leavereq=function(){
  var sup=myLevel()>=3, tid=myTeacherId();
  var tabs=sup?[['teachers','إجازات المعلمين'],['students','إجازات الطلاب']]:[['students','طلبات طلابي'],['mine','إجازاتي']];
  var tab=S.ui.lvTab;
  if(!tabs.some(function(t){return t[0]===tab;}))tab=tabs[0][0];
  var rows=(S.leaveReqs||[]).filter(function(r){
    if(tab==='teachers')return r.kind==='teacher'&&(r.status==='approved'||myRole()==='cs'||myRole()==='rm');
    if(tab==='mine')return r.kind==='teacher'&&r.teacherId===tid;
    return r.kind==='student'&&(r.teacherId===tid||(sup&&r.status==='approved'));
  }).sort(lvByTs);
  var pend=rows.filter(function(r){return r.status==='pending';}).length;
  var f=S.ui.lvF||(pend?'pending':'all');
  var shown=f==='pending'?rows.filter(function(r){return r.status==='pending';}):rows;
  var btns='';
  if(tab==='mine')btns+=W('<button type="button" class="btn pri" data-act="lvTeaNew">'+ico('plus')+'طلب إجازة</button>');
  if(tab==='teachers')btns+=W('<button type="button" class="btn pri" data-act="lvRecord" data-kind="teacher">'+ico('plus')+'تسجيل عذر لمعلم</button>');
  if(tab==='students')btns+=W('<button type="button" class="btn pri" data-act="lvRecord" data-kind="student">'+ico('plus')+'تسجيل عذر لطالب</button>');
  var h=vh('طلبات الإجازة والأعذار',
    sup?'طلبات المعلمين والطلاب — وافق أو ارفض واكتب السبب':'طلبات طلابك — وإجازاتك أنت',btns);
  h+='<div class="tabs" role="group" aria-label="أقسام الإجازات">'+tabs.map(function(t){
    return '<button type="button" data-act="lvTab" data-k="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>';
  }).join('')+'</div>';
  h+='<div class="tabs" role="group" aria-label="التصفية" style="margin-top:8px">'+
    '<button type="button" data-act="lvFilter" data-k="pending" aria-pressed="'+(f==='pending')+'">قيد المراجعة <b>'+pend+'</b></button>'+
    '<button type="button" data-act="lvFilter" data-k="all" aria-pressed="'+(f==='all')+'">الكل</button></div>';
  if(!shown.length)return h+'<div class="card">'+emptyBox('لا توجد طلبات',
    f==='pending'?'لا توجد طلبات بانتظار القرار.':'ستظهر هنا الطلبات والأعذار المسجّلة.')+'</div>';
  return h+shown.map(function(r){
    var acts='';
    if(lvCanDecide(r))acts='<button type="button" class="btn pri" data-act="lvApprove" data-id="'+esc(r.id)+'">موافقة</button> '+
      '<button type="button" class="btn" data-act="lvReject" data-id="'+esc(r.id)+'">رفض</button>';
    else if(r.status==='pending'&&r.by===lvMe())acts='<button type="button" class="btn" data-act="lvCancel" data-id="'+esc(r.id)+'">إلغاء الطلب</button>';
    return '<div class="lv-item"><div class="lv-top"><b>'+(tab==='mine'?lvPeriodInline(r):esc(lvName(r)))+'</b>'+
      '<span class="pill '+(LV_PILL[r.status]||'')+'">'+esc(LV_ST[r.status]||r.status)+'</span></div>'+
      (tab==='mine'?'':'<div class="lv-dec">'+lvPeriodInline(r)+'</div>')+
      (tab==='students'&&sup?'<div class="lv-dec"><b>المعلم:</b> '+esc(tName(r.teacherId))+'</div>':'')+
      '<div class="lv-dec"><b>السبب:</b> '+esc(r.reason||'')+'</div>'+
      (r.subId?'<div class="lv-dec"><b>البديل:</b> '+esc(tName(r.subId))+'</div>':'')+
      (r.direct?'<div class="lv-dec"><span class="pill acc">سجّله المعلم أو المشرف</span></div>':'')+
      (r.status!=='pending'&&r.decisionNote?'<div class="lv-dec"><b>الرد:</b> '+esc(r.decisionNote)+'</div>':'')+
      (r.status!=='pending'&&r.decidedByName?'<div class="lv-dec"><small><span>القرار من:</span> '+esc(r.decidedByName)+'</small></div>':'')+
      (acts?'<div class="lv-dec lv-acts">'+acts+'</div>':'')+
    '</div>';
  }).join('');
};

/* ---------- دقائق تأخر المعلمين (تفقد المعلمين) ---------- */
function lvLate(date){
  var o={};
  (S.tlate||[]).forEach(function(r){ if(r.date===date&&r.teacherId)o[r.teacherId]=num(r.mins); });
  return o;
}
/* ---------- قواعد التفقد: لا أيام قادمة + مدة سابقة يضبطها مشرف المنطقة ---------- */
var TATT_DEFAULT_DAYS=3;
var TATT_FREE_ROLES=['gm','admin','am','rm'];
function tattDaysOf(regionId){
  var r=(S.regions||[]).filter(function(x){return x.id===regionId;})[0];
  var n=(r&&r.tattDays!=null&&r.tattDays!=='')?Math.round(num(r.tattDays)):TATT_DEFAULT_DAYS;
  return n<0?0:(n>60?60:n);
}
function tattMyDays(){
  var cid=myCenterId(), c=cid&&D.cMap?D.cMap[cid]:null;
  return tattDaysOf((c&&c.regionId)||'');
}
function tattMinDate(){
  if(TATT_FREE_ROLES.indexOf(myRole())>=0)return '';
  return lvShift(today(),-tattMyDays());
}
function tattPast(date){ var m=tattMinDate(); return !!m&&date<m; }
function tattCanEdit(date){ return canWrite()&&date<=today()&&!tattPast(date); }
function tattSettingsHtml(){
  if(TATT_FREE_ROLES.indexOf(myRole())<0)return '';
  var regs=(S.regions||[]).slice().sort(function(a,b){return a.name<b.name?-1:1;});
  if(!regs.length)return '';
  var rid=S.ui.tattReg&&regs.some(function(r){return r.id===S.ui.tattReg;})?S.ui.tattReg:regs[0].id;
  var cur=S.ui.tdays!=null&&S.ui.tdaysFor===rid?S.ui.tdays:tattDaysOf(rid);
  return '<div class="card"><h3>مدة السماح بالتفقد</h3>'+
    '<p class="note">عدد الأيام السابقة التي يستطيع مديرو المراكز تسجيل التفقد فيها (0 = اليوم فقط). الأيام القادمة ممنوعة دائماً.</p>'+
    '<div class="filters">'+(regs.length>1?'<select id="tattReg" '+bindAttr('tattReg')+' aria-label="المنطقة">'+selOpts(regs.map(function(r){return [r.id,r.name];}),rid)+'</select>':'<b>'+esc(regs[0].name)+'</b>')+
    '<input id="tdays" type="number" min="0" max="60" inputmode="numeric" data-tdays="'+esc(rid)+'" value="'+esc(cur)+'" aria-label="عدد الأيام"> '+
    '<button type="button" class="btn pri" data-act="tattDaysSave" data-id="'+esc(rid)+'">حفظ</button></div></div>';
}
document.addEventListener('input',function(ev){
  var t=ev.target, k=t&&t.getAttribute&&t.getAttribute('data-tdays');
  if(!k)return;
  S.ui.tdays=Math.round(num(t.value)); S.ui.tdaysFor=k;
});
ACT.tattDaysSave=function(d){
  if(TATT_FREE_ROLES.indexOf(myRole())<0)return;
  var rid=d.id, r=(S.regions||[]).filter(function(x){return x.id===rid;})[0];
  if(!r)return;
  var n=(S.ui.tdaysFor===rid&&S.ui.tdays!=null)?S.ui.tdays:tattDaysOf(rid);
  if(!(n>=0&&n<=60)){toast('أدخل رقماً بين 0 و60.');return;}
  Data.put('regions',rid,Object.assign({},r,{tattDays:n})).then(function(){
    S.ui.tdays=null; toast('حُفظت مدة السماح: '+n+' أيام سابقة.'); render();
  },function(e){toast(errMsg(e));});
};
ACT.tEarly=function(d){
  var dr=S.ui.tdraft; if(!dr||!tattCanEdit(dr.date))return;
  dr.early=dr.early||{};
  if(dr.early[d.s])delete dr.early[d.s]; else dr.early[d.s]={mins:'',reason:''};
  dr.dirty=true; render();
};
document.addEventListener('input',function(ev){
  var t=ev.target; if(!t||!t.getAttribute)return;
  var m=t.getAttribute('data-emin'), r=t.getAttribute('data-ereason'), dr=S.ui.tdraft;
  if(!dr||!dr.early)return;
  if(m&&dr.early[m]){ var v=Math.round(num(t.value)); dr.early[m].mins=v>0?v:''; dr.dirty=true; }
  if(r&&dr.early[r]){ dr.early[r].reason=String(t.value||''); dr.dirty=true; }
});
function lvNewDraft(date){
  var saved=D.tatt[date]||{}, marks=Object.assign({},saved), dirty=false;
  (S.teachers||[]).forEach(function(t){
    if(t.status==='موقوف')return;
    if(!marks[t.id]&&lvTeaExcused(t.id,date)){marks[t.id]='e';dirty=true;}
  });
  var early={};
  (S.tlate||[]).forEach(function(r){ if(r.date===date&&r.teacherId&&r.earlyReason)early[r.teacherId]={mins:num(r.earlyMins)>0?num(r.earlyMins):'',reason:r.earlyReason}; });
  return {date:date,marks:marks,dirty:dirty,mins:Object.assign({},lvLate(date)),base:Object.assign({},saved),early:early};
}
function lvOnMark(tid,st){
  var dr=S.ui.tdraft; if(!dr)return;
  dr.mins=dr.mins||{};
  if(st!=='l')delete dr.mins[tid];
  if((st==='a'||st==='e')&&dr.early)delete dr.early[tid];
}
function lvRowExtra(t,date,mark,mins){
  var h='', dr=S.ui.tdraft||{}, dis=tattCanEdit(date)?'':' disabled', id=esc(t.id);
  if(mark==='e'&&lvTeaExcused(t.id,date))h+='<small class="lv-ok">إجازة معتمدة</small>';
  if(mark==='l'){
    h+='<div class="latebox"><label for="lm_'+id+'">دقائق التأخر</label>'+
      '<input id="lm_'+id+'" type="number" min="1" max="600" inputmode="numeric" data-lmin="'+id+'" '+
      'value="'+esc(mins[t.id]||'')+'" placeholder="0"'+dis+'><span>دقيقة</span></div>';
  }
  if(mark==='p'||mark==='l'){
    var ea=(dr.early||{})[t.id];
    h+='<div class="latebox"><button type="button" class="btn" data-act="tEarly" data-s="'+id+'" aria-pressed="'+(!!ea)+'"'+dis+'>'+(ea?'إلغاء الخروج المبكر':'خروج مبكر')+'</button></div>';
    if(ea){
      h+='<div class="latebox"><label for="em_'+id+'">قبل الانصراف بـ</label>'+
        '<input id="em_'+id+'" type="number" min="1" max="600" inputmode="numeric" data-emin="'+id+'" value="'+esc(ea.mins||'')+'" placeholder="اختياري"'+dis+'><span>دقيقة</span></div>'+
        '<div class="latebox"><label for="er_'+id+'">السبب</label>'+
        '<input id="er_'+id+'" type="text" maxlength="120" list="early_reasons" data-ereason="'+id+'" value="'+esc(ea.reason||'')+'" placeholder="سبب الخروج المبكر (إلزامي)"'+dis+'></div>';
    }
  }
  return h;
}
document.addEventListener('input',function(ev){
  var t=ev.target, k=t&&t.getAttribute&&t.getAttribute('data-lmin');
  if(!k)return;
  var dr=S.ui.tdraft; if(!dr)return;
  dr.mins=dr.mins||{};
  var v=Math.round(num(t.value));
  if(v>0)dr.mins[k]=v; else delete dr.mins[k];
  dr.dirty=true;
});
ACT.tSave=function(){
  if(!canWrite())return;
  var dr=S.ui.tdraft;
  if(!dr)return;
  var date=dr.date;
  if(date>today()){toast('لا يمكن تسجيل التفقد لأيام قادمة.');return;}
  if(tattPast(date)){toast('انتهت المدة المسموح بها لتعديل هذا اليوم ('+tattMyDays()+' أيام سابقة).');return;}
  var m={};
  Object.keys(dr.marks).forEach(function(k){if(dr.marks[k])m[k]=dr.marks[k];});
  if(!Object.keys(m).length){toast('لم تسجّل حضور أي معلم بعد.');return;}
  dr.mins=dr.mins||{}; dr.early=dr.early||{};
  var bad=Object.keys(m).filter(function(k){
    return m[k]==='l'&&!(Math.round(num(dr.mins[k]))>=1)&&(dr.base||{})[k]!=='l';
  });
  if(bad.length){toast('أدخل عدد دقائق التأخر للمعلم: '+tName(bad[0])+(bad.length>1?' وغيره':''));return;}
  var big=Object.keys(m).filter(function(k){return m[k]==='l'&&Math.round(num(dr.mins[k]))>600;});
  if(big.length){toast('دقائق التأخر لا تتجاوز 600 للمعلم: '+tName(big[0]));return;}
  var eb=Object.keys(m).filter(function(k){
    var e=dr.early[k]; if(!e||(m[k]!=='p'&&m[k]!=='l'))return false;
    return String(e.reason||'').trim().length<3||(e.mins!==''&&!(num(e.mins)>=1&&num(e.mins)<=600));
  });
  if(eb.length){toast('أدخل سبب الخروج المبكر (3 أحرف على الأقل) ودقائق صحيحة للمعلم: '+tName(eb[0]));return;}
  var ps=[Data.mergeMarks('tattendance',date,m)];
  var have={}; (S.tlate||[]).forEach(function(r){have[r.id]=r;});
  Object.keys(m).forEach(function(k){
    var id=date+'_'+k, n=m[k]==='l'?Math.round(num(dr.mins[k])):0, e=(m[k]==='p'||m[k]==='l')?dr.early[k]:null;
    if(n>=1||e){
      var doc={date:date,teacherId:k,mins:n,by:lvMe(),createdBy:lvMe(),ts:Date.now()};
      if(e){doc.earlyReason=String(e.reason).trim();doc.earlyMins=e.mins===''?0:Math.round(num(e.mins));}
      var ex=have[id];
      if(ex&&num(ex.mins)===n&&(ex.earlyReason||'')===(doc.earlyReason||'')&&num(ex.earlyMins)===num(doc.earlyMins||0))return;   /* لا تغيير */
      ps.push(Data.put('tlate',id,doc));
    }else if(have[id])ps.push(Data.del('tlate',id));
  });
  Promise.all(ps).then(function(){
    dr.dirty=false;
    dr.base=Object.assign({},dr.marks);
    toast('حُفظ تفقد المعلمين بتاريخ '+date);
    render();
  },function(e){toast(errMsg(e));});
};

/* ---------- إحصائية حضور المعلمين (للمشرفين) ---------- */
document.addEventListener('change',function(ev){
  var t=ev.target, k=t&&t.getAttribute&&t.getAttribute('data-lvs');
  if(!k)return;
  if(k==='from')S.ui.tsFrom=t.value; else S.ui.tsTo=t.value;
  render();
});
ACT.lvStPreset=function(d){
  var to=today();
  S.ui.tsTo=to;
  S.ui.tsFrom=d.k==='m'?to.slice(0,8)+'01':lvShift(to,-(Number(d.k)-1));
  render();
};
function lvStatsData(){
  var to=S.ui.tsTo||today(), from=S.ui.tsFrom||(to.slice(0,8)+'01');
  if(from>to){var x=from;from=to;to=x;}
  var list=(S.teachers||[]).filter(function(t){
    return t.status!=='موقوف'&&(!S.ui.tctr||t.centerId===S.ui.tctr);
  }).sort(function(a,b){return a.name<b.name?-1:1;});
  var st={}; list.forEach(function(t){st[t.id]={p:0,l:0,a:0,e:0,min:0,ea:0,eaMin:0};});
  Object.keys(D.tatt).forEach(function(d){
    if(d<from||d>to)return;
    var m=D.tatt[d];
    list.forEach(function(t){var s=m[t.id]; if(s&&st[t.id][s]!=null)st[t.id][s]++;});
  });
  (S.tlate||[]).forEach(function(r){
    if(r.date<from||r.date>to||!st[r.teacherId])return;
    var mk=(D.tatt[r.date]||{})[r.teacherId];
    if(mk==='l')st[r.teacherId].min+=num(r.mins);
    if(r.earlyReason&&(mk==='p'||mk==='l')){st[r.teacherId].ea++;st[r.teacherId].eaMin+=num(r.earlyMins);}
  });
  var tot={p:0,l:0,a:0,e:0,min:0,ea:0,eaMin:0};
  list.forEach(function(t){Object.keys(tot).forEach(function(k){tot[k]+=st[t.id][k];});});
  return {from:from,to:to,list:list,st:st,tot:tot};
}
function lvRate(s){var n=s.p+s.l+s.a;return n?Math.round((s.p+s.l)/n*100):null;}
function lvStatsHtml(){
  var q=lvStatsData(), tot=q.tot, h='';
  var pendT=(S.leaveReqs||[]).filter(function(r){return r.kind==='teacher'&&r.status==='pending';}).length;
  h+='<div class="card"><div class="lv-hd"><h2>إحصائية حضور المعلمين</h2>'+
    '<button type="button" class="btn" data-act="lvStatsX">'+ico('dl')+'تحميل (Excel)</button></div>'+
    '<div class="lv-dates">'+
      '<div><label class="note" for="lvsF">من تاريخ</label><input id="lvsF" type="date" data-lvs="from" value="'+esc(q.from)+'"></div>'+
      '<div><label class="note" for="lvsT">إلى تاريخ</label><input id="lvsT" type="date" data-lvs="to" value="'+esc(q.to)+'"></div>'+
    '</div>'+
    '<div class="btns" style="margin:8px 0">'+
      '<button type="button" class="btn" data-act="lvStPreset" data-k="m">هذا الشهر</button>'+
      '<button type="button" class="btn" data-act="lvStPreset" data-k="7">آخر 7 أيام</button>'+
      '<button type="button" class="btn" data-act="lvStPreset" data-k="30">آخر 30 يوماً</button>'+
    '</div>';
  var n=tot.l, avg=n?Math.round(tot.min/n):0;
  h+='<div class="lv-sum">'+
    '<div><small>حاضر</small><b>'+tot.p+'</b></div>'+
    '<div><small>متأخر</small><b>'+tot.l+'</b></div>'+
    '<div><small>غائب</small><b>'+tot.a+'</b></div>'+
    '<div><small>بعذر</small><b>'+tot.e+'</b></div>'+
    '<div><small>مجموع دقائق التأخر</small><b>'+tot.min+'</b></div>'+
    '<div><small>متوسط التأخر (دقيقة)</small><b>'+avg+'</b></div>'+
    '<div><small>خروج مبكر</small><b>'+tot.ea+'</b></div>'+
    '<div><small>دقائق الخروج المبكر</small><b>'+tot.eaMin+'</b></div>'+
  '</div>';
  if(pendT)h+='<p class="note" style="margin-top:10px"><span>طلبات إجازة بانتظار القرار:</span> <b>'+pendT+'</b> '+
    '<button type="button" class="btn" data-act="nav" data-v="leavereq">فتح الطلبات</button></p>';
  h+='</div>';
  if(!q.list.length)return h+'<div class="card">'+emptyBox('لا يوجد معلمون')+'</div>';
  h+='<div class="card">'+q.list.map(function(t){
    var s=q.st[t.id], r=lvRate(s), tt=s.p+s.l+s.a;
    return '<div class="lv-item"><div class="lv-top"><b>'+esc(t.name)+'</b>'+
      '<span class="pill '+(r==null?'':r>=90?'good':r>=75?'warn':'bad')+'">'+(r==null?'—':r+'%')+'</span></div>'+
      (tt?'<div class="lvbar" aria-hidden="true"><i style="width:'+(s.p/tt*100)+'%;background:var(--good)"></i>'+
        '<i style="width:'+(s.l/tt*100)+'%;background:var(--amber)"></i><i style="width:'+(s.a/tt*100)+'%;background:var(--bad)"></i></div>':'')+
      '<div class="lv-chips">'+
        '<span class="chip ok"><span>حاضر</span> <b>'+s.p+'</b></span>'+
        '<span class="chip warn"><span>متأخر</span> <b>'+s.l+'</b></span>'+
        '<span class="chip"><span>دقائق التأخر</span> <b>'+s.min+'</b></span>'+
        (s.ea?'<span class="chip warn"><span>خروج مبكر</span> <b>'+s.ea+'</b>'+(s.eaMin?' <small>('+s.eaMin+' د)</small>':'')+'</span>':'')+
        '<span class="chip"><span>غائب</span> <b>'+s.a+'</b></span>'+
        '<span class="chip"><span>بعذر</span> <b>'+s.e+'</b></span>'+
        (function(){var q=pnScore(t.id);return q.has?'<span class="chip"><span>التزام الحصص</span> <b>'+q.score+'</b></span>':'';})()+
      '</div></div>';
  }).join('')+
  '<p class="note" style="margin-top:10px">نسبة الحضور = (حاضر + متأخر) ÷ (حاضر + متأخر + غائب)، ولا تُحتسب أيام «بعذر».</p></div>';
  return h;
}
ACT.lvStatsX=function(){
  var q=lvStatsData();
  if(!q.list.length){toast('لا يوجد معلمون.');return;}
  downloadXlsx(lvT('إحصائية حضور المعلمين'),[{
    name:lvT('حضور المعلمين'),
    head:[lvT('المعلم'),lvT('حاضر'),lvT('متأخر'),lvT('دقائق التأخر'),lvT('خروج مبكر'),lvT('دقائق الخروج المبكر'),lvT('غائب'),lvT('بعذر'),lvT('نسبة الحضور')],
    rows:q.list.map(function(t){
      var s=q.st[t.id], r=lvRate(s);
      return [t.name,s.p,s.l,s.min,s.ea,s.eaMin,s.a,s.e,r==null?'':r+'%'];
    })
  }]);
};

/* ---------- الإشعارات ---------- */
function lvNotifs(){
  var out=[], tid=myTeacherId(), sid=ed_sid();
  function rd(id){return (S.notifications||[]).some(function(n){return n.id===id&&n.readAt;});}
  (S.leaveReqs||[]).forEach(function(r){
    var ds=lvIso(r.ts||Date.now()), id;
    if(lvCanDecide(r)&&myLevel()>=2){
      id='lv_p_'+r.id;
      out.push({id:id,kind:'إجازة',title:'طلب إجازة جديد من '+lvName(r),desc:r.reason||'',
        link:{act:'nav',v:'leavereq'},date:ds,read:rd(id)});
    }
    var mine=(r.kind==='student'&&!!sid&&r.studentId===sid&&myLevel()<2)||
             (r.kind==='teacher'&&!!tid&&r.teacherId===tid&&myRole()==='teacher');
    if(mine&&r.status!=='pending'){
      id='lv_d_'+r.id+'_'+r.status;
      out.push({id:id,kind:'إجازة',title:r.status==='approved'?'تمت الموافقة على طلب إجازتك':'رُفض طلب إجازتك',
        desc:r.decisionNote||'',link:{act:'nav',v:myLevel()<2?'portal':'leavereq'},date:lvIso(r.decidedAt||r.ts||Date.now()),read:rd(id)});
    }
  });
  if(myRole()==='teacher'&&tid){
    (S.leaveReqs||[]).forEach(function(r){
      if(r.kind==='teacher'&&r.status==='approved'&&r.subId===tid&&(r.to||r.from)>=today()){
        var id='lv_s_'+r.id;
        out.push({id:id,kind:'إجازة',title:'كُلّفت بالإنابة عن '+tName(r.teacherId),desc:r.from+((r.to&&r.to!==r.from)?' – '+r.to:''),
          link:{act:'nav',v:'sessions'},date:lvIso(r.decidedAt||r.ts||Date.now()),read:rd(id)});
      }
    });
  }
  return out;
}
var __lv_cn=computeNotifs;
computeNotifs=function(){
  var out=__lv_cn.apply(this,arguments);
  try{ out=out.concat(lvNotifs()); }catch(e){ console.error('lv notif',e); }
  return out;
};

/* ---------- ربط العذر المعتمد بغياب الطالب: لا خصم ولا تنبيه لولي الأمر ---------- */
var __lv_mq=msgQueue;
msgQueue=function(){
  var items=__lv_mq.apply(this,arguments);
  return items.filter(function(it){
    if(it.kind!=='غياب')return true;
    var m=/^absent_([^_]+)_(.+)$/.exec(it.key||'');
    return !(m&&lvStuExcused(m[2],m[1]));
  });
};

/* ---------- ظهور الصفحة في القوائم + بوابة الطالب ---------- */
(function(){
  if(!NAV.some(function(n){return n[0]==='leavereq';})){
    var i=NAV.map(function(n){return n[0];}).indexOf('editreq');
    NAV.splice(i<0?NAV.length:i+1,0,['leavereq','طلبات الإجازة والأعذار','الأعذار','att','الحلقة والتعليم']);
  }
  ED_MENU.forEach(function(g){
    if(g.h==='الحلقة والتعليم'&&!g.items.some(function(x){return x[0]==='leavereq';})){
      var j=g.items.map(function(x){return x[0];}).indexOf('editreq');
      g.items.splice(j<0?g.items.length:j+1,0,['leavereq','طلبات الإجازة والأعذار']);
    }
  });
})();
var __lv_vp=VIEWS.portal;
VIEWS.portal=function(){
  var h=__lv_vp.apply(this,arguments);
  try{
    var r=myRole();
    if(r==='student'||r==='parent'){
      var card=lvStuCard(), i=h.indexOf('<div class="card ed-card">');
      h=i>=0?h.slice(0,i)+card+h.slice(i):h+card;
    }
  }catch(e){ console.error('lv portal',e); }
  return h;
};

