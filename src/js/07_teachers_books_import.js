/* ============================================================
   vTeachers — المعلمون
   ============================================================ */
function vTeachers(){
  var canManage=isAtLeast(3);
  var tab=S.ui.ttab||'list';
  var q=(S.ui.tq||'').trim().toLowerCase();
  var tctr=S.ui.tctr||'';
  var rows=S.teachers.filter(function(t){
    if(tctr&&t.centerId!==tctr)return false;
    if(!q)return true;
    return [t.name,t.phone,t.specialty,t.self_no]
      .some(function(x){return String(x||'').toLowerCase().indexOf(q)>=0;});
  }).sort(function(a,b){return a.name<b.name?-1:1;});
  var h=vh('المعلمون',
    'الحضور والتقييم الدوري وترتيب الأعلى تقييماً',
    canManage?
      '<button type="button" class="btn" data-act="exportTeachersXlsx">'+ico('dl')+'تحميل (Excel)</button>'+
      A('<button type="button" class="btn pri" data-act="newTeacher">'+ico('plus')+'معلم جديد</button>')
    :'');
  if(!canManage&&S.mode==='shared'){
    h+='<div class="banner">إضافة المعلمين متاحة للمشرف فما فوق.</div>';
  }
  h+='<div class="tabs" role="group" aria-label="أقسام المعلمين">'+
    [['list','القائمة'],['att','حضور المعلمين']].concat(myLevel()>=3?[['stats','إحصائية الحضور']]:[]).concat([['rank','الترتيب']]).map(function(t){
      return '<button type="button" data-act="ttab" data-k="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>';
    }).join('')+
  '</div>';
  if(!S.teachers.length){
    h+=emptyBox('لا يوجد معلمون بعد',
      'أضف المعلمين ثم اربط كل تسجيل طالب بمعلمه من قسم التسجيلات.',
      canManage?A('<button type="button" class="btn pri" data-act="newTeacher">إضافة معلم</button>'):'');
    return h;
  }
  // حضور المعلمين
  if(tab==='att'){
    var date=S.ui.tdate||today();
    if(date>today()){ date=today(); S.ui.tdate=date; toast('لا يمكن تسجيل التفقد لأيام قادمة.'); }
    var editable=tattCanEdit(date);
    var saved=D.tatt[date]||{};
    if(!S.ui.tdraft||S.ui.tdraft.date!==date){
      S.ui.tdraft=lvNewDraft(date);
    }
    var dr=S.ui.tdraft, marks=dr.marks;
    var tlist=rows.filter(function(t){return t.status!=='موقوف';});
    var cnt={p:0,l:0,a:0,e:0,n:0};
    tlist.forEach(function(t){var m=marks[t.id]; if(m&&cnt[m]!=null)cnt[m]++; else cnt.n++;});
    h+='<div class="filters">'+
      '<input id="tdate" type="date" '+bindAttr('tdate')+' value="'+esc(date)+'" max="'+esc(today())+'" aria-label="التاريخ">'+
    '</div>'+
    '<datalist id="early_reasons"><option value="ظرف صحي"><option value="ظرف عائلي"><option value="موعد رسمي"><option value="عذر طارئ"><option value="إذن من المشرف"></datalist>';
    if(canWrite()&&!editable&&date<=today()) h+='<div class="banner">انتهت المدة المسموح بها لتعديل تفقد هذا اليوم ('+tattMyDays()+' أيام سابقة). للاستثناء راجع مشرف المنطقة.</div>';
    h+=tattSettingsHtml();
    h+='<div class="sumrow">'+
      Object.keys(TATT).map(function(k){return '<div><small>'+TATT[k]+'</small><b>'+cnt[k]+'</b></div>';}).join('')+
      '<div><small>غير مسجّل</small><b>'+cnt.n+'</b></div>'+
    '</div>';
    if(editable) h+=W('<div class="btns" style="margin:10px 0">'+
      '<button type="button" class="btn" data-act="tAllPresent">'+ico('att')+'تسجيل الكل حاضر</button>'+
      '<button type="button" class="btn pri" data-act="tSave">'+ico('check')+'حفظ التفقد</button>'+
    '</div>');
    if(dr.dirty) h+='<p class="note">توجد تغييرات غير محفوظة لتاريخ '+esc(date)+' — اضغط «حفظ التفقد».</p>';
    h+='<div class="alist">'+
      tlist.map(function(t){
        return '<div class="arow">'+
          '<div>'+esc(t.name)+'<small>'+esc(t.specialty||'')+'</small>'+lvRowExtra(t,date,marks[t.id],dr.mins||{})+'</div>'+
          '<div class="seg3">'+
            Object.keys(TATT).map(function(k){
              return '<button type="button" class="s-'+k+'" data-act="tmark" data-s="'+t.id+'" data-st="'+k+'" aria-pressed="'+(marks[t.id]===k)+'"'+
                (editable?'':' disabled')+'>'+TATT[k]+'</button>';
            }).join('')+
          '</div>'+
        '</div>';
      }).join('')+
    '</div>';
    return h;
  }
  if(tab==='stats'&&myLevel()>=3){return h+lvStatsHtml();}
  // الترتيب
  if(tab==='rank'){
    var st={};
    rows.forEach(function(t){st[t.id]=tStats(t.id);});
    var rk=rows.slice().sort(function(a,b){
      var x=st[a.id],y=st[b.id];
      return ((y.avg==null?-1:y.avg)-(x.avg==null?-1:x.avg))||
             ((y.rate==null?-1:y.rate)-(x.rate==null?-1:x.rate));
    });
    h+='<p class="note">الترتيب بمتوسط التقييم الدوري، وعند التساوي بنسبة الحضور.</p>';
    h+=tbl([
      {h:'#',f:function(t){
        var i=rk.indexOf(t);
        return '<span class="rk t'+(i<3?i+1:'')+'">'+(i+1)+'</span>';
      }},
      {h:'المعلم',f:function(t){
        return esc(t.name)+'<span class="sub">'+esc(t.specialty||'')+'</span>';
      }},
      {h:'متوسط التقييم',n:1,f:function(t){
        var a=st[t.id].avg;
        return a==null?'—':'<b>'+a+'%</b><div class="pbar"><i style="width:'+a+'%"></i></div>';
      }},
      {h:'التقييمات',n:1,f:function(t){return st[t.id].ev.length;}},
      {h:'نسبة الحضور',n:1,f:function(t){
        var r=st[t.id].rate;
        return r==null?'—':r+'%';
      }},
      {h:'الطلاب',n:1,f:function(t){return st[t.id].students;}}
    ],rk);
    return h;
  }
  // القائمة
  h+='<div class="filters">'+
    '<input id="tq" type="search" '+bindAttr('tq')+' value="'+esc(S.ui.tq||'')+'" placeholder="بحث بالاسم أو الهاتف" aria-label="بحث">'+
    (S.centers.length?'<select id="tctr" '+bindAttr('tctr')+' aria-label="المركز">'+selOpts(S.centers.map(function(c){return [c.id,c.name];}),tctr,'كل المراكز')+'</select>':'')+
  '</div>';
  if(!rows.length){
    return h+emptyBox('لا نتائج','غيّر الفلاتر أو أضف معلماً جديداً.');
  }
  var stat={};
  rows.forEach(function(t){stat[t.id]=tStats(t.id);});
  h+=tbl([
    {h:'المعلم',f:function(t){
      return '<button type="button" class="hq-name" data-act="tOpen" data-id="'+esc(t.id)+'">'+esc(t.name)+'</button>'+
        (t.ex?'<span class="sub">بيانات تجريبية</span>':
          '<span class="sub">'+esc(t.phone||'')+(t.self_no?' · ذاتي '+esc(t.self_no):'')+'</span>');
    }},
    {h:'المركز',f:function(t){
      var c=t.centerId&&D.cMap[t.centerId];
      return c?esc(c.name):'<span class="note">—</span>';
    }},
    {h:'الحلقة / التخصص',f:function(t){return esc(t.specialty||'—');}},
    {h:'مستوى المعلم',f:function(t){return tLevelPill(t);}},
    {h:'الطلاب',n:1,f:function(t){return stat[t.id].students;}},
    {h:'الحضور',n:1,f:function(t){
      var r=stat[t.id].rate;
      return r==null?'—':r+'%';
    }},
    {h:'التقييم',n:1,f:function(t){
      var a=stat[t.id].avg;
      return a==null?'—':a+'%';
    }},
    {h:'الحالة',f:function(t){
      return '<span class="pill '+(t.status==='موقوف'?'bad':'good')+'">'+esc(t.status||'نشط')+'</span>';
    }},
    {h:'',a:1,f:function(t){
      return canManage?A(
        '<button type="button" class="ibtn" data-act="newHalaqa" data-t="'+t.id+'" aria-label="إضافة حلقة" title="إضافة حلقة">'+ico('plus')+'</button>'+
        '<button type="button" class="ibtn" data-act="tPromote" data-id="'+t.id+'" aria-label="ترقية المعلم" title="ترقية المعلم لمستوى أعلى">'+ico('star')+'</button>'+
        '<button type="button" class="ibtn" data-act="editTeacher" data-id="'+t.id+'" aria-label="تعديل">'+ico('edit')+'</button>'+pwBtn(t.self_no,t.name,'teacher')+
        '<button type="button" class="ibtn" data-act="delTeacher" data-id="'+t.id+'" aria-label="حذف">'+ico('trash')+'</button>'
      ):'';
    }}
  ],rows.slice(0,LIMIT))+limitNote(rows.length);
  return h;
}
VIEWS.teachers=vTeachers;
/* ============================================================
   teacherForm — إضافة/تعديل معلم
   ============================================================ */
function teacherForm(id){
  var t=id?find('teachers',id):null;
  var defaultCenter='';
  if(!t&&myRole()==='cs'&&myCenterId()){
    defaultCenter=myCenterId();
  }
  var v=t?Object.assign({},t):{
    status:'نشط',
    self_no:nextSelfNo(2),
    centerId:defaultCenter
  };
  var centerOpts=[['','بدون مركز']].concat(S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;})
    .map(function(c){return [c.id,c.name];}));
  M.push({
    title:t?'تعديل المعلم':'معلم جديد',
    values:v,
    wide:1,
    fields:[
      {k:'name',l:'اسم المعلم',req:1,full:1},
      {k:'self_no',l:'الرقم الذاتي (للدخول)',t:'number',ro:1,hint:'يُولَّد تلقائياً. تُولَّد كلمة مرور سهلة عشوائية وتظهر لك لإرسالها بواتساب.'},
      {k:'phone',l:'الهاتف',t:'tel'},
      {k:'centerId',l:'المركز',t:'select',o:centerOpts,
        hint:'المعلم ينتمي لمركز، ويرى طلاب مركزه فقط عند التسجيل.'},
      {k:'specialty',l:'الحلقة / التخصص'},
      {k:'tLevel',l:'مستوى المعلم (التطويري)',t:'select',o:[['','غير محدد']].concat(TLEVELS),
        hint:'مستوى المعلم نفسه (أول، ثاني…). تُستهدف به الدورات التطويرية، وتُرقّيه إلى مستوى أعلى بعد اجتياز دورته. أما مستوى الطلاب فهو مستوى الحلقة.'},
      {k:'status',l:'الحالة',t:'select',o:['نشط','موقوف']},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ],
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل اسم المعلم.';
      x.self_no=num(x.self_no)||nextSelfNo(2);
      if(S.teachers.some(function(o){return o.self_no===x.self_no&&(!t||o.id!==t.id);})){
        return 'الرقم الذاتي مستخدم من قبل.';
      }
      var data=Object.assign({},t||{},x);
      if(!t){
        data.createdBy=SB.user?SB.user.id:'local';
        data.createdByRole=myRole();
        if(myRole()==='cs'&&myCenterId()){
          data.centerId=myCenterId();
        }
      }
      if(t&&(t.tLevel||'')!==(data.tLevel||'')){
        var lg=(t.tLevelLog||[]).slice(); lg.push({from:t.tLevel||'',to:data.tLevel||'',date:today(),by:lvMyName()}); data.tLevelLog=lg;
      }
      return Data.put('teachers',t?t.id:uid(),data).then(function(){
        toast(t?'تم تحديث المعلم':'تمت إضافة المعلم — رقمه الذاتي '+x.self_no+'. أضِفه إلى حلقة ليصله برنامج مستواها.');
        if(!t)tryCreateAuthAccount(x.self_no,x.name,'teacher');
      });
    }
  });
}
/* ============================================================
   ACT: المعلمون
   ============================================================ */
ACT.newTeacher=function(){if(isAtLeast(3))srvNextThen(function(){ teacherForm(); });};
ACT.tPromote=function(d){ tPromoteForm(d.id,d.lt||''); };
ACT.editTeacher=function(d){if(isAtLeast(3))teacherForm(d.id);};
ACT.delTeacher=function(d){
  if(!isAtLeast(3))return;
  var t=find('teachers',d.id);
  if(!t)return;
  if(S.enrollments.some(function(e){return e.teacherId===t.id;})){
    toast('هذا المعلم مرتبط بتسجيلات طلاب. غيّر حالته إلى «موقوف» بدلاً من حذفه.');
    return;
  }
  var evs=S.tevals.filter(function(e){return e.teacherId===t.id;});
  confirmBox('حذف المعلم','سيُحذف «'+t.name+'» مع '+evs.length+' من تقييماته.','حذف',function(){
    var ps=evs.map(function(e){return Data.del('tevals',e.id);});
    Promise.all(ps).then(function(){return Data.del('teachers',t.id);})
      .then(function(){toast('حُذف');},function(e){toast(errMsg(e));});
  });
};
ACT.tmark=function(d){
  if(!tattCanEdit(S.ui.tdate||today()))return;
  var date=S.ui.tdate||today();
  if(!S.ui.tdraft||S.ui.tdraft.date!==date)S.ui.tdraft=lvNewDraft(date);
  S.ui.tdraft.marks[d.s]=d.st;
  lvOnMark(d.s,d.st);
  S.ui.tdraft.dirty=true;
  render();
};
ACT.tAllPresent=function(){
  if(!tattCanEdit(S.ui.tdate||today()))return;
  var date=S.ui.tdate||today();
  if(!S.ui.tdraft||S.ui.tdraft.date!==date)S.ui.tdraft=lvNewDraft(date);
  S.teachers.filter(function(t){return t.status!=='موقوف';}).forEach(function(t){
    if(!S.ui.tdraft.marks[t.id])S.ui.tdraft.marks[t.id]='p';
  });
  S.ui.tdraft.dirty=true;
  render();
};
ACT.tSave=function(){
  if(!canWrite())return;
  var dr=S.ui.tdraft;
  if(!dr)return;
  var m={};
  Object.keys(dr.marks).forEach(function(k){if(dr.marks[k])m[k]=dr.marks[k];});
  if(!Object.keys(m).length){toast('لم تسجّل حضور أي معلم بعد.');return;}
  Data.mergeMarks('tattendance',dr.date,m).then(function(){
    dr.dirty=false;
    toast('حُفظ تفقد المعلمين بتاريخ '+dr.date);
    render();
  },function(e){toast(errMsg(e));});
};
ACT.ttab=function(d){S.ui.ttab=d.k;render();};
/* ============================================================
   تصدير: المناطق / المراكز / المشرفون / المعلمون
   ============================================================ */
function downloadXlsx(name,sheets,opts){
  if(myRole()==='teacher'){toast('التصدير غير متاح للمعلم.');return;}
  if(typeof xpExport==='function'&&typeof XW!=='undefined'){
    xpExport(name,sheets,opts).then(function(){toast('تم تنزيل الملف');},function(){downloadXlsxLegacy(name,sheets);});
    return;
  }
  downloadXlsxLegacy(name,sheets);
}
function downloadXlsxLegacy(name,sheets){
  if(typeof XLSX==='undefined'){toast('مكتبة Excel غير محمّلة.');return;}
  try{
    var wb=XLSX.utils.book_new();
    wb.Workbook={Views:[{RTL:true}]};
    sheets.forEach(function(sh){
      var ws=XLSX.utils.aoa_to_sheet([sh.head].concat(sh.rows));
      ws['!cols']=sh.head.map(function(){return {wch:16};});
      XLSX.utils.book_append_sheet(wb,ws,sh.name);
    });
    var out=XLSX.write(wb,{type:'array',bookType:'xlsx'});
    var blob=new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url;a.download=name+'-'+today()+'.xlsx';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},60000);
    toast('تم تنزيل الملف');
  }catch(e){
    toast('تعذّر إنشاء الملف.');
  }
}
ACT.exportSupervisorsXlsx=function(){
  derive();
  if(!S.supervisors.length){toast('لا يوجد مشرفون.');return;}
  downloadXlsx('المشرفون',[{
    name:'المشرفون',
    head:['الاسم','الرقم الذاتي','الهاتف','المستوى','المركز/المنطقة','الحالة','ملاحظات'],
    rows:S.supervisors.map(function(t){
      return [t.name,t.self_no||'',t.phone||'',t.level||'',t.area||'',t.status||'نشط',t.notes||''];
    })
  }]);
};
ACT.exportTeachersXlsx=function(){
  derive();
  if(!S.teachers.length){toast('لا يوجد معلمون.');return;}
  var Y=curYear();
  downloadXlsx('المعلمون',[{
    name:'المعلمون',
    head:['الاسم','الرقم الذاتي','الهاتف','المركز','الحلقة/التخصص','الحالة','عدد الطلاب','نسبة الحضور %','متوسط التقييم %'],
    rows:S.teachers.map(function(t){
      var st=tStats(t.id);
      return [t.name,t.self_no||'',t.phone||'',
        t.centerId&&D.cMap[t.centerId]?D.cMap[t.centerId].name:'',
        t.specialty||'',t.status||'نشط',
        st.students,st.rate==null?'':st.rate,st.avg==null?'':st.avg];
    })
  }]);
};
// ✅ نهاية الجزء 9 من 20 (بعد التحقق)
 // [الجزء 10: الكتب + الدروس + خطة الكتاب + الاقتراح التلقائي]
/* ============================================================
   مساعدات الكتب
   ============================================================ */
function booksOfCenter(centerId){
  if(!centerId)return S.books.slice();
  return S.books.filter(function(b){return b.centerId===centerId;});
}
function myTeacherId(){
  if(myRole()!=='teacher')return (S.me&&S.me.asTeacherId)||'';
  return (S.profile&&S.profile.teacher_id)||
         (S.me&&S.me.teacherId)||
         (S.user&&S.user.teacher_id)||
         '';
}
function myCenterId(){
  if(myRole()==='cs')return (S.profile&&S.profile.center_id)||(S.me&&S.me.centerId)||'';
  if(myRole()==='teacher'){
    var tid=myTeacherId();
    var t=tid?D.tMap[tid]:null;
    return t?t.centerId||'':'';
  }
  return '';
}
function nextLessonFor(teacherId,bookId){
  var lessons=S.lessons.filter(function(l){return l.bookId===bookId;})
    .sort(function(a,b){return num(a.order)-num(b.order);});
  if(!lessons.length)return null;
  var last=S.sessions.filter(function(x){
    return x.teacherId===teacherId&&x.bookId===bookId&&x.status==='تمت';
  }).sort(function(a,b){return a.date<b.date?1:-1;})[0];
  if(!last)return lessons[0];
  var lastOrder=num(last.lessonOrder);
  var next=lessons.find(function(l){return num(l.order)>lastOrder;});
  return next||null;
}
function bookProgress(teacherId,bookId){
  var lessons=S.lessons.filter(function(l){return l.bookId===bookId;});
  var total=lessons.length;
  if(!total)return{total:0,done:0,pct:0,current:null,finished:false};
  var last=S.sessions.filter(function(x){
    return x.teacherId===teacherId&&x.bookId===bookId&&x.status==='تمت';
  }).sort(function(a,b){return a.date<b.date?1:-1;})[0];
  var lastOrder=last?num(last.lessonOrder):0;
  var done=lessons.filter(function(l){return num(l.order)<=lastOrder;}).length;
  var next=nextLessonFor(teacherId,bookId);
  return{
    total:total,
    done:done,
    pct:Math.round(done/total*100),
    current:next,
    finished:!next&&done>0
  };
}
/* ============================================================
   vBooks — قائمة الكتب
   ============================================================ */
function vBooks(){
  var canManage=isAtLeast(3);
  var myC=myCenterId();
  var r=myRole();
  var rows=S.books.filter(function(b){
    if(r==='cs'&&myC)return b.centerId===myC;
    if(r==='teacher'&&myC)return b.centerId===myC;
    return true;
  }).sort(function(a,b){return a.name<b.name?-1:1;});
  var h=vh('الكتب',
    'كل مركز له كتبه · المعلم يختار من كتب مركزه ما يحتاجه فقط',
    canManage?A(
      '<button type="button" class="btn" data-act="plImport">'+ico('ul')+'استيراد خطط الكتب (Excel)</button>'+
      '<button type="button" class="btn" data-act="importLessonsExcel">'+ico('ul')+'استيراد دروس (Excel)</button>'+
      '<button type="button" class="btn pri" data-act="newBook">'+ico('plus')+'كتاب جديد</button>'
    ):'');
  if(r==='teacher'){
    h+='<div class="banner">اختر من كتب مركزك ما ستدّرسه. تظهر لك فقط الكتب المختارة عند فتح حصة.</div>';
  }
  if(!rows.length){
    h+=emptyBox('لا توجد كتب بعد',
      r==='teacher'?'تواصل مع مشرف المركز لإضافة كتب المركز.':'أضف كتب المركز أولاً، ثم أضف لكل كتاب خطة دروسه.',
      '');
    return h;
  }
  var tid=r==='teacher'?myTeacherId():'';
  var teacher=tid?D.tMap[tid]:null;
  var selected=teacher?(teacher.selectedBooks||[]):[];
  h+=tbl([
    {h:'الكتاب',f:function(b){
      return '<b>'+esc(b.name)+'</b>'+(b.author?'<span class="sub">'+esc(b.author)+'</span>':'');
    }},
    {h:'المركز',f:function(b){
      var c=b.centerId&&D.cMap[b.centerId];
      return c?esc(c.name):'<span class="note">—</span>';
    }},
    {h:'الدروس',n:1,f:function(b){
      return S.lessons.filter(function(l){return l.bookId===b.id;}).length;
    }},
    {h:'التقدم',f:function(b){
      if(r!=='teacher'||!tid)return '<span class="note">—</span>';
      var pr=bookProgress(tid,b.id);
      if(!pr.total)return '<span class="note">—</span>';
      return '<div style="min-width:80px">'+
        '<b>'+pr.done+' / '+pr.total+'</b>'+
        '<div class="pbar"><i style="width:'+pr.pct+'%"></i></div>'+
      '</div>';
    }},
    {h:'',a:1,f:function(b){
      var acts='';
      if(r==='teacher'&&tid){
        var isSel=selected.indexOf(b.id)>=0;
        acts+='<button type="button" class="btn sm '+(isSel?'pri':'')+'" data-act="toggleBookSelection" data-id="'+b.id+'">'+
          (isSel?'✓ مُختار':'اختيار')+'</button>';
      }
      if(canManage){
        acts+='<button type="button" class="btn sm" data-act="vLessons" data-id="'+b.id+'">خطة الدروس</button>';
        acts+=A('<button type="button" class="ibtn" data-act="editBook" data-id="'+b.id+'" aria-label="تعديل">'+ico('edit')+'</button>');
        acts+=A('<button type="button" class="ibtn" data-act="delBook" data-id="'+b.id+'" aria-label="حذف">'+ico('trash')+'</button>');
      }
      return acts;
    }}
  ],rows);
  return h;
}
VIEWS.books=vBooks;
/* ============================================================
   bookForm
   ============================================================ */
function bookForm(id){
  var b=id?find('books',id):null;
  var centers=S.centers.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  var centerOpts=[['','اختر المركز…']].concat(centers.map(function(c){return [c.id,c.name];}));
  var v=b?Object.assign({},b):{centerId:''};
  if(!b&&myRole()==='cs'&&myCenterId()){
    v.centerId=myCenterId();
  }
  M.push({
    title:b?'تعديل الكتاب':'كتاب جديد',
    values:v,
    fields:[
      {k:'name',l:'اسم الكتاب',req:1,full:1},
      {k:'centerId',l:'المركز',t:'select',req:1,o:centerOpts},
      {k:'author',l:'المؤلف'},
      {k:'pagesCount',l:'عدد الصفحات',t:'number',min:1},
      {k:'description',l:'وصف',t:'textarea',full:1}
    ],
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل اسم الكتاب.';
      if(!x.centerId)return 'اختر المركز.';
      if(S.books.some(function(o){return o.name===x.name&&o.centerId===x.centerId&&(!b||o.id!==b.id);})){
        return 'يوجد كتاب بهذا الاسم في نفس المركز.';
      }
      var data=Object.assign({},b||{},x);
      if(!b){
        data.createdBy=SB.user?SB.user.id:'local';
        data.createdByRole=myRole();
      }
      return Data.put('books',b?b.id:uid(),data).then(function(){
        toast(b?'تم التحديث':'أُضيف الكتاب');
      });
    }
  });
}
/* ============================================================
   vLessons — خطة الدروس لكتاب
   ============================================================ */
function vLessons(){
  var bookId=S.ui.viewBook;
  var book=bookId?find('books',bookId):null;
  if(!book){
    S.view='books';
    return '<div class="card"><p class="note">لم يُحدَّد كتاب. <button type="button" class="btn" data-act="nav" data-v="books">رجوع للكتب</button></p></div>';
  }
  var lessons=S.lessons.filter(function(l){return l.bookId===bookId;})
    .sort(function(a,b){return num(a.order)-num(b.order);});
  var canManage=isAtLeast(3);
  var h=vh('خطة: '+esc(book.name),
    lessons.length+' درساً · كتاب في '+esc(D.cMap[book.centerId]?D.cMap[book.centerId].name:'—'),
    canManage?A('<button type="button" class="btn pri" data-act="newLesson" data-book="'+bookId+'">'+ico('plus')+'درس جديد</button>'):'');
  h+='<div class="btns noprint" style="margin-bottom:10px">'+
    '<button type="button" class="btn" data-act="backToBooks">'+ico('x')+'رجوع للكتب</button>'+
  '</div>';
  if(!lessons.length){
    h+=emptyBox('لا توجد دروس',
      'أضف دروس الكتاب يدوياً أو استوردها من Excel (أعمدة: الكتاب، رقم الدرس، عنوان الدرس، من صفحة، إلى صفحة، الأهداف).',
      canManage?A('<button type="button" class="btn pri" data-act="newLesson" data-book="'+bookId+'">إضافة أول درس</button>'):'');
    return h;
  }
  h+=tbl([
    {h:'#',n:1,f:function(l){return esc(l.order);}},
    {h:'الدرس',f:function(l){return '<b>'+esc(l.title)+'</b>';}},
    {h:'الأهداف',f:function(l){
      var o=String(l.objectives||'');
      return o.length>80?esc(o.slice(0,80))+'…':esc(o);
    }},
    {h:'الصفحات',f:function(l){
      return (l.pageFrom?'ص '+esc(l.pageFrom):'')+
             (l.pageTo?' – '+esc(l.pageTo):'');
    }},
    {h:'',a:1,f:function(l){
      return canManage?A(
        '<button type="button" class="ibtn" data-act="editLesson" data-id="'+l.id+'" aria-label="تعديل">'+ico('edit')+'</button>'+
        '<button type="button" class="ibtn" data-act="delLesson" data-id="'+l.id+'" aria-label="حذف">'+ico('trash')+'</button>'
      ):'';
    }}
  ],lessons);
  return h;
}
VIEWS.lessons=vLessons;
/* ============================================================
   lessonForm
   ============================================================ */
function lessonForm(bookId,id){
  var l=id?find('lessons',id):null;
  var book=find('books',bookId);
  if(!book)return;
  var existing=S.lessons.filter(function(x){return x.bookId===bookId;}).length;
  var v=l?Object.assign({},l):{bookId:bookId,order:existing+1};
  M.push({
    title:l?'تعديل الدرس':'درس جديد — '+book.name,
    values:v,
    fields:[
      {k:'order',l:'رقم الدرس',t:'number',req:1,min:1},
      {k:'title',l:'عنوان الدرس',req:1,full:1},
      {k:'pageFrom',l:'من صفحة',t:'number',min:1},
      {k:'pageTo',l:'إلى صفحة',t:'number',min:1},
      {k:'objectives',l:'الأهداف',t:'textarea',full:1,hint:'سطر واحد لكل هدف.'}
    ],
    submit:function(x){
      x.title=String(x.title||'').trim();
      if(!x.title)return 'أدخل عنوان الدرس.';
      x.order=num(x.order)||(existing+1);
      if(S.lessons.some(function(o){
        return o.bookId===bookId&&num(o.order)===x.order&&(!l||o.id!==l.id);
      })){
        return 'رقم الدرس مستخدم في هذا الكتاب.';
      }
      var data=Object.assign({},l||{},x,{bookId:bookId});
      return Data.put('lessons',l?l.id:uid(),data).then(function(){
        toast(l?'تم التحديث':'أُضيف الدرس');
      });
    }
  });
}
/* ============================================================
   ACT: الكتب والدروس
   ============================================================ */
ACT.newBook=function(){if(isAtLeast(3))bookForm();};
ACT.editBook=function(d){if(isAtLeast(3))bookForm(d.id);};
ACT.delBook=function(d){
  if(!isAtLeast(3))return;
  var b=find('books',d.id);
  if(!b)return;
  var lessons=S.lessons.filter(function(l){return l.bookId===b.id;});
  confirmBox('حذف الكتاب',
    'سيُحذف «'+b.name+'» مع '+lessons.length+' درساً. سيُزال من قوائم المعلمين المختارة.',
    'حذف',
    function(){
      var ps=lessons.map(function(l){return Data.del('lessons',l.id);});
      // Remove from all teachers' selectedBooks
      S.teachers.forEach(function(t){
        if((t.selectedBooks||[]).indexOf(b.id)>=0){
          var sel=t.selectedBooks.filter(function(x){return x!==b.id;});
          ps.push(Data.put('teachers',t.id,Object.assign({},t,{selectedBooks:sel})));
        }
      });
      Promise.all(ps).then(function(){return Data.del('books',b.id);})
        .then(function(){toast('حُذف');},function(e){toast(errMsg(e));});
    });
};
ACT.newLesson=function(d){if(isAtLeast(3))lessonForm(d.book);};
ACT.editLesson=function(d){
  if(!isAtLeast(3))return;
  var l=find('lessons',d.id);
  if(!l)return;
  lessonForm(l.bookId,d.id);
};
ACT.delLesson=function(d){
  if(!isAtLeast(3))return;
  var l=find('lessons',d.id);
  if(!l)return;
  confirmBox('حذف الدرس','سيُحذف «'+l.title+'» نهائياً.','حذف',function(){
    Data.del('lessons',l.id).then(function(){toast('حُذف');},function(e){toast(errMsg(e));});
  });
};
ACT.vLessons=function(d){
  S.ui.viewBook=d.id;
  S.view='lessons';
  render();
  window.scrollTo(0,0);
};
ACT.backToBooks=function(){
  S.ui.viewBook='';
  S.view='books';
  render();
  window.scrollTo(0,0);
};
ACT.toggleBookSelection=function(d){
  var tid=myTeacherId();
  if(!tid){toast('لا يوجد معلم مرتبط بحسابك. تواصل مع المشرف.');return;}
  var t=D.tMap[tid];
  if(!t)return;
  var sel=(t.selectedBooks||[]).slice();
  var idx=sel.indexOf(d.id);
  if(idx>=0)sel.splice(idx,1);
  else sel.push(d.id);
  Data.put('teachers',tid,Object.assign({},t,{selectedBooks:sel}))
    .then(function(){toast(idx>=0?'أُزيل من اختياراتك':'أُضيف لاختياراتك');},
           function(e){toast(errMsg(e));});
};
/* ============================================================
   استيراد الدروس من Excel
   ============================================================ */
ACT.importLessonsExcel=function(){
  if(!isAtLeast(3))return;
  if(typeof XLSX==='undefined'){toast('مكتبة Excel غير محمّلة.');return;}
  var input=document.createElement('input');
  input.type='file';input.accept='.xlsx,.xls,.csv';input.style.display='none';
  input.addEventListener('change',function(){
    var f=input.files&&input.files[0];
    if(!f)return;
    var reader=new FileReader();
    reader.onload=function(e){
      try{
        var wb=XLSX.read(e.target.result,{type:'array'});
        var ws=wb.Sheets[wb.SheetNames[0]];
        var rows=XLSX.utils.sheet_to_json(ws,{defval:''});
        if(!rows.length){toast('الملف فارغ.');return;}
        parseLessonsExcel(rows);
      }catch(err){toast('تعذّر قراءة الملف: '+(err.message||''));}
    };
    reader.readAsArrayBuffer(f);
  });
  document.body.appendChild(input);
  input.click();
  setTimeout(function(){input.remove();},60000);
};
function parseLessonsExcel(rows){
  var byBook={};
  rows.forEach(function(r){
    var bookName=String(r['الكتاب']||r['اسم الكتاب']||r.Book||'').trim();
    var title=String(r['عنوان الدرس']||r['العنوان']||r.Title||r['الدرس']||'').trim();
    if(!bookName||!title)return;
    if(!byBook[bookName])byBook[bookName]=[];
    byBook[bookName].push({
      order:num(r['رقم الدرس']||r['الترتيب']||r.Order||0),
      title:title,
      pageFrom:num(r['من صفحة']||r.PageFrom||0),
      pageTo:num(r['إلى صفحة']||r.PageTo||0),
      objectives:String(r['الأهداف']||r.Objectives||r['أهداف']||'')
    });
  });
  var preview=Object.keys(byBook).map(function(bn){
    var book=S.books.filter(function(b){return b.name===bn;})[0];
    return {bookName:bn,matched:!!book,bookId:book?book.id:'',count:byBook[bn].length};
  });
  if(!preview.length){toast('لم يُعثر على صفوف صالحة. تحقق من العناوين.');return;}
  showLessonsPreview(byBook,preview);
}
function showLessonsPreview(byBook,preview){
  S.ui.__lessonsImport={byBook:byBook,preview:preview};
  M.push({
    title:'معاينة استيراد الدروس',
    body:function(){
      var p=S.ui.__lessonsImport;
      if(!p)return '<p class="note">لا توجد بيانات.</p>';
      var matched=p.preview.filter(function(x){return x.matched;});
      var unmatched=p.preview.filter(function(x){return !x.matched;});
      var s='<p>عدد الكتب في الملف: <b>'+p.preview.length+'</b> · صالحة: <b style="color:var(--good)">'+matched.length+'</b> · غير موجودة: <b style="color:var(--bad)">'+unmatched.length+'</b></p>';
      if(matched.length){
        s+='<h3 style="margin-top:12px">كتب موجودة</h3>'+
          '<div class="tw"><table><thead><tr><th>الكتاب</th><th>الدروس</th></tr></thead><tbody>'+
          matched.map(function(x){
            return '<tr><td>'+esc(x.bookName)+'</td><td>'+x.count+'</td></tr>';
          }).join('')+'</tbody></table></div>';
      }
      if(unmatched.length){
        s+='<h3 style="margin-top:12px">كتب غير موجودة (ستُتجاهل)</h3>'+
          '<div class="tw"><table><thead><tr><th>الكتاب</th><th>الدروس</th></tr></thead><tbody>'+
          unmatched.map(function(x){
            return '<tr><td>'+esc(x.bookName)+'</td><td>'+x.count+'</td></tr>';
          }).join('')+'</tbody></table></div>';
      }
      s+='<div class="mact" style="margin-top:14px">'+
        '<button type="button" class="btn pri" data-act="doLessonsImport"'+(matched.length?'':' disabled')+'>استيراد '+matched.reduce(function(a,x){return a+x.count;},0)+' درساً</button>'+
        '<button type="button" class="btn" data-act="close">إلغاء</button>'+
      '</div>';
      return s;
    }
  });
}
ACT.doLessonsImport=function(){
  var p=S.ui.__lessonsImport;
  if(!p)return;
  var jobs=[];
  p.preview.forEach(function(bk){
    if(!bk.matched)return;
    var items=p.byBook[bk.bookName]||[];
    var existingOrders={};
    S.lessons.filter(function(l){return l.bookId===bk.bookId;})
      .forEach(function(l){existingOrders[num(l.order)]=true;});
    items.forEach(function(it){
      if(existingOrders[it.order])return; // Skip duplicates by order
      jobs.push({
        bookId:bk.bookId,
        order:it.order,
        title:it.title,
        pageFrom:it.pageFrom,
        pageTo:it.pageTo,
        objectives:it.objectives
      });
    });
  });
  if(!jobs.length){toast('لا توجد دروس جديدة (كلها موجودة).');return;}
  M.pop();
  toast('جارٍ استيراد '+jobs.length+' درساً…');
  var i=0,fail=null;
  function step(){
    if(i>=jobs.length||fail)return Promise.resolve();
    var j=jobs[i++];
    return Data.put('lessons',uid(),j).then(step,function(e){fail=e;});
  }
  var workers=[];for(var k=0;k<5;k++)workers.push(step());
  Promise.all(workers).then(function(){
    if(fail){toast(errMsg(fail));return;}
    toast('تم استيراد '+jobs.length+' درساً');
    S.ui.__lessonsImport=null;
  },function(e){toast(errMsg(e));});
};
/* ============================================================
   renderNav — إعادة تعريف (لإظهار الكتب للمعلمين)
   ============================================================ */
renderNav=function(){
  var r=myRole();
  // بوابة الطالب/ولي الأمر
  if(r==='student'||r==='parent'){
    if(S.view!=='portal')S.view='portal';
    var navS=$('#nav');
    if(navS){
      navS.innerHTML=
        '<button type="button" data-act="nav" data-v="portal" aria-current="page">'+
          ico('students')+'بوابتي'+
        '</button>'+
        '<button type="button" data-act="logout">'+
          ico('logout')+'خروج'+
        '</button>';
    }
    var tbS=$('#tabbar');
    if(tbS){
      tbS.innerHTML='<button type="button" data-act="nav" data-v="portal" aria-current="page">'+
        ico('students')+'<span>بوابتي</span></button>';
    }
    return;
  }
  // باقي الأدوار
  var h='',g='';
  var lvl=myLevel();
  NAV.forEach(function(n){
    var v=n[0];
    if(lvl<6&&(v==='acc'||v==='posts'||v==='journey'))return;
    if(lvl<4&&(v==='regions'||v==='tickets'))return;
    if(lvl<3&&(v==='centers'||v==='supervisors'||v==='teachers'))return;
    if(lvl<2&&(v==='editreq'||v==='msg'||v==='sessions'||v==='att'||v==='quran'||v==='rash'||v==='points'))return;
    // books visible at level 2+
    if(n[4]!==g){g=n[4];if(g)h+='<h4>'+g+'</h4>';}
    h+='<button type="button" data-act="nav" data-v="'+v+'"'+
       (S.view===v?' aria-current="page"':'')+'>'+
       ico(n[3])+esc(n[1])+'</button>';
  });
  var navEl=$('#nav');
  if(navEl)navEl.innerHTML=h;
  var prim=['dash','sessions','quran','students'];
  var tb=$('#tabbar');
  if(tb){
    tb.innerHTML=prim.map(function(id){
      var n=NAV.filter(function(x){return x[0]===id;})[0];
      if(!n)return '';
      return '<button type="button" data-act="nav" data-v="'+id+'"'+
             (S.view===id?' aria-current="page"':'')+'>'+
             ico(n[3])+'<span>'+esc(n[2])+'</span></button>';
    }).join('')+
    '<button type="button" class="more-btn" data-act="more"'+
    (prim.indexOf(S.view)<0?' aria-current="page"':'')+'>'+
    ico('more')+'<span>المزيد</span></button>';
  }
};
// ✅ نهاية الجزء 10 من 20 (بعد التحقق)
// [الجزء 11: استيراد Excel (طلاب/معلمون/مشرفون)]
/* ============================================================
   IMP_DEFS — تعريف أنواع الاستيراد
   ============================================================ */
var IMP_DEFS={
  students:{
    label:'الطلاب',
    headers:['الاسم','الجنس','تاريخ الميلاد','الرقم الوطني','المدينة','ولي الأمر','هاتف ولي الأمر','هاتف الطالب','العنوان','ملاحظات','نوع الدراسة','الحلقة','المركز'],
    sample:['أحمد خالد','ذكر','2015-03-12','','دمشق','خالد الحمصي','0900111222','','','','القرآن الكريم','حلقة الصباح','مركز الحي الشمالي'],
    fieldMap:{
      'الاسم':'name','الاسم الكامل':'name',
      'الجنس':'gender',
      'تاريخ الميلاد':'birth',
      'الرقم الوطني':'nationalId',
      'المدينة':'city','المحافظة':'city',
      'ولي الأمر':'guardian','ولي الأمر ':'guardian',
      'هاتف ولي الأمر':'guardianPhone','هاتف الولي':'guardianPhone',
      'هاتف الطالب':'phone','الهاتف':'phone','الجوال':'phone',
      'العنوان':'address',
      'ملاحظات':'notes',
      'نوع الدراسة':'track','المسار':'track',
      'الحلقة':'halaqa','اسم الحلقة':'halaqa','المركز':'center','اسم المركز':'center'
    },
    build:function(r){
      var x={
        name:String(r.name||'').trim(),
        status:'قيد القبول',
        gender:String(r.gender||'').trim(),
        birth:impDate(r.birth),
        nationalId:String(r.nationalId||'').trim(),
        city:String(r.city||'').trim(),
        guardian:String(r.guardian||'').trim(),
        guardianPhone:String(r.guardianPhone||'').trim(),
        phone:String(r.phone||'').trim(),
        address:String(r.address||'').trim(),
        notes:String(r.notes||'').trim(),
        admDate:today(),
        track:String(r.track||'').trim()||'القرآن الكريم'
      };
      if(!x.name)return{err:'الاسم مفقود'};
      if(x.gender&&['ذكر','أنثى'].indexOf(x.gender)<0)return{err:'الجنس غير صحيح'};
      if(x.track&&['القرآن الكريم','الرشيدي'].indexOf(x.track)<0)return{err:'نوع الدراسة غير صحيح'};
      var hn=String(r.halaqa||'').trim();
      if(hn){
        var cn=String(r.center||'').trim();
        var mh=S.halaqat.filter(function(h){
          return hqNorm(h.name)===hqNorm(hn)&&(!cn||hqNorm(hqCenterName(h.centerId))===hqNorm(cn));
        });
        if(!mh.length)return{err:'الحلقة «'+hn+'» غير موجودة'};
        if(mh.length>1)return{err:'اسم الحلقة «'+hn+'» مكرر، أضف عمود «المركز»'};
        var _cap=num(mh[0].capacity);
        if(_cap&&(hqRoster(mh[0].id).length+(hqImpTaken[mh[0].id]||0))>=_cap)return{err:'الحلقة «'+hn+'» ممتلئة'};
        hqImpTaken[mh[0].id]=(hqImpTaken[mh[0].id]||0)+1;
        x._hid=mh[0].id; x._hn=mh[0].name; x.status='مقبول';
      }
      return{ok:x};
    }
  },
  teachers:{
    label:'المعلمون',
    headers:['الاسم','الهاتف','الحلقة / التخصص','ملاحظات'],
    sample:['عبد الرحمن الكيلاني','0900000101','حلقة الصباح',''],
    fieldMap:{
      'الاسم':'name','الاسم الكامل':'name',
      'الهاتف':'phone','الجوال':'phone','الموبايل':'phone',
      'الحلقة / التخصص':'specialty','التخصص':'specialty','الحلقة':'specialty',
      'ملاحظات':'notes'
    },
    build:function(r){
      var x={
        name:String(r.name||'').trim(),
        phone:String(r.phone||'').trim(),
        specialty:String(r.specialty||'').trim(),
        status:'نشط',
        notes:String(r.notes||'').trim(),
        selectedBooks:[]
      };
      if(!x.name)return{err:'الاسم مفقود'};
      return{ok:x};
    }
  },
  supervisors:{
    label:'المشرفون',
    headers:['الاسم','الهاتف','المستوى','المركز / المنطقة','ملاحظات'],
    sample:['نزار العبد الله','0900000201','مشرف مركز','مركز الحي الشمالي',''],
    fieldMap:{
      'الاسم':'name','الاسم الكامل':'name',
      'الهاتف':'phone','الجوال':'phone',
      'المستوى':'level',
      'المركز / المنطقة':'area','المنطقة':'area','المركز':'area',
      'ملاحظات':'notes'
    },
    build:function(r){
      var x={
        name:String(r.name||'').trim(),
        phone:String(r.phone||'').trim(),
        level:String(r.level||'').trim()||'مدير مركز',
        area:String(r.area||'').trim(),
        status:'نشط',
        notes:String(r.notes||'').trim()
      };
      if(!x.name)return{err:'الاسم مفقود'};
      if(['مدير إدارة','مدير منطقة','مدير مركز','مشرف مركز','مشرف منطقة','مختبر'].indexOf(x.level)<0)return{err:'المستوى غير صحيح'};
      return{ok:x};
    }
  }
};
/* ============================================================
   batchPut — كتابة دفعية سريعة
   ============================================================ */
function batchPut(col, items){
  if(!items.length)return Promise.resolve();
  if(Data.db&&SB.client&&SB.user){
    var rows=items.map(function(item){
      var d=Object.assign({},item.data);
      delete d.id;
      return{
        col:col, id:item.id, data:d,
        updated_at:new Date().toISOString(),
        updated_by:SB.user.id
      };
    });
    var chunks=[];
    for(var i=0;i<rows.length;i+=500)chunks.push(rows.slice(i,i+500));
    return chunks.reduce(function(p,chunk){
      return p.then(function(){
        return SB.client.from('docs').upsert(chunk).then(function(r){
          if(r.error)throw new Error(r.error.message);
        });
      });
    },Promise.resolve()).then(function(){
      var arr=(RAW[col]=RAW[col]||[]);
      items.forEach(function(item){
        var data=Object.assign({id:item.id},item.data);
        var existing=arr.find(function(x){return x.id===item.id;});
        if(existing)Object.assign(existing,item.data);
        else arr.push(data);
        if(SB.adapter&&SB.adapter.cacheSet)SB.adapter.cacheSet(col,item.id,item.data);
      });
      refresh();
    });
  }
  if(!Data.local[col])Data.local[col]={};
  items.forEach(function(item){
    var d=Object.assign({},item.data);
    delete d.id;
    Data.local[col][item.id]=d;
  });
  Data.saveLocal();
  Data.pull();
  refresh();
  return Promise.resolve();
}
/* ============================================================
   قاعدة أرقام متسلسلة
   ============================================================ */
function maxNum(collection, field, fallback){
  return collection.reduce(function(m,x){
    var n=num(x[field]);
    return n>m?n:m;
  },fallback);
}
function maxSelfNo(collection, prefix){
  return collection.reduce(function(m,x){
    var n=num(String(x.self_no||'').replace(/\D/g,''));
    if(Math.floor(n/1000)===prefix&&n>m)return n;
    return m;
  },prefix*1000);
}
/* ============================================================
   ملف الاستيراد: الفتح والقراءة
   ============================================================ */
function triggerFile(col){
  if(typeof XLSX==='undefined'){toast('مكتبة Excel لم تُحمَّل. تحقق من الاتصال.');return;}
  var input=document.createElement('input');
  input.type='file';
  input.accept='.xlsx,.xls,.csv';
  input.style.display='none';
  input.addEventListener('change',function(){
    var f=input.files&&input.files[0];
    if(!f)return;
    if(f.size>5*1024*1024){toast('الملف أكبر من 5 ميغابايت.');return;}
    var reader=new FileReader();
    reader.onload=function(e){
      try{
        var wb=XLSX.read(e.target.result,{type:'array'});
        var ws=wb.Sheets[wb.SheetNames[0]];
        var rows=XLSX.utils.sheet_to_json(ws,{defval:''});
        if(!rows.length){toast('الملف فارغ أو بلا صفوف.');return;}
        parseAndPreview(col,rows);
      }catch(err){
        toast('تعذّر قراءة الملف: '+(err.message||''));
      }
    };
    reader.onerror=function(){toast('تعذّر فتح الملف.');};
    reader.readAsArrayBuffer(f);
  });
  document.body.appendChild(input);
  input.click();
  setTimeout(function(){input.remove();},60000);
}
/* ============================================================
   تحليل الملف وبناء المعاينة
   ============================================================ */
function parseAndPreview(col,rows){
  var def=IMP_DEFS[col];
  var headersRaw=Object.keys(rows[0]||{});
  var mapped={};
  headersRaw.forEach(function(h){
    var clean=String(h).trim().replace(/^\uFEFF/,'');
    if(def.fieldMap[clean])mapped[def.fieldMap[clean]]=h;
  });
  if(!mapped.name){
    toast('عمود «الاسم» مفقود. تأكد أن الصف الأول يحتوي عنوان «الاسم».');
    return;
  }
  var existingNames={};
  S[col].forEach(function(x){
    var k=String(x.name||'').trim().toLowerCase();
    if(k)existingNames[k]=true;
  });
  var parsed=[],errors=[],dupes=0;
  rows.forEach(function(raw,i){
    var r={};
    Object.keys(mapped).forEach(function(k){r[k]=raw[mapped[k]];});
    var nameKey=String(r.name||'').trim().toLowerCase();
    if(nameKey&&existingNames[nameKey]){dupes++;return;}
    if(nameKey)existingNames[nameKey]=true;
    var res=def.build(r);
    if(res.err)errors.push({row:i+2,name:r.name||'',err:res.err});
    else parsed.push({row:i+2,data:res.ok});
  });
  S.ui.__imp={
    col:col,
    parsed:parsed,
    errors:errors,
    dupes:dupes,
    total:rows.length
  };
  showPreview(col);
}
/* ============================================================
   معاينة الاستيراد
   ============================================================ */
function showPreview(col){
  var def=IMP_DEFS[col];
  M.push({
    title:'استيراد '+def.label+' — معاينة',
    wide:1,
    body:function(){
      var d=S.ui.__imp;
      if(!d)return '<p class="note">لا توجد بيانات.</p>';
      var valid=d.parsed.length,errs=d.errors.length,dupes=d.dupes;
      var s='<div class="sumrow">'+
        '<div><small>إجمالي الصفوف</small><b>'+d.total+'</b></div>'+
        '<div><small>صالحة</small><b style="color:var(--good)">'+valid+'</b></div>'+
        '<div><small>مرفوضة</small><b style="color:var(--bad)">'+(errs+dupes)+'</b></div>'+
      '</div>';
      if(dupes>0){
        s+='<p class="note" style="margin-top:10px">'+dupes+' صف يُتجاهل لأن الاسم موجود مسبقاً (أو مكرر في الملف).</p>';
      }
      if(errs>0){
        s+='<h3 style="margin-top:14px">صفوف مرفوضة ('+errs+')</h3>'+
          '<div class="tw" style="max-height:220px;overflow:auto"><table>'+
          '<thead><tr><th>الصف</th><th>الاسم</th><th>السبب</th></tr></thead><tbody>'+
          d.errors.slice(0,50).map(function(e){
            return '<tr><td>'+e.row+'</td><td>'+esc(e.name||'—')+'</td><td>'+esc(e.err)+'</td></tr>';
          }).join('')+
          '</tbody></table></div>'+
          (errs>50?'<p class="note">... و'+(errs-50)+' صف آخر.</p>':'');
      }
      if(valid>0){
        s+='<h3 style="margin-top:14px">عيّنة (5)</h3>'+
          '<div class="tw"><table><thead><tr><th>الاسم</th><th>تفاصيل</th></tr></thead><tbody>'+
          d.parsed.slice(0,5).map(function(p){
            var detail=p.data._hn||p.data.phone||p.data.guardianPhone||p.data.area||p.data.specialty||'—';
            return '<tr><td>'+esc(p.data.name)+'</td><td>'+esc(detail)+'</td></tr>';
          }).join('')+'</tbody></table></div>';
      }
      s+='<div class="mact" style="margin-top:14px">'+
        '<button type="button" class="btn pri" data-act="doImportExcel"'+(valid?'':' disabled')+'>استيراد '+valid+' سجل</button>'+
        '<button type="button" class="btn" data-act="close">إلغاء</button>'+
      '</div>';
      return s;
    }
  });
}
/* ============================================================
   تنزيل نموذج Excel
   ============================================================ */
function template(col){
  if(typeof XLSX==='undefined'){toast('مكتبة Excel غير محمّلة.');return;}
  var def=IMP_DEFS[col];
  var wb=XLSX.utils.book_new();
  wb.Workbook={Views:[{RTL:true}]};
  var ws=XLSX.utils.aoa_to_sheet([def.headers,def.sample]);
  ws['!cols']=def.headers.map(function(h){return {wch:Math.max(14,String(h).length+4)};});
  XLSX.utils.book_append_sheet(wb,ws,def.label);
  var out=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  var blob=new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=url;
  a.download='نموذج-استيراد-'+def.label+'.xlsx';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},60000);
  toast('تم تنزيل النموذج');
}
/* ============================================================
   ACT: الاستيراد
   ============================================================ */
ACT.importExcel=function(d){
  var col=d&&d.col;
  if(!IMP_DEFS[col])return;
  if(col==='students'&&!canWrite()){toast('ليست لديك صلاحية إضافة طلاب.');return;}
  if(col==='centers'&&!isAtLeast(4)){toast('استيراد المراكز متاح لمدير المنطقة فما فوق.');return;}
  if((col==='teachers'||col==='supervisors')&&!isAtLeast(3)){
    toast('إضافة '+(col==='teachers'?'المعلمين':'المشرفين')+' متاحة للمشرف فما فوق.');
    return;
  }
  triggerFile(col);
};
ACT.downloadImportTemplate=function(d){
  if(d&&d.col)template(d.col);
};
ACT.doImportExcel=function(){
  var d=S.ui.__imp;
  if(!d||!d.parsed.length){toast('لا يوجد شيء للاستيراد.');return;}
  if(!d.__nx){ d.__nx=1; srvNextThen(function(){ ACT.doImportExcel(); }); return; }
  var col=d.col;
  var toAdd=d.parsed.map(function(p){return p.data;});
  // Compute base numbers
  var baseNo=0,baseSelfNo=0;
  if(col==='students'){
    baseNo=Math.max(maxNum(ALL('students'),'no',1000)+1,num(SRVNEXT.no)||0);
    baseSelfNo=Math.max(maxSelfNo(ALL('students'),1)+1,num(SRVNEXT.s1)||0);
  }else if(col==='teachers'){
    baseSelfNo=Math.max(maxSelfNo(ALL('teachers'),2)+1,num(SRVNEXT.s2)||0);
  }else if(col==='supervisors'){
    baseSelfNo=Math.max(maxSelfNo(ALL('supervisors'),3)+1,num(SRVNEXT.s3)||0);
  }
  var hqQ=[];
  var items=toAdd.map(function(item,i){
    if(col==='students'){
      item.no=baseNo+i;
      item.self_no=baseSelfNo+i;
    }else if(col==='teachers'||col==='supervisors'){
      item.self_no=baseSelfNo+i;
    }
    item.createdBy=SB.user?SB.user.id:'local';
    item.createdByRole=myRole();
    var rid=uid();
    if(col==='students'){ if(item._hid)hqQ.push([rid,item._hid,item]); delete item._hid; delete item._hn; }
    return {id:rid,data:item};
  });
  M.pop();
  toast('جارٍ استيراد '+items.length+' سجل…');
  batchPut(col,items).then(function(){return hqEnrollBatch(hqQ);}).then(function(){
    S.ui.__imp=null;
    if(col==='students'||col==='teachers'||col==='supervisors'){
      toast('جارٍ إنشاء حسابات الدخول…');
      var i=0;
      return (function step(){
        if(i>=items.length){toast('استُورد '+items.length+' سجل وأُنشئت حسابات الدخول — ستظهر لك كلمات المرور لإرسالها');return;}
        var it=items[i++].data;
        var role=col==='students'?'student':col==='teachers'?'teacher':supRole(it.level);
        return Promise.resolve(tryCreateAuthAccount(it.self_no,it.name,role)).catch(function(){}).then(step);
      })();
    }
    toast('تم استيراد '+items.length+' سجل بنجاح');
  },function(e){
    toast('تعذّر الاستيراد: '+(e.message||errMsg(e)));
  });
};
/* ============================================================
   إضافة زر الاستيراد إلى vSup و vTeachers
   ============================================================ */
function _wrapWithImport(origFn,col,perm){
  return function(){
    var h=origFn.apply(this,arguments);
    if(!perm())return h;
    var btn='<button type="button" class="btn" data-act="importExcel" data-col="'+col+'">'+
      ico('ul')+'استيراد (Excel)</button>';
    var idx=h.indexOf('<div class="btns noprint">');
    if(idx<0)return h;
    var insertAt=idx+'<div class="btns noprint">'.length;
    return h.slice(0,insertAt)+btn+h.slice(insertAt);
  };
}
var _origVSup=VIEWS.supervisors;
VIEWS.supervisors=_wrapWithImport(_origVSup,'supervisors',function(){return isAtLeast(3);});
var _origVT=VIEWS.teachers;
VIEWS.teachers=_wrapWithImport(_origVT,'teachers',function(){return isAtLeast(3);});
// ✅ نهاية الجزء 11 من 20 (بعد التحقق)
 // [الجزء 12: الحصة الموحدة — 4 أنواع + الحفظ الشامل]
