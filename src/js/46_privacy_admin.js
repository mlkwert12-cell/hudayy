/* ===== 46: تسجيلات الطلاب وصورهم للمعلم فقط + حذف نهائي للحسابات وصور الوظائف (المدير العام والمبرمج) ===== */
function mediaRole(){var r=myRole();return r==='teacher'||r==='student'||r==='parent';}
function canPurge(){var r=myRole();return r==='gm'||r==='admin';}
var __pv_split=hwSplit;
hwSplit=function(){
  __pv_split.apply(this,arguments);
  if(!mediaRole()){S.recordings=[];S.hwDocs=[];S.hwExpired=[];}
};
var __pv_nav=navAllowed;
navAllowed=function(v){
  if((v==='recordings'||v==='hwphotos')&&!mediaRole())return false;
  return __pv_nav.apply(this,arguments);
};
function purgeErr(e){
  var m=String((e&&(e.message||e.code))||'');
  return /PGRST202|42883|schema cache|could not find/i.test(m)?'يلزم تشغيل ملف supabase/privacy_and_delete.sql في Supabase أولاً':m;
}
/* تحديث البيانات في مكانها دون إعادة تشغيل التطبيق */
function purgeDone(msg){
  toast(msg);
  var p=(Data.db&&Data.db.reload)?Data.db.reload():null;
  if(p)p.then(refresh,function(e){toast(errMsg(e));});
  else setTimeout(function(){location.reload();},1500);
}
function purgeRpc(fn,args,after){
  SB.client.rpc(fn,args).then(function(r){
    if(r.error){toast('تعذّر الحذف: '+purgeErr(r.error));return;}
    purgeDone('تم الحذف النهائي');
    if(after)after();
  });
}
var PURGE_NOTE=' ستُحذف كل بياناته من التطبيق ولا يمكن استرجاعها. شهاداته تبقى في «شهادات الحسابات المحذوفة».';
ACT.delUser=function(d){
  if(!canPurge())return;
  var u=(SB.users||[]).filter(function(o){return o.id===d.id;})[0]; if(!u)return;
  confirmBox('حذف الحساب نهائياً','الحساب: '+(u.name||u.email)+'.'+PURGE_NOTE,'حذف نهائي',function(){purgeRpc('admin_delete_user',{p_user:u.id},sbUsers);});
};
/* المدير العام والمبرمج: حذف الطالب أو المعلم من القوائم حذفٌ كامل */
function purgePerson(kind,col,orig){
  return function(d){
    if(!canPurge()||!SB.client||S.mode!=='shared')return orig.apply(this,arguments);
    var x=find(col,d.id); if(!x)return;
    confirmBox('حذف نهائي','«'+x.name+'».'+PURGE_NOTE,'حذف نهائي',function(){purgeRpc('admin_purge_person',{p_kind:kind,p_id:x.id});});
  };
}
ACT.delStudent=purgePerson('student','students',ACT.delStudent);
ACT.delTeacher=purgePerson('teacher','teachers',ACT.delTeacher);

/* شهادات من حُذفت حساباتهم: خانة منفصلة */
var __pv_certs=VIEWS.certs;
VIEWS.certs=function(){
  var all=S.certificates, gone=all.filter(function(c){return c.ownerDeleted;}), h;
  S.certificates=all.filter(function(c){return !c.ownerDeleted;});
  try{h=__pv_certs.apply(this,arguments);}finally{S.certificates=all;}
  if(!canPurge()||!gone.length)return h;
  return h+'<div class="card"><h2>شهادات الحسابات المحذوفة ('+gone.length+')</h2>'+tbl([
    {h:'الرقم',f:function(c){return esc(certNo(c.certNo));}},
    {h:'المستلم',f:function(c){return esc(c.ownerName||'—')+'<span class="sub">'+(c.recipientType==='teacher'?'معلم':'طالب')+'</span>';}},
    {h:'الشهادة',f:function(c){return esc(certTitle(c));}},
    {h:'التاريخ',f:function(c){return esc(c.date||'');}}
  ],gone)+'</div>';
};

/* ===== ترتيب المهام =====
   إجازة الطالب ← معلمه · إجازة المعلم ← مشرف المركز ومشرف المنطقة · متابعة الحلقات اليومية ← المعلم ومشرف المركز */
lvCanDecide=function(r){
  if(!r||r.status!=='pending')return false;
  if(r.kind==='teacher')return myRole()==='cs'||myRole()==='rm';
  return myRole()==='teacher'&&!!r.teacherId&&r.teacherId===myTeacherId();
};
var DAILY_KINDS=['تسميع','غياب','حصص','متابعة','التزام','طلبات','تسجيل'];
var __pv_cn=computeNotifs;
computeNotifs=function(){
  var out=__pv_cn.apply(this,arguments);
  if(myLevel()<4)return out;
  return out.filter(function(n){return DAILY_KINDS.indexOf(n.kind)<0;});
};

ACT.purgeHw=function(){
  if(!canPurge()||!SB.client)return;
  confirmBox('حذف صور الوظائف','ستُحذف كل صور الوظائف لجميع الطلاب نهائياً، ولا يمكن استرجاعها.','حذف نهائي',function(){
    SB.client.rpc('admin_purge_homework_photos').then(function(r){
      if(r.error){toast('تعذّر الحذف: '+purgeErr(r.error));return;}
      toast('حُذفت صور الوظائف: '+r.data);
    });
  });
};
