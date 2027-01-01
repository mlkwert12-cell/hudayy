/* ============================================================
   مساعدات
   ============================================================ */
function find(col,id){
  return S[col].find(function(x){return x.id===id;});
}
function latestEn(sid){
  var l=S.enrollments.filter(function(e){return e.studentId===sid;})
    .sort(function(a,b){return a.year<b.year?1:-1;});
  return l[0]||null;
}
function hName(id){
  if(!id)return '—';
  var h=S.halaqat.filter(function(x){return x.id===id;})[0];
  return h?h.name:'—';
}
/* ============================================================
   vStudents — قائمة الطلاب
   ============================================================ */
function vStudents(){
  chFilterState();
  var q=(S.ui.sq||'').trim().toLowerCase();
  var st=S.ui.sst||'';
  var tk=S.ui.stk||'';
  var rows=S.students.filter(function(s){
    if(st&&s.status!==st)return false;
    if(!chMatch(s))return false;
    if(tk&&(s.track||'القرآن الكريم')!==tk)return false;
    if(!q)return true;
    return [s.name,s.no,s.self_no,s.phone,s.guardian,s.guardianPhone,s.nationalId,s.city]
      .some(function(x){return String(x||'').toLowerCase().indexOf(q)>=0;});
  }).sort(function(a,b){return num(a.no)-num(b.no);});
  var shown=rows.slice(0,LIMIT);
  var h=vh('الطلاب',
    'كل طالب يظهر مرة واحدة، ورقمه الذاتي يُولَّد تلقائياً للدخول',
    '<button type="button" class="btn" data-act="exportStudentsXlsx">'+ico('dl')+'تحميل (Excel)</button>'+
    W('<button type="button" class="btn" data-act="importExcel" data-col="students">'+ico('ul')+'استيراد (Excel)</button>')+
    W('<button type="button" class="btn" data-act="downloadImportTemplate" data-col="students">'+ico('dl')+'نموذج الاستيراد</button>')+
    W('<button type="button" class="btn pri" data-act="newStudent">'+ico('plus')+'طالب جديد</button>'));
  h+='<div class="filters">'+
    '<input id="sq" type="search" '+bindAttr('sq')+' value="'+esc(S.ui.sq||'')+'" placeholder="بحث بالاسم أو الرقم أو الهاتف أو الرقم الذاتي" aria-label="بحث">'+
    '<select id="sst" '+bindAttr('sst')+' aria-label="حالة القبول">'+selOpts(ADM,st,'كل الحالات')+'</select>'+
    '<select id="stk" '+bindAttr('stk')+' aria-label="نوع الدراسة">'+selOpts(['القرآن الكريم','الرشيدي'],tk,'كل المسارات')+'</select>'+chFilterHtml()+
  '</div>';
  if(!rows.length){
    h+=emptyBox(
      S.students.length?'لا نتائج مطابقة':'لا يوجد طلاب بعد',
      S.students.length?'غيّر كلمات البحث أو الحالة.':'أضف أول طالب لتبدأ.',
      S.students.length?'':W('<button type="button" class="btn pri" data-act="newStudent">إضافة طالب</button>')
    );
    return h;
  }
  h+=tbl([
    {h:'الرقم',n:1,f:function(s){return esc(s.no);}},
    {h:'الذاتي',n:1,f:function(s){
      return s.self_no?'<code dir="ltr">'+esc(s.self_no)+'</code>':'<span class="note">—</span>';
    }},
    {h:'الطالب',f:function(s){
      return '<button type="button" class="linkb" data-act="profile" data-id="'+s.id+'">'+esc(s.name)+'</button>'+
        (s.ex?'<span class="sub">بيانات تجريبية</span>':'');
    }},
    {h:'ولي الأمر',f:function(s){
      return esc(s.guardian||'—')+'<span class="sub">'+esc(s.guardianPhone||s.phone||'')+'</span>';
    }},
    {h:'الحلقة / المعلم / المركز',f:chCell},
    {h:'المدينة',f:function(s){return esc(s.city||'—');}},
    {h:'المسار',f:function(s){
      var t=s.track||'القرآن الكريم';
      return '<span class="pill '+(t==='الرشيدي'?'warn':'acc')+'">'+esc(t)+'</span>';
    }},
    {h:'القبول',f:function(s){return admPill(s.status);}},
    {h:'آخر تسجيل',f:function(s){
      var e=latestEn(s.id);
      return e?esc(e.stage+' '+e.section)+'<span class="sub">'+esc(e.year+' · '+e.shift)+'</span>':'<span class="note">لم يُسجَّل</span>';
    }},
    {h:'',a:1,f:function(s){
      return '<button type="button" class="ibtn" data-act="profile" data-id="'+s.id+'" aria-label="ملف" title="ملف">'+ico('eye')+'</button>'+pwBtn(s.self_no,s.name,'student')+
        W('<button type="button" class="ibtn" data-act="editStudent" data-id="'+s.id+'" aria-label="تعديل" title="تعديل">'+ico('edit')+'</button>'+
          '<button type="button" class="ibtn" data-act="delStudent" data-id="'+s.id+'" aria-label="حذف" title="حذف">'+ico('trash')+'</button>');
    }}
  ],shown)+limitNote(rows.length);
  return h;
}
VIEWS.students=vStudents;
/* ============================================================
   studentForm — إضافة/تعديل طالب
   ============================================================ */
function studentForm(id){
  var s=id?S.students.find(function(x){return x.id===id;}):null;
  var v=s?Object.assign({},s):{
    no:nextNo(),
    self_no:nextSelfNo(1),
    status:'قيد القبول',
    gender:'ذكر',
    admDate:today(),
    track:'القرآن الكريم',
    city:''
  };
  var tid=myRole()==='teacher'?myTeacherId():'';
  var mine=(tid&&!s)?(S.halaqat||[]).filter(function(h){return h.teacherId===tid;}).concat(sbFor(tid,today()))
    .filter(function(h,i,a){return a.findIndex(function(y){return y.id===h.id;})===i;}):null;
  if(mine&&!mine.length){toast('لا توجد حلقة مربوطة بحسابك. اطلب من المشرف ربطك بحلقة أولاً.');return;}
  var autoH=(mine&&mine.length===1)?mine[0].id:'';
  M.push({
    title:s?'تعديل بيانات الطالب':'طالب جديد',
    values:hqStuValues(v,s),
    wide:1,
    onInput:function(form){
      var hEl=form.elements.halaqaId, lEl=form.elements.levelInfo; if(!hEl||!lEl)return;
      var ha=hEl.value?find('halaqat',hEl.value):null;
      lEl.value=ha?(ha.level||'— (لم يُحدَّد مستوى للحلقة)'):'— (اختر الحلقة)';
    },
    fields:[
      {k:'name',l:'اسم الطالب الكامل',req:1,full:1},
      {k:'halaqaId',l:'الحلقة',t:'select',full:1,o:mine?[['','— اختر الحلقة —']].concat(mine.map(function(h){return [h.id,h.name];})):hqHalaqaOpts(),hint:S.halaqat.length?'اختر حلقة الطالب من القائمة؛ يُسجَّل فيها تلقائياً ويُقبل.':'لا توجد حلقات بعد؛ أنشئها من «المراكز والحلقات».'},
      {k:'levelInfo',l:'المستوى (تلقائي من الحلقة)',ro:1,hint:'يُحدَّد من الحلقة المختارة ولا يُختار يدوياً؛ ويصل المعلم برنامج المستوى وكتبه تلقائياً.'},
      {k:'self_no',l:'الرقم الذاتي (للدخول)',t:'number',ro:1,hint:'يُولَّد تلقائياً. تُولَّد كلمة مرور سهلة عشوائية وتظهر لك لإرسالها بواتساب.'},
      {k:'no',l:'رقم الطالب الداخلي',t:'number',ro:1,hint:'يُولَّد تلقائياً'},
      {k:'status',l:'حالة القبول',t:'select',o:ADM},
      {k:'gender',l:'الجنس',t:'select',o:['ذكر','أنثى']},
      {k:'birth',l:'تاريخ الميلاد',t:'date'},
      {k:'nationalId',l:'الرقم الوطني'},
      {k:'city',l:'المدينة / المحافظة',list:['دمشق','ريف دمشق','حلب','حمص','حماة','إدلب','اللاذقية','طرطوس','درعا','السويداء','القنيطرة','دير الزور','الرقة','الحسكة']},
      {k:'track',l:'نوع الدراسة',t:'select',o:['القرآن الكريم','الرشيدي'],hint:'الرشيدي: تأسيس القراءة قبل القرآن ('+RASHIDI_PAGES+' صفحة).'},
      {k:'admDate',l:'تاريخ التقديم',t:'date'},
      {k:'guardian',l:'اسم ولي الأمر'},
      {k:'guardianPhone',l:'هاتف ولي الأمر',t:'tel'},
      {k:'phone',l:'هاتف الطالب',t:'tel'},
      {k:'address',l:'العنوان',full:1},
      {k:'notes',l:'ملاحظات',t:'textarea',full:1}
    ].filter(function(f){return !(autoH&&(f.k==='halaqaId'||f.k==='levelInfo'));}),
    submit:function(x){
      x.name=String(x.name||'').trim();
      if(!x.name)return 'أدخل اسم الطالب.';
      if(autoH)x.halaqaId=autoH;
      if(mine&&!x.halaqaId)return 'اختر الحلقة.';
      if(x.halaqaId&&hqFull(x.halaqaId,s&&s.id)&&!(chCur(s&&s.id)&&chCur(s&&s.id).halaqaId===x.halaqaId))return hqCapMsg(x.halaqaId);
      if(!s&&x.status==='مقبول'&&S.halaqat.length&&!x.halaqaId)return 'اختر الحلقة: الطالب المقبول يجب أن يرتبط بحلقة ومنها معلمه ومركزه ومنطقته.';
      x.no=num(x.no)||nextNo();
      x.self_no=num(x.self_no)||nextSelfNo(1);
      if(!s){
        var dNo=S.students.filter(function(o){return o.no===x.no;})[0];
        var dSn=S.students.filter(function(o){return o.self_no===x.self_no;})[0];
        var dd=dNo||dSn;
        if(dd&&String(dd.name||'').trim()===x.name)return 'يبدو أن الطالب «'+dd.name+'» أُضيف مسبقاً. راجع قائمة الطلاب.';
        if(dNo)x.no=nextNo();
        if(dSn)x.self_no=nextSelfNo(1);
      }
      if(S.students.some(function(o){return o.no===x.no&&(!s||o.id!==s.id);}))
        return 'رقم الطالب مستخدم من قبل.';
      if(S.students.some(function(o){return o.self_no===x.self_no&&(!s||o.id!==s.id);}))
        return 'الرقم الذاتي مستخدم من قبل.';
      var hid=x.halaqaId||''; delete x.halaqaId; delete x.levelInfo;
      if(hid&&x.status==='قيد القبول')x.status='مقبول';
      var data=Object.assign({},s||{},x);
      delete data.halaqaId;
      var oldT=s?(s.track||'القرآن الكريم'):'';
      if(oldT!==x.track){
        data.trackLog=(data.trackLog||[]).concat([{from:oldT,to:x.track,date:today()}]);
      }
      if(!s){
        data.createdBy=SB.user?SB.user.id:'local';
        data.createdByRole=myRole();
      }
      var sidNew=s?s.id:uid();
      var _ha=hid?find('halaqat',hid):null;
      return Data.put('students',sidNew,data).then(function(){return hqEnsureEnroll(sidNew,data,hid);}).then(function(){
        return (_ha&&_ha.teacherId)?hbSyncTeacherBooks(_ha.teacherId):-9;
      }).then(function(nb){
        toast((s?'تم تحديث بيانات الطالب':'تمت إضافة الطالب — رقمه الذاتي '+x.self_no)+(nb!==-9&&nb!==-1?hbBooksNote(nb):''));
        if(!s)tryCreateAuthAccount(x.self_no,x.name,'student');
      });
    }
  });
}
/* ============================================================
   tryCreateAuthAccount — محاولة إنشاء حساب Supabase (اختياري)
   ============================================================ */
var PW_LV={gm:6,am:5,rm:4,cs:3,teacher:2,student:1,parent:1};
function canResetPw(role){return S.mode==='shared'&&myLevel()>=3&&(PW_LV[role]||0)<myLevel();}
function pwBtn(no,name,role){
  if(!no||!canResetPw(role))return '';
  return '<button type="button" class="ibtn" data-act="resetPw" data-no="'+esc(no)+'" data-name="'+esc(name||'')+'" data-role="'+esc(role)+'" title="تعيين كلمة مرور" aria-label="تعيين كلمة مرور">'+
    '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/></svg></button>';
}
/* ============================================================
   كلمات المرور: توليد سهل (6 أرقام) + إرسال بواتساب
   ============================================================ */
function pwTrivial(x){
  if(/^(\d)\1+$/.test(x))return true;                       /* 111111 */
  var asc=true,desc=true;
  for(var i=1;i<x.length;i++){ if(+x[i]!==+x[i-1]+1)asc=false; if(+x[i]!==+x[i-1]-1)desc=false; }
  if(asc||desc)return true;                                  /* 123456 / 654321 */
  if(/^(\d{2})\1\1$/.test(x)||/^(\d{3})\1$/.test(x))return true;   /* 121212 / 123123 */
  return false;
}
function genPw(){
  function rnd(n){ try{ var a=new Uint32Array(1); crypto.getRandomValues(a); return a[0]%n; }catch(e){ return Math.floor(Math.random()*n); } }
  for(var t=0;t<60;t++){
    var x=''; for(var i=0;i<6;i++)x+=rnd(10);
    if(x.charAt(0)==='0')continue;                           /* لا يبدأ بصفر (يُحذف في بعض التطبيقات) */
    if(!pwTrivial(x))return x;
  }
  return String(100000+rnd(900000));
}
var CRED={list:[],timer:null};
function credEntity(no){
  var d=String(no||'').replace(/\D/g,''); if(!d)return null;
  function pick(arr){return (arr||[]).filter(function(x){return String(x.self_no||'').replace(/\D/g,'')===d;})[0];}
  var st=pick(S.students); if(st)return {name:st.name,phones:[{l:'ولي الأمر',v:st.guardianPhone},{l:'الطالب',v:st.phone}].filter(function(p){return p.v;})};
  var t=pick(S.teachers); if(t)return {name:t.name,phones:t.phone?[{l:'المعلم',v:t.phone}]:[]};
  var su=pick(S.supervisors); if(su)return {name:su.name,phones:su.phone?[{l:'المشرف',v:su.phone}]:[]};
  return null;
}
function credMsg(c){
  var app=(S.settings&&(S.settings.appName||S.settings.name))||brandApp();
  return 'السلام عليكم ورحمة الله\nتم إنشاء حسابكم في «'+app+'»'+(c.name?' ('+c.name+')':'')+'.\nالرقم الذاتي: '+c.no+'\nكلمة المرور المؤقتة: '+c.pw+'\nرابط الدخول: '+appUrl()+'\nسيُطلب منكم تغيير كلمة المرور عند أول دخول.';
}
function credPush(no,name,role,pw,opt){
  opt=opt||{};
  CRED.list=CRED.list.filter(function(x){return String(x.no)!==String(no);});
  var e=credEntity(no);
  CRED.list.push({no:String(no),name:name||(e&&e.name)||'',role:role||'',pw:pw,phones:e?e.phones:[]});
  clearTimeout(CRED.timer);
  if(opt.quiet)return;
  CRED.timer=setTimeout(credOpen,opt.now?0:1200);        /* تجميع الدفعات (الاستيراد) في نافذة واحدة */
}
function credBody(){
  var h='<p class="note">تظهر هذه الكلمات هنا فقط ولا تُحفَظ في أي مكان. أرسلها الآن؛ وسيُطلب من كل مستخدم تغييرها عند أول دخول.</p>';
  CRED.list.forEach(function(c,i){
    var btns=c.phones.map(function(p){
      var u=waLink(p.v,credMsg(c));
      return u?'<a class="btn pri" href="'+esc(u)+'" target="_blank" rel="noopener">واتساب — '+esc(p.l)+'</a>':'';
    }).join('');
    h+='<div class="lv-dec"><b>'+esc(c.name||c.no)+'</b>'+(c.role&&ROLES[c.role]?' <small>('+esc(ROLES[c.role].ar)+')</small>':'')+
      '<div dir="ltr" style="margin:6px 0">ID: <b>'+esc(c.no)+'</b> &nbsp;|&nbsp; Password: <b style="letter-spacing:2px">'+esc(c.pw)+'</b></div>'+
      '<div class="btns">'+(btns||'<small class="note">لا يوجد رقم هاتف مسجَّل — انسخ الرسالة وأرسلها يدوياً.</small>')+
      '<button type="button" class="btn" data-act="credCopy" data-i="'+i+'">نسخ الرسالة</button></div></div>';
  });
  return h+'<div class="mact"><button type="button" class="btn" data-act="credCopyAll">نسخ الكل</button>'+
    '<button type="button" class="btn pri" data-act="credClose">تم — إغلاق ومسح الكلمات</button></div>';
}
function credOpen(){
  clearTimeout(CRED.timer);
  if(!CRED.list.length)return;
  if(S.modals.some(function(m){return m.cred;})){M.draw();return;}
  M.push({cred:1,title:'كلمات المرور المؤقتة ('+CRED.list.length+')',wide:1,body:credBody});
}
function credCopyText(t){
  function fb(){ var ta=document.createElement('textarea'); ta.value=t; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(e){} document.body.removeChild(ta); toast('تم النسخ'); }
  try{ navigator.clipboard.writeText(t).then(function(){toast('تم النسخ');},fb); }catch(e){ fb(); }
}
ACT.credCopy=function(d){ var c=CRED.list[+d.i]; if(c)credCopyText(credMsg(c)); };
ACT.credCopyAll=function(){ credCopyText(CRED.list.map(function(c){return (c.name||c.no)+'\t'+c.no+'\t'+c.pw;}).join('\n')); };
ACT.credClose=function(){
  CRED.list=[]; clearTimeout(CRED.timer);
  while(S.modals.length&&S.modals[S.modals.length-1].cred)S.modals.pop();
  M.draw();
};
ACT.credBulk=function(){
  if(myLevel()<3||!SB.client)return;
  SB.client.rpc('admin_default_password_accounts').then(function(r){
    if(r.error){ toast(/does not exist|function/i.test(String(r.error.message||''))?'شغّل ملف SQL رقم 24 أولاً.':'تعذّر: '+(r.error.message||'')); return; }
    var rows=r.data||[];
    if(!rows.length){ toast('لا توجد حسابات بكلمة المرور المبدئية ضمن صلاحيتك.'); return; }
    confirmBox('إصدار كلمات مرور جديدة','يوجد '+rows.length+' حساب ما زال بكلمة المرور المبدئية. سيُولَّد لكل حساب كلمة سهلة جديدة وتظهر لك لإرسالها بواتساب. المتابعة؟','إصدار',function(){
      var i=0,ok=0,fail=0;
      (function next(){
        if(i>=rows.length){ toast('أُصدرت '+ok+' كلمة مرور'+(fail?' — فشل '+fail:'')+(rows.length>=500?' — كرّر العملية لبقية الحسابات':'')); credOpen(); return; }
        var u=rows[i++], pw=genPw(), m=/^u-(\d+)@/.exec(u.email||'');
        SB.client.rpc('admin_set_password',{p_user:u.user_id,p_password:pw}).then(function(x){
          if(x&&x.error)fail++; else { ok++; credPush(m?m[1]:u.email,u.name,u.role,pw,{quiet:true}); }
          next();
        },function(){fail++;next();});
      })();
    });
  });
};
ACT.resetPw=function(d){
  if(!canResetPw(d.role))return;
  M.push({
    title:'تعيين كلمة مرور — '+(d.name||d.no),
    values:{p1:genPw()},
    fields:[
      {k:'p1',l:'كلمة المرور الجديدة (مقترحة سهلة — يمكنك تعديلها)',req:1,full:1,hint:'6 أحرف على الأقل. بعد التعيين تظهر لك نافذة لإرسالها بواتساب، وسيُطلب من المستخدم تغييرها عند أول دخول.'}
    ],
    submitLabel:'تعيين وإرسال',
    submit:function(x){
      var p1=String(x.p1||'').trim();
      if(p1.length<6)return 'كلمة المرور 6 أحرف على الأقل.';
      return SB.client.rpc('admin_reset_password',{p_self_no:String(d.no),p_new_password:p1,p_name:d.name||'',p_role:d.role}).then(function(r){
        if(r&&r.error)return 'تعذّر التعيين: '+(r.error.message||r.error);
        credPush(d.no,d.name||'',d.role,p1,{now:true});
        toast('تم تعيين كلمة المرور.');
      });
    }
  });
};
function tryCreateAuthAccount(selfNo,name,role){
  if(S.mode!=='shared'||!SB.client)return Promise.resolve();
  var pw=genPw();
  return SB.client.rpc('admin_create_user',{
    p_self_no:String(selfNo),
    p_name:name,
    p_role:role,
    p_initial_password:pw
  }).then(function(r){
    if(r&&r.error){
      console.warn('auth account creation failed:',r.error);
      toast('تعذّر إنشاء حساب الدخول للرقم '+selfNo+': '+(r.error.message||r.error));
    }else credPush(selfNo,name,role,pw);
    return r;
  },function(e){
    console.warn('auth account creation failed:',e);
    toast('تعذّر إنشاء حساب الدخول للرقم '+selfNo+': '+((e&&e.message)||e));
  });
}
ACT.retryAuth=function(d){
  if(!isAtLeast(4))return;
  tryCreateAuthAccount(d.no,d.name||'',d.role||'cs').then(function(r){
    if(!r||!r.error)toast('أُنشئ حساب الدخول — تظهر لك كلمة المرور المؤقتة لإرسالها.');
  });
};
/* ============================================================
   ACT: newStudent/editStudent/delStudent
   ============================================================ */
ACT.newStudent=function(){
  if(!canWrite())return;
  srvNextThen(function(){ studentForm(); });
};
ACT.editStudent=function(d){
  if(!canWrite())return;
  studentForm(d.id);
};
ACT.delStudent=function(d){
  if(!canWrite())return;
  var s=find('students',d.id);
  if(!s)return;
  if(S.enrollments.some(function(e){return e.studentId===s.id;})){
    toast('لا يمكن حذف طالب له تسجيلات. غيّر حالة قبوله إلى «منسحب».');
    return;
  }
  confirmBox('حذف الطالب','سيُحذف «'+s.name+'» نهائياً.','حذف',function(){
    Data.del('students',s.id).then(function(){toast('تم الحذف');},function(e){toast(errMsg(e));});
  });
};
/* ============================================================
   openProfile — ملف الطالب
   ============================================================ */
function openProfile(sid){
  M.push({
    title:function(){var s=D.sMap[sid];return s?s.name:'ملف الطالب';},
    live:1,
    wide:1,
    body:function(){
      var s=D.sMap[sid];
      if(!s)return '<p class="note">هذا الطالب غير موجود.</p>';
      var ens=S.enrollments.filter(function(e){return e.studentId===sid;})
        .sort(function(a,b){return a.year<b.year?1:-1;});
      function kv(l,v){return '<div><small>'+l+'</small>'+(v?esc(v):'—')+'</div>';}
      var pt=pointsOf(sid,'','');
      var mm=memoOf(sid);
      var tot=pt.p+pt.l+pt.a;
      var h='<div class="mh2">'+
        '<div>'+admPill(s.status)+
          ' <span class="note">رقم '+esc(s.no)+' · ذاتي <code dir="ltr">'+esc(s.self_no||'—')+'</code></span>'+
        '</div>'+
        '<div class="btns">'+
          W('<button type="button" class="btn sm" data-act="editStudent" data-id="'+sid+'">'+ico('edit')+'تعديل</button>'+
            '<button type="button" class="btn sm pri" data-act="newEnroll" data-sid="'+sid+'">'+ico('plus')+'تسجيل جديد</button>')+
        '</div>'+
      '</div>';
      h+='<div class="kv">'+
        kv('ولي الأمر',s.guardian)+
        kv('هاتف ولي الأمر',s.guardianPhone)+
        kv('هاتف الطالب',s.phone)+
        kv('المدينة',s.city)+
        kv('تاريخ الميلاد',s.birth)+
        kv('العمر الحالي',ageLabel(s.birth))+
        kv('الجنس',s.gender)+
        kv('الرقم الوطني',s.nationalId)+
        kv('تاريخ التقديم',s.admDate)+
        kv('نوع الدراسة',s.track||'القرآن الكريم')+
        kv('العنوان',s.address)+
      '</div>';
      if(s.notes){
        h+='<p class="note">'+esc(s.notes)+'</p>';
      }
      h+='<div class="sumrow">'+
        '<div><small>النقاط</small><b>'+fmt(pt.total)+'</b></div>'+
        '<div><small>الحفظ</small><b>'+mm.count+' / 604</b></div>'+
        '<div><small>الحضور</small><b>'+(tot?Math.round(pt.p/tot*100)+'%':'—')+'</b></div>'+
      '</div>';
      h+='<div class="btns">'+
        (myLevel()>=2?'<button type="button" class="btn sm" data-act="fuReport" data-sid="'+sid+'">تقرير ولي الأمر (واتساب)</button>':'')+
        (myLevel()>=2?'<button type="button" class="btn sm" data-act="grWeek" data-sid="'+sid+'">تقرير الأسبوع (واتساب)</button>':'')+
        (myLevel()>=2?W('<button type="button" class="btn sm" data-act="grGoal" data-sid="'+sid+'">خطة الحفظ</button>'):'')+
        (s.track==='الرشيدي'?
          '<button type="button" class="btn sm" data-act="nav" data-v="rash">'+ico('quranbook')+'سجل الرشيدي</button>':'')+
      '</div>';
      h+=grGoalHtml(sid);
      if(myLevel()>=2)h+=srCard(sid);
      h+='<div><h3 style="margin-bottom:8px">السجل الدراسي</h3>';
      if(ens.length){
        h+=tbl([
          {h:'السنة',f:function(e){return esc(e.year);}},
          {h:'المرحلة',f:function(e){return esc(e.stage+' '+e.section);}},
          {h:'ذكور / إناث',f:function(e){return esc(e.shift);}},
          {h:'الحالة',f:function(e){return enPill(e.status);}},
          {h:'المنطقة',f:function(e){return esc(chRegName(chOf(e).rid)||'—');}},
          {h:'المركز',f:function(e){return esc(hqCenterName(chOf(e).cid)||'—');}},
          {h:'الحلقة',f:function(e){return esc(hName(e.halaqaId));}},
          {h:'المعلم',f:function(e){var t=chOf(e).tid;return esc(t?tName(t):'—');}},
          {h:'سجل النقل',f:hqMovesHtml},
          {h:'المستوى',f:function(e){return esc(e.level||'—');}}
        ],ens);
      }else{
        h+='<p class="note">لم يُسجَّل في أي سنة بعد.</p>';
      }
      h+='</div>';
      return h;
    }
  });
}
ACT.profile=function(d){
  var g=$('#gq');
  if(g)g.value='';
  var gr=$('#gres');
  if(gr)gr.innerHTML='';
  openProfile(d.id);
};
/* ============================================================
   vPortal — البوابة الموحّدة (طالب + ولي أمر)
   ============================================================ */
function portalRank(sid,hid){
  var RW=function(c){return RAW[c]||S[c]||[];};
  var att={},pgF={};
  RW('attendance').forEach(function(a){if(a.marks&&Object.keys(a.marks).length)att[a.id]=a.marks;});
  RW('prog').forEach(function(p){pgF[p.id]=p;});
  var seen={},ids=[];
  RW('enrollments').forEach(function(e){
    if(e.halaqaId!==hid||e.year!==curYear()||e.status!=='نشط'||seen[e.studentId])return;
    seen[e.studentId]=1;ids.push(e.studentId);
  });
  if(ids.indexOf(sid)<0)ids.push(sid);
  var sv={att:D.att,pg:D.pg,cd:D.classDates};
  D.att=att;D.pg=pgF;D.classDates=Object.keys(att).sort();
  var rows=[];
  try{ids.forEach(function(id){rows.push({id:id,t:pointsOf(id,'','').total});});}
  finally{D.att=sv.att;D.pg=sv.pg;D.classDates=sv.cd;}
  rows.sort(function(a,b){return b.t-a.t;});
  var pos=1;rows.forEach(function(r,i){if(r.id===sid)pos=rows.filter(function(x){return x.t>r.t;}).length+1;});
  return {rank:pos,total:rows.length};
}
var _portalRankLocal=portalRank;
portalRank=function(sid,hid){return (SP.on&&Data.db)?SP.rankOf(sid):_portalRankLocal(sid,hid);};
/* ============================================================
   خريطة رحلتي — جزء واحد في كل مرة، وكل صفحة خطوة
   ============================================================ */
function jmCfg(){
  var c=(S.settings&&S.settings.journey)||{};
  return {map:c.map!==false,hw:c.hw!==false,station:Math.min(30,Math.max(5,Math.round(num(c.station))||20)),
    order:c.order||'auto',badges:c.badges!==false,celebrate:c.celebrate!==false,msg:String(c.msg||'')};
}
function jmData(sid,tab){
  var list=[],done=0,total=0,i,p,lastN=0,cfg=jmCfg();
  function cell(n,label,e){return {n:n,label:label,g:e?e.g:'',d:e?e.d:''};}
  if(tab==='r'){
    var r=rashOf(sid),size=cfg.station;
    total=RASHIDI_PAGES;done=r.done;lastN=r.reached;
    for(i=0;i*size<total;i++){
      var pgs=[];
      for(p=i*size+1;p<=Math.min(total,i*size+size);p++)pgs.push(cell(p,p,r.pages[p]));
      list.push({key:i+1,pages:pgs});
    }
  }else{
    var mm=memoOf(sid),m=lastOf(sid).mem;
    total=604;done=mm.count;lastN=m?absPage(m.juz,m.page):0;
    for(i=1;i<=30;i++){
      var pg=[];
      for(p=1;p<=juzPages(i);p++){var a=absPage(i,p);pg.push(cell(a,p,mm.pages[a]));}
      list.push({key:i,pages:pg});
    }
    if(cfg.order==='from30'||(cfg.order==='auto'&&(mm.per[30]+mm.per[29])>(mm.per[1]+mm.per[2])))list.reverse();
  }
  list.forEach(function(x){
    x.total=x.pages.length;
    x.done=x.pages.filter(function(q){return q.g&&q.g!=='redo';}).length;
    x.full=x.done>=x.total;
  });
  var cur=list.filter(function(x){return !x.full&&x.pages.some(function(q){return q.n===lastN;});})[0]||
    list.filter(function(x){return !x.full&&x.done>0;})[0]||list.filter(function(x){return !x.full;})[0]||list[list.length-1];
  return {list:list,done:done,total:total,cur:cur,full:list.filter(function(x){return x.full;}).length,
    pct:total?Math.min(100,Math.floor(done*100/total)):0};
}
/* احتفال بالصفحات الجديدة منذ آخر زيارة (للطالب فقط) */
function jmFresh(sid,tab,d){
  var ids=[];d.list.forEach(function(x){x.pages.forEach(function(q){if(q.g&&q.g!=='redo')ids.push(q.n);});});
  var me=myRole()==='student'||myRole()==='parent'; if(!me||!jmCfg().celebrate)return [];
  var k='jm_seen_'+sid+'_'+tab,old=null;
  try{old=JSON.parse(localStorage.getItem(k));}catch(e){}
  var fresh=Array.isArray(old)?ids.filter(function(n){return old.indexOf(n)<0;}):[];
  try{localStorage.setItem(k,JSON.stringify(ids));}catch(e){}
  S.ui.jmNew=S.ui.jmNew||{};
  if(fresh.length)S.ui.jmNew[sid+tab]={pages:fresh,until:Date.now()+20000};
  var n=S.ui.jmNew[sid+tab];
  return n&&n.until>Date.now()?n.pages:[];
}
function jmPath(x,fresh){
  var COLS=4,W=340,step=W/COLS,RH=92,n=x.pages.length+1,rows=Math.ceil(n/COLS),H=rows*RH+14,i;
  var pts=[];
  for(i=0;i<n;i++){
    var row=Math.floor(i/COLS),col=i%COLS;
    if(row%2===0)col=COLS-1-col;
    pts.push({x:col*step+step/2,y:row*RH+54});
  }
  function path(k){
    var out='';
    for(var j=0;j<k;j++){
      var a=pts[j],b=pts[j-1];
      if(!j)out='M'+a.x+' '+a.y;
      else if(a.y===b.y)out+=' L'+a.x+' '+a.y;
      else{var bend=b.x>W/2?b.x+40:b.x-40;out+=' C'+bend+' '+b.y+' '+bend+' '+a.y+' '+a.x+' '+a.y;}
    }
    return out;
  }
  var next=-1,walk=0;
  x.pages.forEach(function(q,j){
    if(q.g&&q.g!=='redo')walk=j+1;
  });
  for(i=walk;i<x.pages.length;i++){if(!x.pages[i].g||x.pages[i].g==='redo'){next=i;break;}}
  if(next<0)x.pages.some(function(q,j){if(!q.g||q.g==='redo'){next=j;return true;}return false;});
  var svg='<svg viewBox="0 0 '+W+' '+H+'"><path class="jm-road" d="'+path(n)+'"/>'+
    (walk>1?'<path class="jm-walked" d="'+path(x.full?n:walk)+'"/>':'');
  x.pages.forEach(function(q,j){
    var p=pts[j],ok=q.g&&q.g!=='redo',isNew=fresh.indexOf(q.n)>=0;
    svg+='<g class="jm-node'+(ok?' ok':q.g==='redo'?' redo':'')+(j===next?' next':'')+(isNew?' new':'')+(S.ui.jmPage===q.n?' sel':'')+'" data-act="jmPage" data-k="'+q.n+'" tabindex="0" role="button">'+
      (j===next?'<circle class="jm-pulse" cx="'+p.x+'" cy="'+p.y+'" r="29"/>':'')+
      '<circle class="jm-dot" cx="'+p.x+'" cy="'+p.y+'" r="'+(j===next?30:27)+'"/>'+
      '<text x="'+p.x+'" y="'+(p.y+6)+'">'+q.label+'</text>'+
      (ok?'<text class="jm-mark" x="'+(p.x+22)+'" y="'+(p.y-17)+'">⭐</text>':'')+
      (j===next?'<g class="jm-here"><rect x="'+(p.x-39)+'" y="'+(p.y-52)+'" width="78" height="19" rx="9"/><text x="'+p.x+'" y="'+(p.y-39)+'">خطوتك التالية</text></g>':'')+
    '</g>';
  });
  var f=pts[n-1];
  svg+='<g class="jm-cup'+(x.full?' on':'')+'"><circle cx="'+f.x+'" cy="'+f.y+'" r="30"/><text x="'+f.x+'" y="'+(f.y+10)+'">🏆</text></g>';
  return svg+'</svg>';
}
function jmHtml(sid){
  var cfg=jmCfg(); if(!cfg.map)return '';
  if(S.ui.jmSid!==sid){S.ui.jmSid=sid;S.ui.jmTab=S.ui.jmSel=S.ui.jmPage=null;S.ui.jmAll=false;}
  var s=D.sMap[sid]||{};
  var tab=s.track==='الرشيدي'?'r':'q',isR=tab==='r';   /* مسار الطالب من ملفه فقط */
  var d=jmData(sid,tab),fresh=jmFresh(sid,tab,d);
  var x=d.list.filter(function(y){return y.key===S.ui.jmSel;})[0]||d.cur;
  var at=d.list.indexOf(x),unit=isR?'المحطة':'الجزء';
  var h='<div class="card jm" id="jmap"><h2>خريطة رحلتي</h2>'+
    '<div class="jm-hero"><div class="jm-row"><span>'+(isR?'رحلة الرشيدي':'رحلة القرآن كاملاً')+'</span><b>'+d.pct+'%</b></div>'+
      '<div class="jm-segs">'+d.list.map(function(y){
        return '<i class="'+(y.full?'f':y.done?'g':'')+(y===x?' c':'')+'"></i>';
      }).join('')+'</div>'+
      '<div class="jm-row"><span><span>'+(isR?'المحطات المكتملة':'الأجزاء المكتملة')+'</span>: '+d.full+' / '+d.list.length+'</span><span><span>الصفحات</span>: '+d.done+' / '+d.total+'</span></div></div>'+
    '<button type="button" class="btn jm-all" data-act="jmAll">'+(S.ui.jmAll?'العودة إلى الخريطة':isR?'عرض كل المحطات':'عرض كل الأجزاء الثلاثين')+'</button>';
  if(fresh.length)h+='<div class="jm-party">🎉 <b>أحسنت! تقدّمت خطوات جديدة</b>: '+fresh.length+' 🎉</div>';
  if(cfg.msg)h+='<p class="jm-cheer" data-notr>'+esc(cfg.msg)+'</p>';
  if(S.ui.jmAll){
    h+='<div class="jm-grid">'+d.list.map(function(y){
      var f=Math.round(y.done*100/y.total);
      return '<button type="button" class="'+(y.full?'f':'')+(y===d.cur?' c':'')+'" data-act="jmOpen" data-k="'+y.key+'" style="--f:'+f+'%"><b>'+y.key+'</b><small>'+y.done+'/'+y.total+'</small></button>';
    }).join('')+'</div>';
  }else{
    var left=x.total-x.done;
    h+='<div class="jm-head">'+
        '<button type="button" class="btn" data-act="jmOpen" data-k="'+(at>0?d.list[at-1].key:x.key)+'"'+(at>0?'':' disabled')+'>السابق</button>'+
        '<div><h3><span>'+unit+'</span> '+x.key+'</h3><b>'+x.done+' / '+x.total+'</b></div>'+
        '<button type="button" class="btn" data-act="jmOpen" data-k="'+(at<d.list.length-1?d.list[at+1].key:x.key)+'"'+(at<d.list.length-1?'':' disabled')+'>التالي</button>'+
      '</div>'+
      '<div class="jm-bar"><i style="width:'+Math.round(x.done*100/x.total)+'%"></i></div>'+
      '<p class="jm-cheer">'+(x.full?'<b>ما شاء الله! أتممت هذه المرحلة</b> 🏆':!x.done?'<b>ابدأ خطوتك الأولى</b> 🌱':'<span>الصفحات الباقية للوصول إلى الكأس</span>: <b>'+left+'</b> ⭐')+'</p>'+
      jmPath(x,fresh);
    var q=x.pages.filter(function(y){return y.n===S.ui.jmPage;})[0];
    h+='<div class="jm-panel">'+(q?'<b><span>الصفحة</span> '+q.n+'</b> · <span>'+(q.g==='redo'?'تحتاج إعادة':q.g?'أتممتها':'لم تُسمَّع بعد')+'</span>'+(q.d?' · '+esc(q.d):''):'<span>اضغط أي خطوة لترى تفاصيلها</span>')+'</div>';
  }
  if(cfg.badges)h+='<div class="jm-badges">'+[[25,'🌱'],[50,'🌿'],[75,'🌳'],[100,'🏆']].map(function(m){
    return '<div class="jm-badge'+(d.pct>=m[0]?' on':'')+'"><span>'+m[1]+'</span><small>'+m[0]+'%</small></div>';
  }).join('')+'</div>';
  return h+'</div>';
}
function jmRedraw(){var el=document.getElementById('jmap'); if(el)el.outerHTML=jmHtml(S.ui.jmSid);}
ACT.jmAll=function(){S.ui.jmAll=!S.ui.jmAll;jmRedraw();};
ACT.jmOpen=function(d){S.ui.jmSel=Number(d.k);S.ui.jmPage=null;S.ui.jmAll=false;jmRedraw();};
ACT.jmPage=function(d){S.ui.jmPage=Number(d.k);jmRedraw();};

/* ---------- لوحة تحكم المشرف العام والمبرمج ---------- */
function vJourney(){
  if(myLevel()<6)return vh('الخريطة والوظائف','غير مصرّح');
  var c=jmCfg(),sid=S.ui.jmAdminSid||'';
  function chk(k,l){return '<label class="chk" style="margin:8px 0;display:flex;gap:8px"><input type="checkbox" name="'+k+'"'+(c[k]?' checked':'')+'> <span>'+l+'</span></label>';}
  var list=S.students.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  var h=vh('الخريطة والوظائف','إعداد خريطة الطالب ووظيفتي ومتابعتها')+
    '<form class="card" id="jmform" onsubmit="return false"><h2>الإعدادات</h2>'+
    chk('map','إظهار خريطة رحلتي للطالب')+chk('hw','تفعيل قسم وظيفتي')+chk('celebrate','الاحتفال عند التقدم')+chk('badges','إظهار الأوسمة')+
    '<div class="cfg">'+
    '<div class="fld"><label>عدد صفحات الرشيدي</label><input type="number" name="rashidiPages" min="1" max="1000" value="'+RASHIDI_PAGES+'"></div>'+
    '<div class="fld"><label>عدد الصفحات في محطة الرشيدي</label><input type="number" name="station" min="5" max="30" value="'+c.station+'"></div>'+
    '<div class="fld"><label>ترتيب أجزاء القرآن</label><select name="order">'+selOpts([['auto','تلقائي حسب حفظ الطالب'],['from1','من الجزء 1'],['from30','من الجزء 30']],c.order)+'</select></div>'+
    '<div class="fld"><label>رسالة تشجيعية للطلاب (اختياري)</label><input name="msg" maxlength="160" value="'+esc(c.msg)+'"></div>'+
    '</div><div class="btns" style="margin-top:10px"><button type="button" class="btn pri" data-act="jmSave">حفظ</button>'+
    '</div></form>'+
    '<div class="card"><h2>معاينة خريطة طالب</h2><select data-bind="jmAdminSid">'+
    selOpts([['','اختر الطالب']].concat(list.map(function(s){return [s.id,s.name];})),sid)+'</select></div>';
  if(sid&&D.sMap[sid])h+=c.map?jmHtml(sid):'<p class="note">الخريطة مخفية عن الطلاب حالياً.</p>';
  return h;
}
VIEWS.journey=vJourney;
ACT.jmSave=function(){
  if(myLevel()<6||!canWrite())return;
  var f=document.getElementById('jmform'); if(!f)return;
  var v=function(k){return f.elements[k];};
  saveSettings({rashidiPages:Math.max(1,Math.round(num(v('rashidiPages').value))||124),
    journey:{map:v('map').checked,hw:v('hw').checked,celebrate:v('celebrate').checked,badges:v('badges').checked,
      station:num(v('station').value)||20,order:v('order').value,msg:String(v('msg').value||'').trim()}})
    .then(function(){toast('حُفظت إعدادات الخريطة');render();},function(e){toast(errMsg(e));});
};
function vPortal(){
  if(myRole()!=='student'&&myRole()!=='parent'){
    return '<div class="card"><p class="note">هذه الصفحة للطلاب وأولياء الأمور فقط.</p></div>';
  }
  var p=S.profile||{};
  var cand=[S.me&&S.me.studentId,p.student_id,S.user&&S.user.student_id].filter(Boolean);
  var sid=cand.filter(function(id){return D.sMap[id];})[0]||'';
  if(sid){S.me=S.me||{};S.me.studentId=sid;}
  var s=sid?D.sMap[sid]:null;
  if(!s){
    return '<div class="card"><h2>لم يتم ربط حسابك بطالب</h2>'+
      '<p class="note">تواصل مع المشرف لربط حسابك بملف الطالب.</p></div>';
  }
  var pt=pointsOf(sid,'','');
  var mm=memoOf(sid);
  var h='<div class="welcome"><small>أهلاً بك</small><h1>'+esc(s.name)+'</h1>'+
    '<p>الرقم الذاتي: <b dir="ltr">'+esc(s.self_no||'—')+'</b></p></div>';
  var recs=((D.pg[sid]&&D.pg[sid].rec)||[]).filter(function(e){return e.g!=='redo'||e.t==='review';});
  var today0=today();
  var byDay={};
  function dayRow(d){return byDay[d]||(byDay[d]={n:0,r:0,att:''});}
  var totNew=0,totRev=0,todayNew=0,todayRev=0;
  ((D.pg[sid]&&D.pg[sid].rec)||[]).forEach(function(e){
    if(e.t==='tilawa'||!e.d)return;
    if(e.t==='review'){dayRow(e.d).r++;totRev++;if(e.d===today0)todayRev++;}
    else if(e.g!=='redo'){dayRow(e.d).n++;totNew++;if(e.d===today0)todayNew++;}
  });
  var ap=0,al=0,aa=0;
  (D.classDates||[]).forEach(function(d){
    var st=D.att[d]&&D.att[d][sid];
    if(!st)return;
    dayRow(d).att=st;
    if(st==='p')ap++;else if(st==='l')al++;else if(st==='a')aa++;
  });
  /* 0) النقاط والترتيب */
  var pt=pointsOf(sid,'','');
  var last=lastOf(sid);
  var myEn=S.enrollments.filter(function(e){
    return e.studentId===sid&&e.year===curYear()&&e.status==='نشط';
  })[0];
  var rankTxt='—',rankSub='';
  if(myEn&&myEn.halaqaId){
    var rk=portalRank(sid,myEn.halaqaId);
    rankTxt=String(rk.rank);rankSub='من '+rk.total+' في '+esc(hName(myEn.halaqaId));
  }
  var att3=pt.p+pt.l+pt.a;
  h+='<section class="kpis">'+
    '<div class="kpi"><small>نقاطي</small><b>'+fmt(pt.total)+'</b></div>'+
    '<div class="kpi"><small>ترتيبي في الحلقة</small><b>'+rankTxt+'</b><i>'+rankSub+'</i></div>'+
    '<div class="kpi"><small>الحفظ</small><b>'+mm.count+' / 604</b><i>'+mm.done+' جزءاً مكتملاً</i></div>'+
    '<div class="kpi"><small>آخر صفحة</small><b style="font-size:20px">'+(last.read?absPage(last.read.juz,last.read.page):'—')+'</b></div>'+
  '</section>';
  h+=hwStudentCard(sid);
  h+=jmHtml(sid);
  /* واجب الدرس القادم (يصل تلقائياً عند تسميع المعلم) */
  var hw=(S.homework||[]).filter(function(x){return x.studentId===sid;})[0];
  if(hw){
    h+='<div class="card" style="border:2px solid var(--accent)"><h2>واجب الدرس القادم</h2>'+
      '<p style="font-size:18px;margin:6px 0"><b>'+(hw.kind==='redo'?'إعادة تسميع':'حفظ')+' الصفحة '+esc(hw.page)+'</b> · الجزء '+esc(hw.juz)+'</p>'+
      '<p class="note">'+esc(hw.from||'')+'</p>'+
      '<p><a class="btn" href="'+esc(quranLink(hw.page))+'" target="_blank" rel="noopener">'+ico('quran')+'فتح صفحة المصحف</a></p>'+
      tilPlayerHtml(num(hw.page),(S.ui.tilawaReciter&&RECITERS.some(function(r){return r.id===S.ui.tilawaReciter;}))?S.ui.tilawaReciter:'ar.alafasy')+
    '</div>';
  }
  /* تسجيل صوتي يصل إلى معلمي فقط */
  var tid0=teacherOfStudent(sid);
  h+='<div class="card"><h2>تسجيل صوتي لمعلمي</h2>';
  if(!MEDIA.supported()){
    h+='<p class="note">المتصفح لا يدعم التسجيل الصوتي.</p>';
  }else if(!tid0){
    h+='<p class="note">لا يوجد معلم مرتبط بحسابك بعد.</p>';
  }else if(S.ui.stRec){
    h+='<p style="color:var(--bad)"><b>● جارٍ التسجيل…</b></p>'+
      '<div class="btns"><button type="button" class="btn pri" data-act="stRecStop">'+ico('check')+'إيقاف وإرسال للمعلم</button>'+
      '<button type="button" class="btn" data-act="stRecCancel">'+ico('x')+'إلغاء</button></div>';
  }else{
    h+='<p class="note">يصل التسجيل إلى معلمك '+esc(tName(tid0))+' فقط.</p>'+
      '<div class="btns"><button type="button" class="btn pri" data-act="stRecStart">'+ico('att')+'بدء التسجيل</button></div>';
  }
  var myRecs=(S.recordings||[]).filter(function(r){return r.studentId===sid;}).sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,5);
  if(myRecs.length)h+='<div class="list" style="margin-top:10px">'+myRecs.map(function(r){
    return '<div class="li"><div>'+(r.page?'<b>صفحة '+esc(r.page)+'</b> · ':'')+'<small>'+esc(r.date)+' · '+esc(r.duration)+' ثانية · أُرسل للمعلم'+(r.fbTs?'':' · بانتظار تقييم المعلم')+'</small>'+recFbHtml(r)+'</div>'+
      '<audio controls preload="none" style="max-width:200px"><source src="'+esc(r.dataUrl)+'"></audio></div>';
  }).join('')+'</div>';
  h+='</div>';
  /* التسميعات المطلوبة: صفحات التقدير فيها «إعادة» + الصفحة التالية للحفظ */
  var redoPages=Object.keys(mm.pages).map(Number).filter(function(a){return mm.pages[a].g==='redo';}).sort(function(a,b){return a-b;});
  var nextPg=last.mem?Math.min(604,absPage(last.mem.juz,last.mem.page)+1):1;
  h+='<div class="card"><h2>التسميعات المطلوبة</h2>'+
    (redoPages.length?'<p class="note">صفحات مطلوب إعادة تسميعها:</p><div class="pages">'+redoPages.map(function(a){
      return '<div class="pg g-redo">'+a+'<small>إ</small></div>';
    }).join('')+'</div>':'<p class="note">لا توجد صفحات مطلوب إعادتها.</p>')+
    '<p class="note" style="margin-top:8px">الصفحة التالية للحفظ: <b>'+nextPg+'</b> (الجزء '+absToJP(nextPg).juz+')</p></div>';
  /* آخر التسميعات */
  var lastRecs=((D.pg[sid]&&D.pg[sid].rec)||[]).slice()
    .sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,10);
  if(lastRecs.length){
    h+='<div class="card"><h2>آخر التسميعات</h2><div class="list">'+lastRecs.map(function(r){
      var a=absPage(r.juz,r.page);
      return '<div class="li"><div>'+
        '<a class="linkb" href="'+esc(quranLink(a))+'" target="_blank" rel="noopener">صفحة '+a+'</a>'+
        ' · الجزء '+r.juz+' <span class="pill '+(r.g==='redo'?'warn':'acc')+'">'+GRADES[r.g]+'</span>'+
        '<small>'+esc(r.d)+(r.t==='review'?' · مراجعة':r.t==='tilawa'?' · تلاوة':' · حفظ جديد')+esc(partTxt(r))+(r.note?' · '+esc(r.note):'')+'</small>'+
      '</div></div>';
    }).join('')+'</div></div>';
  }
  /* كتبي والدرس القادم */
  if(myEn&&myEn.teacherId){
    var _mt=D.tMap[myEn.teacherId];
    var myBooks=S.books.filter(function(b){return _mt&&(_mt.selectedBooks||[]).indexOf(b.id)>=0;});
    var bh=myBooks.map(function(b){
      var lessons=S.lessons.filter(function(l){return l.bookId===b.id;}).sort(function(a,c){return num(a.order)-num(c.order);});
      var lastS=S.sessions.filter(function(x){return x.teacherId===myEn.teacherId&&x.bookId===b.id;})
        .sort(function(a,c){return a.date<c.date?1:-1;})[0];
      var lastO=lastS?num(lastS.lessonOrder):0;
      var next=lessons.find(function(l){return num(l.order)>lastO;});
      if(!next)return '';
      return '<div class="li"><div><b>'+esc(b.name)+'</b><small>الدرس القادم: '+esc(next.title||'')+' (درس '+esc(next.order)+')</small></div></div>';
    }).join('');
    if(bh)h+='<div class="card"><h2>كتبي والدرس القادم</h2><div class="list">'+bh+'</div></div>';
  }
  /* 1) خارطة التسميع */
  var pj=num(S.ui.pJuz)||0;
  h+='<div class="card"><h2>خارطة التسميع</h2>'+
    '<p class="note">سمّعتَ '+mm.count+' صفحة من 604 · المتبقي '+(604-mm.count)+' صفحة · أجزاء مكتملة: '+mm.done+'</p>'+
    '<div class="juzs">'+range(1,30).map(function(j){
      var n=mm.per[j],tot=juzPages(j);
      return '<button type="button" class="juz'+(n>=tot?' full':'')+'" data-act="portalJuz" data-j="'+j+'" aria-pressed="'+(pj===j)+'">'+
        '<b>'+j+'</b><span class="bar"><i style="width:'+(n/tot*100)+'%"></i></span>'+
        '<small>'+n+'/'+tot+'</small></button>';
    }).join('')+'</div>';
  if(pj){
    var tj=juzPages(pj),nj=mm.per[pj];
    h+='<h3 style="margin:14px 0 6px">الجزء '+pj+' — سمّعتَ '+nj+' وبقي '+(tj-nj)+' صفحة</h3>'+
      '<div class="pages">'+range(1,tj).map(function(p){
        var a=absPage(pj,p),ev=mm.pages[a];
        var ok=ev&&ev.g!=='redo';
        return '<div class="pg'+(ok?' g-'+ev.g:'')+'" aria-label="صفحة '+a+(ok?' تم':' بقيت')+'">'+a+'<small>'+(ok?GRADES_SHORT[ev.g]:'')+'</small></div>';
      }).join('')+'</div>';
  }else{
    h+='<p class="note" style="margin-top:8px">اضغط على جزء لرؤية صفحاته.</p>';
  }
  var certs=S.certificates.filter(function(c){
    return c.recipientType==='student'&&c.recipientId===sid;
  }).sort(function(a,b){return num(b.certNo)-num(a.certNo);});
  if(certs.length){
    h+='<div class="card"><h2>شهاداتي</h2><div class="list">'+
      certs.map(function(c){
        return '<div class="li"><div>'+
          '<b>'+esc(certTitle(c))+'</b>'+
          '<small>رقم '+esc(certNo(c.certNo))+' · '+esc(c.date)+'</small>'+
        '</div><button type="button" class="btn sm" data-act="viewCert" data-id="'+c.id+'">عرض</button></div>';
      }).join('')+'</div>'+
    '</div>';
  }
  var badges=computeBadges(sid);
  if(badges.length&&S.settings.badges.enabled){
    h+='<div class="card"><h2>الشارات</h2><div class="badge-grid">'+
      badges.map(function(b){
        return '<div class="badge-card"><svg viewBox="0 0 24 24">'+IC.badge+'</svg>'+
          '<b>'+esc(b.title)+'</b><small>'+esc(b.desc||'')+'</small></div>';
      }).join('')+'</div></div>';
  }
  return h;
}
ACT.stRecStart=function(){
  MEDIA.start().then(function(){S.ui.stRec={startedAt:Date.now()};render();toast('بدأ التسجيل…');},
    function(err){toast('تعذّر التسجيل: '+((err&&err.message)||''));});
};
ACT.stRecCancel=function(){MEDIA.cancel();S.ui.stRec=null;render();};
ACT.stRecStop=function(){
  var sid=(S.me&&S.me.studentId)||(S.profile&&S.profile.student_id)||'';
  if(!sid||(myRole()!=='student'&&myRole()!=='parent')){toast('لا يمكن تنفيذ العملية.');return;}
  var tid=teacherOfStudent(sid);
  MEDIA.stop().then(function(res){
    S.ui.stRec=null;
    if(!res){render();return;}
    if(res.duration<1){toast('التسجيل قصير جداً.');render();return;}
    if(res.blob.size>2500000){toast('التسجيل طويل. سجّل مقطعاً أقصر (حتى دقيقتين تقريباً).');render();return;}
    var hw=(S.homework||[]).filter(function(x){return x.studentId===sid;})[0];
    toast('جارٍ إرسال التسجيل إلى معلمك…');
    saveRecording(sid,{page:hw?hw.page:'',type:'tilawa',teacherId:tid},res.blob,res.duration).then(function(){
      toast('أُرسل التسجيل إلى معلمك.');render();
    },function(e){toast('تعذّر الإرسال: '+((e&&e.message)||errMsg(e)));render();});
  });
};
ACT.portalJuz=function(d){
  var j=num(d.j);
  S.ui.pJuz=(num(S.ui.pJuz)===j)?0:j;
  render();
};
VIEWS.portal=vPortal;
/* ============================================================
   computeBadges
   ============================================================ */
/* (تعريف مكرر قديم أُزيل — يبقى التعريف الأحدث أدناه) */
/* ============================================================
   مساعدات الشهادات
   ============================================================ */
function certNo(n){return 'ش-'+String(n).padStart(4,'0');}
function nextCert(){
  return Math.max(Math.max.apply(null,[0].concat(ALL('certificates').map(function(c){return num(c.certNo);})))+1,(typeof SRVNEXT==='object'&&num(SRVNEXT.cert))||0);
}
var EX_DEF={t:[{n:'ممتاز',m:90},{n:'جيد جداً',m:80},{n:'جيد',m:70},{n:'مقبول',m:60}],low:'ضعيف',sumL:'المجموع',avgL:'المتوسط',finL:'العلامة النهائية'};
function exCfg(centerId){
  var d=(S.mgrades||[]).filter(function(g){return g.id==='cfg|'+centerId;})[0];
  var c=(d&&d.cfg)||{};
  return {t:(c.t&&c.t.length?c.t:EX_DEF.t),low:c.low||EX_DEF.low,sumL:c.sumL||EX_DEF.sumL,avgL:c.avgL||EX_DEF.avgL,finL:c.finL||EX_DEF.finL};
}
function examRating(f,cfg){
  cfg=cfg||EX_DEF;
  var t=cfg.t.slice().sort(function(a,b){return b.m-a.m;});
  for(var i=0;i<t.length;i++)if(f>=t[i].m)return t[i].n;
  return cfg.low;
}
function certTitle(c){
  if(c.kind===EXAM_KIND)return 'شهادة نهاية المرحلة — المذاكرات';
  return 'شهادة '+(CERT_SHORT[c.kind]||c.kind)+(c.juz?' — الجزء '+c.juz:'');
}
/* ============================================================
   RenderNav override للطالب/ولي الأمر
   ============================================================ */
var _origRenderNav=renderNav;
renderNav=function(){
  var r=myRole();
  if(r!=='student'&&r!=='parent'){
    return _origRenderNav.apply(this,arguments);
  }
  if(S.view!=='portal')S.view='portal';
  var navEl=$('#nav');
  if(navEl){
    navEl.innerHTML=
      '<button type="button" data-act="nav" data-v="portal" aria-current="page">'+
        ico('students')+'بوابتي'+
      '</button>'+
      '<button type="button" data-act="logout">'+
        ico('logout')+'خروج'+
      '</button>';
  }
  var tb=$('#tabbar');
  if(tb){
    tb.innerHTML=
      '<button type="button" data-act="nav" data-v="portal" aria-current="page">'+
        ico('students')+'<span>بوابتي</span>'+
      '</button>';
  }
};
/* ============================================================
   تصدير Excel للطلاب
   ============================================================ */
ACT.exportStudentsXlsx=function(){
  derive();
  var head=['الرقم','الرقم الذاتي','الاسم','حالة القبول','الجنس','تاريخ الميلاد','الرقم الوطني','المدينة','ولي الأمر','هاتف ولي الأمر','هاتف الطالب','العنوان','نوع الدراسة','ملاحظات','الحلقة','المعلم','المركز','المنطقة'];
  var rows=S.students.slice().sort(function(a,b){return num(a.no)-num(b.no);}).map(function(s){
    return [
      num(s.no),
      s.self_no||'',
      s.name,
      s.status,
      s.gender||'',
      s.birth||'',
      s.nationalId||'',
      s.city||'',
      s.guardian||'',
      s.guardianPhone||'',
      s.phone||'',
      s.address||'',
      s.track||'',
      s.notes||''
    ].concat(chExport(s));
  });
  downloadXlsx('الطلاب',[{name:'الطلاب',title:'قائمة الطلاب',head:head,rows:rows}],{scope:'السنة '+curYear()});
};
/* ============================================================
   Placeholders (تُستكمل في الأجزاء القادمة)
   ============================================================ */
if(!ACT.newEnroll)ACT.newEnroll=function(){toast('سيُفعَّل في الجزء 8');};
if(!ACT.viewCert)ACT.viewCert=function(){toast('سيُفعَّل في الجزء 15');};
if(!ACT.importExcel)ACT.importExcel=function(){toast('سيُفعَّل في الجزء 11');};
// ✅ نهاية الجزء 7 من 20 (بعد التحقق)
 // [الجزء 8: التسجيلات السنوية]
