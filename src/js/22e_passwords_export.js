/* ============================================================
   تنزيل كلمات المرور ضمن النطاق (طلاب / معلمون / مشرفون)
   كلمات المرور الحالية مشفّرة ولا تُقرأ؛ لذلك يُصدِر الزر كلمات مؤقتة جديدة لمن يحدّدهم المستخدم
   ويُنزّلها في ملف CSV (يفتح في Excel). الصلاحية والنطاق يُفرضان في الخادم (SQL رقم 31):
   المعلم ← طلابه فقط، المشرف ← نطاقه، وهكذا؛ والواجهة تعرض النطاق المحمَّل أصلاً بحسب صلاحيته.
   ============================================================ */
var PWX={role:'',reg:'',cen:'',hal:'',mode:'fresh',accts:null,busy:false,prog:'',err:''};
function pwxRoles(){
  var L=myLevel(),o=[];
  if(L>=2&&(S.students||[]).length)o.push(['student','الطلاب']);
  if(L>=3&&(S.teachers||[]).length)o.push(['teacher','المعلمون']);
  if(L>=4&&(S.supervisors||[]).length)o.push(['supervisor','المشرفون والمدراء']);
  return o;
}
function pwxCan(){return S.mode==='shared'&&!!SB.client&&pwxRoles().length>0;}
function pwxName(id,col){var x=id&&find(col,id);return x?x.name:'';}
/* موقع السجل: المنطقة/المركز/الحلقات */
function pwxLoc(role,r){
  var cid='',rid='',hs=[];
  if(role==='student'){
    var e=chCur(r.id),c=e?chOf(e):null;
    if(c){cid=c.cid;rid=c.rid;if(c.ha)hs=[c.ha];}
  }else if(role==='teacher'){
    cid=r.centerId||'';
    hs=(S.halaqat||[]).filter(function(h){return h.teacherId===r.id;});
    if(!cid&&hs[0])cid=hs[0].centerId||'';
  }else{
    cid=r.centerId||''; rid=r.regionId||'';
  }
  if(!rid&&cid){var cc=find('centers',cid);rid=(cc&&cc.regionId)||'';}
  return {cid:cid,rid:rid,hs:hs};
}
function pwxRecords(){
  var role=PWX.role,accts=PWX.accts||[],byNo={},out=[];
  accts.forEach(function(a){var m=/^u-(\d+)@/.exec(a.out_email||'');if(m)byNo[String(+m[1])]=a;});
  var src=role==='student'?S.students:role==='teacher'?S.teachers:S.supervisors;
  (src||[]).forEach(function(r){
    var d=String(r.self_no||'').replace(/\D/g,''); if(!d)return;
    var a=byNo[String(+d)]; if(!a)return;
    if(role==='supervisor'?['cs','rm','am'].indexOf(a.out_role)<0:a.out_role!==role)return;
    if(PWX.mode==='fresh'&&!a.out_must_change)return;
    var loc=pwxLoc(role,r);
    if(PWX.reg&&loc.rid!==PWX.reg)return;
    if(PWX.cen&&loc.cid!==PWX.cen)return;
    if(PWX.hal==='__none'){if(loc.hs.length)return;}
    else if(PWX.hal&&!loc.hs.some(function(h){return h.id===PWX.hal;}))return;
    out.push({r:r,a:a,no:d,loc:loc});
  });
  return out;
}
function pwxBody(){
  var roles=pwxRoles(),h='';
  h+='<p class="note">كلمات المرور الحالية محفوظة مشفّرة ولا يمكن عرضها لأحد. الزر يُصدر <b>كلمات مؤقتة جديدة</b> للأشخاص ضمن النطاق الذي تحدده، وينزّلها في ملف واحد. سيُطلب من كل شخص تغييرها عند أول دخول.</p>';
  if(PWX.err)return h+'<div class="banner">'+esc(PWX.err)+'</div><div class="mact"><button type="button" class="btn" data-act="pwxClose">إغلاق</button></div>';
  if(!PWX.accts)return h+'<p class="note">جارٍ تحميل الحسابات ضمن صلاحيتك…</p>';
  var cens=(S.centers||[]).filter(function(c){return !PWX.reg||c.regionId===PWX.reg;});
  var has=(S.halaqat||[]).filter(function(x){
    if(PWX.cen)return x.centerId===PWX.cen;
    if(PWX.reg){var c=find('centers',x.centerId);return !!c&&c.regionId===PWX.reg;}
    return true;
  });
  function sel(k,label,list,all){return '<label class="fld"><span>'+esc(label)+'</span><select data-pwx="'+k+'">'+selOpts(list,PWX[k],all)+'</select></label>';}
  h+='<div class="filters">'+
    (roles.length>1?sel('role','الفئة',roles,''):'')+
    ((S.regions||[]).length>1?sel('reg','المنطقة',S.regions.map(function(x){return [x.id,x.name];}),'كل المناطق'):'')+
    (cens.length>1?sel('cen','المركز',cens.map(function(x){return [x.id,x.name];}),'كل المراكز'):'')+
    (PWX.role!=='supervisor'&&has.length?sel('hal','الحلقة',(PWX.role==='student'?[['__none','بدون حلقة']]:[]).concat(has.map(function(x){return [x.id,x.name];})),'كل الحلقات'):'')+
    sel('mode','من يشمل التنزيل',[['fresh','من لم يغيّر كلمته المؤقتة بعد (موصى به)'],['all','الجميع — يُلغي كلمات من غيّروها بأنفسهم']],'')+
  '</div>';
  var n=pwxRecords().length;
  if(PWX.busy)h+='<p class="note"><b>'+esc(PWX.prog)+'</b></p>';
  else{
    h+='<p>'+(n?'عدد الحسابات المطابقة للنطاق: <b>'+n+'</b>':'لا توجد حسابات مطابقة لهذا النطاق.')+'</p>';
    if(PWX.mode==='all'&&n)h+='<div class="banner">تنبيه: سيفقد من غيّر كلمة مروره بنفسه كلمته، وسيُطلب منه تغيير الكلمة الجديدة.</div>';
  }
  h+='<div class="mact"><button type="button" class="btn pri" data-act="pwxGo"'+((!n||PWX.busy)?' disabled':'')+'>'+ico('dl')+'إصدار وتنزيل الملف</button>'+
     '<button type="button" class="btn" data-act="pwxClose"'+(PWX.busy?' disabled':'')+'>إغلاق</button></div>'+
     '<p class="note">الملف يحوي كلمات مرور صريحة: وزّعها ثم احذفه. تُسجَّل كل عملية إصدار في سجل التدقيق.</p>';
  return h;
}
function pwxPop(){while(S.modals.length&&S.modals[S.modals.length-1].pwx)S.modals.pop();M.draw();}
ACT.pwxClose=function(){if(PWX.busy)return;PWX.accts=null;pwxPop();};
ACT.pwxOpen=function(d){
  if(!pwxCan()){toast('هذه الميزة غير متاحة لك.');return;}
  var rs=pwxRoles().map(function(x){return x[0];});
  PWX.role=rs.indexOf(d&&d.role)>=0?d.role:rs[0];
  PWX.reg=PWX.cen=PWX.hal='';PWX.mode='fresh';PWX.accts=null;PWX.busy=false;PWX.prog='';PWX.err='';
  M.push({pwx:1,title:'تنزيل كلمات المرور',wide:1,body:pwxBody});
  SB.client.rpc('admin_scope_accounts').then(function(r){
    if(r.error){
      PWX.err=/does not exist|function|schema cache/i.test(String(r.error.message||''))?'شغّل ملف SQL رقم 31 (STEP-9) في Supabase أولاً.':'تعذّر التحميل: '+(r.error.message||'');
    }else PWX.accts=r.data||[];
    M.draw();
  },function(e){PWX.err='تعذّر الاتصال: '+((e&&e.message)||e);M.draw();});
};
document.addEventListener('change',function(ev){
  var t=ev.target,k=t&&t.getAttribute&&t.getAttribute('data-pwx'); if(!k)return;
  PWX[k]=t.value;
  if(k==='role')PWX.reg=PWX.cen=PWX.hal='';
  if(k==='reg')PWX.cen=PWX.hal='';
  if(k==='cen')PWX.hal='';
  M.draw();
});
function pwxCsvCell(v){
  v=String(v==null?'':v);
  if(/^[=+\-@\t\r]/.test(v))v="'"+v;
  return '"'+v.replace(/"/g,'""')+'"';
}
function pwxDownload(rows){
  var role=PWX.role,rl=pwxRoles().filter(function(x){return x[0]===role;})[0];
  var head=['الاسم','الدور','الرقم الذاتي (للدخول)','كلمة المرور المؤقتة','المنطقة','المركز','الحلقة','الهاتف','رابط الدخول'];
  rows.sort(function(a,b){return (a[5]+a[6]+a[0])<(b[5]+b[6]+b[0])?-1:1;});
  var csv='\ufeff'+[head].concat(rows).map(function(r){return r.map(pwxCsvCell).join(',');}).join('\r\n');
  downloadBlob('كلمات-المرور-'+(rl?rl[1]:'')+'-'+today()+'.csv',csv,'text/csv;charset=utf-8');
}
function pwxRun(recs){
  PWX.busy=true;PWX.prog='جارٍ الإصدار… 0 / '+recs.length;M.draw();
  var out=[],ok=0,fail=0,i=0,firstErr='',url=appUrl();
  (function next(){
    if(i>=recs.length){
      PWX.busy=false;PWX.prog='';
      if(out.length)pwxDownload(out);
      out=null;
      toast('أُصدرت '+ok+' كلمة مرور'+(fail?' — فشل '+fail+(firstErr?' ('+firstErr+')':''):''));
      M.draw();return;
    }
    var batch=recs.slice(i,i+100),pws=batch.map(function(){return genPw();});
    i+=100;
    SB.client.rpc('admin_issue_passwords',{p_users:batch.map(function(x){return x.a.out_user;}),p_passwords:pws}).then(function(r){
      var res={};
      if(r.error){firstErr=firstErr||String(r.error.message||'');}
      else(r.data||[]).forEach(function(x){res[x.out_user]=x;});
      batch.forEach(function(x,k){
        var z=res[x.a.out_user];
        if(z&&z.out_ok){
          ok++;x.a.out_must_change=true;
          var role=x.a.out_role,rn=ROLES[role]?ROLES[role].ar:role;
          var ph=PWX.role==='student'?(x.r.guardianPhone||x.r.phone||''):(x.r.phone||'');
          out.push([x.r.name||x.a.out_name||'',rn,x.no,pws[k],pwxName(x.loc.rid,'regions'),pwxName(x.loc.cid,'centers'),x.loc.hs.map(function(h){return h.name;}).join('، '),ph,url]);
        }else{fail++;if(z&&z.out_err)firstErr=firstErr||z.out_err;}
      });
      PWX.prog='جارٍ الإصدار… '+Math.min(i,recs.length)+' / '+recs.length;M.draw();next();
    },function(e){fail+=batch.length;firstErr=firstErr||String((e&&e.message)||e);next();});
  })();
}
ACT.pwxGo=function(){
  if(PWX.busy||!pwxCan())return;
  var recs=pwxRecords(); if(!recs.length){toast('لا توجد حسابات ضمن هذا النطاق.');return;}
  confirmBox('إصدار كلمات مرور جديدة','سيُولَّد لـ '+recs.length+' حساب كلمة مرور جديدة تحلّ محل الحالية، ثم يُنزَّل ملف بها. سيُطلب من كل مستخدم تغييرها عند أول دخول. المتابعة؟','إصدار وتنزيل',function(){pwxRun(recs);});
};
/* زر في صفحات الطلاب والمعلمين والمشرفين */
function _pwxWrap(orig,role){
  return function(){
    var h=orig.apply(this,arguments);
    if(!pwxCan()||pwxRoles().every(function(x){return x[0]!==role;}))return h;
    var tag='<div class="btns noprint">',idx=h.indexOf(tag); if(idx<0)return h;
    var at=idx+tag.length;
    return h.slice(0,at)+'<button type="button" class="btn" data-act="pwxOpen" data-role="'+role+'">'+ico('dl')+'تنزيل كلمات المرور</button>'+h.slice(at);
  };
}
VIEWS.students=_pwxWrap(VIEWS.students,'student');
VIEWS.teachers=_pwxWrap(VIEWS.teachers,'teacher');
VIEWS.supervisors=_pwxWrap(VIEWS.supervisors,'supervisor');
