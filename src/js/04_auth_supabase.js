/* ============================================================
   الأرقام الذاتية
   ============================================================ */
var SRVNEXT={};   /* أعلى أرقام من الخادم (يراها كل الجدول لا نطاق المستخدم فقط) */
function srvNextRefresh(){
  try{ if(typeof SB==='undefined'||!SB.client) return Promise.resolve(); }catch(e){ return Promise.resolve(); }
  return SB.client.rpc('next_ids').then(function(r){ if(r&&r.data&&typeof r.data==='object'&&!r.error){ SRVNEXT=r.data; SRVNEXT.__ok=1; return true; } SRVNEXT.__ok=0; return false; },function(){ SRVNEXT.__ok=0; return false; }).catch(function(){ SRVNEXT.__ok=0; return false; });
}
/* من يرى جدول الطلاب كاملاً؟ غير هؤلاء (معلم/مشرف/مدير منطقة…) لا يصحّ أن يُولَّد رقمهم من نطاقهم المحدود. */
function srvNextNeeded(){ try{ return S.mode==='shared'&&myRole()!=='gm'&&myRole()!=='admin'; }catch(e){ return false; } }
function srvNextThen(fn){
  srvNextRefresh().then(function(ok){
    if(!ok&&srvNextNeeded()){ toast('تعذّر جلب آخر رقم ذاتي من الخادم، فلم يُفتح النموذج لتفادي تكرار الأرقام. تأكد من الاتصال، وأن ملف SQL رقم 52 مُنفَّذ في Supabase.'); return; }
    fn();
  });
}
function nextSelfNo(prefix){
  var all=[].concat(ALL('students'), ALL('teachers'), ALL('supervisors'))
    .map(function(x){
      var n=num(String(x.self_no||'').replace(/\D/g,''));
      return Math.floor(n/1000)===prefix ? n : 0;
    });
  var max=Math.max.apply(null, [prefix*1000].concat(all));
  return Math.max(max+1, num(SRVNEXT['s'+prefix])||0);
}
function authEmail(selfNo){return 'u-'+selfNo+'@app.local';}
/* ============================================================
   شاشة المصادقة
   ============================================================ */
function spDone(){ try{ if(window.__splash)window.__splash.done(); }catch(e){} }
function authScreen(title, body){
  var r=$('#authroot');
  if(!r)return;
  if(/جارٍ التحميل/.test(title)){
    if(window.__splash&&window.__splash.active())return;   /* شاشة البدء المتحركة تغطي الانتظار */
    r.innerHTML='<div class="ov splash" role="status" aria-live="polite" style="z-index:100;background:var(--bg)">'+
      '<i class="logo splash-logo" role="img" aria-label="'+esc(brandOrg2()||brandApp())+'"></i>'+
      '<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">'+esc(title)+'</span></div>';
    document.documentElement.classList.add('lock');
    return;
  }
  if(window.__edFastUI){ window.__edFastUI=false; window.__edFastSnap=null; try{ sessionStorage.setItem('hb_nofast','1'); }catch(e){} location.reload(); return; }
  spDone();
  r.innerHTML='<div class="ov" style="z-index:100;background:var(--bg)">'+
    '<div class="md" role="dialog" aria-modal="true" aria-labelledby="at">'+
      '<div class="mh" style="display:flex;align-items:center;gap:10px"><i class="logo logo-top" style="display:block;width:40px;height:40px" role="img" aria-label="'+esc(brandOrg2()||brandApp())+'"></i><h2 id="at">'+esc(title)+'</h2></div>'+
      '<div class="mb">'+body+'</div>'+
    '</div></div>';
  document.documentElement.classList.add('lock');
}
function authHide(keepSplash){
  var r=$('#authroot');
  if(r)r.innerHTML='';
  document.documentElement.classList.remove('lock');
  if(keepSplash!==true)spDone();
}
function sbMsg(e){
  var m=String((e&&e.message)||'');
  if(/invalid login/i.test(m))return 'الرقم الذاتي أو كلمة المرور غير صحيحة.';
  if(/email not confirmed/i.test(m))return 'لم يُفعَّل الحساب بعد. تواصل مع المشرف.';
  if(/already registered|already been registered/i.test(m))return 'هذا الحساب مسجّل بالفعل.';
  if(/rate limit|too many/i.test(m))return 'محاولات كثيرة. انتظر قليلاً.';
  if(/password/i.test(m))return 'كلمة المرور ضعيفة أو غير صحيحة.';
  if(/user not found/i.test(m))return 'لا يوجد حساب بهذا الرقم الذاتي. تحقق من رقمك.';
  return 'تعذّر إتمام العملية: '+(e.message||'خطأ غير معروف');
}
/* ============================================================
   شاشة تسجيل الدخول
   ============================================================ */
function showLogin(msg){
  authScreen('تسجيل الدخول — '+S.settings.institution,
    '<form id="authform" novalidate>'+
      '<div class="fld"><label for="a_selfno">الرقم الذاتي أو البريد الإلكتروني</label>'+
        '<input id="a_selfno" name="selfno" type="text" autocapitalize="none" autocomplete="username" dir="ltr" placeholder="1001 / 2001 / 3001 / name@mail.com" required>'+
      '</div>'+
      '<div class="fld"><label for="a_pass">كلمة المرور</label>'+
        '<input id="a_pass" name="password" type="password" autocomplete="current-password" dir="ltr" placeholder="••••••" required>'+
      '</div>'+
      '<label class="chk" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="a_rem" checked> تذكّرني لمدة شهر</label>'+
      '<div class="ferr" id="aerr" role="alert">'+esc(msg||'')+'</div>'+
      '<div class="mact" style="margin-top:14px">'+
        '<button type="submit" class="btn pri" id="a_in">دخول</button>'+
      '</div>'+
    '</form>'
  );
  var f=$('#authform'), er=$('#aerr');
  function busy(b){
    var bi=$('#a_in');if(bi)bi.disabled=b;
  }
  f.addEventListener('submit', function(ev){
    ev.preventDefault();
    var raw=String(f.selfno.value||'').trim();
    var isEm=raw.indexOf('@')>0;
    var no=raw.replace(/\D/g,'');
    var pw=String(f.password.value||'');
    if((!no&&!isEm)||!pw){er.textContent='أدخل الرقم الذاتي (أو البريد الإلكتروني) وكلمة المرور.';return;}
    er.textContent='';busy(true);
    var remEl=$('#a_rem');
    setRemember(!remEl||remEl.checked);
    var em=isEm?raw.toLowerCase():authEmail(no);
    SB.client.auth.signInWithPassword({email:em,password:pw}).then(function(r){
      busy(false);
      if(r.error){er.textContent=sbMsg(r.error);return;}
      gate(r.data.session);
    },function(e){busy(false);er.textContent=sbMsg(e);});
  });
}
/* ============================================================
   شاشة الانتظار
   ============================================================ */
function showPending(){
  authScreen('حسابك بانتظار الموافقة',
    '<p>تم تسجيل دخولك، لكن المشرف المسؤول لم يمنحك صلاحية بعد.</p>'+
    '<p class="note" dir="ltr" style="word-break:break-all;margin-top:10px">'+esc(SB.dbg||'')+'</p>'+
    '<div class="mact" style="margin-top:14px">'+
      '<button type="button" class="btn pri" id="a_re">تحديث</button>'+
      '<button type="button" class="btn" id="a_out">تسجيل الخروج</button>'+
    '</div>'
  );
  $('#a_re').addEventListener('click',function(){gate({user:SB.user});});
  $('#a_out').addEventListener('click',function(){
    (window.ed_wipeSafe?window.ed_wipeSafe():Promise.resolve()).then(function(){return SB.client.auth.signOut();}).then(function(){location.reload();},function(){location.reload();});
  });
}
/* ============================================================
   شاشة إجبار تغيير الاسم وكلمة المرور
   ============================================================ */
function showMustChange(){
  authScreen('أهلاً — إعداد حسابك',
    '<form id="chform" novalidate>'+
      '<p class="note">هذه أول مرة تدخل فيها. يرجى تحديد اسمك الكامل وكلمة مرور جديدة.</p>'+
      '<div class="fld"><label for="c_name">اسمك الكامل</label>'+
        '<input id="c_name" name="name" type="text" value="'+esc(S.profile&&S.profile.name||'')+'" required>'+
      '</div>'+
      '<div class="fld"><label for="c_pass">كلمة المرور الجديدة</label>'+
        '<input id="c_pass" name="pass" type="password" minlength="8" autocomplete="new-password" dir="ltr" required>'+
        '<span class="hint">8 أحرف على الأقل.</span>'+
      '</div>'+
      '<div class="fld"><label for="c_pass2">تأكيد كلمة المرور</label>'+
        '<input id="c_pass2" name="pass2" type="password" minlength="8" autocomplete="new-password" dir="ltr" required>'+
      '</div>'+
      '<div class="ferr" id="cerr" role="alert"></div>'+
      '<div class="mact" style="margin-top:14px">'+
        '<button type="submit" class="btn pri" id="c_ok">حفظ ومتابعة</button>'+
      '</div>'+
    '</form>'
  );
  var f=$('#chform'), er=$('#cerr');
  f.addEventListener('submit', function(ev){
    ev.preventDefault();
    var name=String(f.name.value||'').trim();
    var p1=String(f.pass.value||''), p2=String(f.pass2.value||'');
    if(!name){er.textContent='أدخل اسمك الكامل.';return;}
    if(p1.length<8){er.textContent='كلمة المرور 8 أحرف على الأقل.';return;}
    if(p1!==p2){er.textContent='كلمتا المرور غير متطابقتين.';return;}
    er.textContent='';
    var ok=$('#c_ok');if(ok)ok.disabled=true;
    SB.client.auth.updateUser({password:p1}).then(function(r1){
      if(r1.error){ok.disabled=false;er.textContent=sbMsg(r1.error);return;}
      return SB.client.from('profiles').update({name:name,must_change:false}).eq('id',SB.user.id);
    }).then(function(r2){
      if(r2&&r2.error){ok.disabled=false;er.textContent='تعذّر حفظ الاسم.';return;}
      if(S.profile){S.profile.name=name;S.profile.must_change=false;}
      startApp(S.profile.role);
    },function(e){ok.disabled=false;er.textContent=sbMsg(e);});
  });
}
/* ============================================================
   Gate — التحقق من الصلاحية
   ============================================================ */
function gate(session){
  if(!session||!session.user){showLogin();return;}
  SB.user=session.user;
  SB.dbg='';
  SB.client.auth.getSession().then(function(g){
    var ses=(g&&g.data&&g.data.session)||session;
    return SB.client.from('profiles').select('*').eq('id',SB.user.id).maybeSingle();
  }).then(function(r){
    if(r.error){SB.dbg+=' | profile-error='+(r.error.code||'');}
    var prof=r.data;
    if(!prof){
      return SB.client.rpc('create_profile').then(function(q){
        if(q&&q.data&&q.data.length){
          var row=q.data[0];
          S.profile=row;
          if(row.must_change){showMustChange();return;}
          startApp(row.role);
        } else {
          showPending();
        }
      },function(){showPending();});
    }
    S.profile=prof;
    var role=prof.role||'pending';
    if(role==='pending'){showPending();return;}
    if(prof.must_change){showMustChange();return;}
    startApp(role);
  }).catch(function(e){
    authScreen('تعذّر التحقق من الحساب',
      '<p>تحقق من الاتصال ثم أعد المحاولة.</p>'+
      '<p dir="ltr" class="note">'+esc(String((e&&e.message)||e))+'</p>'+
      '<div class="mact"><button type="button" class="btn pri" onclick="location.reload()">إعادة المحاولة</button> <button type="button" class="btn" onclick="window.__edOffline()">متابعة دون اتصال</button></div>'
    );
  });
}
/* ============================================================
   Start app — بعد نجاح المصادقة
   ============================================================ */
function startApp(role){
  authHide(true);                                   /* نُبقي شاشة البدء حتى تصل البيانات */
  setTimeout(spDone,6000);
  window.__edFastSnapUsed=false;
  S.role=role||'student';
  S.mode='shared';
  SB.adapter=sbAdapter(SB.client);
  if(window.__edFastSnap&&window.__edFastSnap.user&&SB.user&&window.__edFastSnap.user.id===SB.user.id&&(window.__edFastSnap.role||(window.__edFastSnap.profile&&window.__edFastSnap.profile.role))===role){
    SB.adapter.seed(window.__edFastSnap.raw,window.__edFastSnap.settings);
  } else if(window.__edFastUI){ window.__edFastUI=false; window.__edFastSnap=null; try{ sessionStorage.setItem('hb_nofast','1'); }catch(e){} location.reload(); return; }
  Data.db=SB.adapter;
  render();
  Data.subscribe();
  if(SB.adapter.seeded)spDone();
  SB.adapter.start().then(function(){window.__edFastSnap=null;window.__edFastUI=false;spDone();SP.probe();}).catch(function(e){spDone();dbError(e);});
  if(myLevel()>=6)sbUsers();
}
/* ============================================================
   Supabase Adapter — طبقة تكيّف لـ Data
   ============================================================ */
function sbAdapter(cl){
  var cache={}, subs={}, loaded=false;
  function notify(c){(subs[c]||[]).forEach(function(f){try{f();}catch(e){}});}
  function snap(c){
    var o=cache[c]||{};
    return {docs:Object.keys(o).map(function(id){
      return {id:id,data:function(){return o[id];}};
    })};
  }
  function fail(e){
    var x=new Error((e&&e.message)||'error');
    x.code=(e&&e.code==='42501')?'invalid_argument':'sb';
    return x;
  }
  /* [perf 1.1/1.5] أعمدة كل دور فقط + مزامنة تزايدية بدل التحميل الكامل */
  var lastSync='1970-01-01T00:00:00Z', lastFull=0, syncing=false;
  /* الحضور (ملف 28): يُقرأ عبر attendance_scoped (علامات نطاقك فقط) من جدول attendance_marks؛ إن لم تكن الدالة منشورة نرجع للقراءة المباشرة من docs */
  function attScoped(){
    var r=(typeof dataRole==='function')?dataRole():'';
    return !!r&&r!=='pending';      /* كل الأدوار: الحضور يُقرأ عبر attendance_scoped (جدول attendance_marks) لا من docs */
  }
  function attFetch(since){
    return cl.rpc('attendance_scoped',{p_since:since||null}).then(function(r){
      if(!r.error)return r.data||[];
      var rr=(typeof dataRole==='function')?dataRole():'', cs=(rr==='student'||rr==='parent')?['attendance']:['attendance','tattendance'];
      return cl.from('docs').select('col,id,data,updated_at').in('col',cs).then(function(q){return q.error?[]:(q.data||[]);});   /* الدالة غير منشورة بعد */
    });
  }
  function colsForRole(){
    var all=COLS.concat(['settings']);
    var r=(typeof dataRole==='function')?dataRole():'';
    if(attScoped())all=all.filter(function(c){return c!=='attendance'&&c!=='tattendance';});
    if(r==='student'||r==='parent'){
      var skip={supervisors:1,tattendance:1,tevals:1,mgrades:1,editRequests:1,msglog:1,msgsched:1,tlate:1,tcourses:1,tcresults:1,tckeys:1};
      return all.filter(function(c){return !skip[c];});
    }
    return all;
  }
  function load(){
    var all={},cols=colsForRole(),mx=lastSync,PS=1000;
    function take(r){
      if(r.error)throw fail(r.error);
      r.data.forEach(function(x){
        (all[x.col]=all[x.col]||{})[x.id]=x.data;
        if(x.updated_at&&x.updated_at>mx)mx=x.updated_at;
      });
    }
    function q(from,withCount){
      return cl.from('docs').select('col,id,data,updated_at',withCount?{count:'exact'}:undefined).in('col',cols).order('col').order('id').range(from,from+PS-1);
    }
    /* الصفحة الأولى تعيد العدد الكلي ثم تُطلب بقية الصفحات معاً (بدل صفحة بعد صفحة) */
    function page(){
      return q(0,true).then(function(r){
        take(r);
        var total=(typeof r.count==='number')?r.count:null;
        if(r.data.length<PS)return;
        if(total===null){          /* العدد غير متاح: نكمل بالطريقة المتسلسلة */
          var from=PS;
          var seq=function(){return q(from).then(function(x){take(x);if(x.data.length===PS){from+=PS;return seq();}});};
          return seq();
        }
        var jobs=[];
        for(var f=PS;f<total;f+=PS)jobs.push(q(f));
        return Promise.all(jobs).then(function(rs){rs.forEach(take);});
      });
    }
    /* [scale] طالب/ولي أمر/معلم: تحميل مضيَّق بالفهارس عبر docs_scoped_page (تكلفته بقدر بياناتك لا بقدر الجدول كله)؛ إن لم تُنشر الدالة نرجع للمسار القديم */
    function scopedLoad(){
      var from=0;
      function one(){
        return cl.rpc('docs_scoped_page',{p_cols:cols,p_offset:from,p_limit:PS}).then(function(r){
          if(r.error)throw r.error;
          take(r);
          if((r.data||[]).length===PS){from+=PS;return one();}
        });
      }
      return one();
    }
    var rr0=(typeof dataRole==='function')?dataRole():'';
    var useScoped=(rr0==='student'||rr0==='parent'||rr0==='teacher')&&!sbAdapter._noScoped;
    var first=useScoped?scopedLoad().catch(function(e){
      sbAdapter._noScoped=true;      /* الدالة غير منشورة/فشلت: لا نكرر المحاولة في هذه الجلسة */
      all={};mx=lastSync;
      return page();
    }):page();
    return first.then(function(){
      if(!attScoped())return;
      return attFetch(null).then(function(rows){
        rows.forEach(function(x){
          (all[x.col]=all[x.col]||{})[x.id]=x.data;
          if(x.updated_at&&x.updated_at>mx)mx=x.updated_at;
        });
      });
    }).then(function(){
      cache=all;
      loaded=true;
      lastSync=mx;
      lastFull=Date.now();
      if(typeof SP!=='undefined')SP.clear();
      COLS.concat(['settings']).forEach(notify);
    });
  }
  function sync(){
    if(syncing)return Promise.resolve();
    if(!loaded||Date.now()-lastFull>15*60*1000)return load();
    syncing=true;
    var since=new Date(Date.parse(lastSync)-5000).toISOString();
    return cl.rpc('docs_changed_since',{p_since:since,p_cols:colsForRole()}).then(function(r){
      if(r.error||!r.data||r.data.length>=5000)return load();
      var touched={},mx=lastSync;
      r.data.forEach(function(x){
        (cache[x.col]=cache[x.col]||{})[x.id]=x.data;
        touched[x.col]=1;
        if(x.updated_at&&x.updated_at>mx)mx=x.updated_at;
      });
      lastSync=mx;
      if((touched.attendance||touched.prog)&&typeof SP!=='undefined')SP.clear();
      Object.keys(touched).forEach(notify);
    }).then(function(){
      if(!attScoped())return;
      return attFetch(since).then(function(rows){
        var t={};
        rows.forEach(function(x){
          (cache[x.col]=cache[x.col]||{})[x.id]=x.data;
          t[x.col]=1;
          if(x.updated_at&&x.updated_at>lastSync)lastSync=x.updated_at;
        });
        if(t.attendance&&typeof SP!=='undefined')SP.clear();
        Object.keys(t).forEach(notify);
      });
    }).then(function(){syncing=false;},function(e){syncing=false;throw e;});
  }
  function listen(){
    var rr=(typeof dataRole==='function')?dataRole():'';
    /* الطالب وولي الأمر: بلا اشتراك لحظي (Realtime) — آلاف الاتصالات المتزامنة مكلفة على الخادم؛ تكفيهم المزامنة الدورية (كل دقيقتين) وعند العودة للتبويب */
    if(rr==='student'||rr==='parent'){
      setInterval(function(){ if(!document.hidden)sync().catch(function(){}); },120000);
      document.addEventListener('visibilitychange',function(){ if(!document.hidden)sync().catch(function(){}); });
      return;
    }
    var flt='col=in.('+colsForRole().join(',')+')';
    cl.channel('docs-sync').on('postgres_changes',
      {event:'*',schema:'public',table:'docs',filter:flt},
      function(p){
        var n=(p.new&&p.new.col)?p.new:p.old;
        if(!n||!n.col)return;
        if(p.eventType==='DELETE'){
          if(cache[n.col])delete cache[n.col][n.id];
        }else{
          (cache[n.col]=cache[n.col]||{})[n.id]=p.new.data;
          if(p.new.updated_at&&p.new.updated_at>lastSync)lastSync=p.new.updated_at;
        }
        notify(n.col);
      }
    ).subscribe(function(st){
      var was=SB.rt;
      SB.rt=(st==='SUBSCRIBED');
      if(SB.rt&&was===false)sync().catch(function(){});
    });
    setInterval(function(){
      if(!document.hidden)sync().catch(function(){});
    },120000);
    document.addEventListener('visibilitychange',function(){
      if(!document.hidden)sync().catch(function(){});
    });
  }
  function put(c,id,d){
    return cl.from('docs').upsert({
      col:c,id:id,data:d,
      updated_at:new Date().toISOString(),
      updated_by:SB.user&&SB.user.id
    }).then(function(r){
      if(r.error)throw fail(r.error);
      (cache[c]=cache[c]||{})[id]=d;
      notify(c);
    });
  }
  function del(c,id){
    return cl.from('docs').delete().eq('col',c).eq('id',id).then(function(r){
      if(r.error)throw fail(r.error);
      if(cache[c])delete cache[c][id];
      notify(c);
    });
  }
  function update(c,id,patch){
    var current=(cache[c]||{})[id]||{};
    var merged=Object.assign({},current,patch);
    if(patch.marks&&current.marks){
      merged.marks=Object.assign({},current.marks,patch.marks);
    }
    return put(c,id,merged);
  }
  return {
    collection:function(c){
      return {
        doc:function(id){
          return {
            set:function(d){return put(c,id,d);},
            update:function(p){return update(c,id,p);},
            delete:function(){return del(c,id);}
          };
        },
        onSnapshot:function(cb){
          (subs[c]=subs[c]||[]).push(function(){cb(snap(c));});
          if(loaded)cb(snap(c));
        }
      };
    },
    doc:function(path){
      var p=path.split('/');
      return {onSnapshot:function(cb){
        function f(){
          var o=(cache[p[0]]||{})[p[1]];
          cb({exists:!!o,data:function(){return o;}});
        }
        (subs[p[0]]=subs[p[0]]||[]).push(f);
        if(loaded)f();
      }};
    },
    cacheSet:function(c,id,d){(cache[c]=cache[c]||{})[id]=d;},
    cacheDel:function(c,id){if(cache[c])delete cache[c][id];},
    touch:function(cs){(cs||[]).forEach(notify);},
    rpc:function(n,a){return cl.rpc(n,a);},
    mergeLocal:function(c,id,marks){
      var cur=(cache[c]||{})[id]||{date:id};
      (cache[c]=cache[c]||{})[id]=Object.assign({},cur,{marks:Object.assign({},cur.marks||{},marks)});
      notify(c);
    },
    seed:function(raw,settings){      /* بيانات آخر جلسة لعرض فوري؛ تُستبدل بالتحميل الكامل بعد لحظات */
      cache={};
      Object.keys(raw||{}).forEach(function(c){ var o={}; (raw[c]||[]).forEach(function(d){ var x=Object.assign({},d),id=x.id; delete x.id; o[id]=x; }); cache[c]=o; });
      cache.settings={main:settings||{}};
      loaded=true; this.seeded=true;
    },
    reload:function(){return load();},
    start:function(){return load().then(listen);}
  };
}
/* ============================================================
   قائمة المستخدمين (للمدير العام)
   ============================================================ */
function sbUsers(){
  if(!SB.client)return;
  SB.client.from('profiles')
    .select('id,email,name,role,created_at,disabled')
    .order('created_at')
    .then(function(r){
      if(!r.error){SB.users=r.data||[];refresh();return;}
      SB.client.from('profiles').select('id,email,name,role,created_at').order('created_at')
        .then(function(r2){if(!r2.error){SB.users=r2.data||[];refresh();}});
    });
}
/* ============================================================
   Local boot — وضع محلي للتجربة
   ============================================================ */
function localBoot(){
  authHide();
  S.mode='local';
  S.role='gm';
  S.user={id:'local',name:'مدير محلي',email:'local@local'};
  S.profile={id:'local',role:'gm',name:'مدير محلي',must_change:false};
  Data.db=null;
  Data.loadLocal();
  Data.pull();
  render();
  toast('الوضع المحلي — أنت مدير عام. البيانات في هذا المتصفح فقط.');
}
/* ============================================================
   Supabase boot
   ============================================================ */
var REM_KEY='hb_remember',TS_KEY='hb_login_ts',REM_MS=30*24*3600*1000;
function remOn(){try{return localStorage.getItem(REM_KEY)!=='0';}catch(e){return true;}}
function setRemember(on){
  try{
    localStorage.setItem(REM_KEY,on?'1':'0');
    if(on)localStorage.setItem(TS_KEY,String(Date.now()));
    // انقل الجلسة الحالية (إن وُجدت) إلى المخزن الصحيح
    [localStorage,sessionStorage].forEach(function(a){
      var b=a===localStorage?sessionStorage:localStorage;
      Object.keys(a).forEach(function(k){
        if(k.indexOf('sb-')===0&&((on&&a===sessionStorage)||(!on&&a===localStorage))){b.setItem(k,a.getItem(k));a.removeItem(k);}
      });
    });
  }catch(e){}
}
var authStore={
  getItem:function(k){try{return sessionStorage.getItem(k)||localStorage.getItem(k);}catch(e){return null;}},
  setItem:function(k,v){try{var on=remOn();(on?localStorage:sessionStorage).setItem(k,v);(on?sessionStorage:localStorage).removeItem(k);}catch(e){}},
  removeItem:function(k){try{localStorage.removeItem(k);sessionStorage.removeItem(k);}catch(e){}}
};
function sbBoot(){
  SB.on=true;
  SB.client=window.supabase.createClient(SB_URL,SB_KEY,{auth:{storage:authStore,persistSession:true,autoRefreshToken:true},global:{fetch:function(a,b){return vaFetch(a,b);}}});
  if(!window.__edFastUI){
    S.mode='wait';
    render();
    authScreen('جارٍ التحميل…','<p class="note">لحظات…</p>');
  }
  var expired=false;
  try{var ts=+localStorage.getItem(TS_KEY)||0;expired=remOn()&&ts&&(Date.now()-ts>REM_MS);}catch(e){}
  if(expired){
    try{localStorage.removeItem(TS_KEY);}catch(e){}
    (window.ed_wipeSafe?window.ed_wipeSafe():Promise.resolve()).then(function(){return SB.client.auth.signOut();}).then(function(){showLogin();},function(){showLogin();});
    return;
  }
  SB.client.auth.getSession().then(function(r){
    var ses=r&&r.data&&r.data.session;
    if(ses){gate(ses);}
    else{showLogin();}
  },function(){
    showLogin('تعذّر الاتصال. أعد المحاولة.');
  });
  SB.client.auth.onAuthStateChange(function(ev){
    if(ev==='SIGNED_OUT'){location.reload();}
  });
}
/* ============================================================
   boot — الموزّع
   ============================================================ */
function boot(){
  // إذا كان في URL ?local=1 → وضع محلي فورًا
  if(location.search.indexOf('local=1')>=0){
    localBoot();
    return;
  }
  // إذا كانت مكتبة Supabase غير محمّلة → محلي
  if(!window.supabase||!window.supabase.createClient){
    localBoot();
    return;
  }
  // محاولة Supabase
  sbBoot();
}
/* ============================================================
   تفعيل الوضع المحلي عبر زر «دخول محلي»
   ============================================================ */
ACT.localLogin=function(){localBoot();};
ACT.logout=function(){
  if(S.ui&&S.ui.session&&Object.keys(S.ui.session.attendance||{}).length){
    if(!hbOk('لديك حصة مفتوحة لم تُحفظ. هل تريد الخروج دون حفظها؟', function(){ ACT.logout(); })) return;
  }
  if(S.mode==='local'){
    hbAsk('تسجيل الخروج من الوضع المحلي؟ البيانات تبقى في المتصفح.',function(){location.reload();});
    return;
  }
  if(SB.client){
    var __pend=(window.ed_qAll?ed_qAll().catch(function(){return [];}):Promise.resolve([]));
    __pend.then(function(q){
      var out=function(){ return (window.ed_wipeSafe?window.ed_wipeSafe():Promise.resolve()).then(function(){return SB.client.auth.signOut();}).then(function(){location.reload();},function(){location.reload();}); };
      if(q&&q.length){ hbAsk('توجد '+q.length+' عملية محفوظة على هذا الجهاز لم تُزامَن بعد، وسيؤدي الخروج إلى حذفها. اتصل بالإنترنت وانتظر المزامنة أولاً. هل تريد الخروج وحذفها؟',out); return; }
      return out();
    });
  }
};
/* ============================================================
   تفعيل الأدوار (للتجربة في الوضع المحلي)
   ============================================================ */
ACT.setLocalRole=function(d){
  if(S.mode!=='local')return;
  var r=d.r||'gm';
  if(!ROLES[r])return;
  S.role=r;
  S.user={id:'local',name:ROLES[r].ar,email:'local@local'};
  S.profile={id:'local',role:r,name:ROLES[r].ar,must_change:false};
  toast('دور تجريبي: '+ROLES[r].ar);
  render();
};
// ✅ نهاية الجزء 6 من 20 (بعد التحقق)
 // [الجزء 7: الطلاب + ملف الطالب + البوابة الموحّدة]
