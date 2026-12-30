/* ============================================================
   HQ — الحلقة عند إضافة الطالب، التوزيع التلقائي من Excel، استيراد/تصدير المراكز،
        قائمة طلاب الحلقة مع الأعمار، وإحصائية حصص المعلم
   ============================================================ */
function hqNorm(s){
  return String(s||'').replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي')
    .replace(/\s+/g,' ').trim().toLowerCase();
}
function hqCenterName(id){var c=id&&find('centers',id);return c?c.name:'';}

/* ---------- تاريخ الميلاد من Excel (رقم تسلسلي / نص بصيغ مختلفة) ---------- */
function impDate(v){
  if(v==null||v==='')return '';
  if(typeof v==='number'&&v>20000&&v<80000)return lvIso(Math.round((v-25569)*864e5));
  var s=String(v).trim().replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);});
  var m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s);
  if(m)return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
  m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s);
  if(m)return m[3]+'-'+pad(+m[2])+'-'+pad(+m[1]);
  return s;
}
/* ---------- العمر من تاريخ الميلاد ---------- */
function hqAge(birth){
  var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(birth||'').trim());
  if(!m)return null;
  var t=today().split('-').map(Number), y=t[0]-(+m[1]), mo=t[1]-(+m[2]), d=t[2]-(+m[3]);
  if(d<0)mo--;
  if(mo<0){y--;mo+=12;}
  if(y<0||y>120)return null;
  return {y:y,m:mo};
}
function hqFit(s,ha){
  var a=hqAge(s.birth), n=cuLevelNum(ha);
  if(!a||!n||cuAgeFits(n,a.y))return '';
  return '<span class="pill warn" title="'+esc(cuLevelForAge(a.y))+'"><span>المستوى المقترح</span> '+cuLevelForAge(a.y)+'</span>';
}
/* العمر الحالي نصاً (يُحسب من تاريخ الميلاد وتاريخ اليوم، فيتغير بمرور الزمن) */
function ageLabel(birth){
  var a=hqAge(birth); if(!a)return '';
  var ys=a.y, ms=a.m, out=[];
  if(ys>=1)out.push(ys===1?'سنة':(ys===2?'سنتان':(ys<=10?ys+' سنوات':ys+' سنة')));
  if(ms>0||ys<1)out.push(ms===0?'أقل من شهر':(ms===1?'شهر':(ms===2?'شهران':(ms<=10?ms+' أشهر':ms+' شهراً'))));
  return out.join(' و');
}
function hqAgeHtml(birth){
  var a=hqAge(birth);
  if(!a)return '<span class="note">لا يوجد تاريخ ميلاد</span>';
  return a.y>=1?'<b>'+a.y+'</b> <span>سنة</span>':'<b>'+a.m+'</b> <span>شهر</span>';
}

/* ---------- الحلقات في نموذج الطالب ---------- */
function hqHalaqaOpts(){
  var Y=[['','بدون حلقة (تُحدَّد لاحقاً)']];
  (S.halaqat||[]).slice().sort(function(a,b){return a.name<b.name?-1:1;}).forEach(function(h){
    Y.push([h.id,h.name+' — '+(hqCenterName(h.centerId)||'—')+' — '+(h.teacherId?tName(h.teacherId):'—')]);
  });
  return Y;
}
function hqStuValues(v,s){
  var o=Object.assign({},v);
  if(s){
    var e=S.enrollments.filter(function(x){return x.studentId===s.id&&x.year===curYear();})[0];
    o.halaqaId=(e&&e.halaqaId)||'';
  }else o.halaqaId='';
  var _h=o.halaqaId?find('halaqat',o.halaqaId):null;
  o.levelInfo=_h?(_h.level||'— (لم يُحدَّد مستوى للحلقة)'):'— (اختر الحلقة)';
  return o;
}
function hqEnrollData(sid,gender,ha){
  var st=S.settings||{};
  return {studentId:sid,year:curYear(),status:'نشط',centerId:ha.centerId||'',halaqaId:ha.id,teacherId:ha.teacherId||'',
    level:ha.level||'',stage:(st.stages&&st.stages[0])||'الابتدائية',section:(st.sections&&st.sections[0])||'أ',
    shift:SHIFTS[gender==='أنثى'?1:0]||SHIFTS[0],date:today()};
}
function hqEnsureEnroll(sid,stu,hid){
  if(!hid)return Promise.resolve();
  var ha=find('halaqat',hid);
  if(!ha)return Promise.resolve();
  var ex=S.enrollments.filter(function(x){return x.studentId===sid&&x.year===curYear();})[0];
  if(ex){
    if(ex.halaqaId===hid)return Promise.resolve();
    var log=(ex.levelLog||[]).slice();
    if((ex.level||'')!==(ha.level||''))log.push({from:ex.level||'',to:ha.level||'',date:today()});
    var mv=(ex.moves||[]).concat([{from:ex.halaqaId||'',to:hid,date:today(),by:lvMyName()}]);
    return Data.put('enrollments',ex.id,Object.assign({},ex,{moves:mv,halaqaId:hid,centerId:ha.centerId||ex.centerId||'',
      teacherId:ha.teacherId||ex.teacherId||'',level:ha.level||ex.level||'',levelLog:log,status:'نشط'}));
  }
  return Data.put('enrollments',uid(),hqEnrollData(sid,stu.gender,ha));
}
function hqEnrollBatch(q){
  if(!q||!q.length)return Promise.resolve();
  var items=[];
  q.forEach(function(t){
    var ha=find('halaqat',t[1]); if(!ha)return;
    items.push({id:uid(),data:hqEnrollData(t[0],t[2].gender,ha)});
  });
  return batchPut('enrollments',items);
}

/* ---------- استيراد/تصدير المراكز ---------- */
IMP_DEFS.centers={
  label:'المراكز',
  headers:['اسم المركز','المنطقة','الحي / العنوان','ملاحظات'],
  sample:['مركز الحي الشمالي','منطقة دمشق','حي المزة',''],
  fieldMap:{'اسم المركز':'name','المركز':'name','الاسم':'name','المنطقة':'region','الحي / العنوان':'area','الحي':'area','العنوان':'area','ملاحظات':'notes'},
  build:function(r){
    var x={name:String(r.name||'').trim(),area:String(r.area||'').trim(),notes:String(r.notes||'').trim()};
    if(!x.name)return {err:'الاسم مفقود'};
    var rn=String(r.region||'').trim();
    if(!rn)return {err:'المنطقة مفقودة'};
    var rg=(S.regions||[]).filter(function(g){return hqNorm(g.name)===hqNorm(rn);})[0];
    if(!rg)return {err:'المنطقة «'+rn+'» غير موجودة'};
    x.regionId=rg.id;
    return {ok:x};
  }
};
ACT.exportCentersXlsx=function(){
  if(!S.centers.length){toast('لا توجد مراكز لتصديرها.');return;}
  var rows=S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;}).map(function(c){
    var st=computeCenterStats(c.id), r=c.regionId&&D.rMap[c.regionId];
    return [c.name,r?r.name:'',c.area||'',c.notes||'',st.halaqat,st.teachers,st.students];
  });
  downloadXlsx(lvT('المراكز')+'-'+today(),[{name:lvT('المراكز'),
    head:[lvT('اسم المركز'),lvT('المنطقة'),lvT('الحي / العنوان'),lvT('ملاحظات'),lvT('الحلقات'),lvT('المعلمون'),lvT('الطلاب')],
    rows:rows}]);
};

/* ---------- بطاقات الحلقات + عدد الطلاب ---------- */
function hqRoster(hid){
  var Y=curYear();
  return S.enrollments.filter(function(e){return e.halaqaId===hid&&e.year===Y&&e.status==='نشط';})
    .map(function(e){return find('students',e.studentId);}).filter(Boolean)
    .sort(function(a,b){return a.name<b.name?-1:1;});
}
function hqCards(hs,canManage){
  return hs.map(function(x){
    var n=hqRoster(x.id).length;
    return '<div class="lv-item"><div class="lv-top">'+
      '<button type="button" class="hq-name" data-act="hqOpen" data-id="'+esc(x.id)+'">'+esc(x.name)+'</button>'+
      '<span class="pill '+((x.capacity&&n>=num(x.capacity))?'bad':'acc')+' hq-cnt"><b>'+n+(x.capacity?' / '+num(x.capacity):'')+'</b> <span>طالب</span></span></div>'+
      '<div class="lv-dec">'+esc(hqCenterName(x.centerId)||'—')+' · '+esc(chRegName(((find('centers',x.centerId))||{}).regionId)||'—')+' · '+esc(x.teacherId?tName(x.teacherId):'—')+
        (x.level?' · '+esc(x.level):'')+(x.ex?' · <span>بيانات تجريبية</span>':'')+'</div>'+
      pnSchedLine(x)+sbChip(x)+
      (canManage?'<div class="lv-dec lv-acts">'+
        '<button type="button" class="btn sm" data-act="pnSched" data-id="'+esc(x.id)+'">'+ico('clock')+'جدول الحصص</button>'+
        '<button type="button" class="btn sm" data-act="hqLevelUp" data-id="'+esc(x.id)+'" title="رفع مستوى هذه الحلقة مستوى واحداً">'+ico('star')+'رفع المستوى</button>'+
        '<button type="button" class="ibtn" data-act="editHalaqa" data-id="'+esc(x.id)+'" aria-label="تعديل">'+ico('edit')+'</button>'+
        '<button type="button" class="ibtn" data-act="delHalaqa" data-id="'+esc(x.id)+'" aria-label="حذف">'+ico('trash')+'</button></div>':'')+
    '</div>';
  }).join('');
}
ACT.hqOpen=function(d){
  var ha=find('halaqat',d.id);
  if(!ha)return;
  M.push({
    title:ha.name,
    wide:1,
    body:function(){
      var list=hqRoster(ha.id), noBirth=0, sum=0, cnt=0;
      list.forEach(function(s){var a=hqAge(s.birth);if(a){sum+=a.y+a.m/12;cnt++;}else noBirth++;});
      var avg=cnt?Math.round(sum/cnt*10)/10:null;
      var h='<div class="lv-sum">'+
        '<div><small>عدد الطلاب</small><b>'+list.length+'</b></div>'+
        '<div><small>متوسط العمر (سنة)</small><b>'+(avg==null?'—':avg)+'</b></div>'+
        (ha.capacity?'<div><small>سعة الحلقة</small><b>'+list.length+' / '+num(ha.capacity)+'</b></div>':'')+'</div>'+
        '<div class="lv-dec"><b>المنطقة:</b> '+esc(chRegName(((find('centers',ha.centerId))||{}).regionId)||'—')+' · <b>المركز:</b> '+esc(hqCenterName(ha.centerId)||'—')+'</div>'+
        '<div class="lv-dec"><b>المعلم:</b> '+esc(ha.teacherId?tName(ha.teacherId):'—')+
          (ha.level?' · <b>المستوى:</b> '+esc(ha.level):'')+'</div>';
      if(!list.length)return h+'<p class="note" style="margin-top:12px">لا يوجد طلاب في هذه الحلقة بعد.</p>';
      h+='<div style="margin-top:10px">'+list.map(function(s,i){
        return '<div class="hq-row"><div><b>'+(i+1)+'. '+esc(s.name)+'</b>'+
          (s.birth?'<small>'+esc(s.birth)+'</small>':'')+'</div>'+
          '<span class="pill">'+hqAgeHtml(s.birth)+'</span>'+hqFit(s,ha)+'</div>';
      }).join('')+'</div>';
      if(noBirth)h+='<p class="note" style="margin-top:10px"><b>'+noBirth+'</b> <span>طالب بلا تاريخ ميلاد</span></p>';
      return h;
    }
  });
};

/* ---------- إحصائية حصص المعلم (يفتحها المشرف بالضغط على اسم المعلم) ---------- */
ACT.tpScope=function(d){S.ui.tpScope=d.k;M.draw();};
function hqTeacherStats(tid,scope){
  var mon=today().slice(0,7);
  var rows=(S.sessions||[]).filter(function(s){
    return s.teacherId===tid&&(scope!=='month'||String(s.date||'').slice(0,7)===mon);
  });
  var o={total:rows.length,open:0,closed:0,sched:0,canc:0,auto:0,rows:rows};
  rows.forEach(function(s){
    if(s.status==='جارية')o.open++;
    else if(s.status==='تمت'||s.status==='مغلقة'){o.closed++;if(s.closedBy==='auto')o.auto++;}
    else if(s.status==='مجدولة')o.sched++;
    else if(s.status==='ملغاة')o.canc++;
  });
  return o;
}
ACT.tOpen=function(d){
  var t=find('teachers',d.id);
  if(!t||!isAtLeast(3))return;
  S.ui.tpScope='all';
  M.push({
    title:t.name,
    wide:1,
    body:function(){
      var sc=S.ui.tpScope||'all', q=hqTeacherStats(t.id,sc);
      var h='<div class="lv-dec">'+esc(t.specialty||'')+(t.centerId?(t.specialty?' · ':'')+esc(hqCenterName(t.centerId)):'')+'</div>'+
        '<div class="tabs" role="group" aria-label="الفترة" style="margin:8px 0">'+
        '<button type="button" data-act="tpScope" data-k="all" aria-pressed="'+(sc==='all')+'">كل الحصص</button>'+
        '<button type="button" data-act="tpScope" data-k="month" aria-pressed="'+(sc==='month')+'">هذا الشهر</button></div>'+
        '<div class="lv-sum">'+
          '<div><small>حصص مفتوحة</small><b style="color:var(--good)">'+q.open+'</b></div>'+
          '<div><small>حصص مغلقة</small><b>'+q.closed+'</b></div>'+
          '<div><small>حصص مجدولة</small><b>'+q.sched+'</b></div>'+
          '<div><small>حصص ملغاة</small><b>'+q.canc+'</b></div>'+
          '<div><small>إجمالي الحصص</small><b>'+q.total+'</b></div></div>';
      h+=pnScoreHtml(t.id);
      if(q.auto)h+='<p class="note" style="margin-top:8px"><b>'+q.auto+'</b> <span>حصة أُغلقت تلقائياً لأنها نُسيت مفتوحة</span></p>';
      if(!q.total)return h+'<p class="note" style="margin-top:12px">لا توجد حصص لهذا المعلم في هذه الفترة.</p>';
      var last=q.rows.slice().sort(function(a,b){
        return String(b.date||'').localeCompare(String(a.date||''))||((b.openedAt||0)-(a.openedAt||0));
      }).slice(0,8);
      h+='<h3 style="margin:14px 0 6px">آخر الحصص</h3>'+last.map(function(s){
        var nm='';try{nm=ed_sessNames(s);}catch(e){}
        var cl=s.status==='جارية'?'good':(s.status==='ملغاة'?'bad':(s.status==='مجدولة'?'warn':''));
        return '<div class="hq-row"><div><b>'+esc(s.date||'')+'</b><small>'+esc(nm||s.title||'')+'</small></div>'+
          '<span class="pill '+cl+'">'+esc(s.status||'')+'</span></div>';
      }).join('');
      return h;
    }
  });
};

/* ============================================================
   CH — سلسلة الربط: الطالب ← الحلقة ← المعلم ← المركز ← المنطقة
   الحلقة هي المرجع: منها يُشتق المعلم والمركز، ومن المركز تُشتق المنطقة.
   ============================================================ */
function chOf(e){
  var ha=e&&e.halaqaId?find('halaqat',e.halaqaId):null;
  var tid=(ha&&ha.teacherId)||(e&&e.teacherId)||'';
  var cid=(ha&&ha.centerId)||(e&&e.centerId)||'';
  var c=cid?find('centers',cid):null;
  return {ha:ha,tid:tid,cid:cid,rid:(c&&c.regionId)||''};
}
function chRegName(id){var r=id&&find('regions',id);return r?r.name:'';}
/* تسجيل الطالب في السنة الحالية (النشط أولاً) */
function chCur(sid){
  var Y=curYear();
  var l=S.enrollments.filter(function(e){return e.studentId===sid&&e.year===Y;});
  return l.filter(function(e){return e.status==='نشط';})[0]||l[0]||null;
}
function chCell(s){
  var e=chCur(s.id);
  if(!e)return '<span class="note">لم يُسجَّل</span>';
  var c=chOf(e);
  if(!c.ha)return '<span class="pill warn">بلا حلقة</span>';
  var parts=[c.tid?tName(c.tid):'',hqCenterName(c.cid),chRegName(c.rid)].filter(Boolean);
  return '<b>'+esc(c.ha.name)+'</b><span class="sub">'+esc(parts.join(' · '))+'</span>';
}

/* ---------- فلاتر الطلاب: منطقة ← مركز ← حلقة ---------- */
function chByName(a,b){return a.name<b.name?-1:1;}
function chFilterState(){
  var u=S.ui;
  var regs=(S.regions||[]).slice().sort(chByName);
  if(u.sreg&&!regs.some(function(r){return r.id===u.sreg;}))u.sreg='';
  var cens=(S.centers||[]).filter(function(c){return !u.sreg||c.regionId===u.sreg;}).sort(chByName);
  if(u.scen&&!cens.some(function(c){return c.id===u.scen;}))u.scen='';
  var has=(S.halaqat||[]).filter(function(h){
    if(u.scen)return h.centerId===u.scen;
    if(u.sreg){var c=find('centers',h.centerId);return !!c&&c.regionId===u.sreg;}
    return true;
  }).sort(chByName);
  if(u.shal&&u.shal!=='__none'&&!has.some(function(h){return h.id===u.shal;}))u.shal='';
  return {regs:regs,cens:cens,has:has};
}
function chFilterHtml(){
  var f=chFilterState(), u=S.ui, h='';
  if(f.regs.length>1)h+='<select id="sreg" '+bindAttr('sreg')+' aria-label="المنطقة">'+
    selOpts(f.regs.map(function(r){return [r.id,r.name];}),u.sreg||'','كل المناطق')+'</select>';
  if(f.cens.length>1)h+='<select id="scen" '+bindAttr('scen')+' aria-label="المركز">'+
    selOpts(f.cens.map(function(c){return [c.id,c.name];}),u.scen||'','كل المراكز')+'</select>';
  if(f.has.length)h+='<select id="shal" '+bindAttr('shal')+' aria-label="الحلقة">'+
    selOpts([['__none','بدون حلقة']].concat(f.has.map(function(x){return [x.id,x.name];})),u.shal||'','كل الحلقات')+'</select>';
  return h;
}
function chMatch(s){
  var u=S.ui;
  if(!u.sreg&&!u.scen&&!u.shal)return true;
  var e=chCur(s.id);
  if(u.shal==='__none')return !e||!e.halaqaId;
  if(!e)return false;
  var c=chOf(e);
  if(u.shal&&(!c.ha||c.ha.id!==u.shal))return false;
  if(u.scen&&c.cid!==u.scen)return false;
  if(u.sreg&&c.rid!==u.sreg)return false;
  return true;
}

/* ---------- فحص سلامة الربط ---------- */
function chIssues(){
  var Y=curYear();
  var act=S.enrollments.filter(function(e){return e.year===Y&&e.status==='نشط';});
  var I={noHalaqa:[],lostHalaqa:[],drift:[],haNoTeacher:[],haNoCenter:[],haLostTeacher:[],cenNoRegion:[],acceptedNoEnroll:[],teacherElsewhere:[],ageMismatch:[]};
  var hasHalaqat=S.halaqat.length>0;
  act.forEach(function(e){
    if(!e.halaqaId){if(hasHalaqat)I.noHalaqa.push(e);return;}
    var ha=find('halaqat',e.halaqaId);
    if(!ha){I.lostHalaqa.push(e);return;}
    if((ha.teacherId||'')!==(e.teacherId||'')||(ha.centerId||'')!==(e.centerId||''))I.drift.push(e);
  });
  S.halaqat.forEach(function(h){
    if(!h.teacherId)I.haNoTeacher.push(h);
    else{
      var t=find('teachers',h.teacherId);
      if(!t)I.haLostTeacher.push(h);
      else if(t.centerId&&h.centerId&&t.centerId!==h.centerId)I.teacherElsewhere.push(h);
    }
    if(!h.centerId||!find('centers',h.centerId))I.haNoCenter.push(h);
  });
  act.forEach(function(e){
    var ha=e.halaqaId&&find('halaqat',e.halaqaId), st=find('students',e.studentId), a=st&&hqAge(st.birth), n=cuLevelNum(ha);
    if(a&&n&&!cuAgeFits(n,a.y))I.ageMismatch.push(e);
  });
  S.centers.forEach(function(c){if(!c.regionId||!find('regions',c.regionId))I.cenNoRegion.push(c);});
  var enrolled={};act.forEach(function(e){enrolled[e.studentId]=1;});
  if(hasHalaqat)S.students.forEach(function(s){if(s.status==='مقبول'&&!enrolled[s.id])I.acceptedNoEnroll.push(s);});
  I.fixable=I.drift.length;
  I.blocking=I.noHalaqa.length+I.lostHalaqa.length+I.drift.length+I.haNoTeacher.length+I.haNoCenter.length+
             I.haLostTeacher.length+I.cenNoRegion.length+I.acceptedNoEnroll.length;
  return I;
}
function chNames(list,fn){
  var n=list.slice(0,12).map(fn).filter(Boolean).map(esc).join('، ');
  return n+(list.length>12?' …':'');
}
function chRow(label,list,fn,kind){
  if(!list.length)return '<div class="hq-row"><div><b>'+label+'</b></div><span class="pill good">✓ 0</span></div>';
  return '<div class="hq-row"><div><b>'+label+'</b><small>'+chNames(list,fn)+'</small></div>'+
    '<span class="pill '+(kind||'bad')+'">'+list.length+'</span></div>';
}
ACT.chCheck=function(){
  if(!isAtLeast(3))return;
  M.push({
    title:'فحص ربط الطلاب بالحلقات',
    wide:1,
    body:function(){
      var I=chIssues();
      var sn=function(e){var s=find('students',e.studentId);return s?s.name:'';};
      var h='<p class="note">السلسلة: <b>الطالب</b> ← <b>الحلقة</b> ← <b>المعلم</b> ← <b>المركز</b> ← <b>المنطقة</b>. الحلقة هي المرجع، ومنها يُحدَّد معلم الطالب ومركزه ومنطقته.</p>';
      if(!I.blocking&&!I.teacherElsewhere.length)h+='<div class="card" style="margin-top:10px"><b style="color:var(--good)">✓</b> <span>الربط سليم، لا توجد مشكلات.</span></div>';
      h+='<div style="margin-top:10px">'+
        chRow('طلاب نشطون بلا حلقة',I.noHalaqa,sn)+
        chRow('تسجيلات حلقتها محذوفة',I.lostHalaqa,sn)+
        chRow('تسجيلات معلمها أو مركزها لا يطابق حلقتها',I.drift,sn)+
        chRow('طلاب مقبولون بلا تسجيل هذه السنة',I.acceptedNoEnroll,function(s){return s.name;})+
        chRow('حلقات بلا معلم',I.haNoTeacher,function(x){return x.name;})+
        chRow('حلقات معلمها غير موجود',I.haLostTeacher,function(x){return x.name;})+
        chRow('حلقات بلا مركز',I.haNoCenter,function(x){return x.name;})+
        chRow('مراكز بلا منطقة',I.cenNoRegion,function(x){return x.name;})+
        chRow('طلاب عمرهم لا يناسب مستوى حلقتهم (تنبيه)',I.ageMismatch,sn,'warn')+
        chRow('حلقات معلمها من مركز آخر (تنبيه)',I.teacherElsewhere,function(x){return x.name;},'warn')+
      '</div>';
      if(I.fixable)h+='<div class="mact" style="margin-top:14px"><button type="button" class="btn pri" data-act="chFix">إصلاح تلقائي ('+I.fixable+')</button></div>'+
        '<p class="note">يُعيد الإصلاح ضبط معلم ومركز كل تسجيل ليطابق حلقته.</p>';
      return h;
    }
  });
};
ACT.chFix=function(){
  if(!isAtLeast(3)||!canWrite())return;
  var I=chIssues(), items=[];
  I.drift.forEach(function(e){
    var ha=find('halaqat',e.halaqaId); if(!ha)return;
    var d=Object.assign({},e,{teacherId:ha.teacherId||'',centerId:ha.centerId||''});
    var id=d.id; delete d.id;
    items.push({id:id,data:d});
  });
  if(!items.length){toast('لا يوجد ما يُصلَح تلقائياً.');return;}
  batchPut('enrollments',items).then(function(){
    toast('تم إصلاح '+items.length+' تسجيل');
    M.draw();
  },function(e){toast(errMsg(e));});
};
function chBadge(){
  try{
    if(!isAtLeast(3))return '';
    var n=chIssues().blocking;
    return n?'<span class="pill bad" style="margin-inline-start:6px">'+n+'</span>':'';
  }catch(e){return '';}
}

function chExport(s){
  var e=chCur(s.id); if(!e)return ['','','',''];
  var c=chOf(e);
  return [c.ha?c.ha.name:'',c.tid?tName(c.tid):'',hqCenterName(c.cid),chRegName(c.rid)];
}

/* ============================================================
   PN — منهاج المستويات (من ملفي المنهاج) + جدول الحصص الذي يحدده مشرف المركز
        + تقييم التزام المعلم بوقت إدخال الحصص
   ============================================================ */
var CU_PLAN={'3':'ثلاثة أيام أسبوعياً','5':'خمسة أيام أسبوعياً (صيفاً)'};
var CU_PERIOD=[['الفترة الأولى',20],['الفترة الثانية',40],['الفترة الثالثة',90]];
var CU_DAYN=['اليوم الأول','اليوم الثاني','اليوم الثالث','اليوم الرابع','اليوم الخامس'];
var CU_STAGE={1:'المرحلة الأولى: الطفولة المتأخرة (7–9 سنوات)',2:'المرحلة الثانية: الصبا (10–13 سنة)',3:'المرحلة الثالثة: الشباب (14 سنة فما فوق)'};
var CURR;
(function(){
  var N=['نشاط'], I='متابعات فردية حسب خطة الطالب', F='متابعات فردية لكتاب تعلم اللغة';
  var T='تلقين الرشيدي', NB='نبي قدوتي الحسنة', NBL='نبي قدوتي الحسنة (محبة الصغار للنبي ﷺ)', W='تعليم كتابة اللغة العربية', HK='حكايات السلوك الحسن';
  function R(a){return 'تلاوة المعلم للجزء '+a;}
  var Tj='تجويد المختصر المعين', K1='خلق المسلم الحسنة 1', K2='خلق المسلم الحسنة 2', Tf='تفسير جزء عم', A='الأربعين النووية مع شرح المفردات';
  var Fq1='الفقه الشافعي 1', Fq2='الفقه الشافعي 2', Sr1='سيرة خير البرية 1', Sr2='سيرة خير البرية 2', Sh='صور من حياة الصحابة 1', Tw='تجويد الدرر الثمين', Ad='الآداب الإسلامية للناشئة', Ak='العقيدة الإسلامية';
  CURR={
    1:{age:7,grade:'الصف الأول',
      notes:['التلقين الجماعي لكامل كتاب تعلم اللغة العربية السليمة (الرشيدي).','تعلم كتابة الحروف وكتابة كامل كتاب تعلم اللغة العربية السليمة (الرشيدي).','قراءة الطالب لكتاب اللغة العربية السليمة على معلمه بالمتابعة الفردية في الفترة الثالثة.','كتاب نبي قدوتي الحسنة + كتاب حكايات السلوك الحسن.'],
      d3:[[T,NBL,F],[T,W,F],[T,HK,'نشاط']],
      d5:[[T,NBL,F],[T,W,F],N,[T,HK,F],[T,NB,F]]},
    2:{age:8,grade:'الصف الثاني',
      notes:['التلقين الجماعي بمعدل نصف صفحة سمعياً فقط (جزء عم من الناس إلى النبأ رجوعاً).','إتقان جزء عم من المصحف نظراً بشكل فردي على معلمه في الحصة الثالثة.','حفظ من سورة الناس حتى سورة الليل غيباً في الحصة الثالثة خلال شهر الصيف.','كتاب حب ديني الإسلام 1.'],
      d3:[['تلقين جزء عم','حب ديني الإسلام 1',I],['تلقين جزء عم','حب ديني الإسلام 1',I],['تلقين جزء عم',W,'نشاط']],
      d5:[['تلقين جزء عم','حب ديني الإسلام 1',I],['تلقين جزء عم','حب ديني الإسلام 1',I],N,['تلقين جزء عم',W,I],['تلقين جزء عم','حب ديني الإسلام 1',I]]},
    3:{age:9,grade:'الصف الثالث',
      notes:['التلقين الجماعي بمعدل نصف صفحة سمعياً (جزء تبارك).','إتقان جزء تبارك من المصحف نظراً بشكل فردي على معلمه في الحصة الثالثة.','حفظ من سورة الشمس حتى نهاية جزء عم غيباً في الحصة الثالثة خلال شهر الصيف.','كتاب حب ديني الإسلام 2 + كتاب السيرة النبوية للأطفال.'],
      d3:[['تلقين الجزء 29','حب ديني الإسلام 2',I],['تلقين الجزء 29','حب ديني الإسلام 2',I],['تلقين الجزء 29','نبي الكرام (السيرة النبوية للأطفال)','نشاط']],
      d5:[['تلقين الجزء 29','حب ديني الإسلام 2',I],['تلقين الجزء 29','حب ديني الإسلام 2',I],N,['تلقين الجزء 29','نبي الكرام (السيرة النبوية للأطفال)',I],['تلقين الجزء 29','نبي الكرام (السيرة النبوية للأطفال)',I]]},
    4:{age:10,grade:'الصف الرابع',
      notes:['تلاوة المعلم بمعدل صفحة يومياً: الجزء 4+3+2+1.','كتاب تعلم ديني 7.','نصف كتاب خلق المسلم الحسنة 1 + نصف كتاب تجويد المختصر المعين.'],
      d3:[[R('4+3+2+1'),'تعلم ديني 7',I],[R('4+3+2+1'),'تعلم ديني 7',I],[Tj,K1,'نشاط']],
      d5:[[R('4+3+2+1'),'تعلم ديني 7',I],[R('4+3+2+1'),'تعلم ديني 7',I],N,[Tj,K1,I],[Tj,'تعلم ديني 7',I]]},
    5:{age:11,grade:'الصف الخامس',
      notes:['تلاوة المعلم بمعدل صفحة يومياً: الجزء 8+7+6+5.','كتاب تعلم ديني 8.','تتمة كتاب خلق المسلم الحسنة 1 + تتمة كتاب تجويد المختصر المعين.'],
      d3:[[R('8+7+6+5'),'تعلم ديني 8',I],[R('8+7+6+5'),'تعلم ديني 8',I],[Tj,K1,'نشاط']],
      d5:[[R('8+7+6+5'),'تعلم ديني 8',I],[R('8+7+6+5'),'تعلم ديني 8',I],N,[Tj,K1,I],[Tj,'تعلم ديني 8',I]]},
    6:{age:12,grade:'الصف السادس',
      notes:['تلاوة المعلم بمعدل صفحتين يومياً: الجزء 12+11+10+9.','كتاب تعلم ديني 9.','نصف كتاب خلق المسلم الحسنة 2 + نصف كتاب تفسير جزء عم.','نصف كتاب الأربعين النووية مع شرح المفردات.','يُحدَّد يوم النشاط بالتنسيق بين الطالب والمدرس والمشرف في يوم غير يوم المتابعة.'],
      d3:[[R('12+11+10+9'),'تعلم ديني 9',I],[Tf,'تعلم ديني 9',I],[A,K2,I]],
      d5:[[R('12+11+10+9'),'تعلم ديني 9',I],[Tf,'تعلم ديني 9',I],N,[A,K2,I],[Tf,'تعلم ديني 9',I]]},
    7:{age:13,grade:'الصف السابع',
      notes:['تلاوة المعلم بمعدل صفحتين يومياً: الجزء 16+15+14+13.','كتاب تعلم ديني 10.','تتمة كتاب خلق المسلم الحسنة 2 + تتمة كتاب تفسير جزء عم.','تتمة كتاب الأربعين النووية مع شرح المفردات.','يُحدَّد يوم النشاط بالتنسيق بين الطالب والمدرس والمشرف في يوم غير يوم المتابعة.'],
      d3:[[R('16+15+14+13'),'تعلم ديني 10',I],[Tf,'تعلم ديني 10',I],[A,K2,I]],
      d5:[[R('16+15+14+13'),'تعلم ديني 10',I],[Tf,'تعلم ديني 10',I],N,[A,K2,I],[Tf,'تعلم ديني 10',I]]},
    8:{age:14,grade:'الصف الثامن',
      notes:['تلاوة المعلم بمعدل صفحتين يومياً: الجزء 20+19+18+17.','كتاب سيرة خير البرية 1 + نصف كتاب الفقه الشافعي 1.','نصف كتاب تفسير جزء تبارك + نصف كتاب تجويد الدرر الثمين.','كتاب الآداب الإسلامية للناشئة.'],
      d3:[[R('20+19+18+17'),Fq1,I],['تفسير جزء تبارك 1',Sr1,I],[Tw,Ad,I]],
      d5:[[R('20+19+18+17'),Fq1,I],['تفسير جزء تبارك 1',Sr1,I],N,[Tw,Ad,I],['تفسير جزء تبارك 1',Fq1,I]]},
    9:{age:15,grade:'الصف التاسع',
      notes:['تلاوة المعلم بمعدل صفحتين يومياً: الجزء 24+23+22+21.','تتمة كتاب الفقه الشافعي 1.','نصف كتاب سيرة خير البرية 2 + نصف كتاب صور من حياة الصحابة 1.','تتمة كتاب تفسير جزء تبارك + تتمة كتاب تجويد الدرر الثمين.'],
      d3:[[R('24+23+22+21'),Fq1,I],['تفسير جزء تبارك 2',Sr2,I],[Tw,Sh,I]],
      d5:[[R('24+23+22+21'),Fq1,I],['تفسير جزء تبارك 2',Sr2,I],N,[Tw,Sh,I],[Tw,Fq1,I]]},
    10:{age:16,grade:'الصف العاشر',
      notes:['تلاوة المعلم بمعدل صفحتين يومياً: الجزء 28+27+26+25.','كتاب الفقه الشافعي 2 + كتاب العقيدة الإسلامية.','تتمة كتاب سيرة خير البرية 2 + تتمة كتاب صور من حياة الصحابة 1.'],
      d3:[[R('28+27+26+25'),Fq2,I],[Ak,Sr2,I],[Ak,Sh,I]],
      d5:[[R('28+27+26+25'),Fq2,I],[Ak,Sr2,I],N,[Ak,Sh,I],[Ak,Fq2,I]]}
  };
})();
function cuStageOf(n){return n<=3?1:(n<=7?2:3);}
/* رقم مستوى الحلقة: ترتيبه في قائمة المستويات، وإلا الرقم الوارد في اسمه */
function cuLevelNum(ha){
  if(!ha||!ha.level)return 0;
  var i=levelsList().indexOf(ha.level);
  if(i>=0&&i<10)return i+1;
  var m=/[0-9٠-٩]+/.exec(String(ha.level));
  if(m){var n=parseInt(m[0].replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);}),10);if(n>=1&&n<=10)return n;}
  return 0;
}
/* المستوى المقترح بحسب العمر (من قواعد التوزيع في المنهاج) */
function cuLevelForAge(y){
  if(y<=7)return 1; if(y===8)return 2; if(y===9)return 3;
  if(y>=14)return 8;
  return y-6;
}
function cuAgeFits(levelNum,y){
  if(!levelNum||y==null)return true;
  if(y<=9)return levelNum>=1&&levelNum<=3&&Math.abs(levelNum-cuLevelForAge(y))<=1;
  if(y>=14)return levelNum>=8;
  return levelNum===cuLevelForAge(y);
}

/* ---------- جدول الحصص ---------- */
var PN_DAYS=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var PN_ORDER=[6,0,1,2,3,4,5];
var PN_BASE=70;
function pnDow(d){return new Date(d+'T00:00:00').getDay();}
function pnMin(t){var p=String(t||'').split(':');return (+p[0]||0)*60+(+p[1]||0);}
function pnSched(h){var s=h&&h.sched;return (s&&s.start&&s.days&&s.days.length)?s:null;}
function pnPlanOf(s){return (s&&s.plan==='5')?'5':'3';}
function pnDayIdx(s,date){
  var d=pnDow(date), list=PN_ORDER.filter(function(x){return s.days.indexOf(x)>=0;});
  return list.indexOf(d);
}
function pnDefaultHalaqa(tid){
  var l=(S.halaqat||[]).filter(function(h){return h.teacherId===tid;}).concat(sbFor(tid,today()));
  if(l.length===1)return l[0].id;
  if(!l.length)return '';
  var n=new Date(), now=n.getHours()*60+n.getMinutes(), wd=n.getDay();
  var m=l.filter(function(h){var s=pnSched(h);return s&&s.days.indexOf(wd)>=0&&now>=pnMin(s.start)-30&&now<=pnMin(s.start)+num(s.windowMin||150);});
  return m.length===1?m[0].id:'';
}
function pnEnd(s){var m=pnMin(s.start)+num(s.windowMin||150),h=Math.floor(m/60)%24;return pad(h)+':'+pad(m%60);}

/* ---------- الحكم على وقت الإدخال ---------- */
function pnJudge(s,date,ts){
  var start=new Date(date+'T'+s.start+':00').getTime();
  var grace=num(s.graceMin||10), win=num(s.windowMin||150);
  var delay=Math.round((ts-start)/60000);
  if(delay<=grace){var d0=Math.max(delay,0);return {kind:'on',delay:d0,pts:(d0<=2?4:(d0<=5?3:2))};}   /* كلما بكّر المعلم زادت النقاط */
  if(delay<=win+grace)return {kind:'late',delay:delay,pts:-Math.min(6,1+Math.floor((delay-grace)/10))};
  return {kind:'out',delay:delay,pts:-8};
}
function pnEntryTs(st){
  var o=st.openedAt||Date.now(), d=new Date(o);
  return (d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())===st.date)?o:Date.now();
}
function pnStamp(doc,st,ex0){
  doc.halaqaId=st.halaqaId||'';
  if(ex0&&ex0.status!=='مجدولة'){if(ex0.pn)doc.pn=ex0.pn;return;}   // حصة سبق بدؤها: لا يُعاد الحكم على وقتها عند تعديلها
  var ha=st.halaqaId&&find('halaqat',st.halaqaId), s=pnSched(ha);
  if(!s||s.days.indexOf(pnDow(st.date))<0)return;
  var ts=pnEntryTs(st), j=pnJudge(s,st.date,ts);
  doc.pn={kind:j.kind,delay:j.delay,pts:j.pts,start:s.start,at:ts};
}
/* ---------- تقييم المعلم ---------- */
function pnMissedDates(tid){
  var out=[], now=new Date(), t0=today();
  S.halaqat.filter(function(h){return h.teacherId===tid;}).forEach(function(h){
    var s=pnSched(h); if(!s)return;
    var from=s.since||t0; var lim=lvShift(t0,-30); if(from<lim)from=lim;
    for(var d=from;d<=t0;d=lvShift(d,1)){
      if(s.days.indexOf(pnDow(d))<0)continue;
      if(d===t0&&(now.getHours()*60+now.getMinutes())<=pnMin(s.start)+num(s.windowMin||150)+num(s.graceMin||10))continue;
      if(lvTeaExcused(tid,d))continue;
      var has=S.sessions.some(function(x){
        return x.date===d&&x.status!=='ملغاة'&&(x.halaqaId===h.id||(!x.halaqaId&&x.teacherId===tid));
      });
      if(!has)out.push(d);
    }
  });
  /* الإنابة: حلقات معلم في إجازة أنابه عنه هذا المعلم */
  (S.leaveReqs||[]).forEach(function(r){
    if(r.kind!=='teacher'||r.status!=='approved'||r.subId!==tid)return;
    S.halaqat.filter(function(h){return h.teacherId===r.teacherId;}).forEach(function(h){
      var s=pnSched(h); if(!s)return;
      var from=r.from; if(s.since&&from<s.since)from=s.since; var lim=lvShift(t0,-30); if(from<lim)from=lim;
      var to=(r.to||r.from)<t0?(r.to||r.from):t0;
      for(var d=from;d<=to;d=lvShift(d,1)){
        if(s.days.indexOf(pnDow(d))<0)continue;
        if(d===t0&&(now.getHours()*60+now.getMinutes())<=pnMin(s.start)+num(s.windowMin||150)+num(s.graceMin||10))continue;
        if(!S.sessions.some(function(x){return x.date===d&&x.status!=='ملغاة'&&(x.halaqaId===h.id||(!x.halaqaId&&x.teacherId===tid));}))out.push(d);
      }
    });
  });
  return out;
}
function pnScore(tid){
  var ev=[], o={on:0,late:0,out:0,miss:0};
  S.sessions.forEach(function(s){
    if(s.teacherId!==tid||!s.pn)return;
    ev.push({d:s.date,p:s.pn.pts}); if(o[s.pn.kind]!=null)o[s.pn.kind]++;
  });
  pnMissedDates(tid).forEach(function(d){ev.push({d:d,p:-5});o.miss++;});
  ev.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0;});
  var sc=PN_BASE; ev.forEach(function(e){sc=Math.max(0,Math.min(100,sc+e.p));});
  o.n=ev.length; o.score=sc; o.has=S.halaqat.some(function(h){return h.teacherId===tid&&pnSched(h);});
  return o;
}
function pnLabel(sc){return sc>=90?['ممتاز','good']:sc>=75?['جيد جداً','good']:sc>=60?['جيد','warn']:['يحتاج متابعة','bad'];}
function pnScoreHtml(tid){
  var q=pnScore(tid);
  if(!q.has)return '<p class="note" style="margin-top:10px">لم يحدد المشرف جدول حصص لحلقات هذا المعلم بعد.</p>';
  var lb=pnLabel(q.score);
  return '<h3 style="margin:14px 0 6px">التزام المعلم بوقت الحصص</h3>'+
    '<div class="lv-item"><div class="lv-top"><b style="font-size:20px">'+q.score+' <small>/ 100</small></b>'+
    '<span class="pill '+lb[1]+'">'+lb[0]+'</span></div>'+
    '<div class="lv-chips"><span class="chip ok"><span>في الوقت</span> <b>'+q.on+'</b></span>'+
    '<span class="chip warn"><span>متأخر</span> <b>'+q.late+'</b></span>'+
    '<span class="chip"><span>خارج الوقت</span> <b>'+q.out+'</b></span>'+
    '<span class="chip"><span>حصص فائتة</span> <b>'+q.miss+'</b></span></div></div>';
}

/* ---------- بطاقة البرنامج ---------- */
function cuRowHtml(row){
  if(row.length===1)return '<div class="hq-row"><div><b>'+esc(row[0])+'</b><small><span>اليوم كاملاً</span></small></div></div>';
  return row.map(function(x,i){
    return '<div class="hq-row"><div><b>'+esc(x)+'</b><small><span>'+CU_PERIOD[i][0]+'</span> · '+CU_PERIOD[i][1]+' <span>دقيقة</span></small></div></div>';
  }).join('');
}
function cuProgramCard(ha,date){
  var n=cuLevelNum(ha), c=n&&CURR[n];
  if(!c)return '<div class="card"><p class="note">لا يوجد برنامج لهذه الحلقة: حدّد مستوى الحلقة (من 1 إلى 10) من تعديل الحلقة.</p></div>';
  var s=pnSched(ha), plan=pnPlanOf(s), list=c['d'+plan];
  var idx=s?pnDayIdx(s,date):-1;
  var h='<div class="card"><div class="lv-hd"><h2><span>برنامج المستوى</span> '+n+'</h2>'+
    '<button type="button" class="btn" data-act="cuOpen" data-l="'+n+'" data-p="'+plan+'">المنهاج كاملاً</button></div>'+
    '<p class="note">'+esc(CU_PLAN[plan])+'</p>';
  if(idx>=0&&list[idx]){
    h+='<h3 style="margin:10px 0 2px">'+CU_DAYN[idx]+'</h3>'+cuRowHtml(list[idx]);
  }else{
    h+='<p class="note" style="margin-top:8px">'+(s?'ليس اليوم من أيام جدول هذه الحلقة. هذه أيام البرنامج:':'لم يحدد المشرف أيام الحلقة، وهذه أيام البرنامج:')+'</p>'+
      list.map(function(r,i){return '<h3 style="margin:10px 0 2px">'+CU_DAYN[i]+'</h3>'+cuRowHtml(r);}).join('');
  }
  return h+'</div>';
}
ACT.cuPlan=function(d){S.ui.cuPlan=d.p;M.draw();};
ACT.cuOpen=function(d){
  var n=+d.l, c=CURR[n]; if(!c)return;
  S.ui.cuPlan=d.p==='5'?'5':'3';
  M.push({
    title:function(){return 'المستوى '+n;},
    wide:1,
    body:function(){
      var p=S.ui.cuPlan||'3', list=c['d'+p];
      var h='<p class="note">'+esc(CU_STAGE[cuStageOf(n)])+' · <span>'+esc(c.grade)+'</span> · '+c.age+' <span>سنة</span></p>'+
        '<div class="tabs" role="group" aria-label="نظام الأيام" style="margin:8px 0">'+
        ['3','5'].map(function(k){return '<button type="button" data-act="cuPlan" data-p="'+k+'" aria-pressed="'+(p===k)+'">'+CU_PLAN[k]+'</button>';}).join('')+'</div>'+
        '<h3 style="margin:8px 0 4px">ملاحظات المستوى</h3>'+
        c.notes.map(function(t,i){return '<div class="lv-dec">'+(i+1)+'. '+esc(t)+'</div>';}).join('')+
        '<h3 style="margin:14px 0 2px">الجدول الأسبوعي</h3>'+
        list.map(function(r,i){return '<h3 style="margin:10px 0 2px;color:var(--ink-2);font-size:14px">'+CU_DAYN[i]+'</h3>'+cuRowHtml(r);}).join('');
      return h;
    }
  });
};

/* ---------- نموذج الحصة: الحلقة + البرنامج + وقت الإدخال ---------- */
function pnHalaqaField(st){
  var l=(S.halaqat||[]).filter(function(h){return !st.teacherId||h.teacherId===st.teacherId||sbFor(st.teacherId,st.date||today()).indexOf(h)>=0;}).sort(function(a,b){return a.name<b.name?-1:1;});
  if(!l.length)return '';
  return fieldInlineSelect('halaqaId','الحلقة',[['','—']].concat(l.map(function(h){return [h.id,h.name];})),st.halaqaId||'');
}
function pnTimeCard(st,ha,s){
  var j=st.pn, live=false;
  if(!j&&pnDayIdx(s,st.date)>=0){j=pnJudge(s,st.date,pnEntryTs(st));live=true;}
  var h='<div class="card"><h2>وقت إدخال الحصة</h2>'+
    '<p class="note"><span>الوقت المحدد:</span> <b dir="ltr">'+esc(s.start)+' – '+esc(pnEnd(s))+'</b> · <span>المهلة:</span> '+num(s.graceMin||10)+' <span>دقيقة</span></p>';
  if(j){
    var cls=j.kind==='on'?'good':(j.kind==='late'?'warn':'bad');
    var txt=j.kind==='on'?'في الوقت':(j.kind==='late'?'متأخر':'خارج الوقت');
    h+='<div class="lv-top"><span class="pill '+cls+'">'+txt+'</span>'+
       '<b>'+(j.pts>0?'+':'')+j.pts+' <small><span>نقطة تقييم</span></small></b></div>'+
       (j.kind!=='on'?'<p class="note" style="margin-top:6px">'+j.delay+' <span>دقيقة بعد بداية الوقت المحدد</span></p>':'')+
       (live?'<p class="note"><span>تُسجَّل هذه النتيجة عند حفظ الحصة.</span></p>':'');
  }else h+='<p class="note"><span>هذا اليوم ليس من أيام جدول الحلقة، فلا تُحتسب مواعيده.</span></p>';
  if(st.teacherId){
    var q=pnScore(st.teacherId), lb=pnLabel(q.score);
    h+='<div class="lv-top" style="margin-top:8px"><span class="note">تقييم الالتزام بالمواعيد</span>'+
       '<span class="pill '+lb[1]+'"><b>'+q.score+'</b> / 100 · '+lb[0]+'</span></div>';
  }
  return h+'</div>';
}
function pnSessionCards(st){
  var ha=st.halaqaId&&find('halaqat',st.halaqaId);
  if(!ha){
    return (st.teacherId&&S.halaqat.some(function(x){return x.teacherId===st.teacherId;}))
      ?'<div class="card"><p class="note">اختر الحلقة ليظهر برنامج مستواها ويُحتسب وقت إدخالها.</p></div>':'';
  }
  var s=pnSched(ha);
  return cuProgramCard(ha,st.date)+(s?pnTimeCard(st,ha,s):'<div class="card"><p class="note">لم يحدد مشرف المركز وقتاً لحصص هذه الحلقة بعد، فلا يُحتسب التقييم.</p></div>');
}

/* ---------- محرر الجدول (مشرف المركز فما فوق) ---------- */
function pnSchedLine(h){
  var s=pnSched(h); if(!s)return '';
  var names=PN_ORDER.filter(function(x){return s.days.indexOf(x)>=0;}).map(function(x){return PN_DAYS[x];});
  return '<div class="lv-dec"><b dir="ltr">'+esc(s.start)+'</b> · '+names.map(function(x){return '<span>'+x+'</span>';}).join(', ')+'</div>';
}
/* ---------- بوابة فتح الحصة: لا تُفتح قبل بدء الدوام ---------- */
/* طلب فتح حصة وافق عليه المشرف: يسمح للمعلم بفتح حصة في ذلك اليوم (للحلقة المحددة أو لأي حلقة) */
function pnOpenGranted(tid,date,halaqaId){
  return (S.editRequests||[]).some(function(r){
    return r.kind==='open'&&r.status==='approved'&&r.teacherId===tid&&r.date===date&&(!r.halaqaId||!halaqaId||r.halaqaId===halaqaId);
  });
}
function pnOpenGateFor(tid,date,halaqaId){
  if(myLevel()>=3)return '';                       /* المشرفون مستثنون */
  if(date!==today())return '';
  if(pnOpenGranted(tid,date,halaqaId))return '';   /* موافقة مشرف على طلب فتح حصة */
  var hs=(S.halaqat||[]).filter(function(h){return h.teacherId===tid;});
  try{ sbFor(tid,date).forEach(function(h){ if(hs.indexOf(h)<0)hs.push(h); }); }catch(e){}
  if(!hs.length||hs.some(function(h){return !pnSched(h);}))return '';   /* لا جدول كامل ⇒ لا قيود */
  var n=new Date(), now=n.getHours()*60+n.getMinutes(), wd=n.getDay();
  if(halaqaId){
    var one=hs.filter(function(h){return h.id===halaqaId;})[0], os=one&&pnSched(one);
    if(os&&os.days.indexOf(wd)>=0&&now<pnMin(os.start))return 'لا تُفتح حصة هذه الحلقة قبل بدء الدوام ('+os.start+').';
    return '';
  }
  var td=hs.filter(function(h){return pnSched(h).days.indexOf(wd)>=0;});
  if(!td.length)return 'اليوم ليس من أيام الدوام المحددة لحلقاتك.';
  if(!td.some(function(h){return now>=pnMin(pnSched(h).start);})){
    var first=td.map(function(h){return pnSched(h).start;}).sort()[0];
    return 'لا تُفتح الحصة قبل بدء الدوام ('+first+').';
  }
  return '';
}
/* ---------- الدوام الموسمي: صيفي 5 أيام / شتوي 3 أيام ---------- */
var PN_SEASON={summer:{plan:'5',ar:'الدوام الصيفي',days:5,def:[6,0,1,2,3]},winter:{plan:'3',ar:'الدوام الشتوي',days:3,def:[6,1,3]}};
function pnSeasonOf(s){return s?(s.season||(pnPlanOf(s)==='5'?'summer':'winter')):'';}
/* يبدّل جدولاً إلى الموسم الآخر المخزَّن في alt (يعيد null إن لم يُحدَّد الموسم الآخر) */
function pnSwapSeason(s,to,since){
  if(!s||!s.alt||!s.alt.days||!s.alt.days.length||!s.alt.start)return null;
  var cur=pnSeasonOf(s); if(cur===to)return s;
  return {plan:s.alt.plan||PN_SEASON[to].plan,season:to,days:s.alt.days.slice(),start:s.alt.start,
    graceMin:s.graceMin,windowMin:s.windowMin,since:since,
    alt:{plan:s.plan,days:s.days.slice(),start:s.start}};
}
function pnCenterSeason(cid){
  var hs=(S.halaqat||[]).filter(function(h){return h.centerId===cid&&pnSched(h);});
  var set={}; hs.forEach(function(h){set[pnSeasonOf(pnSched(h))]=1;});
  return {n:hs.length,summer:!!set.summer,winter:!!set.winter};
}
ACT.pnSeason=function(d){
  if(!isAtLeast(3)||!canWrite())return;
  var to=d.s==='winter'?'winter':'summer', hs=(S.halaqat||[]).filter(function(h){return h.centerId===d.c&&pnSched(h);});
  if(!hs.length){toast('لم يُحدَّد جدول لحلقات هذا المركز بعد.');return;}
  var ready=hs.filter(function(h){return pnSwapSeason(pnSched(h),to,today());}), miss=hs.length-ready.length;
  if(!ready.length){toast('حدّد جدول '+PN_SEASON[to].ar+' من «جدول حصص الحلقة» أولاً.');return;}
  if(!hbOk('تفعيل '+PN_SEASON[to].ar+' ('+PN_SEASON[to].days+' أيام) لـ '+ready.length+' حلقة؟'+(miss?'\nسيُتجاوز '+miss+' حلقة لم يُحدَّد لها هذا الموسم.':''), function(){ ACT.pnSeason(d); }))return;
  Promise.all(ready.map(function(h){
    return Data.put('halaqat',h.id,Object.assign({},h,{sched:pnSwapSeason(pnSched(h),to,today())}));
  })).then(function(){toast('فُعّل '+PN_SEASON[to].ar+(miss?' (تجاوز '+miss+' حلقة)':''));render();},function(e){toast(errMsg(e));});
};
/* ترتيب الأسرع تسجيلاً في الشهر الحالي */
function pnFastRank(){
  var mon=today().slice(0,7), by={};
  (S.sessions||[]).forEach(function(x){
    if(!x.pn||!x.teacherId||String(x.date||'').slice(0,7)!==mon||(x.pn.kind!=='on'&&x.pn.kind!=='late'))return;
    var o=by[x.teacherId]||(by[x.teacherId]={n:0,sum:0}); o.n++; o.sum+=num(x.pn.delay);
  });
  return Object.keys(by).filter(function(k){return by[k].n>=3;}).map(function(k){
    return {id:k,n:by[k].n,avg:Math.round(by[k].sum/by[k].n*10)/10,score:pnScore(k).score};
  }).sort(function(a,b){return a.avg-b.avg||b.score-a.score;}).slice(0,10);
}
function pnSeasonCard(){
  if(!isAtLeast(3))return '';
  var cs=(S.centers||[]).slice().sort(function(a,b){return a.name<b.name?-1:1;});
  var h='<details class="card" style="margin-bottom:12px"><summary><b>الدوام الموسمي وأسرع المعلمين تسجيلاً</b></summary>'+
    '<p class="note" style="margin-top:8px">الصيفي 5 أيام والشتوي 3 أيام. الحصة لا تُفتح للمعلم قبل بدء الدوام، وكلما سجّل أبكر ارتفع تقييمه.</p>';
  cs.forEach(function(c){
    var q=pnCenterSeason(c.id);
    if(!q.n){h+='<div class="lv-dec"><b>'+esc(c.name)+'</b> — <small>لم يُحدَّد جدول الحلقات</small></div>';return;}
    var cur=q.summer&&q.winter?'مختلط':(q.summer?'صيفي (5 أيام)':'شتوي (3 أيام)');
    h+='<div class="lv-dec"><b>'+esc(c.name)+'</b> — <span>'+cur+'</span><div class="btns" style="margin-top:6px">'+
      '<button type="button" class="btn" data-act="pnSeason" data-c="'+esc(c.id)+'" data-s="summer"'+(q.summer&&!q.winter?' disabled':'')+'>تفعيل الصيفي (5)</button>'+
      '<button type="button" class="btn" data-act="pnSeason" data-c="'+esc(c.id)+'" data-s="winter"'+(q.winter&&!q.summer?' disabled':'')+'>تفعيل الشتوي (3)</button></div></div>';
  });
  var rk=pnFastRank();
  h+='<h3 style="margin:12px 0 6px">الأسرع تسجيلاً هذا الشهر</h3>';
  if(!rk.length)h+='<p class="note">لا توجد بيانات كافية بعد (3 حصص على الأقل لكل معلم).</p>';
  else rk.forEach(function(r,i){
    h+='<div class="lv-dec">'+(i===0?'🥇 ':(i===1?'🥈 ':(i===2?'🥉 ':(i+1)+'. ')))+'<b>'+esc(tName(r.id))+'</b> — متوسط التأخر عن البداية '+r.avg+' <span>دقيقة</span> · '+r.n+' <span>حصة</span> · التقييم '+r.score+'</div>';
  });
  return h+'</details>';
}
var __pn_vs=VIEWS.sessions;
VIEWS.sessions=function(){ var h=__pn_vs(); return (S.ui.session||!isAtLeast(3))?h:pnSeasonCard()+h; };

/* ---------- محرر الجدول (موسمان: صيفي 5 أيام وشتوي 3 أيام) ---------- */
ACT.pnSched=function(d){
  if(!isAtLeast(3)||!canWrite())return;
  var ha=find('halaqat',d.id); if(!ha)return;
  var s=pnSched(ha)||{}, cur=pnSeasonOf(s)||'summer', oth=cur==='summer'?'winter':'summer';
  var u={hid:ha.id,season:cur,edit:cur,grace:num(s.graceMin||10),win:num(s.windowMin||150),all:false,err:''};
  u[cur]={days:(s.days||PN_SEASON[cur].def).slice(),start:s.start||'16:00'};
  u[oth]={days:((s.alt&&s.alt.days)||PN_SEASON[oth].def).slice(),start:(s.alt&&s.alt.start)||s.start||'16:00'};
  S.ui.pnDraft=u;
  M.push({
    title:'جدول حصص الحلقة',
    wide:1,
    body:function(){
      var u=S.ui.pnDraft; if(!u)return '';
      var e=u[u.edit], need=PN_SEASON[u.edit].days;
      return '<p class="note"><b>'+esc(ha.name)+'</b></p>'+
        '<div class="fld"><label>الموسم الحالي (الذي يسري الآن)</label><select data-pn="season">'+selOpts([['summer','الدوام الصيفي — 5 أيام'],['winter','الدوام الشتوي — 3 أيام']],u.season)+'</select></div>'+
        '<div class="tabs" role="group" aria-label="الموسم المراد تعديله" style="margin:8px 0">'+
          ['summer','winter'].map(function(k){return '<button type="button" data-act="pnEdit" data-k="'+k+'" aria-pressed="'+(u.edit===k)+'">'+PN_SEASON[k].ar+' ('+PN_SEASON[k].days+')</button>';}).join('')+'</div>'+
        '<div class="fld"><label>أيام '+PN_SEASON[u.edit].ar+'</label><div class="tabs" role="group" aria-label="الأيام">'+
          PN_ORDER.map(function(x){return '<button type="button" data-act="pnDay" data-d="'+x+'" aria-pressed="'+(e.days.indexOf(x)>=0)+'">'+PN_DAYS[x]+'</button>';}).join('')+
        '</div><small class="note"><span>اختر</span> '+need+' <span>أيام</span></small></div>'+
        '<div class="cfg">'+
          '<div class="fld"><label>وقت بداية '+PN_SEASON[u.edit].ar+'</label><input type="time" data-pn="start" value="'+esc(e.start)+'"></div>'+
          '<div class="fld"><label>مهلة البداية (دقيقة)</label><input type="number" min="0" max="60" data-pn="grace" value="'+u.grace+'"></div>'+
          '<div class="fld"><label>مدة نافذة الإدخال (دقيقة)</label><input type="number" min="30" max="300" data-pn="win" value="'+u.win+'"></div>'+
        '</div>'+
        '<label class="chk" style="margin:10px 0"><input type="checkbox" data-pn="all"'+(u.all?' checked':'')+'> <span>تطبيق هذا الجدول على كل حلقات المركز</span></label>'+
        (u.err?'<p class="ferr" role="alert">'+esc(u.err)+'</p>':'')+
        '<div class="mact"><button type="button" class="btn pri" data-act="pnSchedSave">حفظ الجدول</button></div>';
    }
  });
};
ACT.pnEdit=function(d){var u=S.ui.pnDraft; if(!u)return; u.edit=d.k==='winter'?'winter':'summer'; M.draw();};
ACT.pnDay=function(d){
  var u=S.ui.pnDraft; if(!u)return;
  var e=u[u.edit], x=+d.d, i=e.days.indexOf(x);
  if(i>=0)e.days.splice(i,1); else e.days.push(x);
  M.draw();
};
document.addEventListener('change',function(ev){
  var t=ev.target, k=t&&t.getAttribute&&t.getAttribute('data-pn'), u=S.ui.pnDraft;
  if(!k||!u)return;
  if(k==='season'){u.season=t.value;M.draw();}
  else if(k==='all')u.all=t.checked;
  else if(k==='start')u[u.edit].start=t.value;
  else if(k==='grace')u.grace=num(t.value);
  else if(k==='win')u.win=num(t.value);
});
ACT.pnSchedSave=function(){
  var u=S.ui.pnDraft; if(!u||!isAtLeast(3)||!canWrite())return;
  var ks=['summer','winter'];
  for(var i=0;i<ks.length;i++){
    var k=ks[i], e=u[k];
    if(!/^\d{2}:\d{2}$/.test(e.start||'')){u.edit=k;u.err='اختر وقت بداية '+PN_SEASON[k].ar+'.';M.draw();return;}
    if(e.days.length!==PN_SEASON[k].days){u.edit=k;u.err='اختر '+PN_SEASON[k].days+' أيام لـ'+PN_SEASON[k].ar+'.';M.draw();return;}
  }
  if(u.win<30){u.err='مدة النافذة لا تقل عن 30 دقيقة.';M.draw();return;}
  var ha=find('halaqat',u.hid); if(!ha)return;
  var targets=u.all?S.halaqat.filter(function(h){return h.centerId===ha.centerId;}):[ha];
  var cur=u.season, oth=cur==='summer'?'winter':'summer';
  var cd=u[cur].days.slice().sort(function(a,b){return a-b;}), od=u[oth].days.slice().sort(function(a,b){return a-b;});
  Promise.all(targets.map(function(h){
    var prev=pnSched(h);
    return Data.put('halaqat',h.id,Object.assign({},h,{sched:{plan:PN_SEASON[cur].plan,season:cur,days:cd,start:u[cur].start,graceMin:u.grace,windowMin:u.win,
      since:(prev&&prev.since)||today(),alt:{plan:PN_SEASON[oth].plan,days:od,start:u[oth].start}}}));
  })).then(function(){
    S.ui.pnDraft=null; M.pop(); toast('حُفظ جدول الحصص');
  },function(e){u.err=errMsg(e);M.draw();});
};

/* ============================================================
   PL — استيراد خطط الكتب (ملف Excel متعدد الأوراق، صف لكل هدف)
        + أهداف الدرس القادم في لوحة المعلم + ربط الكتب بالمعلمين حسب منهاج مستوى حلقاتهم
   ============================================================ */
function plClean(v){return String(v==null?'':v).replace(/\s+/g,' ').trim();}
var PL_ALIAS={'اخلاق':'خلق','خلاق':'خلق','اتعلم':'تعلم','احب':'حب','يتعلم':'تعلم'};
/* مفتاح مطابقة اسم الكتاب (يتجاهل التشكيل والهمزات والقسم الأول/الثاني) */
function plKey(name,keepSection){
  var s=plClean(name).replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
  if(!keepSection)s=s.replace(/\s*[-–—]\s*القسم.*$/,'');
  return s.split(' ').map(function(w){return PL_ALIAS[w]||w;}).join('').replace(/[()"'«»:]/g,'');
}
function plSubjKeys(str){
  var ks=[plKey(str)], m=/\(([^)]+)\)/.exec(str);
  if(m){ks.push(plKey(m[1]));ks.push(plKey(str.replace(/\([^)]*\)/,'')));}
  return ks;
}

/* ---------- قراءة ورقة واحدة: الأعمدة تُكتشف من عناوينها ---------- */
function plParseSheet(rows,sheetName){
  var nm=ed_norm, hdr=-1, c={name:-1,goal:-1,section:-1,month:-1};
  for(var i=0;i<Math.min(rows.length,6)&&hdr<0;i++){
    var r=rows[i]||[];
    for(var j=0;j<r.length;j++){ if(nm(r[j]).indexOf('اسمالدرس')>=0){hdr=i;break;} }
  }
  if(hdr<0)return null;
  (rows[hdr]||[]).forEach(function(v,j){
    var t=nm(v);
    if(t.indexOf('اسمالدرس')>=0)c.name=j;
    else if(t.indexOf('اهداف')>=0)c.goal=j;
    else if(t==='القسم')c.section=j;
    else if(t==='الشهر'||t==='الاشهر')c.month=j;
  });
  if(c.name<0||c.goal<0)return null;
  var title='';
  for(var k=0;k<hdr&&!title;k++){ var a=plClean((rows[k]||[])[0]); if(a.indexOf('الخطة')>=0)title=a; }
  var m=/\(\s*(.+?)\s*\)/.exec(title);
  var bookName=plClean(m?m[1]:sheetName);
  var lessons=[], cur=null, sec='', mon='';
  for(var x=hdr+1;x<rows.length;x++){
    var row=rows[x]||[];
    var ln=plClean(row[c.name]), g=plClean(row[c.goal]);
    if(c.month>=0&&plClean(row[c.month]))mon=plClean(row[c.month]);
    if(c.section>=0&&plClean(row[c.section]))sec=plClean(row[c.section]);
    if(ln){
      cur={order:lessons.length+1,title:ln,section:sec,month:mon,goals:[]};
      lessons.push(cur);
    }
    if(g&&cur)cur.goals.push(g);
  }
  if(!lessons.length)return null;
  return {sheet:sheetName,name:bookName,lessons:lessons,goals:lessons.reduce(function(a,l){return a+l.goals.length;},0)};
}
function plParseWorkbook(sheets){   // sheets: [{name,rows}]
  var out=[],skipped=[];
  sheets.forEach(function(s){
    var p=plParseSheet(s.rows,s.name);
    if(p)out.push(p); else skipped.push(s.name);
  });
  return {books:out,skipped:skipped};
}

/* ---------- المعاينة ---------- */
function plCenterBooks(cid){return S.books.filter(function(b){return b.centerId===cid;});}
function plAutoTarget(pb,cid){
  var full=plKey(pb.name,true), hasSec=/القسم/.test(pb.name), list=plCenterBooks(cid);
  var hit=list.filter(function(b){return plKey(b.name,true)===full;})[0];
  if(!hit&&!hasSec)hit=list.filter(function(b){return !/القسم/.test(b.name)&&plKey(b.name)===plKey(pb.name);})[0];
  return hit?hit.id:'__new';
}
function plDefaultCenter(){
  if(myRole()==='cs'&&myCenterId())return myCenterId();
  var l=S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  return l.length?l[0].id:'';
}
function plOpen(parsed){
  var cid=plDefaultCenter();
  if(!parsed.books.length){toast('لم أجد في الملف خطط كتب بالتنسيق المعروف: عمود «اسم الدرس» وعمود «أهداف الدرس».');return;}
  S.ui.plImp={center:cid,assign:true,skipped:parsed.skipped,
    books:parsed.books.map(function(b){return Object.assign({target:plAutoTarget(b,cid),newName:b.name},b);}),err:''};
  M.push({title:'معاينة استيراد خطط الكتب',wide:1,body:plBody});
}
function plBody(){
  var u=S.ui.plImp; if(!u)return '';
  var lessons=u.books.reduce(function(a,b){return a+b.lessons.length;},0), goals=u.books.reduce(function(a,b){return a+b.goals;},0);
  var h='<p>'+u.books.length+' <span>كتاباً</span> · '+lessons+' <span>درساً</span> · '+goals+' <span>هدفاً</span></p>';
  if(u.skipped.length)h+='<p class="note"><span>أوراق تجاوزتُها لأنها بلا خطة:</span> '+esc(u.skipped.join('، '))+'</p>';
  if(myRole()!=='cs'){
    h+='<div class="fld"><label>مركز الكتب الجديدة</label><select data-pl="center">'+
      selOpts(S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;}).map(function(c){return [c.id,c.name];}),u.center)+'</select></div>';
  }
  h+=u.books.map(function(b,i){
    var opts=[['__new','كتاب جديد']].concat(plCenterBooks(u.center).sort(function(a,c){return a.name<c.name?-1:1;}).map(function(x){return [x.id,x.name];}));
    var tgt=find('books',b.target);
    var ex=b.target!=='__new'?S.lessons.filter(function(l){return l.bookId===b.target;}).length:0;
    return '<div class="lv-item"><div class="lv-top"><b>'+esc(b.name)+'</b><span class="pill acc">'+b.lessons.length+' <span>درساً</span></span></div>'+
      '<div class="lv-dec">'+b.goals+' <span>هدفاً</span></div>'+
      '<div class="fld"><label>الوجهة</label><select data-pl="target" data-i="'+i+'">'+selOpts(opts,b.target)+'</select></div>'+
      (b.target==='__new'?'<div class="fld"><label>اسم الكتاب</label><input type="text" data-pl="name" data-i="'+i+'" value="'+esc(b.newName)+'"></div>':
        '<p class="note">'+(ex?ex+' <span>درساً موجوداً سيُحدَّث بحسب الرقم، وتُضاف الدروس الناقصة.</span>':'<span>لا دروس لهذا الكتاب بعد.</span>')+'</p>')+
    '</div>';
  }).join('');
  h+='<label class="chk" style="margin:12px 0"><input type="checkbox" data-pl="assign"'+(u.assign?' checked':'')+'> <span>ربط الكتب بمعلمي المركز تلقائياً بحسب مستوى حلقاتهم</span></label>'+
    (u.err?'<p class="ferr" role="alert">'+esc(u.err)+'</p>':'')+
    '<div class="mact"><button type="button" class="btn pri" data-act="plRun">استيراد الخطط</button>'+
    '<button type="button" class="btn" data-act="close">إلغاء</button></div>';
  return h;
}
document.addEventListener('change',function(ev){
  var t=ev.target, k=t&&t.getAttribute&&t.getAttribute('data-pl'), u=S.ui.plImp;
  if(!k||!u)return;
  var i=+t.getAttribute('data-i');
  if(k==='center'){u.center=t.value;u.books.forEach(function(b){b.target=plAutoTarget(b,u.center);});M.draw();}
  else if(k==='target'){u.books[i].target=t.value;M.draw();}
  else if(k==='name')u.books[i].newName=t.value;
  else if(k==='assign')u.assign=t.checked;
});
ACT.plImport=function(){
  if(!isAtLeast(3)||!canWrite())return;
  if(typeof XLSX==='undefined'){toast('مكتبة Excel غير محمّلة. تحقق من الاتصال.');return;}
  var inp=document.createElement('input');
  inp.type='file'; inp.accept='.xlsx,.xls';
  inp.onchange=function(){
    var f=inp.files&&inp.files[0]; if(!f)return;
    var rd=new FileReader();
    rd.onload=function(e){
      try{
        var wb=XLSX.read(e.target.result,{type:'array'});
        var sheets=wb.SheetNames.map(function(n){
          return {name:plClean(n),rows:XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''})};
        });
        plOpen(plParseWorkbook(sheets));
      }catch(err){toast('تعذّرت قراءة الملف: '+(err&&err.message||err));}
    };
    rd.readAsArrayBuffer(f);
  };
  inp.click();
};

/* ---------- التنفيذ ---------- */
ACT.plRun=function(){
  var u=S.ui.plImp; if(!u||!isAtLeast(3)||!canWrite())return;
  if(!u.center){u.err='اختر المركز.';M.draw();return;}
  var seen={};
  for(var i=0;i<u.books.length;i++){
    var b=u.books[i];
    if(b.target==='__new'){
      var nm=plClean(b.newName);
      if(!nm){u.err='اسم كتاب فارغ.';M.draw();return;}
      if(seen[nm]||plCenterBooks(u.center).some(function(x){return plClean(x.name)===nm;})){
        u.err='يوجد كتاب بالاسم «'+nm+'» في هذا المركز؛ اختره من قائمة الوجهة.';M.draw();return;
      }
      seen[nm]=1; b.finalName=nm;
    }
  }
  var bookItems=[], lessonItems=[], assignBooks=[], touched=0;
  u.books.forEach(function(b){
    var bid=b.target;
    if(bid==='__new'){
      bid=uid();
      bookItems.push({id:bid,data:{name:b.finalName,centerId:u.center,author:'',pagesCount:0,description:'خطة دراسية مستوردة',
        createdBy:SB.user?SB.user.id:'local',createdByRole:myRole()}});
    }
    assignBooks.push({id:bid,name:(find('books',bid)||{name:b.finalName}).name});
    var exist={}; S.lessons.filter(function(l){return l.bookId===bid;}).forEach(function(l){exist[num(l.order)]=l;});
    b.lessons.forEach(function(l){
      var data={bookId:bid,order:l.order,title:l.title,objectives:l.goals.join('\n'),section:l.section,month:l.month,pageFrom:0,pageTo:0};
      var ex=exist[l.order];
      if(ex){var id=ex.id;var d=Object.assign({},ex,{title:l.title,objectives:data.objectives,section:l.section,month:l.month});delete d.id;lessonItems.push({id:id,data:d});}
      else lessonItems.push({id:uid(),data:data});
    });
  });
  var assign=u.assign, cid=u.center, nb=bookItems.length, nl=lessonItems.length;
  M.pop(); toast('جارٍ استيراد '+nl+' درساً…');
  var p=bookItems.length?batchPut('books',bookItems):Promise.resolve();
  p.then(function(){return batchPut('lessons',lessonItems);})
   .then(function(){return assign?plAssign(assignBooks,cid):0;})
   .then(function(n){
     S.ui.plImp=null;
     toast('تم: '+nb+' كتاباً جديداً · '+nl+' درساً'+(assign?' · ربط '+n+' معلماً':''));
   },function(e){toast(errMsg(e));});
};

/* ---------- ربط الكتب بالمعلمين من منهاج مستوى حلقاتهم ---------- */
function plSubjectsOfLevel(n){
  var c=CURR[n]; if(!c)return [];
  var set={};
  ['d3','d5'].forEach(function(k){c[k].forEach(function(row){row.forEach(function(x){set[x]=1;});});});
  return Object.keys(set);
}
function plAssign(books,cid){
  var jobs=[];
  S.teachers.forEach(function(t){
    var hs=S.halaqat.filter(function(h){return h.teacherId===t.id&&h.centerId===cid;});
    if(!hs.length)return;
    var keys={};
    hs.forEach(function(h){plSubjectsOfLevel(cuLevelNum(h)).forEach(function(s){plSubjKeys(s).forEach(function(k){if(k)keys[k]=1;});});});
    var want=books.filter(function(b){return keys[plKey(b.name)];}).map(function(b){return b.id;});
    var cur=(t.selectedBooks||[]).slice(), add=want.filter(function(id){return cur.indexOf(id)<0;});
    if(add.length)jobs.push(Data.put('teachers',t.id,Object.assign({},t,{selectedBooks:cur.concat(add)})));
  });
  return Promise.all(jobs).then(function(){return jobs.length;});
}

/* ---------- أهداف الدرس القادم ---------- */
function plGoalsHtml(l){
  var g=String(l&&l.objectives||'').split('\n').map(plClean).filter(Boolean);
  if(!g.length)return '';
  return '<ul class="pl-goals">'+g.slice(0,6).map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
}
function plNoBooksHint(t){
  if((t.selectedBooks||[]).length)return '';
  return '<div class="card"><h2>الدرس القادم وأهدافه</h2><p class="note">اختر كتبك ليظهر لك هنا درسك القادم وأهدافه.</p>'+
    W('<button type="button" class="btn" data-act="nav" data-v="books">فتح الكتب</button>')+'</div>';
}

/* ============================================================
   SB — المعلم البديل عند الإجازة، رسائل واتساب لقرارات الأعذار، ملخص اليوم للمشرف،
        سعة الحلقة، وسجل نقل الطالب بين الحلقات
   ============================================================ */
/* ---------- المعلم البديل ---------- */
function sbOn(h,date){
  var hit=null;
  (S.leaveReqs||[]).forEach(function(r){
    if(r.kind==='teacher'&&r.status==='approved'&&r.subId&&r.teacherId===h.teacherId&&r.from<=date&&(r.to||r.from)>=date)hit=r;
  });
  return hit;
}
function sbFor(tid,date){
  return (S.halaqat||[]).filter(function(h){var r=sbOn(h,date);return r&&r.subId===tid;});
}
function sbOptions(requesterId){
  var t=requesterId&&find('teachers',requesterId), cid=t&&t.centerId;
  var l=(S.teachers||[]).filter(function(x){return x.id!==requesterId&&x.status!=='موقوف'&&(!cid||x.centerId===cid);})
    .sort(function(a,b){return a.name<b.name?-1:1;});
  return [['','بدون بديل']].concat(l.map(function(x){return [x.id,x.name];}));
}
function sbChip(h){
  var r=sbOn(h,today());
  return r?'<div class="lv-dec"><span class="pill acc"><span>بديل اليوم:</span> '+esc(tName(r.subId))+'</span></div>':'';
}

/* ---------- سعة الحلقة ---------- */
var hqImpTaken={};
function hqFull(hid,sid){
  var ha=find('halaqat',hid), cap=ha?num(ha.capacity):0;
  if(!cap)return false;
  var n=hqRoster(hid).filter(function(s){return s.id!==sid;}).length;
  return n>=cap;
}
function hqCapMsg(hid){
  var ha=find('halaqat',hid);
  return 'الحلقة «'+(ha?ha.name:'')+'» ممتلئة ('+num(ha&&ha.capacity)+'). اختر حلقة أخرى أو ارفع سعتها.';
}
var __hq_pp=parseAndPreview;
parseAndPreview=function(){hqImpTaken={};return __hq_pp.apply(this,arguments);};

/* ---------- سجل النقل ---------- */
function hqMovesHtml(e){
  var m=(e&&e.moves)||[];
  if(!m.length)return '<span class="note">—</span>';
  return m.map(function(x){
    return '<div class="lv-dec"><small>'+esc(x.date||'')+' · '+esc(hName(x.from))+' › '+esc(hName(x.to))+'</small></div>';
  }).join('');
}

/* ---------- رسائل واتساب: قرار العذر + تكليف البديل ---------- */
var __sb_mq=msgQueue;
msgQueue=function(){
  var items=__sb_mq.apply(this,arguments);
  try{
    if(msgCfg().paused)return items;
    var sent={}; S.msglog.forEach(function(l){sent[l.id]=1;});
    var td=today(), lim=lvShift(td,-3);
    (S.leaveReqs||[]).forEach(function(r){
      if(r.kind==='student'&&r.status!=='pending'&&r.decidedAt&&lvIso(r.decidedAt)>=lim){
        var s=D.sMap[r.studentId]; if(!s)return;
        var key='leave_'+r.id+'_'+r.status, per=r.from+((r.to&&r.to!==r.from)?' – '+r.to:'');
        var text=r.status==='approved'
          ?'السلام عليكم ورحمة الله، نفيدكم بقبول عذر الطالب «'+s.name+'» للفترة '+per+'.'+(r.decisionNote?' ملاحظة: '+r.decisionNote:'')+' جزاكم الله خيراً.'
          :'السلام عليكم ورحمة الله، نفيدكم بأنه لم يُقبل عذر الطالب «'+s.name+'» للفترة '+per+'.'+(r.decisionNote?' السبب: '+r.decisionNote:'')+' للتواصل معنا عند الحاجة.';
        items.push({key:key,kind:'إجازة',who:'ولي أمر',name:s.name,phone:phoneOfS(s),text:text,dueAt:lvIso(r.decidedAt)+' 00:00',sent:!!sent[key]});
      }
      if(r.kind==='teacher'&&r.status==='approved'&&r.subId&&(r.to||r.from)>=td&&(r.decidedAt||r.ts)&&lvIso(r.decidedAt||r.ts)>=lim){
        var t=D.tMap[r.subId]; if(!t)return;
        var k2='sub_'+r.id;
        items.push({key:k2,kind:'إجازة',who:'معلم',name:t.name,phone:t.phone,
          text:'السلام عليكم ورحمة الله، كُلّفتم بالإنابة عن الأستاذ «'+tName(r.teacherId)+'» في حلقاته للفترة '+r.from+((r.to&&r.to!==r.from)?' – '+r.to:'')+'. جزاكم الله خيراً.',
          dueAt:lvIso(r.decidedAt||r.ts)+' 00:00',sent:!!sent[k2]});
      }
    });
  }catch(e){console.error('sb msg',e);}
  return items;
};

/* ---------- ملخص اليوم للمشرف ---------- */
function smCard(){
  var td=today(), wd=pnDow(td), n=new Date(), now=n.getHours()*60+n.getMinutes();
  var tm=D.tatt[td]||{}, c={p:0,l:0,a:0,e:0,u:0};
  (S.teachers||[]).filter(function(t){return t.status!=='موقوف';}).forEach(function(t){
    var m=tm[t.id]; if(m&&c[m]!=null)c[m]++; else c.u++;
  });
  var hs=(S.halaqat||[]).filter(function(h){var s=pnSched(h);return s&&s.days.indexOf(wd)>=0;});
  var opened=0, late=[], upcoming=0;
  hs.forEach(function(h){
    var s=pnSched(h);
    var has=S.sessions.some(function(x){
      return x.date===td&&x.status!=='ملغاة'&&(x.halaqaId===h.id||(!x.halaqaId&&x.teacherId===h.teacherId));
    });
    if(has)opened++;
    else if(now>pnMin(s.start)+num(s.graceMin||10))late.push(h);
    else upcoming++;
  });
  var pend=(S.leaveReqs||[]).filter(function(r){return r.status==='pending';}).length;
  var h='<div class="card"><div class="lv-hd"><h2>ملخص اليوم</h2><span class="note">'+esc(td)+'</span></div>'+
    '<h3 style="margin:8px 0 4px">المعلمون</h3><div class="lv-sum">'+
      '<div><small>حاضر</small><b>'+c.p+'</b></div><div><small>متأخر</small><b>'+c.l+'</b></div>'+
      '<div><small>غائب</small><b>'+c.a+'</b></div><div><small>بعذر</small><b>'+c.e+'</b></div>'+
      '<div><small>لم يُفقدوا بعد</small><b>'+c.u+'</b></div></div>'+
    '<h3 style="margin:12px 0 4px">حصص اليوم المجدولة</h3><div class="lv-sum">'+
      '<div><small>الحلقات المجدولة</small><b>'+hs.length+'</b></div><div><small>فُتحت</small><b>'+opened+'</b></div>'+
      '<div><small>لم يحن وقتها</small><b>'+upcoming+'</b></div>'+
      '<div><small>لم تُفتح (متأخرة)</small><b style="color:var(--bad)">'+late.length+'</b></div></div>';
  if(late.length)h+=late.slice(0,6).map(function(x){
    var sb=sbOn(x,td);
    return '<div class="hq-row"><div><b>'+esc(x.name)+'</b><small>'+esc(sb?tName(sb.subId):tName(x.teacherId))+
      ' · <span dir="ltr">'+esc(pnSched(x).start)+'</span></small></div>'+
      (sb?'<span class="pill acc"><span>بديل اليوم:</span></span>':'')+'</div>';
  }).join('');
  h+='<div class="btns" style="margin-top:12px">'+
    '<button type="button" class="btn" data-act="nav" data-v="teachers">تفقد المعلمين</button>'+
    '<button type="button" class="btn" data-act="nav" data-v="leavereq">طلبات الإجازة'+(pend?' <b>'+pend+'</b>':'')+'</button>'+
    (isAtLeast(3)?'<button type="button" class="btn" data-act="chCheck">فحص الربط'+chBadge()+'</button>':'')+'</div></div>';
  return h;
}
var __sm_vd=VIEWS.dash;
VIEWS.dash=function(){
  var h=__sm_vd.apply(this,arguments);
  try{
    var r=myRole();
    if(myLevel()>=3&&r!=='teacher'&&r!=='student'&&r!=='parent')h=smCard()+h;
  }catch(e){console.error('sm',e);}
  return h;
};

try{ boot(); }catch(e){ console.error('boot error:', e); try{ localBoot(); }catch(_){} }
