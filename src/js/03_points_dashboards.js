/* ============================================================
   مساعدات الطلاب والتسمية
   ============================================================ */
function sName(id){var s=D.sMap[id];return s?s.name:'(طالب محذوف)';}
function sNo(id){var s=D.sMap[id];return s?s.no:'';}
function tName(id){var t=D.tMap[id];return t?t.name:'—';}
function nextNo(){
  return Math.max(Math.max.apply(null, [1000].concat(ALL('students').map(function(s){return num(s.no);})))+1, (typeof SRVNEXT==='object'&&num(SRVNEXT.no))||0);
}
/* ============================================================
   شارات الحالة
   ============================================================ */
function admPill(s){
  var k={'مقبول':'good','قيد القبول':'warn','مرفوض':'bad','منسحب':'bad'}[s]||'';
  return '<span class="pill '+k+'">'+esc(s)+'</span>';
}
function enPill(s){
  var k={'نشط':'acc','منتهٍ':'','منقول':'warn','منسحب':'bad'}[s]||'';
  return '<span class="pill '+k+'">'+esc(s)+'</span>';
}
/* ============================================================
   limitNote() — تنبيه عند تجاوز حد العرض
   ============================================================ */
function limitNote(n){
  return n>LIMIT
    ? '<p class="note">يُعرض أول '+LIMIT+' سجلاً من '+fmt(n)+'. استخدم البحث لتضييق النتائج.</p>'
    : '';
}
/* ============================================================
   زر اختبار النوافذ (يُستدعى من console)
   ============================================================ */
ACT.testForm=function(){
  M.push({
    title:'اختبار النموذج',
    values:{name:'علي', age:10, gender:'ذكر'},
    fields:[
      {k:'name', l:'الاسم', req:1, full:1},
      {k:'age',  l:'العمر', t:'number', min:1, max:120},
      {k:'gender', l:'الجنس', t:'select', o:['ذكر','أنثى']},
      {k:'notes', l:'ملاحظات', t:'textarea', full:1}
    ],
    submit:function(v){
      toast('تم: '+v.name+' — '+v.age+' سنة — '+v.gender);
    }
  });
};
// ✅ نهاية الجزء 4 من 20 (بعد التحقق)
 // [الجزء 5: لوحة التحكم + أدوات النقاط والحفظ والقرآن]
/* ============================================================
   myRoleAr() — اسم الدور بالعربية
   ============================================================ */
function myRoleAr(){
  return (ROLES[myRole()]||{}).ar||myRole();
}
/* ============================================================
   rules() — قواعد النقاط مع القيم الافتراضية
   ============================================================ */
function rules(){
  return Object.assign({}, DEF.rules, S.settings.rules||{});
}
/* ============================================================
   القرآن: صفحات الأجزاء والتحويل المطلق
   ============================================================ */
function juzPages(j){return j===1?21:j===30?23:20;}
function absPage(j,p){return j===1?p:20*j-19+p;}
var PARTS={q:{l:'ربع الصفحة',f:0.25},h:{l:'نصف الصفحة',f:0.5},tq:{l:'ثلاثة أرباع الصفحة',f:0.75}};
var PART_OPTS=[['q','ربع الصفحة'],['h','نصف الصفحة'],['tq','ثلاثة أرباع الصفحة']];
function partFrac(e){return e&&e.part&&PARTS[e.part]?PARTS[e.part].f:1;}
function partTxt(e){return e&&e.part&&PARTS[e.part]?' · جزء من الصفحة: '+PARTS[e.part].l:'';}
function withPart(o,r){if(r&&r.part&&PARTS[r.part])o.part=r.part;return o;}
function absToJP(a){
  a=Math.max(1,Math.min(604,Math.round(num(a))||1));
  if(a<=21)return{juz:1,page:a};
  if(a>=582)return{juz:30,page:a-581};
  var j=Math.floor((a-2)/20)+1;
  return{juz:j,page:a-(20*j-19)};
}
function quranLink(n){
  var t=safeUrl(S.settings.quranUrl)||DEF.quranUrl;
  return t.indexOf('{n}')>=0?t.replace('{n}',n):t.replace(/\/+$/,'')+'/'+n;
}
/* ============================================================
   pointsOf() — حساب نقاط طالب في فترة
   ============================================================ */
function pointsOf(sid,f,t){
  var R=rules();
  var o={att:0,rec:0,exam:0,add:0,streak:0,p:0,l:0,a:0,nRec:0,nExam:0,nAdd:0,total:0};
  var run=0;
  D.classDates.forEach(function(d){
    if(!inR(d,f,t))return;
    var st=D.att[d][sid];
    if(st==='p'){
      o.p++;o.att+=num(R.present);run++;
      if(num(R.streakDays)>0&&run%num(R.streakDays)===0)o.streak+=num(R.streakBonus);
    }else if(st==='a'&&lvStuExcused(sid,d)){
      o.x=(o.x||0)+1;
    }else{
      if(st==='l'){o.l++;o.att+=num(R.late);}
      else if(st==='a'){o.a++;o.att+=num(R.absent);}
      run=0;
    }
  });
  var p=D.pg[sid];
  if(p){
    (p.rec||[]).forEach(function(e){
      if(inR(e.d,f,t)){o.rec+=num(R[e.g])*partFrac(e);o.nRec++;}
    });
    (p.exams||[]).forEach(function(e){
      if(inR(e.d,f,t)){
        o.exam+=Math.round(num(e.mark)/(num(e.max)||100)*100*num(R.examFactor));
        o.nExam++;
      }
    });
    (p.adds||[]).forEach(function(e){
      if(inR(e.d,f,t)){o.add+=num(e.points);o.nAdd++;}
    });
  }
  o.total=o.att+o.rec+o.exam+o.add+o.streak;
  return o;
}
/* [SP-BEGIN] [2.3/2.4] النقاط من الخادم: عند تفعيل app_config.points_server تُجلَب النقاط دفعات من points_many
   وتُخزَّن مؤقتاً 60 ثانية؛ أي فشل يعيد الحساب المحلي القديم تلقائياً. */
var SP={
  on:false,cache:{},rank:{},pend:{},fly:{},rfly:{},timer:0,ttl:60000,
  key:function(f,t){return (f||'')+'|'+(t||'');},
  zero:function(){return {att:0,rec:0,exam:0,add:0,streak:0,p:0,l:0,a:0,nRec:0,nExam:0,nAdd:0,total:0};},
  probe:function(){
    if(!Data.db||!Data.db.rpc)return Promise.resolve();
    return Data.db.rpc('points_server_enabled',{}).then(function(r){
      var on=!r.error&&r.data===true;
      if(on!==SP.on){SP.on=on;SP.clear();refresh();}
    },function(){});
  },
  clear:function(redraw){SP.cache={};SP.rank={};SP.fly={};SP.rfly={};if(redraw&&SP.on)refresh();},
  get:function(sid,f,t){
    var k=SP.key(f,t),g=SP.cache[k],e=g&&g[sid];
    if(!e||Date.now()-e.at>=SP.ttl)SP.want(sid,f,t);
    return e?e.v:SP.zero();
  },
  want:function(sid,f,t){
    var k=SP.key(f,t),fk=k+'#'+sid;
    if(SP.fly[fk])return;
    SP.fly[fk]=1;
    (SP.pend[k]=SP.pend[k]||{f:f||'',t:t||'',ids:[]}).ids.push(sid);
    if(!SP.timer)SP.timer=setTimeout(SP.flush,30);
  },
  flush:function(){
    SP.timer=0;
    var pend=SP.pend,jobs=[];SP.pend={};
    Object.keys(pend).forEach(function(k){
      var p=pend[k];
      for(var i=0;i<p.ids.length;i+=400){
        (function(ids){
          jobs.push(Data.db.rpc('points_many',{p_sids:ids,p_from:p.f||null,p_to:p.t||null}).then(function(r){
            if(r.error)throw r.error;
            var g=SP.cache[k]=SP.cache[k]||{},now=Date.now();
            ids.forEach(function(id){g[id]={v:(r.data||{})[id]||SP.zero(),at:now};delete SP.fly[k+'#'+id];});
          }));
        })(p.ids.slice(i,i+400));
      }
    });
    Promise.all(jobs).then(function(){refresh();},function(){SP.on=false;SP.clear();refresh();});
  },
  rankOf:function(sid){
    var e=SP.rank[sid];
    if(!e||Date.now()-e.at>=SP.ttl){
      if(!SP.rfly[sid]){
        SP.rfly[sid]=1;
        Data.db.rpc('halaqa_rank',{p_sid:sid}).then(function(r){
          delete SP.rfly[sid];
          if(r.error)throw r.error;
          var d=r.data||{};
          SP.rank[sid]={v:{rank:d.rank||'—',total:d.of||1},at:Date.now()};
          refresh();
        },function(){delete SP.rfly[sid];SP.on=false;SP.clear();refresh();});
      }
    }
    return e?e.v:{rank:'…',total:'…'};
  }
};
var _pointsLocal=pointsOf;
pointsOf=function(sid,f,t){return (SP.on&&Data.db)?SP.get(sid,f,t):_pointsLocal(sid,f,t);};
/* [SP-END] */
/* ============================================================
   memoOf() — خريطة حفظ الطالب
   ============================================================ */
function memoOf(sid){
  var p=D.pg[sid],pages={},cnt=0,j;
  ((p&&p.rec)||[])
    .filter(function(e){return e.t!=='tilawa'&&!e.part;})
    .slice()
    .sort(function(a,b){return (a.ts||0)-(b.ts||0)||(a.d<b.d?-1:1);})
    .forEach(function(e){pages[absPage(e.juz,e.page)]=e;});
  var per={};
  for(j=1;j<=30;j++)per[j]=0;
  Object.keys(pages).forEach(function(k){
    var e=pages[k];
    if(e.g!=='redo'&&per[e.juz]!=null){cnt++;per[e.juz]++;}
  });
  var done=0;
  for(j=1;j<=30;j++)if(per[j]>=juzPages(j))done++;
  return {pages:pages,count:cnt,per:per,done:done,pct:Math.round(cnt/604*100)};
}
/* ============================================================
   lastOf() — آخر قراءة وآخر حفظ
   ============================================================ */
function lastOf(sid){
  var recs=((D.pg[sid]&&D.pg[sid].rec)||[])
    .slice()
    .sort(function(a,b){
      return (a.d<b.d?-1:a.d>b.d?1:0)||
             ((a.ts||0)-(b.ts||0))||
             (absPage(a.juz,a.page)-absPage(b.juz,b.page));
    });
  var mem=null;
  recs.forEach(function(e){if(e.t!=='tilawa'&&e.g!=='redo'&&!e.part)mem=e;});
  return {read:recs[recs.length-1]||null,mem:mem};
}
/* ============================================================
   leaderRows() — ترتيب الطلاب حسب النقاط
   ============================================================ */
function leaderRows(f,t,filt){
  var seen={},out=[];
  S.enrollments.forEach(function(e){
    if(e.year!==curYear()||e.status!=='نشط'||seen[e.studentId])return;
    if(filt&&!filt(e))return;
    var s=D.sMap[e.studentId];
    if(!s)return;
    seen[e.studentId]=1;
    out.push({sid:e.studentId,e:e,name:s.name,no:s.no,pt:pointsOf(e.studentId,f,t)});
  });
  out.sort(function(a,b){
    return b.pt.total-a.pt.total||(a.name<b.name?-1:1);
  });
  return out;
}
/* ============================================================
   rashOf() — حالة الرشيدي للطالب (الأساس، يُوسَّع في الجزء 14)
   ============================================================ */
/* (تعريف مكرر قديم أُزيل — يبقى التعريف الأحدث أدناه) */
/* ============================================================
   vDashManager() — لوحة المدير/المشرف
   ============================================================ */

function extraStats(act){
  var n=act.length;
  if(!n)return '';
  var ids={};act.forEach(function(e){ids[e.studentId]=1;});
  var cut_=addDays(today(),-30);
  var P=0,T=0;
  D.classDates.forEach(function(d){
    if(d<cut_)return;
    var m=D.att[d];
    Object.keys(m).forEach(function(sid){if(!ids[sid])return;T++;if(m[sid]==='p')P++;});
  });
  var rate=T?Math.round(P/T*100):null;
  var rash=0,rashPct=0,gender={},pts=0;
  act.forEach(function(e){
    var s=D.sMap[e.studentId];if(!s)return;
    if(s.track==='الرشيدي'){rash++;rashPct+=rashOf(s.id).pct;}
    var g=s.gender||'غير محدد';gender[g]=(gender[g]||0)+1;
    pts+=pointsOf(s.id,'','').total;
  });
  var risks=computeInactivityRisk().length;
  var tdS=S.sessions.filter(function(x){return x.date===today()&&x.status!=='ملغاة';}).length;
  var h='<section class="kpis">'+
    '<div class="kpi"><small>نسبة الحضور (30 يوماً)</small><b>'+(rate==null?'—':rate+'%')+'</b><i>'+fmt(T)+' تحضير</i></div>'+
    '<div class="kpi"><small>متوسط النقاط للطالب</small><b>'+fmt(pts/n)+'</b><i>نقطة</i></div>'+
    '<div class="kpi"><small>طلاب الرشيدي</small><b>'+rash+'</b><i>'+(rash?'متوسط الإنجاز '+Math.round(rashPct/rash)+'%':'—')+'</i></div>'+
    '<div class="kpi"><small>معرّضون للانقطاع</small><b style="color:var(--bad)">'+risks+'</b><i>راجع «التنبؤ بالانقطاع»</i></div>'+
    '<div class="kpi"><small>حصص اليوم</small><b>'+tdS+'</b></div>'+
  '</section>';
  var rows=[];
  for(var i=6;i>=0;i--){
    var d=addDays(today(),-i);
    var m=D.att[d]||{};
    var c={p:0,l:0,a:0};
    Object.keys(m).forEach(function(sid){if(ids[sid]&&c[m[sid]]!=null)c[m[sid]]++;});
    rows.push({label:WEEKDAYS_AR[new Date(d+'T00:00:00').getDay()]+' '+d.slice(5),vals:[c.p,c.l,c.a],total:c.p+c.l+c.a,detail:'ح '+c.p+' · ت '+c.l+' · غ '+c.a});
  }
  h+='<div class="grid g2">'+
    '<div class="card"><h2>الحضور آخر 7 أيام</h2>'+stackBars(rows,[{n:'حاضر',c:'c-a'},{n:'متأخر',c:'c-m'},{n:'غائب',c:'c-b'}])+'</div>'+
    '<div class="card"><h2>المسار والجنس</h2>'+
      stackBars([{label:'القرآن الكريم',vals:[n-rash],total:n-rash,detail:'طالب'},{label:'الرشيدي',vals:[rash],total:rash,detail:'طالب'}].concat(
        Object.keys(gender).map(function(g){return {label:g,vals:[gender[g]],total:gender[g],detail:'طالب'};})
      ),[{n:'طلاب',c:'c-b'}])+
    '</div></div>';
  return h;
}

function vDashManager(Y,act){
  var h=vh('لوحة التحكم','السنة '+esc(Y)+' · '+esc(myRoleAr()),
    W('<button type="button" class="btn" data-act="newStudent">'+ico('plus')+'طالب</button>'+
      '<button type="button" class="btn pri" data-act="newSession">'+ico('plus')+'حصة</button>'));
  var morning=act.filter(function(e){return e.shift==='ذكور';}).length;
  var evening=act.filter(function(e){return e.shift==='إناث';}).length;
  var accepted=S.students.filter(function(s){return s.status==='مقبول';}).length;
  h+='<section class="kpis">'+
    '<div class="kpi"><small>إجمالي الطلاب</small><b>'+fmt(S.students.length)+'</b><i>في السجل كله</i></div>'+
    '<div class="kpi"><small>المقبولون</small><b>'+fmt(accepted)+'</b><i>قيد القبول: '+fmt(S.students.length-accepted)+'</i></div>'+
    '<div class="kpi"><small>الطلاب النشطون</small><b>'+fmt(act.length)+'</b><i>'+esc(Y)+'</i></div>'+
    '<div class="kpi"><small>ذكور / إناث</small><b>'+morning+' / '+evening+'</b><i>توزيع الذكور والإناث</i></div>'+
  '</section>';
  var stages=stageList();
  var shiftRows=stages.map(function(st){
    var a=act.filter(function(e){return e.stage===st&&e.shift==='ذكور';}).length;
    var b=act.filter(function(e){return e.stage===st&&e.shift==='إناث';}).length;
    return {label:st,vals:[a,b],total:a+b,detail:a+' ذ · '+b+' إ'};
  }).filter(function(r){return r.total>0;});
  if(shiftRows.length){
    h+='<div class="grid g2">'+
      '<div class="card"><h2>الطلاب حسب المرحلة والفئة</h2>'+
        stackBars(shiftRows,[{n:'ذكور',c:'c-a'},{n:'إناث',c:'c-b'}])+
      '</div>';
    h+='</div>';
  }
  // توزيع جغرافي
  var cities={};
  S.students.forEach(function(s){
    var c=String(s.city||'').trim();
    if(c)cities[c]=(cities[c]||0)+1;
  });
  var cityRows=Object.keys(cities).sort(function(a,b){return cities[b]-cities[a];}).slice(0,6)
    .map(function(c){return{label:c,vals:[cities[c]],total:cities[c],detail:'طالب'};});
  if(cityRows.length){
    h+='<div class="card"><h2>توزيع الطلاب جغرافيا</h2>'+
       stackBars(cityRows,[{n:'طلاب',c:'c-a'}])+
       '</div>';
  }
  // توزيع بالمراكز
  var centers={};
  act.forEach(function(e){
    var cid=e.centerId||'بدون مركز';
    centers[cid]=(centers[cid]||0)+1;
  });
  if(Object.keys(centers).length>1){
    var centerRows=Object.keys(centers).map(function(cid){
      var name=cid==='بدون مركز'?'بدون مركز':(D.cMap[cid]?D.cMap[cid].name:'—');
      return {label:name,vals:[centers[cid]],total:centers[cid],detail:'طالب'};
    }).sort(function(a,b){return b.total-a.total;}).slice(0,8);
    h+='<div class="card"><h2>الطلاب حسب المركز</h2>'+
       stackBars(centerRows,[{n:'طلاب',c:'c-b'}])+
       '</div>';
  }
  // حضور اليوم + لوحة الشرف
  var td=today();
  var todayMarks=D.att[td]||{};
  var c={p:0,l:0,a:0,u:0};
  act.forEach(function(e){
    var m=todayMarks[e.studentId];
    if(m)c[m]++;
    else c.u++;
  });
  h+='<div class="grid g2">';
  h+='<div class="card"><h2>حضور اليوم</h2>'+
    (D.att[td]?
      '<div class="sumpills">'+
        '<span class="pill good">حاضر '+c.p+'</span>'+
        '<span class="pill warn">متأخر '+c.l+'</span>'+
        '<span class="pill bad">غائب '+c.a+'</span>'+
        '<span class="pill">غير محدد '+c.u+'</span>'+
      '</div>':
      '<p class="note">لم يُسجَّل حضور اليوم بعد.</p>'
    )+
    '</div>';
  var top=leaderRows('','').slice(0,5);
  h+='<div class="card"><h2>لوحة الشرف (النقاط)</h2>'+
    (top.length?
      '<div class="list">'+top.map(function(r,i){
        return '<div class="li"><div>'+
          '<span class="rk t'+(i+1)+'">'+(i+1)+'</span> '+
          '<button type="button" class="linkb" data-act="profile" data-id="'+r.sid+'">'+esc(r.name)+'</button>'+
        '</div><span class="amt">'+fmt(r.pt.total)+' نقطة</span></div>';
      }).join('')+'</div>':
      '<p class="note">لا توجد نقاط بعد.</p>'
    )+
  '</div>';
  h+='</div>';
  // الأكثر حفظاً
  var topMem=S.students.filter(function(s){return s.status==='مقبول';})
    .map(function(s){return{s:s,m:memoOf(s.id)};})
    .filter(function(x){return x.m.count>0;})
    .sort(function(a,b){return b.m.count-a.m.count;})
    .slice(0,5);
  if(topMem.length){
    h+='<div class="card"><h2>الأكثر حفظاً</h2>'+
      '<div class="list">'+topMem.map(function(x,i){
        return '<div class="li"><div>'+
          '<span class="rk t'+(i+1)+'">'+(i+1)+'</span> '+
          '<button type="button" class="linkb" data-act="profile" data-id="'+x.s.id+'">'+esc(x.s.name)+'</button>'+
          '<small>'+x.m.done+' جزءاً مكتملاً</small>'+
        '</div><span class="amt">'+x.m.count+' / 604</span></div>';
      }).join('')+'</div>'+
    '</div>';
  }
  // أعلى المعلمين تقييماً
  var teacherScores=S.teachers.map(function(t){
    var ev=S.tevals.filter(function(e){return e.teacherId===t.id;});
    if(!ev.length)return null;
    var avg=Math.round(ev.reduce(function(s,e){return s+num(e.pct);},0)/ev.length);
    return {t:t,avg:avg,count:ev.length};
  }).filter(Boolean).sort(function(a,b){return b.avg-a.avg;}).slice(0,3);
  if(teacherScores.length){
    h+='<div class="card"><h2>أعلى المعلمين تقييماً</h2>'+
      '<div class="list">'+teacherScores.map(function(x,i){
        return '<div class="li"><div>'+
          '<span class="rk t'+(i+1)+'">'+(i+1)+'</span> '+esc(x.t.name)+
        '</div><span class="amt">'+x.avg+'% ('+x.count+')</span></div>';
      }).join('')+'</div>'+
    '</div>';
  }
  // نشاط الأسبوع
  var wa=new Date();wa.setDate(wa.getDate()-7);
  var waStr=wa.getFullYear()+'-'+pad(wa.getMonth()+1)+'-'+pad(wa.getDate());
  var weekSess=S.sessions.filter(function(x){return x.date>=waStr&&x.status!=='ملغاة';});
  var weekRecs=0;
  S.prog.forEach(function(p){
    ((p&&p.rec)||[]).forEach(function(r){if(r.d>=waStr)weekRecs++;});
  });
  h+='<div class="card"><h2>نشاط هذا الأسبوع</h2>'+
    '<div class="kpis">'+
      '<div class="kpi"><small>حصص منجزة</small><b>'+weekSess.filter(function(x){return x.status==='تمت';}).length+'</b></div>'+
      '<div class="kpi"><small>تسميعات</small><b>'+fmt(weekRecs)+'</b></div>'+
      '<div class="kpi"><small>حصص مجدولة</small><b>'+weekSess.filter(function(x){return x.status==='مجدولة';}).length+'</b></div>'+
    '</div>'+
  '</div>';
  h+=extraStats(act);
  // إجراءات سريعة
  h+='<div class="card"><h2>إجراءات سريعة</h2><div class="btns">'+
    W('<button type="button" class="btn" data-act="newStudent">'+ico('plus')+'طالب جديد</button>')+
    '<button type="button" class="btn" data-act="nav" data-v="rep">'+ico('rep')+'التقارير</button>'+
    '<button type="button" class="btn" data-act="nav" data-v="set">'+ico('set')+'الإعدادات</button>'+
  '</div></div>';
  return h;
}
/* ============================================================
   vDashTeacher() — لوحة المعلم
   ============================================================ */
function vDashTeacher(Y,act){
  var me=S.user||{};
  var tid=myTeacherId();
  var myEnrolls=act.filter(function(e){return e.teacherId===tid;});
  var myStudentIds=myEnrolls.map(function(e){return e.studentId;});
  var mySessions=S.sessions.filter(function(x){return x.teacherId===tid;});
  var td=today();
  var todaySess=mySessions.filter(function(x){return x.date===td&&x.status!=='ملغاة';});
  var wa=new Date();wa.setDate(wa.getDate()-7);
  var waStr=wa.getFullYear()+'-'+pad(wa.getMonth()+1)+'-'+pad(wa.getDate());
  var weekSess=mySessions.filter(function(x){return x.date>=waStr;});
  var h=vh('لوحة المعلم','السنة '+esc(Y),
    W('<button type="button" class="btn pri" data-act="newSession">'+ico('plus')+'حصة جديدة</button>'));
  h+='<section class="kpis">'+
    '<div class="kpi"><small>طلابي</small><b>'+myEnrolls.length+'</b><i>نشطون</i></div>'+
    '<div class="kpi"><small>حصص اليوم</small><b>'+todaySess.length+'</b><i>مجدولة أو جارية</i></div>'+
    '<div class="kpi"><small>حصص الأسبوع</small><b>'+weekSess.length+'</b></div>'+
    '<div class="kpi"><small>تسميعات الأسبوع</small><b>'+fmt(myStudentIds.reduce(function(sum,sid){
      var m=memoOf(sid),c=0;
      Object.keys(m.pages).forEach(function(k){if(m.pages[k].d>=waStr)c++;});
      return sum+c;
    },0))+'</b></div>'+
  '</section>';
  // الدروس القادمة (من الكتب المختارة)
  var upcoming=[];
  var _tt=D.tMap[tid];
  S.books.filter(function(b){return _tt&&(_tt.selectedBooks||[]).indexOf(b.id)>=0;}).forEach(function(b){
    var lessons=S.lessons.filter(function(l){return l.bookId===b.id;})
      .sort(function(a,b){return num(a.order)-num(b.order);});
    var last=mySessions.filter(function(x){return x.bookId===b.id;})
      .sort(function(a,b){return a.date<b.date?1:-1;})[0];
    var lastOrder=last?num(last.lessonOrder):0;
    var next=lessons.find(function(l){return num(l.order)>lastOrder;});
    if(next)upcoming.push({book:b,lesson:next});
  });
  var _nx=(typeof nxTeacherCard==='function')?nxTeacherCard(tid):'';
  if(_nx){h+=_nx;}else{
  if(!upcoming.length&&_tt)h+=plNoBooksHint(_tt);
  if(upcoming.length){
    h+='<div class="card"><h2>الدرس القادم وأهدافه</h2><div class="list">'+
      upcoming.slice(0,6).map(function(u){
        return '<div class="li"><div>'+
          '<b>'+esc(u.book.name)+'</b>'+
          '<small>'+esc(u.lesson.title||'')+' · درس '+esc(u.lesson.order)+'</small>'+plGoalsHtml(u.lesson)+
        '</div>'+
        W('<button type="button" class="btn sm pri" data-act="newSession" data-book="'+u.book.id+'">إعطاؤه</button>')+
        '</div>';
      }).join('')+
    '</div></div>';
  }
  }
  // حضور اليوم
  var todayMarks=D.att[td]||{};
  var c={p:0,l:0,a:0,u:0};
  myEnrolls.forEach(function(e){
    var m=todayMarks[e.studentId];
    if(m)c[m]++;
    else c.u++;
  });
  h+='<div class="card"><h2>حضور اليوم</h2>'+
    (D.att[td]?
      '<div class="sumpills">'+
        '<span class="pill good">حاضر '+c.p+'</span>'+
        '<span class="pill warn">متأخر '+c.l+'</span>'+
        '<span class="pill bad">غائب '+c.a+'</span>'+
        '<span class="pill">غير محدد '+c.u+'</span>'+
      '</div>':
      '<p class="note">لم يُسجَّل حضور اليوم بعد.</p>'
    )+
  '</div>';
  // طلابي حسب النقاط
  var myLeader=myStudentIds.map(function(sid){
    var s=D.sMap[sid];
    if(!s)return null;
    return {sid:sid,name:s.name,pt:pointsOf(sid,'','')};
  }).filter(Boolean).sort(function(a,b){return b.pt.total-a.pt.total;});
  if(myLeader.length){
    h+='<div class="card"><h2>طلابي (حسب النقاط)</h2>'+
      '<div class="list">'+myLeader.map(function(r,i){
        return '<div class="li"><div>'+
          '<span class="rk t'+(i+1)+'">'+(i+1)+'</span> '+
          '<button type="button" class="linkb" data-act="profile" data-id="'+r.sid+'">'+esc(r.name)+'</button>'+
          '<small>حضور '+r.pt.p+' · غياب '+r.pt.a+'</small>'+
        '</div><span class="amt">'+fmt(r.pt.total)+' نقطة</span></div>';
      }).join('')+'</div>'+
    '</div>';
  }
  return h;
}
/* ============================================================
   vDash() — الموزّع
   ============================================================ */
function vDash(){
  try{
    var Y=curYear();
    var act=S.enrollments.filter(function(e){return e.year===Y&&e.status==='نشط';});
    if(!S.students.length){
      var h=vh('لوحة التحكم','السنة الدراسية '+esc(Y),
        W('<button type="button" class="btn pri" data-act="newStudent">'+ico('plus')+'أول طالب</button>'));
      h+='<div class="card raise">'+emptyBox('لا توجد بيانات بعد',
        'ابدأ بإضافة أول طالب، أو استورد قائمة من Excel.',
        W('<div class="btns" style="justify-content:center">'+
          '<button type="button" class="btn pri" data-act="newStudent">'+ico('plus')+'إضافة أول طالب</button>'+
          '</div>'))+'</div>';
      return h;
    }
    if(myRole()==='teacher')return vDashTeacher(Y,act);
    return vDashManager(Y,act);
  }catch(e){
    console.error('vDash error:',e);
    return '<div class="card">'+
      '<h2>تعذّر تحميل لوحة التحكم</h2>'+
      '<p class="note">'+esc(e.message||String(e))+'</p>'+
      '<p class="note">افتح Console (F12) لعرض التفاصيل.</p>'+
      '<div class="btns" style="margin-top:10px">'+
        '<button type="button" class="btn" data-act="nav" data-v="set">الإعدادات</button>'+
      '</div>'+
    '</div>';
  }
}
/* ============================================================
   تسجيل صفحة لوحة التحكم
   ============================================================ */
VIEWS.dash=function(){
  var body=vDash();
  try{
    if(myRole()==='student'||myRole()==='parent')return body;
    var nm=(S.profile&&S.profile.name)||'';
    if(!nm||nm==='مدير محلي')nm=(S.profile&&S.profile.name)||'';
    var fem=(S.gender==='إناث');
    var w='<div class="welcome"><small>أهلاً بك</small><h1>'+(fem?'أستاذة ':'أستاذ ')+esc(nm)+'</h1><p>'+esc(roleName(myRole()))+'</p></div>';
    return w+body;
  }catch(e){return body;}
};
/* ============================================================
   ACT placeholders (لتجنّب أخطاء الأزرار قبل بناء بقية الأجزاء)
   ============================================================ */
if(!ACT.newStudent)ACT.newStudent=function(){toast('سيُفعَّل في الجزء 7');};
if(!ACT.newSession)ACT.newSession=function(){toast('سيُفعَّل في الجزء 12');};
if(!ACT.profile)ACT.profile=function(){toast('سيُفعَّل في الجزء 7');};
if(!ACT.newEnroll)ACT.newEnroll=function(){toast('سيُفعَّل في الجزء 8');};
// ✅ نهاية الجزء 5 من 20 (بعد التحقق)
 // [الجزء 6: تسجيل الدخول + Supabase + boot]
