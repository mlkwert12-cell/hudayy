/* ============================================================
   boot — التشغيل النهائي
   ============================================================ */



VIEWS.acc = function(){
  var h = vh('الحسابات','إدارة حسابات من هم دون مستواك');
  if(!SB.on) return h+'<div class="card"><p class="note">متاحة في الوضع المشترك (Supabase) فقط.</p></div>';
  if(!SB.users||!SB.users.length) sbUsers();
  return h+sbUsersCard();
};

/* ============================================================
   الإدارات (المدير العام)
   ============================================================ */
function vDepts(){
  var h=vh('الإدارات','كل إدارة تضم مناطق، ولكل إدارة مدير إدارة',
    canAdmin()?'<button type="button" class="btn pri" data-act="newDept">'+ico('plus')+'إدارة جديدة</button>':'');
  if(!canAdmin())return h+'<div class="card"><p class="note">إدارة الإدارات للمدير العام فقط.</p></div>';
  var rows=S.depts.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  if(!rows.length)return h+emptyBox('لا توجد إدارات','أضف إدارة، ثم اربط بها المناطق من صفحة «المناطق».','');
  return h+tbl([
    {h:'الإدارة',f:function(d){return '<b>'+esc(d.name)+'</b>';}},
    {h:'المدير',f:function(d){
      var s=S.supervisors.filter(function(x){return x.deptId===d.id&&supLevelNorm(x.level)==='مدير إدارة';})[0];
      return s?esc(s.name):'<span class="pill warn">لم يُعيَّن</span>';
    }},
    {h:'المناطق',n:1,f:function(d){return S.regions.filter(function(r){return r.deptId===d.id;}).length;}},
    {h:'',a:1,f:function(d){
      return '<button type="button" class="ibtn" data-act="editDept" data-id="'+d.id+'" aria-label="تعديل">'+ico('edit')+'</button>'+
        '<button type="button" class="ibtn" data-act="delDept" data-id="'+d.id+'" aria-label="حذف">'+ico('trash')+'</button>';
    }}
  ],rows);
}
VIEWS.depts=vDepts;
function deptForm(id){
  var d=id?find('depts',id):null;
  M.push({
    title:d?'تعديل الإدارة':'إدارة جديدة',
    values:d||{},
    fields:[
      {k:'name',l:'اسم الإدارة',req:1,full:1},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ],
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل اسم الإدارة.';
      if(S.depts.some(function(o){return o.name===x.name&&(!d||o.id!==d.id);}))return 'توجد إدارة بهذا الاسم.';
      return Data.put('depts',d?d.id:uid(),Object.assign({},d||{},x)).then(function(){toast(d?'تم التحديث':'أُضيفت الإدارة');});
    }
  });
}
ACT.newDept=function(){if(canAdmin())deptForm();};
ACT.editDept=function(d){if(canAdmin())deptForm(d.id);};
ACT.delDept=function(d){
  if(!canAdmin())return;
  var x=find('depts',d.id);if(!x)return;
  if(S.regions.some(function(r){return r.deptId===x.id;})){toast('لا يمكن حذف إدارة لها مناطق.');return;}
  confirmBox('حذف الإدارة','ستُحذف «'+x.name+'» نهائياً.','حذف',function(){
    Data.del('depts',x.id).then(function(){toast('حُذفت');},function(e){toast(errMsg(e));});
  });
};
(function(){
  if(NAV.some(function(n){return n[0]==='depts';}))return;
  var i=NAV.map(function(n){return n[0];}).indexOf('regions');
  NAV.splice(i<0?NAV.length:i,0,['depts','الإدارات','الإدارات','region','الإدارة']);
})();

/* ============================================================
   تغيير صلاحية مستخدم (المدير العام)
   ============================================================ */
document.addEventListener('change', function(ev){
  var t = ev.target;
  var uid_ = t.getAttribute && t.getAttribute('data-sbrole');
  if(!uid_ || !SB.client || myLevel() < 6) return;
  var role = t.value;
  SB.client.from('profiles').update({role: role}).eq('id', uid_).then(function(r){
    if(r.error){ toast('تعذّر تغيير الصلاحية.'); return; }
    var u = (SB.users||[]).filter(function(x){return x.id === uid_;})[0];
    if(u) u.role = role;
    toast('تم تغيير الصلاحية');
    render();
  });
});

/* ============================================================
   بيانات تجريبية
   ============================================================ */
ACT.loadSamples = function(){
  if(!canAdmin()) return;
  var rid=uid(), cid=uid(), tid=uid(), hid=uid();
  var names=['أحمد خالد','محمد سامر','عمر ياسين','يوسف أيمن','إبراهيم نزار'];
  var baseNo=maxNum(ALL('students'),'no',1000)+1, baseSelf=maxSelfNo(ALL('students'),1)+1;
  var stu=names.map(function(n,i){
    return {id:uid(),data:{name:n,status:'مقبول',gender:'ذكر',city:'دمشق',guardian:'ولي '+n,guardianPhone:'0933000'+(100+i),
      admDate:today(),track:'القرآن الكريم',no:baseNo+i,self_no:baseSelf+i,ex:true}};
  });
  var jobs=[
    batchPut('regions',[{id:rid,data:{name:'منطقة تجريبية',ex:true}}]),
    batchPut('centers',[{id:cid,data:{name:'مركز تجريبي',regionId:rid,ex:true}}]),
    batchPut('teachers',[{id:tid,data:{name:'معلم تجريبي',phone:'0933111222',status:'نشط',centerId:cid,selectedBooks:[],self_no:maxSelfNo(ALL('teachers'),2)+1,ex:true}}]),
    batchPut('halaqat',[{id:hid,data:{name:'حلقة تجريبية',centerId:cid,teacherId:tid,ex:true}}]),
    batchPut('students',stu),
    batchPut('enrollments',stu.map(function(s){
      return {id:uid(),data:{studentId:s.id,year:curYear(),stage:S.settings.stages[0]||'الابتدائية',section:S.settings.sections[0]||'أ',
        shift:'ذكور',status:'نشط',date:today(),centerId:cid,halaqaId:hid,teacherId:tid,level:'',ex:true}};
    }))
  ];
  Promise.all(jobs).then(function(){toast('تم تحميل البيانات التجريبية');},function(e){toast(errMsg(e));});
};

/* ============================================================
   تنظيف التسجيل عند إغلاق الصفحة
   ============================================================ */
window.addEventListener('beforeunload', function(ev){ if(S.ui&&S.ui.session&&S.ui.sessSnap!==undefined&&sessSnapKey(S.ui.session)!==S.ui.sessSnap){ev.preventDefault();ev.returnValue='';} });
window.addEventListener('beforeunload', function(){
  if(S.ui && S.ui.recording){
    try{ MEDIA.cancel(); }catch(e){}
  }
});
/* ============================================================
   عرض تجريبي سريع (إن لم يُحدَّد view)
   ============================================================ */
if(!S.view || !VIEWS[S.view]){
  S.view = 'dash';
}
