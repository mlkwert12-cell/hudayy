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
ACT.delUser=function(d){
  if(!canPurge())return;
  var u=(SB.users||[]).filter(function(o){return o.id===d.id;})[0]; if(!u)return;
  confirmBox('حذف الحساب نهائياً','سيُحذف حساب الدخول «'+(u.name||u.email)+'» ولا يمكن استرجاعه. سجله في القوائم لا يُحذف.','حذف نهائي',function(){
    SB.client.rpc('admin_delete_user',{p_user:u.id}).then(function(r){
      if(r.error){toast('تعذّر الحذف: '+purgeErr(r.error));return;}
      toast('حُذف الحساب نهائياً'); sbUsers();
    });
  });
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
