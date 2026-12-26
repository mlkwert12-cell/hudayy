/* ============================================================
   enLabel — وصف كامل للتسجيل
   ============================================================ */
function enLabel(e){
  return sName(e.studentId)+' — '+e.stage+' '+e.section+' ('+e.shift+') '+e.year;
}
/* ============================================================
   haOpts — خيارات الحلقات (مرشحة بالمركز)
   ============================================================ */
function teacherOptsFor(cid){
  var list=S.teachers.filter(function(t){return !cid||t.centerId===cid||S.halaqat.some(function(h){return h.teacherId===t.id&&h.centerId===cid;});})
    .sort(function(a,b){return a.name<b.name?-1:1;});
  return list.map(function(t){return [t.id,t.name];});
}
function haOpts(cid,tid){
  var list=S.halaqat
    .filter(function(h){return (!cid||h.centerId===cid)&&(!tid||h.teacherId===tid);})
    .sort(function(a,b){return a.name<b.name?-1:1;});
  return [['','بدون حلقة']].concat(list.map(function(h){return [h.id,h.name];}));
}
/* ============================================================
   vEnroll — قائمة التسجيلات
   ============================================================ */
function vEnroll(){
  var Y=curYear();
  var q=(S.ui.eq||'').trim().toLowerCase();
  var est=S.ui.est||'';
  var esh=S.ui.esh||'';
  var ece=S.ui.ece||'';
  var etc=S.ui.etc||'';
  var rows=S.enrollments.filter(function(e){
    if(e.year!==Y)return false;
    if(est&&e.stage!==est)return false;
    if(esh&&e.shift!==esh)return false;
    if(ece&&e.centerId!==ece)return false;
    if(etc&&e.teacherId!==etc)return false;
    if(q&&(sName(e.studentId)+' '+sNo(e.studentId)+' '+(e.self_no||'')).toLowerCase().indexOf(q)<0)return false;
    return true;
  }).sort(function(a,b){return sName(a.studentId)<sName(b.studentId)?-1:1;});
  var shown=rows.slice(0,LIMIT);
  var h=vh('التسجيلات',
    'تسجيلات السنة '+esc(Y)+' · '+fmt(rows.length)+' تسجيل',
    '<button type="button" class="btn" data-act="exportEnrollXlsx">'+ico('dl')+'تحميل (Excel)</button>'+
    W('<button type="button" class="btn pri" data-act="newEnroll">'+ico('plus')+'تسجيل جديد</button>'));
  h+='<div class="filters">'+
    '<input id="eq" type="search" '+bindAttr('eq')+' value="'+esc(S.ui.eq||'')+'" placeholder="بحث بالاسم أو الرقم" aria-label="بحث">'+
    '<select id="est" '+bindAttr('est')+' aria-label="المرحلة">'+selOpts(stageList(),est,'كل المراحل')+'</select>'+
    '<select id="esh" '+bindAttr('esh')+' aria-label="ذكور / إناث">'+selOpts(SHIFTS,esh,'الكل')+'</select>'+
    (S.centers.length?'<select id="ece" '+bindAttr('ece')+' aria-label="المركز">'+selOpts(S.centers.map(function(c){return [c.id,c.name];}),ece,'كل المراكز')+'</select>':'')+
    (S.teachers.length?'<select id="etc" '+bindAttr('etc')+' aria-label="المعلم">'+selOpts(S.teachers.map(function(t){return [t.id,t.name];}),etc,'كل المعلمين')+'</select>':'')+
  '</div>';
  if(!rows.length){
    h+=emptyBox(
      'لا توجد تسجيلات في هذه السنة',
      'سجّل طالباً مقبولاً في مرحلة وقسم وفترة، واربطه بمركز وحلقة ومستوى.',
      W('<button type="button" class="btn pri" data-act="newEnroll">تسجيل طالب</button>')
    );
    return h;
  }
  h+=tbl([
    {h:'الطالب',f:function(e){
      return '<button type="button" class="linkb" data-act="profile" data-id="'+esc(e.studentId)+'">'+
        esc(sName(e.studentId))+'</button>'+
        '<span class="sub">رقم '+esc(sNo(e.studentId))+(e.self_no?' · ذاتي '+esc(e.self_no):'')+'</span>';
    }},
    {h:'المرحلة',f:function(e){return esc(e.stage);}},
    {h:'القسم',f:function(e){return esc(e.section);}},
    {h:'ذكور / إناث',f:function(e){return esc(e.shift);}},
    {h:'المركز',f:function(e){
      var c=e.centerId&&D.cMap[e.centerId];
      return c?esc(c.name):'<span class="note">—</span>';
    }},
    {h:'الحلقة',f:function(e){
      var ha=e.halaqaId&&S.halaqat.filter(function(x){return x.id===e.halaqaId;})[0];
      return ha?esc(ha.name):'<span class="note">—</span>';
    }},
    {h:'المستوى',f:function(e){return esc(e.level||'—');}},
    {h:'المعلم',f:function(e){return esc(e.teacherId?tName(e.teacherId):'—');}},
    {h:'الحالة',f:function(e){return enPill(e.status);}},
    {h:'',a:1,f:function(e){
      var act='';
      if(canWrite()){
        act='<button type="button" class="ibtn" data-act="editEnroll" data-id="'+e.id+'" aria-label="تعديل" title="تعديل">'+ico('edit')+'</button>'+
          '<button type="button" class="ibtn" data-act="delEnroll" data-id="'+e.id+'" aria-label="حذف" title="حذف">'+ico('trash')+'</button>';
      }
      return act;
    }}
  ],shown)+limitNote(rows.length);
  return h;
}
VIEWS.enroll=vEnroll;
/* ============================================================
   enrollForm — إضافة/تعديل تسجيل
   ============================================================ */
function enrollForm(id,sid){
  var e=id?S.enrollments.find(function(x){return x.id===id;}):null;
  var st=S.settings;
  var list=S.students.filter(function(s){
    return s.status==='مقبول'||(e&&s.id===e.studentId)||s.id===sid;
  }).sort(function(a,b){return a.name<b.name?-1:1;});
  if(!list.length){
    toast('لا يوجد طلاب مقبولون. غيّر حالة الطالب إلى «مقبول» أولاً.');
    return;
  }
  var v=e?Object.assign({},e):{
    studentId:sid||'',
    year:curYear(),
    stage:st.stages[0]||'الابتدائية',
    section:st.sections[0]||'أ',
    shift:SHIFTS[0]||'ذكور',
    status:'نشط',
    date:today(),
    centerId:'',
    halaqaId:'',
    teacherId:'',
    level:''
  };
  var lastC=v.centerId||'';
  var lastH=v.halaqaId||'';
  var lastT=v.teacherId||'';
  M.push({
    title:e?'تعديل التسجيل':'تسجيل جديد',
    values:v,
    wide:1,
    fields:[
      {k:'studentId',l:'الطالب',t:'select',req:1,full:1,
        o:[['','اختر الطالب…']].concat(list.map(function(s){
          return [s.id,s.no+' — '+s.name+(s.self_no?' ('+s.self_no+')':'')];
        }))},
      {k:'year',l:'السنة الدراسية',t:'select',o:withCur(yearsList(),v.year)},
      {k:'status',l:'حالة التسجيل',t:'select',o:ENST},
      {k:'centerId',l:'المركز',t:'select',
        o:[['','بدون مركز']].concat(S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;})
          .map(function(c){return [c.id,c.name];}))},
      {k:'teacherId',l:'المعلم',t:'select',
        o:[['','اختر المعلم…']].concat(teacherOptsFor(v.centerId)),
        hint:'اختر المعلم أولاً لتظهر حلقاته.'},
      {k:'halaqaId',l:'الحلقة',t:'select',o:haOpts(v.centerId,v.teacherId),
        hint:'تظهر حلقات المعلم المختار، ويُحدَّد المستوى تلقائياً من الحلقة.'},
      {k:'level',l:'المستوى',t:'select',
        o:[['','غير محدد']].concat(withCur(levelsList(),v.level))},
      {k:'stage',l:'المرحلة',t:'select',o:withCur(stageList(),v.stage)},
      {k:'section',l:'القسم',t:'select',o:withCur(st.sections,v.section)},
      {k:'shift',l:'ذكور / إناث',t:'select',o:SHIFTS},
      {k:'date',l:'تاريخ التسجيل',t:'date'},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ],
    onInput:function(form){
      var cEl=form.elements.centerId;
      var hEl=form.elements.halaqaId;
      var tEl=form.elements.teacherId;
      var lEl=form.elements.level;
      if(!cEl||!hEl||!tEl)return;
      function fill(el,opts){
        el.innerHTML=opts.map(function(o){
          return '<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>';
        }).join('');
      }
      if(cEl.value!==lastC){
        lastC=cEl.value;
        fill(tEl,[['','اختر المعلم…']].concat(teacherOptsFor(lastC)));
        fill(hEl,haOpts(lastC,''));
        lastT='';lastH='';
      }
      if(tEl.value!==lastT){
        lastT=tEl.value;
        fill(hEl,haOpts(lastC,lastT));
        lastH='';
      }
      if(hEl.value!==lastH){
        lastH=hEl.value;
        var ha=S.halaqat.filter(function(x){return x.id===lastH;})[0];
        if(ha){
          if(ha.teacherId&&tEl.value!==ha.teacherId){tEl.value=ha.teacherId;lastT=ha.teacherId;}
          if(ha.level&&lEl)lEl.value=ha.level;
          var sEl2=form.elements.stage; if(ha.stage&&sEl2)sEl2.value=ha.stage;
        }
        /* المستوى والمرحلة يتبعان الحلقة ولا يُختاران يدوياً حين تحدّدهما الحلقة */
        if(lEl)lEl.disabled=!!(ha&&ha.level);
        var sEl3=form.elements.stage; if(sEl3)sEl3.disabled=!!(ha&&ha.stage);
      }
    },
    submit:function(x){
      if(!x.studentId)return 'اختر الطالب.';
      if(S.halaqat.length&&!x.halaqaId){
        return 'اختر الحلقة. أنشئ الحلقات من قسم «المراكز والحلقات» إن لم تكن موجودة.';
      }
      if(x.halaqaId){
        var ha=S.halaqat.filter(function(h){return h.id===x.halaqaId;})[0];
        if(ha){
          if(x.centerId&&ha.centerId!==x.centerId){
            return 'هذه الحلقة لا تتبع المركز المختار.';
          }
          if(x.status==='نشط'&&hqFull(ha.id,x.studentId)&&!(e&&e.halaqaId===ha.id))return hqCapMsg(ha.id);
          x.centerId=ha.centerId;
          if(ha.teacherId)x.teacherId=ha.teacherId;
          if(ha.level)x.level=ha.level;
          if(ha.stage)x.stage=ha.stage;
        }
      }
      if(S.enrollments.some(function(o){
        return o.studentId===x.studentId&&o.year===x.year&&(!e||o.id!==e.id);
      })){
        return 'هذا الطالب مسجّل في هذه السنة من قبل. عدّل التسجيل الموجود.';
      }
      var log=((e&&e.levelLog)||[]).slice();
      var oldLevel=e?(e.level||''):'';
      var newLevel=x.level||'';
      if(oldLevel!==newLevel&&(newLevel||oldLevel)){
        log.push({from:oldLevel,to:newLevel,date:today()});
      }
      x.levelLog=log;
      var _mv=((e&&e.moves)||[]).slice();
      if(e&&e.halaqaId&&x.halaqaId&&e.halaqaId!==x.halaqaId)_mv.push({from:e.halaqaId,to:x.halaqaId,date:today(),by:lvMyName()});
      x.moves=_mv;
      var ps=[];
      if(x.status==='نشط'){
        S.enrollments.forEach(function(o){
          if(o.studentId===x.studentId&&o.id!==(e&&e.id)&&o.status==='نشط'&&o.year<x.year){
            ps.push(Data.put('enrollments',o.id,Object.assign({},o,{status:'منتهٍ'})));
          }
        });
      }
      ps.push(Data.put('enrollments',e?e.id:uid(),Object.assign({},e||{},x)));
      return Promise.all(ps).then(function(){
        return x.teacherId?hbSyncTeacherBooks(x.teacherId):-9;
      }).then(function(nb){
        toast((e?'تم تحديث التسجيل':
          'تم التسجيل'+(ps.length>1?' وأُنهيت تسجيلات السنوات السابقة (مع حفظها في السجل)':''))+(nb!==-9&&nb!==-1?hbBooksNote(nb):''));
      });
    }
  });
}
/* ============================================================
   ACT: التسجيلات
   ============================================================ */
ACT.newEnroll=function(d){
  if(!canWrite())return;
  enrollForm(null,d&&d.sid);
};
ACT.editEnroll=function(d){
  if(!canWrite())return;
  enrollForm(d.id);
};
ACT.delEnroll=function(d){
  if(!canWrite())return;
  var e=find('enrollments',d.id);
  if(!e)return;
  confirmBox(
    'حذف التسجيل',
    'سيُحذف تسجيل «'+sName(e.studentId)+'» لسنة '+e.year+'.',
    'حذف',
    function(){
      Data.del('enrollments',e.id)
       .then(function(){toast('تم الحذف');},function(er){toast(errMsg(er));});
    }
  );
};
/* ============================================================
   تصدير التسجيلات إلى Excel
   ============================================================ */
ACT.exportEnrollXlsx=function(){
  derive();
  var Y=curYear();
  var rows=S.enrollments.filter(function(e){return e.year===Y;})
    .sort(function(a,b){return sName(a.studentId)<sName(b.studentId)?-1:1;});
  if(!rows.length){toast('لا توجد تسجيلات في هذه السنة.');return;}
  var head=['السنة','الرقم','الرقم الذاتي','الطالب','المرحلة','القسم','ذكور / إناث','المركز','الحلقة','المستوى','المعلم','الحالة','تاريخ التسجيل'];
  var data=rows.map(function(e){
    var c=e.centerId&&D.cMap[e.centerId];
    var ha=e.halaqaId&&S.halaqat.filter(function(x){return x.id===e.halaqaId;})[0];
    return [
      e.year, num(sNo(e.studentId)), e.self_no||'',
      sName(e.studentId), e.stage, e.section, e.shift,
      c?c.name:'', ha?ha.name:'', e.level||'',
      e.teacherId?tName(e.teacherId):'',
      e.status, e.date||''
    ];
  });
  downloadXlsx('التسجيلات-'+Y,[{name:'التسجيلات-'+Y,title:'تسجيلات السنة '+Y,head:head,rows:data}],{scope:'السنة '+Y});
};
// ✅ نهاية الجزء 8 من 20 (بعد التحقق)
 // [الجزء 9: المناطق + المراكز + الحلقات + المشرفون + المعلمون]
/* ============================================================
   إحصاءات المراكز والمناطق
   ============================================================ */
function computeRegionStats(rid){
  var Y=curYear();
  var centers=S.centers.filter(function(c){return c.regionId===rid;});
  var centerIds=centers.map(function(c){return c.id;});
  var enrolls=S.enrollments.filter(function(e){
    return e.year===Y&&e.status==='نشط'&&centerIds.indexOf(chOf(e).cid)>=0;
  });
  var teacherIds=[];
  enrolls.forEach(function(e){var _t=chOf(e).tid;if(_t&&teacherIds.indexOf(_t)<0)teacherIds.push(_t);});
  var uniqStudents={};
  enrolls.forEach(function(e){uniqStudents[e.studentId]=1;});
  return {
    centers:centers.length,
    halaqat:S.halaqat.filter(function(h){return centerIds.indexOf(h.centerId)>=0;}).length,
    teachers:teacherIds.length,
    students:Object.keys(uniqStudents).length
  };
}
function computeCenterStats(cid){
  var Y=curYear();
  var enrolls=S.enrollments.filter(function(e){
    return e.year===Y&&e.status==='نشط'&&chOf(e).cid===cid;
  });
  var teacherIds=[];
  enrolls.forEach(function(e){var _t=chOf(e).tid;if(_t&&teacherIds.indexOf(_t)<0)teacherIds.push(_t);});
  var uniq={};
  enrolls.forEach(function(e){uniq[e.studentId]=1;});
  return {
    halaqat:S.halaqat.filter(function(h){return h.centerId===cid;}).length,
    teachers:teacherIds.length,
    students:Object.keys(uniq).length
  };
}
/* ============================================================
   إحصاءات المشرفين والمعلمين
   ============================================================ */
function supStats(sid){
  var Y=curYear();
  var centers=S.centers.filter(function(c){return c.supervisorId===sid;});
  var region=S.regions.filter(function(r){return r.rmId===sid;});
  return {
    centers:centers.length,
    regions:region.length
  };
}
function tStats(tid){
  var Y=curYear();
  var enrolls=S.enrollments.filter(function(e){
    return chOf(e).tid===tid&&e.year===Y&&e.status==='نشط';
  });
  var uniq={};
  enrolls.forEach(function(e){uniq[e.studentId]=1;});
  var p=0,l=0,a=0,x=0;
  Object.keys(D.tatt).forEach(function(d){
    var st=D.tatt[d][tid];
    if(st==='p')p++;
    else if(st==='l')l++;
    else if(st==='a')a++;
    else if(st==='e')x++;
  });
  var n=p+l+a;
  var ev=S.tevals.filter(function(e){return e.teacherId===tid;})
    .sort(function(a,b){return a.period<b.period?1:-1;});
  var avg=ev.length?Math.round(ev.reduce(function(s,e){return s+num(e.pct);},0)/ev.length):null;
  return {
    p:p, l:l, a:a, x:x,
    rate:n?Math.round((p+0.5*l)/n*100):null,
    avg:avg,
    ev:ev,
    students:Object.keys(uniq).length,
    enrolls:enrolls.length
  };
}
/* ============================================================
   vRegions — قائمة المناطق
   ============================================================ */
function vRegions(){
  var rows=S.regions.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  var canManage=isAtLeast(5);
  var h=vh('المناطق',
    'كل منطقة يديرها مدير منطقة، وكل مركز ينتمي لمنطقة',
    canManage?A('<button type="button" class="btn pri" data-act="newRegion">'+ico('plus')+'منطقة جديدة</button>'):'');
  if(!canManage&&!rows.length){
    return h+'<div class="card"><p class="note">إدارة المناطق متاحة لمدير المنطقة والمدير العام فقط.</p></div>';
  }
  if(!canManage){
    h+='<div class="banner">إضافة/تعديل المناطق متاحة لمدير المنطقة والمدير العام فقط.</div>';
  }
  if(!rows.length){
    h+=emptyBox('لا توجد مناطق بعد',
      'أضف أول منطقة، ثم عيّن لها مدير منطقة من الحسابات المسجّلة.',
      canManage?'':'');
    return h;
  }
  h+=tbl([
    {h:'المنطقة',f:function(r){
      return '<b>'+esc(r.name)+'</b>'+(r.code?'<span class="sub">رمز '+esc(r.code)+'</span>':'');
    }},
    {h:'مدير المنطقة',f:function(r){
      var p=(SB.users||[]).filter(function(u){
        return u.region_id===r.id&&(u.role==='rm'||u.role==='admin');
      })[0];
      if(!p){
        var local=S.supervisors.filter(function(s){return s.rmOfRegion===r.id||(s.regionId===r.id&&supLevelNorm(s.level)==='مدير منطقة');})[0];
        if(local)return esc(local.name);
      }
      return p?esc(p.name||p.email):'<span class="pill warn">لم يُعيَّن</span>';
    }},
    {h:'الإدارة',f:function(r){var d=r.deptId&&find('depts',r.deptId);return d?esc(d.name):'<span class="note">—</span>';}},
    {h:'المراكز',n:1,f:function(r){return computeRegionStats(r.id).centers;}},
    {h:'الحلقات',n:1,f:function(r){return computeRegionStats(r.id).halaqat;}},
    {h:'المعلمون',n:1,f:function(r){return computeRegionStats(r.id).teachers;}},
    {h:'الطلاب',n:1,f:function(r){return computeRegionStats(r.id).students;}},
    {h:'',a:1,f:function(r){
      return canManage?A(
        '<button type="button" class="ibtn" data-act="editRegion" data-id="'+r.id+'" aria-label="تعديل">'+ico('edit')+'</button>'+
        '<button type="button" class="ibtn" data-act="delRegion" data-id="'+r.id+'" aria-label="حذف">'+ico('trash')+'</button>'
      ):'';
    }}
  ],rows);
  return h;
}
VIEWS.regions=vRegions;
/* ============================================================
   regionForm — إضافة/تعديل منطقة
   ============================================================ */
function regionForm(id){
  var r=id?find('regions',id):null;
  var sups=S.supervisors.filter(function(s){return supLevelNorm(s.level)==='مدير منطقة';});
  var userOpts=[['','—']].concat(sups.map(function(s){return [s.id,s.name];}));
  M.push({
    title:r?'تعديل المنطقة':'منطقة جديدة',
    values:r||{},
    fields:[
      {k:'name',l:'اسم المنطقة',req:1,full:1},
      {k:'code',l:'رمز مختصر (اختياري)',hint:'مثال: حلب، دمشق، ريف'},
      {k:'deptId',l:'الإدارة',t:'select',o:[['','بدون إدارة']].concat(S.depts.slice().sort(function(a,b){return a.name<b.name?-1:1;}).map(function(d){return [d.id,d.name];}))},
      {k:'rmId',l:'مدير المنطقة (اختياري)',t:'select',o:userOpts,
        hint:'المشرفون من نوع «مشرف منطقة» فقط.'},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ].concat(myLevel()>=6?[{k:'gender',l:'المنطقة: ذكور أم إناث؟',t:'select',req:1,o:[['','اختر…'],['ذكور','ذكور'],['إناث','إناث']],hint:'يحدده المشرف العام فقط، ولا يُجمع الجنسان إلا عنده.'}]:[]),
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل اسم المنطقة.';
      if(myLevel()<6) x.gender=(r&&r.gender)||(S.regions.filter(function(o){return o.deptId===x.deptId&&o.gender;})[0]||{}).gender||S.gender||'';
      if(!x.gender)return 'يحدد المشرف العام للمنطقة: ذكور أو إناث.';
      if(x.deptId&&S.regions.some(function(o){return o.deptId===x.deptId&&o.gender&&o.gender!==x.gender&&(!r||o.id!==r.id);}))return 'لا يمكن جمع الذكور والإناث في إدارة واحدة.';
      if(!x.deptId&&S.me&&S.me.deptId)x.deptId=S.me.deptId;
      if(S.regions.some(function(o){return o.name===x.name&&(!r||o.id!==r.id);})){
        return 'توجد منطقة بهذا الاسم.';
      }
      return Data.put('regions',r?r.id:uid(),Object.assign({},r||{},x)).then(function(){
        toast(r?'تم تحديث المنطقة':'أُضيفت المنطقة');
      });
    }
  });
}
ACT.newRegion=function(){if(isAtLeast(5))regionForm();};
ACT.editRegion=function(d){if(isAtLeast(5))regionForm(d.id);};
ACT.delRegion=function(d){
  if(!isAtLeast(5))return;
  var r=find('regions',d.id);
  if(!r)return;
  if(S.centers.some(function(c){return c.regionId===r.id;})){
    toast('لا يمكن حذف منطقة لها مراكز. احذف مراكزها أولاً.');
    return;
  }
  confirmBox('حذف المنطقة','ستُحذف «'+r.name+'» نهائياً.','حذف',function(){
    Data.del('regions',r.id).then(function(){toast('حُذفت');},function(e){toast(errMsg(e));});
  });
};
/* ============================================================
   vCenters — المراكز والحلقات
   ============================================================ */
function vCenters(){
  var canManage=isAtLeast(3);
  var cs=S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  var hs=S.halaqat.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  var h=vh('المراكز والحلقات',
    'كل مركز ينتمي لمنطقة، وكل حلقة تنتمي لمركز ومعلم',
    canManage?A(
      (isAtLeast(4)?'<button type="button" class="btn" data-act="exportCentersXlsx">'+ico('dl')+'تحميل (Excel)</button>'+'<button type="button" class="btn" data-act="importExcel" data-col="centers">'+ico('ul')+'استيراد (Excel)</button>'+'<button type="button" class="btn" data-act="downloadImportTemplate" data-col="centers">'+ico('dl')+'نموذج الاستيراد</button>'+'<button type="button" class="btn" data-act="newCenter">'+ico('plus')+'مركز جديد</button>':'')+
      '<button type="button" class="btn pri" data-act="newHalaqa">'+ico('plus')+'حلقة جديدة</button>'+'<button type="button" class="btn" data-act="hqLevelUp">'+ico('star')+'رفع مستوى كل الحلقات</button>'+(hqLastLevelUp()?'<button type="button" class="btn" data-act="hqLevelUndo">تراجع عن آخر رفع</button>':'')+'<button type="button" class="btn" data-act="chCheck">'+ico('eye')+'فحص الربط'+chBadge()+'</button>'
    ):'');
  if(!canManage){
    h+='<div class="banner">إضافة/تعديل المراكز والحلقات متاحة للمشرف فما فوق.</div>';
  }
  // المراكز
  h+='<div class="card"><h2>المراكز ('+cs.length+')</h2>';
  if(!cs.length){
    h+=emptyBox('لا توجد مراكز بعد',
      'أضف المراكز أولاً، ثم أنشئ حلقات كل مركز وربطها بمعلميها.', '');
  }else{
    h+=tbl([
      {h:'المركز',f:function(c){
        return '<b>'+esc(c.name)+'</b>'+(c.ex?'<span class="sub">بيانات تجريبية</span>':'');
      }},
      {h:'المنطقة',f:function(c){
        var r=c.regionId&&D.rMap[c.regionId];
        return r?esc(r.name):'<span class="pill warn">—</span>';
      }},
      {h:'مشرف المركز',f:function(c){
        if(c.supervisorId){
          var u=(SB.users||[]).filter(function(x){return x.id===c.supervisorId;})[0];
          if(u)return esc(u.name||u.email);
          var sup=D.supMap[c.supervisorId];
          if(sup)return esc(sup.name);
        }
        var sc=S.supervisors.filter(function(x){return x.centerId===c.id&&supLevelNorm(x.level)==='مدير مركز';})[0];
        if(sc)return esc(sc.name);
        return '<span class="pill warn">لم يُعيَّن</span>';
      }},
      {h:'الحلقات',n:1,f:function(c){return computeCenterStats(c.id).halaqat;}},
      {h:'المعلمون',n:1,f:function(c){return computeCenterStats(c.id).teachers;}},
      {h:'الطلاب',n:1,f:function(c){return computeCenterStats(c.id).students;}},
      {h:'',a:1,f:function(c){
        return canManage?A(
          '<button type="button" class="ibtn" data-act="editCenter" data-id="'+c.id+'" aria-label="تعديل">'+ico('edit')+'</button>'+
          '<button type="button" class="ibtn" data-act="delCenter" data-id="'+c.id+'" aria-label="حذف">'+ico('trash')+'</button>'
        ):'';
      }}
    ],cs);
  }
  h+='</div>';
  // الحلقات
  h+='<div class="card"><h2>الحلقات ('+hs.length+')</h2>';
  if(!hs.length){
    h+=emptyBox('لا توجد حلقات بعد',
      'أنشئ مركزاً أولاً ثم أضف حلقاته واربط كل حلقة بمعلم.', '');
  }else{
    h+=hqCards(hs,canManage);
  }
  h+='</div>';
  return h;
}
VIEWS.centers=vCenters;
/* ============================================================
   centerForm — إضافة/تعديل مركز
   ============================================================ */
function centerForm(id){
  var c=id?find('centers',id):null;
  var regionOpts=[['','بدون منطقة']].concat(S.regions.slice().sort(function(a,b){return a.name<b.name?-1:1;})
    .map(function(r){return [r.id,r.name];}));
  var supOpts=[['','بدون مشرف']].concat(S.supervisors.filter(function(s){return supLevelNorm(s.level)==='مدير مركز';})
    .map(function(s){return [s.id,s.name];}));
  M.push({
    title:c?'تعديل المركز':'مركز جديد',
    values:c||{},
    fields:[
      {k:'name',l:'اسم المركز',req:1,full:1},
      {k:'regionId',l:'المنطقة',t:'select',o:regionOpts},
      {k:'supervisorId',l:'مشرف المركز',t:'select',o:supOpts},
      {k:'area',l:'الحي / العنوان'},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ],
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل اسم المركز.';
      if(S.centers.some(function(o){return o.name===x.name&&(!c||o.id!==c.id);})){
        return 'يوجد مركز بهذا الاسم.';
      }
      if(!x.regionId){
        return 'اختر المنطقة.';
      }
      return Data.put('centers',c?c.id:uid(),Object.assign({},c||{},x)).then(function(){
        toast(c?'تم التحديث':'تمت إضافة المركز');
      });
    }
  });
}
/* ============================================================
   ربط كتب منهاج المستوى بمعلم الحلقة تلقائياً (بلا اختيار يدوي من المعلم)
   - يُحسب من مستوى كل حلقة للمعلم (CURR) ومن كتب مركز الحلقة.
   - autoBooks = ما رُبط تلقائياً؛ عند تغيير المستوى يُستبدل ويبقى ما اختاره المعلم بنفسه.
   ============================================================ */
function hbWantedBooks(tid,opt){
  opt=opt||{};
  var hs=S.halaqat.filter(function(h){return h.teacherId===tid&&h.id!==opt.drop;});
  (opt.extra||[]).forEach(function(h){ hs=hs.filter(function(o){return o.id!==h.id;}); if(h.teacherId===tid)hs.push(h); });
  var want=[];
  hs.forEach(function(h){
    var keys={};
    plSubjectsOfLevel(cuLevelNum(h)).forEach(function(sj){plSubjKeys(sj).forEach(function(k){if(k)keys[k]=1;});});
    S.books.forEach(function(b){ if(b.centerId===h.centerId&&keys[plKey(b.name)]&&want.indexOf(b.id)<0)want.push(b.id); });
  });
  return want;
}
/* يحسب تعديل كتب معلم (دون حفظ): {t,want,data|null} ؛ data=null إن لم يتغير شيء */
function hbTeacherPatch(tid,opt){
  opt=opt||{};
  var t=find('teachers',tid);
  if(!t||!tid)return null;
  var want; try{ want=hbWantedBooks(tid,opt); }catch(e){ return null; }
  var oldAuto=t.autoBooks||[], cur=t.selectedBooks||[];
  var sel=cur.filter(function(id){return oldAuto.indexOf(id)<0;});
  want.forEach(function(id){if(sel.indexOf(id)<0)sel.push(id);});
  var same=sel.length===cur.length&&sel.every(function(id){return cur.indexOf(id)>=0;})&&want.length===oldAuto.length&&want.every(function(id){return oldAuto.indexOf(id)>=0;});
  return {t:t,want:want,data:same?null:Object.assign({},t,{selectedBooks:sel,autoBooks:want})};
}
function hbSyncTeacherBooks(tid,opt){
  var r=hbTeacherPatch(tid,opt);
  if(!r)return Promise.resolve(-1);
  if(!r.data)return Promise.resolve(r.want.length);
  return Data.put('teachers',tid,r.data).then(function(){return r.want.length;},function(){return -2;});   /* -2: رفض الخادم الحفظ */
}
/* دفعة واحدة لعدة معلمين: byT = {معرّف المعلم: [حلقاته بعد التعديل]} */
function hbSyncManyTeachers(byT){
  var items=[];
  Object.keys(byT).forEach(function(tid){
    var r=hbTeacherPatch(tid,{extra:byT[tid]});
    if(r&&r.data)items.push({id:tid,data:r.data});
  });
  return items.length?batchPut('teachers',items).then(function(){return items.length;},function(){return -2;}):Promise.resolve(0);
}
function hbBooksNote(n){
  if(n>0)return ' — وصل المعلم برنامج المستوى: '+n+' كتاباً بأهدافها';
  if(n===0)return ' — لا توجد في المركز كتب لهذا المستوى بعد؛ استورد خطط الكتب فتصل للمعلم تلقائياً';
  if(n===-2)return ' — تعذّر ربط كتب المستوى بالمعلم تلقائياً (صلاحيات)؛ يختارها المعلم من «كتبي»';
  return '';
}
/* ============================================================
   رفع مستوى الحلقات: لكل الحلقات دفعة واحدة أو لحلقة واحدة، مع تراجع عن آخر رفع.
   - الحلقة ترتفع مستوى واحداً؛ طلابها النشطون يرتفعون معها (يُسجَّل في levelLog)،
     ومرحلتها تتبع المستوى إن كانت المقترحة له، ويصل معلميها برنامج المستوى الجديد فوراً.
   ============================================================ */
function hqNextLevel(cur){
  var l=levelsList(), i=l.indexOf(cur);
  if(i<0){ var n=cuLevelNum({level:cur}); return (n&&n<l.length)?l[n]:''; }
  return i<l.length-1?l[i+1]:'';
}
/* تعديل مستوى (ومرحلة) تسجيل طالب مع سطر في سجل المستويات */
function hbEnrLevelPatch(e,to,stage,by){
  var lg=(e.levelLog||[]).slice(); lg.push({from:e.level||'',to:to,date:today(),by:by});
  var pe={level:to,levelLog:lg}; if(stage)pe.stage=stage; return pe;
}
/* يحفظ الحلقات ثم التسجيلات ثم كتب المعلمين (دفعات) */
function hqCommit(hItems,eItems,byT){
  return batchPut('halaqat',hItems).then(function(){ return batchPut('enrollments',eItems); }).then(function(){ return hbSyncManyTeachers(byT); });
}
function hqLevelPlan(hs){
  var plan=[], skip=[];
  hs.forEach(function(h){
    if(!h.level){ skip.push({h:h,why:'بلا مستوى'}); return; }
    var to=hqNextLevel(h.level);
    if(!to){ skip.push({h:h,why:'في أعلى مستوى'}); return; }
    var oldAuto=hbStageForLevel(h.level), newAuto=hbStageForLevel(to), st=h.stage||'';
    if(newAuto&&(!st||st===oldAuto))st=newAuto;
    var act=S.enrollments.filter(function(e){return e.halaqaId===h.id&&e.status==='نشط';});
    plan.push({h:h,to:to,stage:st,students:act.length,act:act});
  });
  return {plan:plan,skip:skip};
}
function hqLevelUpApply(plan,skipped){
  var batch=uid(), date=today(), at=Date.now(), hItems=[], eItems=[], byT={}, nStu=0;
  plan.forEach(function(p){
    var h=p.h, nh=Object.assign({},h,{level:p.to,lvlUp:{from:h.level,to:p.to,date:date,batch:batch,at:at,prevStage:h.stage||''}});
    if(p.stage)nh.stage=p.stage;
    hItems.push({id:h.id,data:nh});
    p.act.forEach(function(e){ eItems.push({id:e.id,data:Object.assign({},e,hbEnrLevelPatch(e,p.to,p.stage,'رفع مستوى الحلقة'))}); nStu++; });
    if(h.teacherId)(byT[h.teacherId]=byT[h.teacherId]||[]).push(nh);
  });
  return hqCommit(hItems,eItems,byT).then(function(){
    toast('رُفع مستوى '+plan.length+' حلقة و'+nStu+' طالباً'+(skipped&&skipped.length?' — لم تُرفع '+skipped.length+' (أعلى مستوى/بلا مستوى)':'')+'. يمكنك التراجع.');
  },function(e){ toast('رفضت قاعدة البيانات رفع المستوى: '+errMsg(e)); });
}
function hqLastLevelUp(){
  var best=null; (S.halaqat||[]).forEach(function(h){ if(h.lvlUp&&h.lvlUp.batch&&(!best||h.lvlUp.at>best.at))best=h.lvlUp; });
  if(!best)return null;
  var hs=S.halaqat.filter(function(h){return h.lvlUp&&h.lvlUp.batch===best.batch&&h.level===h.lvlUp.to;});
  return hs.length?{batch:best.batch,date:best.date,halaqat:hs}:null;
}
ACT.hqLevelUp=function(d){
  if(!isAtLeast(3))return;
  var one=d&&d.id?find('halaqat',d.id):null, hs=one?[one]:S.halaqat.slice();
  var r=hqLevelPlan(hs);
  if(!r.plan.length){ toast(one?'هذه الحلقة '+(one.level?'في أعلى مستوى.':'بلا مستوى — حدّد مستواها أولاً.'):'لا توجد حلقات يمكن رفع مستواها.'); return; }
  M.push({
    title:one?'رفع مستوى الحلقة':'رفع مستوى كل الحلقات',
    body:function(){
      var tot=r.plan.reduce(function(a,p){return a+p.students;},0);
      var h='<p>ستنتقل <b>'+r.plan.length+'</b> حلقة إلى المستوى التالي، ومعها <b>'+tot+'</b> طالب نشط، ويصل معلميها برنامج المستوى الجديد (الكتب والأهداف) فوراً.</p>'+
        '<div style="max-height:36vh;overflow:auto;margin:8px 0">'+r.plan.map(function(p){
          return '<div class="hq-row"><div><b>'+esc(p.h.name)+'</b><small>'+esc(hqCenterName(p.h.centerId)||'—')+' · '+p.students+' طالب'+(p.stage&&p.stage!==(p.h.stage||'')?' · المرحلة ← '+esc(p.stage):'')+'</small></div><span class="pill acc">'+esc(p.h.level)+' ← '+esc(p.to)+'</span></div>';
        }).join('')+'</div>';
      if(r.skip.length)h+='<p class="note">لن تُرفع: '+r.skip.map(function(k){return esc(k.h.name)+' ('+k.why+')';}).join('، ')+'</p>';
      h+='<p class="note">يمكنك التراجع عن هذا الرفع لاحقاً من زر «تراجع عن آخر رفع».</p>'+
        '<div class="mact"><button type="button" class="btn pri" data-act="confirmYes">رفع المستوى</button><button type="button" class="btn" data-act="close">إلغاء</button></div>';
      return h;
    },
    yes:function(){ hqLevelUpApply(r.plan,r.skip); }
  });
};
ACT.hqLevelUndo=function(){
  if(!isAtLeast(3))return;
  var last=hqLastLevelUp(); if(!last){ toast('لا يوجد رفع حديث للتراجع عنه.'); return; }
  confirmBox('التراجع عن آخر رفع','سيُعاد مستوى '+last.halaqat.length+' حلقة (رُفعت بتاريخ '+last.date+') وطلابها النشطين إلى ما كان قبل الرفع.','تراجع عن الرفع',function(){
    var hItems=[], eItems=[], byT={};
    last.halaqat.forEach(function(h){
      var u=h.lvlUp, nh=Object.assign({},h,{level:u.from,stage:u.prevStage||h.stage}); delete nh.lvlUp; if(!u.prevStage)delete nh.stage;
      hItems.push({id:h.id,data:nh});
      S.enrollments.filter(function(e){return e.halaqaId===h.id&&e.status==='نشط'&&e.level===u.to;}).forEach(function(e){
        eItems.push({id:e.id,data:Object.assign({},e,hbEnrLevelPatch(e,u.from,u.prevStage,'تراجع عن رفع المستوى'))});
      });
      if(h.teacherId)(byT[h.teacherId]=byT[h.teacherId]||[]).push(nh);
    });
    hqCommit(hItems,eItems,byT).then(function(){ toast('أُعيدت '+hItems.length+' حلقة إلى مستواها السابق'); },function(e){ toast('رفضت قاعدة البيانات التراجع: '+errMsg(e)); });
  });
};
/* مستوى المعلم التطويري (غير مستوى الحلقة) */
var TLEVELS=['الأول','الثاني','الثالث','الرابع'];
function tLevelNext(cur){ var i=TLEVELS.indexOf(cur); return i>=0&&i<TLEVELS.length-1?TLEVELS[i+1]:(i<0?TLEVELS[0]:cur); }
function tLevelPill(t){ return t&&t.tLevel?'<span class="pill acc">'+esc(t.tLevel)+'</span>':'<span class="note">—</span>'; }
function tPromoteForm(tid,fromLessonTitle){
  var t=find('teachers',tid); if(!t||!isAtLeast(3))return;
  M.push({
    title:'ترقية المعلم: '+t.name,
    values:{to:tLevelNext(t.tLevel||''),note:fromLessonTitle?('بعد إتمام: '+fromLessonTitle):''},
    fields:[
      {k:'to',l:'المستوى الجديد',t:'select',req:1,full:1,o:TLEVELS,hint:'المستوى الحالي: '+(t.tLevel||'غير محدد')+'. ينتقل بعدها فوراً إلى دورات المستوى الجديد.'},
      {k:'note',l:'ملاحظة / النتيجة (اختياري)',t:'textarea',full:1}
    ],
    submitLabel:'ترقية',
    submit:function(x){
      if(!x.to)return 'اختر المستوى.';
      if(x.to===(t.tLevel||''))return 'المعلم في هذا المستوى بالفعل.';
      var lg=(t.tLevelLog||[]).slice(); lg.push({from:t.tLevel||'',to:x.to,date:today(),by:lvMyName(),note:String(x.note||'').trim()});
      return Data.put('teachers',tid,Object.assign({},t,{tLevel:x.to,tLevelLog:lg})).then(function(){ toast('رُقّي «'+t.name+'» إلى المستوى '+x.to); });
    }
  });
}
function tcMyTLevel(){ var id=tcMyTeacherId(), t=id&&find('teachers',id); return (t&&t.tLevel)||''; }
/* المرحلة المقترحة من رقم المستوى (1-3 الأولى، 4-7 الثانية، 8+ الثالثة) بترتيب قائمة المراحل */
function hbStageForLevel(level){
  var n=cuLevelNum({level:level}); if(!n)return '';
  var l=stageList(); return l[cuStageOf(n)-1]||'';
}
/* ============================================================
   halaqaForm — إضافة/تعديل حلقة
   ============================================================ */
function halaqaForm(id,tid){
  if(!S.centers.length){
    toast('أضف مركزاً أولاً.');
    return;
  }
  var x0=id?find('halaqat',id):null;
  var centerOpts=[['','اختر المركز…']].concat(S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;})
    .map(function(c){return [c.id,c.name];}));
  var c0=(x0&&x0.centerId)||(tid&&((S.teachers.filter(function(o){return o.id===tid;})[0]||{}).centerId))||(S.centers.length===1?S.centers[0].id:'');
  var teacherOpts=[['','اختر المعلم…']].concat(teacherOptsFor(c0));
  var lastC=c0;
  M.push({
    title:x0?'تعديل الحلقة':'حلقة جديدة',
    values:Object.assign({},x0||{},{centerId:c0},(!x0&&tid)?{teacherId:tid}:{}),
    fields:[
      {k:'name',l:'اسم الحلقة',req:1,full:1,hint:'مثال: حلقة الصباح، حلقة التجويد'},
      {k:'centerId',l:'المركز',t:'select',req:1,o:centerOpts},
      {k:'teacherId',l:'المعلم المسؤول',t:'select',req:1,o:teacherOpts,hint:'كل حلقة تتبع معلماً واحداً، ويرى المعلم حلقته وطلابها.'},
      {k:'level',l:'المستوى',t:'select',req:1,o:[['','اختر المستوى…']].concat(withCur(levelsList(),x0&&x0.level||'')),hint:'مستوى الحلقة؛ يُسجَّل تلقائياً لطلابها، ويصل المعلم برنامج هذا المستوى (الكتب والأهداف) فوراً.'},
      {k:'stage',l:'المرحلة',t:'select',o:[['','اختر المرحلة…']].concat(withCur(stageList(),x0&&x0.stage||'')),hint:'كل طلاب الحلقة يكونون في هذه المرحلة وعلى برنامجها.'},
      {k:'capacity',l:'سعة الحلقة (اختياري)',t:'number',min:1,hint:'عند الامتلاء لا يُقبل طلاب جدد فيها.'},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ],
    onInput:function(form){
      var lvEl=form.elements.level,stEl=form.elements.stage;
      if(lvEl&&stEl&&lvEl.value!==form.__lastLv){ form.__lastLv=lvEl.value; if(!stEl.value){ var sg=hbStageForLevel(lvEl.value); if(sg)stEl.value=sg; } }
      var cEl=form.elements.centerId,tEl=form.elements.teacherId;
      if(!cEl||!tEl||cEl.value===lastC)return;
      lastC=cEl.value;
      tEl.innerHTML=[['','اختر المعلم…']].concat(teacherOptsFor(lastC)).map(function(o){
        return '<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>';
      }).join('');
    },
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل اسم الحلقة.';
      if(!x.centerId)return 'اختر المركز.';
      if(!x.teacherId)return 'اختر المعلم المسؤول عن الحلقة.';
      if(!x.level)return 'اختر مستوى الحلقة.';
      if(!x0&&!x.stage&&stageList().length)return 'اختر مرحلة الحلقة.';
      if(S.halaqat.some(function(o){
        return o.name===x.name&&o.centerId===x.centerId&&(!x0||o.id!==x0.id);
      })){
        return 'توجد حلقة بهذا الاسم في المركز نفسه.';
      }
      var hid=x0?x0.id:uid();
      var hdata=Object.assign({},x0||{},x);
      var ps=[Data.put('halaqat',hid,hdata)];
      // مزامنة طلاب الحلقة (نشطون): المعلم/المركز + المستوى/المرحلة (دفعة واحدة لكل تسجيل)
      if(x0){
        var tChg=(x0.teacherId!==x.teacherId||x0.centerId!==x.centerId);
        var lChg=((x0.level||'')!==(x.level||''));
        var sChg=((x0.stage||'')!==(x.stage||''))&&!!x.stage;
        if(tChg||lChg||sChg){
          S.enrollments.filter(function(e){return e.halaqaId===hid&&e.status==='نشط';}).forEach(function(e){
            var pe={};
            if(tChg){pe.teacherId=x.teacherId;pe.centerId=x.centerId;}
            if(lChg)Object.assign(pe,hbEnrLevelPatch(e,x.level,sChg?x.stage:'','تعديل مستوى الحلقة'));
            else if(sChg)pe.stage=x.stage;
            ps.push(Data.put('enrollments',e.id,Object.assign({},e,pe)));
          });
        }
      }
      return Promise.all(ps).then(function(){
        return hbSyncTeacherBooks(x.teacherId,{extra:[Object.assign({id:hid},hdata)]});
      }).then(function(n){
        if(x0&&x0.teacherId&&x0.teacherId!==x.teacherId)return hbSyncTeacherBooks(x0.teacherId,{drop:hid}).then(function(){return n;});
        return n;
      }).then(function(n){
        toast((x0?'تم تحديث الحلقة':'تمت إضافة الحلقة')+hbBooksNote(n));
      });
    }
  });
}
/* ============================================================
   ACT: المراكز والحلقات
   ============================================================ */
ACT.newCenter=function(){if(isAtLeast(4))centerForm();};
ACT.editCenter=function(d){if(isAtLeast(4))centerForm(d.id);};
ACT.delCenter=function(d){
  if(!isAtLeast(4))return;
  var c=find('centers',d.id);
  if(!c)return;
  if(S.halaqat.some(function(h){return h.centerId===c.id;})){
    toast('لا يمكن حذف مركز له حلقات.');
    return;
  }
  if(S.enrollments.some(function(e){return e.centerId===c.id;})){
    toast('لا يمكن حذف مركز له تسجيلات طلاب.');
    return;
  }
  confirmBox('حذف المركز','سيُحذف «'+c.name+'» نهائياً.','حذف',function(){
    Data.del('centers',c.id).then(function(){toast('حُذف');},function(e){toast(errMsg(e));});
  });
};
ACT.newHalaqa=function(d){if(isAtLeast(3))halaqaForm(null,d&&d.t);};
ACT.editHalaqa=function(d){if(isAtLeast(3))halaqaForm(d.id);};
ACT.delHalaqa=function(d){
  if(!isAtLeast(3))return;
  var x=find('halaqat',d.id);
  if(!x)return;
  if(S.enrollments.some(function(e){return e.halaqaId===x.id;})){
    toast('لا يمكن حذف حلقة لها تسجيلات.');
    return;
  }
  confirmBox('حذف الحلقة','ستُحذف «'+x.name+'» نهائياً.','حذف',function(){
    Data.del('halaqat',x.id).then(function(){ toast('حُذفت'); if(x.teacherId)hbSyncTeacherBooks(x.teacherId,{drop:x.id}); },function(e){toast(errMsg(e));});
  });
};
/* ============================================================
   vSup — المشرفون
   ============================================================ */
var SUP_LEVELS=['مدير إدارة','مدير منطقة','مدير مركز','مختبر'];
function vSup(){
  var canManage=isAtLeast(4);
  var q=(S.ui.suq||'').trim().toLowerCase();
  var rows=S.supervisors.filter(function(t){
    if(!q)return true;
    return [t.name,t.phone,t.area,t.self_no]
      .some(function(x){return String(x||'').toLowerCase().indexOf(q)>=0;});
  }).sort(function(a,b){return a.name<b.name?-1:1;});
  var h=vh('المشرفون',
    'مشرفو المراكز والمناطق، لكل واحد رقم ذاتي وكلمة مرور مؤقتة تُولَّد عند إنشاء الحساب',
    canManage?A(
      '<button type="button" class="btn" data-act="exportSupervisorsXlsx">'+ico('dl')+'تحميل (Excel)</button>'+
      '<button type="button" class="btn pri" data-act="newSup">'+ico('plus')+'مشرف جديد</button>'
    ):'');
  if(!canManage&&S.mode==='shared'){
    h+='<div class="banner">إضافة المشرفين متاحة للمشرف فما فوق.</div>';
  }
  h+='<div class="filters">'+
    '<input id="suq" type="search" '+bindAttr('suq')+' value="'+esc(S.ui.suq||'')+'" placeholder="بحث بالاسم أو الهاتف" aria-label="بحث">'+
  '</div>';
  if(!rows.length){
    h+=emptyBox(
      S.supervisors.length?'لا نتائج مطابقة':'لا يوجد مشرفون بعد',
      'أضف مشرفي المراكز والمناطق ليظهروا في الرسائل والحسابات.',
      canManage&&!S.supervisors.length?A('<button type="button" class="btn pri" data-act="newSup">إضافة مشرف</button>'):''
    );
    return h;
  }
  h+=tbl([
    {h:'المشرف',f:function(t){
      return '<b>'+esc(t.name)+'</b>'+(t.ex?'<span class="sub">بيانات تجريبية</span>':'');
    }},
    {h:'الذاتي',n:1,f:function(t){
      return t.self_no?'<code dir="ltr">'+esc(t.self_no)+'</code>':'<span class="note">—</span>';
    }},
    {h:'الهاتف',f:function(t){return esc(t.phone||'—');}},
    {h:'المستوى',f:function(t){
      return '<span class="pill '+(t.level==='مشرف منطقة'?'acc':'')+'">'+esc(t.level||'—')+'</span>';
    }},
    {h:'الإدارة / المنطقة / المركز',f:function(t){
      var lv=supLevelNorm(t.level),x=null;
      if(lv==='مدير إدارة'){x=t.deptId&&find('depts',t.deptId);}
      else if(lv==='مدير منطقة'){x=t.regionId&&find('regions',t.regionId);}
      else{x=t.centerId&&find('centers',t.centerId);}
      return esc(x?x.name:(t.area||'—'));
    }},
    {h:'المسؤولية',f:function(t){
      var st=supStats(t.id);
      if(t.level==='مشرف منطقة'){
        return st.regions?st.regions+' منطقة':'<span class="note">—</span>';
      }
      return st.centers?st.centers+' مركز':'<span class="note">—</span>';
    }},
    {h:'الحالة',f:function(t){
      return '<span class="pill '+(t.status==='موقوف'?'bad':'good')+'">'+esc(t.status||'نشط')+'</span>';
    }},
    {h:'',a:1,f:function(t){
      return canManage?A(
        '<button type="button" class="ibtn" data-act="editSup" data-id="'+t.id+'" aria-label="تعديل">'+ico('edit')+'</button>'+
        pwBtn(t.self_no,t.name,supRole(t.level))+
        (isAtLeast(4)?'<button type="button" class="ibtn" data-act="retryAuth" data-no="'+esc(t.self_no)+'" data-name="'+esc(t.name)+'" data-role="'+supRole(t.level)+'" title="إعادة إنشاء حساب الدخول" aria-label="إعادة إنشاء حساب الدخول">↻</button>':'')+
        '<button type="button" class="ibtn" data-act="delSup" data-id="'+t.id+'" aria-label="حذف">'+ico('trash')+'</button>'
      ):'';
    }}
  ],rows.slice(0,LIMIT))+limitNote(rows.length);
  return h;
}
VIEWS.supervisors=vSup;
/* ============================================================
   supForm — إضافة/تعديل مشرف
   ============================================================ */
function supLevelsFor(){
  var lv=myLevel();
  return SUP_LEVELS.filter(function(l){return lv>ROLES[supRole(l)].level;});
}
function supForm(id){
  var t=id?find('supervisors',id):null;
  var levels=supLevelsFor();
  if(t&&levels.indexOf(supLevelNorm(t.level))<0)levels=levels.concat([supLevelNorm(t.level)]);
  if(!levels.length){toast('ليست لديك صلاحية إضافة مدراء.');return;}
  var v=t?Object.assign({},t,{level:supLevelNorm(t.level)}):{
    level:levels[0],
    status:'نشط',
    self_no:nextSelfNo(3)
  };
  var byName_=function(a,b){return a.name<b.name?-1:1;};
  M.push({
    title:t?'تعديل المدير':'مدير جديد',
    values:Object.assign({},v,{halaqaId:curHalaqaOfSup(t&&t.id)}),
    wide:1,
    fields:[
      {k:'name',l:'الاسم',req:1,full:1},
      {k:'self_no',l:'الرقم الذاتي (للدخول)',t:'number',ro:1,hint:'يُولَّد تلقائياً. تُولَّد كلمة مرور سهلة عشوائية وتظهر لك لإرسالها بواتساب.'},
      {k:'phone',l:'الهاتف',t:'tel'},
      {k:'level',l:'المستوى',t:'select',o:levels},
      {k:'deptId',l:'الإدارة (لمدير الإدارة)',t:'select',o:[['','—']].concat(S.depts.slice().sort(byName_).map(function(d){return [d.id,d.name];}))},
      {k:'regionId',l:'المنطقة (لمدير المنطقة)',t:'select',o:[['','—']].concat(S.regions.slice().sort(byName_).map(function(r){return [r.id,r.name];}))},
      {k:'centerId',l:'المركز (لمدير المركز أو المختبر)',t:'select',o:[['','—']].concat(S.centers.slice().sort(byName_).map(function(c){return [c.id,c.name];}))},
      {k:'halaqaId',l:'تدريس حلقة (يعمل كمعلم)',t:'select',o:[['','— بدون —']].concat(S.halaqat.slice().sort(byName_).map(function(h){return [h.id,h.name];})),hint:'يُربط المشرف بحلقة فيصبح معلمها ويسجّل الحصص.'},
      {k:'status',l:'الحالة',t:'select',o:['نشط','موقوف']},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ],
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل الاسم.';
      if(x.halaqaId){var hh=find('halaqat',x.halaqaId);var mine=t&&ALL('teachers').filter(function(o){return o.supId===t.id;})[0];
        if(hh&&hh.teacherId&&(!mine||hh.teacherId!==mine.id))return 'لهذه الحلقة معلم آخر؛ أزل تعيينه أولاً.';}
      x.self_no=num(x.self_no)||nextSelfNo(3);
      if(ALL('supervisors').some(function(o){return num(o.self_no)===x.self_no&&(!t||o.id!==t.id);})){
        return 'الرقم الذاتي مستخدم من قبل.';
      }
      var lv=x.level;
      if(lv==='مدير إدارة'){
        if(S.depts.length&&!x.deptId)return 'اختر الإدارة.';
        x.regionId='';x.centerId='';
      }else if(lv==='مدير منطقة'){
        if(!x.regionId)return 'اختر المنطقة.';
        var rg=find('regions',x.regionId);
        x.deptId=rg&&rg.deptId||'';x.centerId='';
      }else{
        if(!x.centerId)return 'اختر المركز.';
        var ct=find('centers',x.centerId);
        x.regionId=ct&&ct.regionId||'';
        var rg2=x.regionId&&find('regions',x.regionId);
        x.deptId=rg2&&rg2.deptId||'';
      }
      var data=Object.assign({},t||{},x);
      if(!t){
        data.createdBy=SB.user?SB.user.id:'local';
        data.createdByRole=myRole();
      }
      var supId=t?t.id:uid();
      return Data.put('supervisors',supId,data).then(function(){return syncSupTeacher(supId,data,x.halaqaId);}).then(function(){
        toast(t?'تم تحديث المدير':'تمت الإضافة — رقمه الذاتي '+x.self_no);
        if(!t)tryCreateAuthAccount(x.self_no,x.name,supRole(lv));
      });
    }
  });
}
/* ============================================================
   ACT: المشرفون
   ============================================================ */
ACT.newSup=function(){if(isAtLeast(4))srvNextThen(function(){ supForm(); });};
ACT.editSup=function(d){if(isAtLeast(4))supForm(d.id);};
ACT.delSup=function(d){
  if(!isAtLeast(4))return;
  var t=find('supervisors',d.id);
  if(!t)return;
  if(S.centers.some(function(c){return c.supervisorId===t.id;})){
    toast('هذا المشرف مسؤول عن مراكز. انقل مراكزه أولاً.');
    return;
  }
  if(S.regions.some(function(r){return r.rmId===t.id;})){
    toast('هذا المشرف مسؤول عن مناطق. انقل مناطقها أولاً.');
    return;
  }
  confirmBox('حذف المشرف','سيُحذف «'+t.name+'» نهائياً.','حذف',function(){
    Data.del('supervisors',t.id).then(function(){toast('حُذف');},function(e){toast(errMsg(e));});
  });
};
