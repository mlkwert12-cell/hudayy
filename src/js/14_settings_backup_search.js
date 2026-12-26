/* ============================================================
   vSettings — صفحة الإعدادات الكاملة
   ============================================================ */
function vSettings(){
  var st = S.settings;
  if(myRole()==='teacher'){
    return vh('الإعدادات','النسخ الاحتياطي والخروج')+
      '<div class="card"><h2>النسخ الاحتياطي</h2><div class="btns">'+
        '<button type="button" class="btn pri" data-act="backup">'+ico('dl')+'تنزيل نسخة احتياطية</button>'+
      '</div></div>'+
      '<div class="card"><div class="btns">'+
        '<button type="button" class="btn" data-act="logout">'+ico('x')+'خروج</button>'+
      '</div></div>';
  }
  var h = vh('الإعدادات',
    'ضبط المؤسسة والنسخ الاحتياطي');
  // ===== نموذج عام =====
  if(canLockCfg()) h += '<form class="card" id="lockform" novalidate><h2>الإغلاق التلقائي للحصص</h2><div class="cfg">'+
    '<div class="fld"><label>المدة بالدقائق قبل إغلاق الحصة أو النافذة المفتوحة تلقائياً (0 = معطّل)</label>'+
    '<input type="number" name="sessionLockMin" min="0" value="'+esc(lockMin())+'"></div></div>'+
    '<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ المدة</button></div></form>';
  if(myLevel()>=3&&typeof sessEditHoursFor==='function'){
    var gDef=(st.sessionEditHours!==undefined&&st.sessionEditHours!==''&&st.sessionEditHours!==null)?st.sessionEditHours:'';
    h += '<form class="card" id="editwinform" novalidate><h2>مدة تعديل الحصص بعد اكتمالها</h2>'+
      '<p class="note">تُعتمد الحصص تلقائياً عند اكتمالها. يستطيع المعلم تعديل حصته خلال هذه المدة، وبعدها لا يعدّلها إلا بطلب تعديل يوافق عليه مشرف مركزه (0 = قفل فوري). اترك خانة المركز فارغة ليأخذ القيمة العامة.</p><div class="cfg">'+
      (myLevel()>=4?'<div class="fld"><label>تطبيق على كل '+(canAdmin()?'المراكز':'مراكز منطقتي')+' (ساعات) — يستبدل قيم المراكز عند الحفظ</label>'+
        '<input type="number" name="ew_all" min="0" step="0.5" value="" placeholder="اتركه فارغاً لعدم التطبيق"></div>':'')+
      (canAdmin()?'<div class="fld"><label>القيمة العامة (ساعات) — الافتراضي '+SESS_EDIT_DEFAULT_H+'</label>'+
        '<input type="number" name="ew_global" min="0" step="0.5" value="'+esc(gDef)+'" placeholder="'+SESS_EDIT_DEFAULT_H+'"></div>':'')+
      (S.centers||[]).slice().sort(function(x,y){return String(x.name)<String(y.name)?-1:1;}).map(function(c){
        var g=(S.mgrades||[]).filter(function(x){return x.id==='sesscfg|'+c.id;})[0];
        var own=(g&&g.sessionEditHours!==undefined&&g.sessionEditHours!==null&&g.sessionEditHours!=='')?g.sessionEditHours:'';
        return '<div class="fld"><label>مركز '+esc(c.name)+' (ساعات)</label>'+
          '<input type="number" name="ew_'+esc(c.id)+'" min="0" step="0.5" value="'+esc(own)+'" placeholder="'+esc(gDef!==''?gDef:SESS_EDIT_DEFAULT_H)+' (القيمة العامة)"></div>';
      }).join('')+
      '</div><div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ المدة</button></div></form>';
  }
  if(myLevel()>=3&&typeof hijriAdjust==='function'){
    var hg=(st.hijriAdjust!==undefined&&st.hijriAdjust!==null&&st.hijriAdjust!=='')?String(hijriAdjClamp(st.hijriAdjust)):'';
    var hopt=function(sel,blank){var o='<option value=""'+(sel===''?' selected':'')+'>'+blank+'</option>';for(var k=-3;k<=3;k++){o+='<option value="'+k+'"'+(sel===String(k)?' selected':'')+'>'+(k>0?'+'+k:k)+' يوم</option>';}return o;};
    var tdIso=today(),tp=tdIso.split('-');
    h += '<form class="card" id="hijriform" novalidate><h2>التاريخ الهجري حسب المنطقة</h2>'+
      '<p class="note">يُحسب الهجري تلقائياً بتقويم أم القرى ويتحدّث كل يوم. وبما أن بداية الشهر تختلف بين البلدان (الرؤية)، يمكن لمشرف المنطقة أو المركز تصحيحه بيوم أو يومين ليوافق منطقته. اليوم الآن: <b>'+esc(hijriDate(tdIso))+'</b>.</p><div class="cfg">'+
      (myLevel()>=4?'<div class="fld"><label>تطبيق على كل '+(canAdmin()?'المراكز':'مراكز منطقتي')+'</label><select name="hj_all">'+hopt('','— بدون تطبيق —')+'</select></div>':'')+
      (canAdmin()?'<div class="fld"><label>التصحيح العام (للمراكز التي لا تصحيح لها وللطلاب)</label><select name="hj_global">'+hopt(hg,'0 يوم')+'</select></div>':'')+
      (S.centers||[]).slice().sort(function(x,y){return String(x.name)<String(y.name)?-1:1;}).map(function(c){
        var g=(S.mgrades||[]).filter(function(x){return x.id==='sesscfg|'+c.id;})[0];
        var own=(g&&g.hijriAdjust!==undefined&&g.hijriAdjust!==null&&g.hijriAdjust!=='')?String(hijriAdjClamp(g.hijriAdjust)):'';
        return '<div class="fld"><label>مركز '+esc(c.name)+'</label><select name="hj_'+esc(c.id)+'">'+hopt(own,'القيمة العامة')+'</select></div>';
      }).join('')+
      '</div><div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ التصحيح</button></div></form>';
  }
  if(canAdmin()||myRole()==='rm') h += '<form class="card" id="supportform" novalidate><h2>الدعم الفني — أرقام واتساب</h2><div class="cfg">'+
    (canAdmin()?'<div class="fld"><label>رقم واتساب الدعم العام</label><input name="sp_global" inputmode="tel" dir="ltr" value="'+esc(S.settings.supportPhone||'')+'"></div>':'')+
    S.regions.slice().sort(function(x,y){return x.name<y.name?-1:1;}).map(function(r){return '<div class="fld"><label>رقم دعم منطقة '+esc(r.name)+'</label><input name="rg_'+esc(r.id)+'" inputmode="tel" dir="ltr" value="'+esc(r.supportPhone||'')+'"></div>';}).join('')+
    '</div><div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ أرقام الدعم</button></div></form>';
  h += '<form class="card" id="setform" novalidate><h2>البيانات العامة</h2><div class="cfg">'+
    '<div class="fld"><label>اسم المؤسسة</label>'+
      '<input name="institution" value="'+esc(st.institution||'')+'"></div>'+
    '<div class="fld"><label>رمز الدولة لأرقام واتساب</label>'+
      '<input name="countryCode" inputmode="numeric" value="'+esc(st.countryCode||'')+'"></div>'+
    '<div class="fld"><label>السنة الدراسية الحالية</label>'+
      '<select name="currentYear">'+selOpts(yearsList(), st.currentYear)+'</select></div>'+
    '<div class="fld"><label>السنوات الدراسية (سنة في كل سطر)</label>'+
      '<textarea name="years">'+esc(yearsList().join('\n'))+'</textarea></div>'+
    '<div class="fld"><label>المراحل الدراسية</label>'+
      '<textarea name="stages">'+esc((st.stages||[]).join('\n'))+'</textarea></div>'+
    '<div class="fld"><label>الأقسام</label>'+
      '<textarea name="sections">'+esc((st.sections||[]).join('\n'))+'</textarea></div>'+
    '<div class="fld"><label>المستويات الدراسية</label>'+
      '<textarea name="levels">'+esc(levelsList().join('\n'))+'</textarea></div>'+
    '<div class="fld"><label>رابط صفحات القرآن (استخدم {n})</label>'+
      '<input name="quranUrl" dir="ltr" value="'+esc(st.quranUrl||DEF.quranUrl)+'"></div>'+
    '<div class="fld"><label>رابط ملف الرشيدي (اختياري)</label>'+
      '<input name="rashidiUrl" dir="ltr" value="'+esc(st.rashidiUrl||'')+'"></div>'+
    '<div class="fld"><label>عدد صفحات الرشيدي</label>'+
      '<input type="number" name="rashidiPages" min="1" value="'+esc(st.rashidiPages||DEF.rashidiPages)+'"></div>'+
  '</div><div class="ferr" id="serr" role="alert"></div>'+
  W('<div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ الإعدادات</button></div>')+
  '</form>';
  // ===== قواعد النقاط =====
  var R = rules();
  var F = [
    ['present','حضور الحصة'],
    ['late','التأخر'],
    ['absent','الغياب'],
    ['good','تسميع جيد'],
    ['vgood','تسميع جيد جداً'],
    ['excellent','تسميع ممتاز'],
    ['redo','إعادة تسميع'],
    ['streakDays','عدد الحصص للمكافأة'],
    ['streakBonus','نقاط المكافأة'],
    ['examFactor','معامل الاختبارات']
  ];
  h += '<form class="card" id="rulesform" novalidate><h2>قواعد النقاط</h2><div class="cfg">'+
    F.map(function(f){
      return '<div class="fld"><label>'+f[1]+'</label>'+
        '<input type="number" step="any" name="'+f[0]+'" value="'+esc(R[f[0]])+'"></div>';
    }).join('')+
  '</div><p class="note" style="margin-top:8px">نقاط الاختبار = (العلامة ÷ العلامة العظمى) × 100 × المعامل</p>'+
  '<div class="ferr" id="rerr" role="alert"></div>'+
  W('<div class="mact" style="margin-top:12px"><button type="submit" class="btn pri">حفظ القواعد</button></div>')+
  '</form>';
  // ===== النسخ الاحتياطي =====
  h += '<div class="card"><h2>النسخ الاحتياطي</h2>'+
    '<p class="note">يُصدَّر ملف JSON واحد يحتوي كل البيانات. استعمله قبل أي تحديث كبير، أو لنقل التطبيق لجهاز آخر.</p>'+
    '<div class="btns" style="margin-top:10px">'+
      '<button type="button" class="btn pri" data-act="backup">'+ico('dl')+'تنزيل نسخة احتياطية</button>'+
      W('<button type="button" class="btn" data-act="restoreBackup">'+ico('ul')+'استعادة من نسخة</button>')+
    '</div></div>';
  // ===== حذف البيانات التجريبية =====
  var hasEx = COLS.some(function(c){return S[c].some(isEx);});
  if(hasEx){
    h += '<div class="card"><h2>البيانات التجريبية</h2>'+
      '<p class="note">حذف كل السجلات التي تحمل علامة «ex: true». البيانات الحقيقية لا تتأثر.</p>'+
      W('<div class="btns" style="margin-top:10px"><button type="button" class="btn danger" data-act="delSamples">حذف البيانات التجريبية</button></div>')+
    '</div>';
  } else if(canWrite()){
    h += '<div class="card"><h2>بيانات تجريبية</h2>'+
      '<p class="note">لتحميل بيانات تجريبية لاستكشاف التطبيق.</p>'+
      '<div class="btns" style="margin-top:10px">'+
        '<button type="button" class="btn" data-act="loadSamples">تحميل بيانات تجريبية</button>'+
      '</div></div>';
  }
  // ===== الحساب الحالي =====
  var u = S.user || {};
  var rl = (ROLES[myRole()]||{}).ar || myRole();
  h += '<div class="card"><h2>حسابي</h2>'+
    '<p>البريد: <b dir="ltr">'+esc(u.email||'—')+'</b></p>'+
    '<p>الصلاحية: <b>'+esc(rl)+'</b></p>'+
    '<div class="btns" style="margin-top:10px">'+
      '<button type="button" class="btn" data-act="logout">'+ico('logout')+'تسجيل الخروج</button>'+
    '</div></div>';
  // ===== بطاقة المستخدمين للمدير العام =====
  if(SB.on && myLevel()>=6){
    h += sbUsersCard();
  }
  // ===== 2FA =====
  h += '<div class="card"><h2>الحماية الإضافية (2FA)</h2>'+
    '<p class="note">عند التفعيل، يُطلب منك تأكيد كلمة المرور قبل العمليات الحساسة (حذف بيانات، استعادة نسخة، تغيير صلاحيات).</p>'+
    '<div class="btns" style="margin-top:10px">'+
      W('<button type="button" class="btn '+(st.requirePwForDanger?'pri':'')+'" data-act="toggleRequirePw">'+
        (st.requirePwForDanger?'تعطيل':'تفعيل')+
      '</button>')+
    '</div></div>';
  return h;
}
VIEWS.set = vSettings;
/* ============================================================
   sbUsersCard — بطاقة إدارة المستخدمين
   ============================================================ */
function visibleUsers(){
  var all=SB.users||[];
  if(myLevel()>=6) return all;
  var ok={}; ['students','teachers','supervisors'].forEach(function(c){(S[c]||[]).forEach(function(x){if(x.self_no)ok[String(x.self_no)]=1;});});
  return all.filter(function(u){
    var m=/^u-(\d+)@app\.local$/.exec(u.email||'');
    return m&&ok[m[1]]&&ROLES[u.role]&&ROLES[u.role].level<myLevel();
  });
}
ACT.setUserPw=function(d){
  if(myLevel()<3) return;
  var tu=(SB.users||[]).filter(function(o){return o.id===d.id;})[0]||{};
  M.push({
    title:'تعيين كلمة مرور جديدة',
    values:{pw:genPw()},
    fields:[{k:'pw',l:'كلمة المرور الجديدة (مقترحة سهلة — يمكنك تعديلها)',req:1,full:1,hint:'6 خانات على الأقل. بعد التعيين تظهر لك نافذة لإرسالها بواتساب.'}],
    submitLabel:'تعيين وإرسال',
    submit:function(x){
      var pw=String(x.pw||'').trim();
      if(pw.length<6) return 'كلمة المرور 6 خانات على الأقل.';
      return SB.client.rpc('admin_set_password',{p_user:d.id,p_password:pw}).then(function(r){
        if(r.error) return 'تعذّر التعيين: '+(r.error.message||'');
        var m=/^u-(\d+)@/.exec(tu.email||'');
        credPush(m?m[1]:(tu.email||d.id),tu.name||'',tu.role||'',pw,{now:true});
        toast('تم تعيين كلمة المرور — سيُطلب من المستخدم تغييرها عند دخوله');
      });
    }
  });
};
ACT.toggleUserActive=function(d){
  if(myLevel()<3) return;
  var u=(SB.users||[]).filter(function(o){return o.id===d.id;})[0]; if(!u) return;
  var off=!u.disabled;
  SB.client.rpc('admin_set_disabled',{p_user:u.id,p_disabled:off}).then(function(r){
    if(r.error){toast('تعذّر التنفيذ: '+(r.error.message||''));return;}
    toast(off?'تم تعطيل الحساب':'تم تفعيل الحساب'); sbUsers();
  });
};
function sbUsersCard(){
  var me = SB.user || {};
  var users = visibleUsers();
  if(typeof vaFilterUsers==='function') users = vaFilterUsers(users);
  var pending = users.filter(function(u){return u.role==='pending';}).length;
  var h = '<div class="card"><h2>المستخدمون'+(pending?' <span class="pill warn">'+pending+' بانتظار</span>':'')+'</h2>'+
    '<p class="note">«عرض فقط» يقرأ. «معلم» يضيف طلاباً ويسجّل حصصه. «مشرف» يدير الكتب والحصص. «مدير منطقة» يدير مناطق. «مدير عام» كل شيء.</p>'
  if(myLevel()>=3) h += '<div class="btns" style="margin:8px 0"><button type="button" class="btn" data-act="credBulk">إصدار كلمات جديدة للحسابات ذات كلمة المرور المبدئية</button></div>';
  if(canPurge()) h += '<div class="btns" style="margin:8px 0"><button type="button" class="btn danger" data-act="purgeHw">حذف صور الوظائف نهائياً</button></div>';
  if(typeof vaSearchBox==='function') h += vaSearchBox();
  if(!users.length){
    h += '<p class="note">لا يوجد مستخدمون بعد.</p>';
  } else {
    h += tbl([
      {h:'البريد', f:function(u){return '<span dir="ltr">'+esc(u.email||'')+'</span>';}},
      {h:'الاسم', f:function(u){return esc(u.name||'—');}},
      {h:'الصلاحية', f:function(u){
        return '<select data-sbrole="'+esc(u.id)+'"'+((u.id===me.id||!canAdmin())?' disabled':'')+'>'+
          selOpts(Object.keys(ROLES).map(function(k){return [k,ROLES[k].ar];}), u.role)+
        '</select>';
      }},
      {h:'الحالة', f:function(u){return u.disabled?'<span class="pill warn">معطّل</span>':'<span class="pill">فعّال</span>';}},
      {h:'', a:1, f:function(u){
        if(u.id===me.id) return '';
        return (typeof vaBtns==='function'?vaBtns(u):'')+' <button type="button" class="btn" data-act="setUserPw" data-id="'+esc(u.id)+'">كلمة مرور جديدة</button> '+
          '<button type="button" class="btn" data-act="toggleUserActive" data-id="'+esc(u.id)+'">'+(u.disabled?'تفعيل':'تعطيل')+'</button>'+
          ((canPurge()&&u.role!=='admin'&&(u.role!=='gm'||myRole()==='admin'))?' <button type="button" class="btn danger" data-act="delUser" data-id="'+esc(u.id)+'">حذف نهائي</button>':'');
      }}
    ], users);
  }
  h += '</div>';
  return h;
}
/* ============================================================
   ACT — تعديل 2FA
   ============================================================ */
ACT.toggleRequirePw = function(){
  if(!canWrite()) return;
  var v = !S.settings.requirePwForDanger;
  saveSettings({requirePwForDanger: v}).then(function(){
    toast(v?'تم تفعيل الحماية الإضافية':'تم تعطيل الحماية');
    render();
  });
};
/* ============================================================
   طلب كلمة المرور (2FA)
   ============================================================ */
function requirePassword(cb){
  if(!S.settings.requirePwForDanger){
    cb();
    return;
  }
  M.push({
    title:'تأكيد كلمة المرور',
    values:{pw:''},
    fields:[
      {k:'pw', l:'كلمة المرور', t:'password', req:1, full:1, hint:'مطلوبة للعمليات الحساسة'}
    ],
    submit:function(x){
      if(S.mode==='local'){
        setTimeout(cb,50);
        return;
      }
      var email = S.user && S.user.email;
      if(!email) return 'لا يوجد بريد مسجل.';
      var p = SB.client.auth.signInWithPassword({email:email, password:x.pw});
      return p.then(function(r){
        if(r.error) return 'كلمة المرور غير صحيحة.';
        setTimeout(cb,50);
      },function(){ return 'كلمة المرور غير صحيحة.'; });
    }
  });
}
/* ============================================================
   Backup & Restore
   ============================================================ */
ACT.backup = function(){
  requirePassword(function(){
    var out = {
      exportedAt: new Date().toISOString(),
      version: '2.0',
      institution: S.settings.institution,
      settings: S.settings
    };
    COLS.forEach(function(c){
      out[c] = S[c];
    });
    var json = JSON.stringify(out, null, 1);
    downloadBlob(
      'نسخة-احتياطية-'+today()+'.json',
      json,
      'application/json;charset=utf-8'
    );
    toast('نُزّلت النسخة ('+Math.round(json.length/1024)+' كيلوبايت)');
  });
};
ACT.restoreBackup = function(){
  if(!canAdmin()) return;
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.style.display = 'none';
  input.addEventListener('change', function(){
    var f = input.files && input.files[0];
    if(!f) return;
    var reader = new FileReader();
    reader.onload = function(e){
      try{
        var data = JSON.parse(e.target.result);
        if(!data.version || !data.settings){
          toast('الملف ليس نسخة احتياطية صالحة.');
          return;
        }
        requirePassword(function(){
          confirmBox('استعادة النسخة',
            'سيتم استبدال كل البيانات الحالية بمحتوى النسخة. لا يمكن التراجع. متابعة؟',
            'استعادة',
            function(){
              performRestore(data);
            });
        });
      }catch(err){
        toast('تعذّر تحليل الملف: '+(err.message||''));
      }
    };
    reader.readAsText(f);
  });
  document.body.appendChild(input);
  input.click();
  setTimeout(function(){input.remove();},60000);
};
function performRestore(data){
  toast('جارٍ الاستعادة…');
  var ops = [];
  // الإعدادات
  ops.push(function(){
    return Data.put('settings','main', data.settings);
  });
  // باقي المجموعات
  COLS.forEach(function(c){
    var items = Array.isArray(data[c]) ? data[c] : [];
    if(!items.length) return;
    ops.push(function(){
      var batch = items.map(function(item){
        var d = Object.assign({}, item);
        var id = d.id || uid();
        delete d.id;
        return {id: id, data: d};
      });
      return batchPut(c, batch);
    });
  });
  // تنفيذ بالتسلسل
  var p = Promise.resolve();
  ops.forEach(function(op){ p = p.then(op); });
  p.then(function(){
    toast('اكتملت الاستعادة');
    render();
  },function(e){
    toast('فشلت الاستعادة: '+(e.message||errMsg(e)));
  });
}
/* ============================================================
   ACT — حذف البيانات التجريبية
   ============================================================ */
ACT.delSamples = function(){
  if(!canAdmin()) return;
  requirePassword(function(){
    confirmBox('حذف البيانات التجريبية',
      'ستُحذف كل السجلات التي تحمل علامة ex:true فقط. بياناتك الحقيقية لا تتأثر.',
      'حذف',
      function(){
        var fns = [];
        COLS.forEach(function(c){
          S[c].forEach(function(x){
            if(isEx(x)){
              fns.push(function(){ return Data.del(c, x.id); });
            }
          });
        });
        if(!fns.length){ toast('لا توجد بيانات تجريبية.'); return; }
        toast('جارٍ الحذف…');
        var p = Promise.resolve();
        fns.forEach(function(f){ p = p.then(f); });
        p.then(function(){
          toast('حُذفت '+fns.length+' سجلاً تجريبياً');
        },function(e){
          toast(errMsg(e));
        });
      });
  });
};
/* ============================================================
   النماذج: معالج submit للإعدادات
   ============================================================ */
document.addEventListener('submit', function(ev){
  if(ev.target.id === 'setform'){
    ev.preventDefault();
    if(!canAdmin()) return;
    var o = {};
    new FormData(ev.target).forEach(function(v,k){ o[k]=v; });
    function lines(s){
      return uniq(String(s||'').split(/\n/).map(function(x){return x.trim();}).filter(Boolean));
    }
    var data = {
      institution: String(o.institution||'').trim() || DEF.institution,
      countryCode: String(o.countryCode||'').replace(/\D/g,'') || DEF.countryCode,
      currentYear: o.currentYear || DEF.currentYear,
      years: lines(o.years),
      stages: lines(o.stages),
      sections: lines(o.sections),
      levels: lines(o.levels).length ? lines(o.levels) : DEF.levels,
      quranUrl: safeUrl(o.quranUrl) || DEF.quranUrl,
      rashidiUrl: safeUrl(o.rashidiUrl),
      rashidiPages: Math.max(1, num(o.rashidiPages)) || DEF.rashidiPages
    };
    var er = $('#serr');
    if(er) er.textContent = '';
    if(!data.years.length || !data.stages.length || !data.sections.length){
      if(er) er.textContent = 'يجب إدخال قيمة واحدة على الأقل في كل قائمة.';
      return;
    }
    if(data.years.indexOf(data.currentYear) < 0) data.years.push(data.currentYear);
    var full = Object.assign({}, S.settings, data);
    delete full.id;
    Data.put('settings','main', full).then(function(){
      S.year = '';
      toast('حُفظت الإعدادات');
      render();
    },function(e){
      if(er) er.textContent = errMsg(e);
    });
  }
});
document.addEventListener('submit', function(ev){
  if(ev.target.id === 'rulesform'){
    ev.preventDefault();
    if(!canAdmin()) return;
    var o = {};
    new FormData(ev.target).forEach(function(v,k){ o[k]=num(v); });
    var data = Object.assign({}, S.settings, {
      rules: Object.assign({}, rules(), o)
    });
    delete data.id;
    Data.put('settings','main', data).then(function(){
      toast('حُفظت قواعد النقاط');
    },function(e){
      var er = $('#rerr');
      if(er) er.textContent = errMsg(e);
    });
  }
});
/* ============================================================
   البحث الشامل
   ============================================================ */
function globalSearch(query){
  if(!query) return [];
  var q = query.trim().toLowerCase();
  if(q.length < 2) return [];
  var out = [];
  S.students.forEach(function(s){
    var hay = (s.name+' '+(s.self_no||'')+' '+(s.no||'')+' '+(s.phone||'')+' '+(s.guardian||'')).toLowerCase();
    if(hay.indexOf(q) >= 0){
      out.push({
        kind:'طالب',
        icon:'students',
        label:s.name,
        sub:'رقم '+(s.self_no||s.no||''),
        act:'profile',
        id:s.id
      });
    }
  });
  S.teachers.forEach(function(t){
    var hay = (t.name+' '+(t.self_no||'')+' '+(t.phone||'')+' '+(t.specialty||'')).toLowerCase();
    if(hay.indexOf(q) >= 0){
      out.push({
        kind:'معلم',
        icon:'teacher',
        label:t.name,
        sub:t.specialty||'',
        act:'editTeacher',
        id:t.id
      });
    }
  });
  S.supervisors.forEach(function(t){
    var hay = (t.name+' '+(t.self_no||'')+' '+(t.phone||'')+' '+(t.area||'')).toLowerCase();
    if(hay.indexOf(q) >= 0){
      out.push({
        kind:'مشرف',
        icon:'sup',
        label:t.name,
        sub:t.level||'',
        act:'editSup',
        id:t.id
      });
    }
  });
  S.books.forEach(function(b){
    var hay = (b.name+' '+(b.author||'')).toLowerCase();
    if(hay.indexOf(q) >= 0){
      out.push({
        kind:'كتاب',
        icon:'books',
        label:b.name,
        sub:b.author||'',
        act:'vLessons',
        id:b.id
      });
    }
  });
  S.certificates.forEach(function(c){
    var n = certName(c);
    if(n.toLowerCase().indexOf(q) >= 0 || String(c.certNo).indexOf(q) >= 0){
      out.push({
        kind:'شهادة',
        icon:'cert',
        label:n,
        sub:certNo(c.certNo),
        act:'viewCert',
        id:c.id
      });
    }
  });
  return out.slice(0, 20);
}
/* ============================================================
   مستمع البحث الشامل في الشريط العلوي
   ============================================================ */
document.addEventListener('input', function(ev){
  if(ev.target.id !== 'gq') return;
  var q = ev.target.value.trim();
  var box = $('#gres');
  if(!box) return;
  if(!q || q.length < 2){
    box.innerHTML = '';
    return;
  }
  var results = globalSearch(q);
  if(!results.length){
    box.innerHTML = '<div class="note" style="padding:10px">لا نتائج</div>';
    return;
  }
  box.innerHTML = results.map(function(r){
    var dataAttrs = 'data-act="'+esc(r.act)+'"';
    if(r.act === 'profile')    dataAttrs += ' data-id="'+esc(r.id)+'"';
    if(r.act === 'editTeacher')dataAttrs += ' data-id="'+esc(r.id)+'"';
    if(r.act === 'editSup')    dataAttrs += ' data-id="'+esc(r.id)+'"';
    if(r.act === 'vLessons')   dataAttrs += ' data-id="'+esc(r.id)+'"';
    if(r.act === 'viewCert')   dataAttrs += ' data-id="'+esc(r.id)+'"';
    return '<button type="button" '+dataAttrs+'>'+
      '<span>'+ico(r.icon)+' '+esc(r.label)+'</span>'+
      '<small>'+esc(r.kind)+' · '+esc(r.sub)+'</small>'+
    '</button>';
  }).join('');
});
/* ============================================================
   إخفاء نتائج البحث عند النقر خارجها
   ============================================================ */
document.addEventListener('click', function(ev){
  var box = $('#gres');
  var inp = $('#gq');
  if(!box || !inp) return;
  if(box.contains(ev.target) || inp.contains(ev.target)) return;
  box.innerHTML = '';
});
/* ============================================================
   ACT — استيراد excel: نضيف زر «استيراد الكتب» أيضاً
   ============================================================ */
ACT.importBooksExcel = function(){
  if(!isAtLeast(3)) return;
  if(typeof XLSX === 'undefined'){ toast('مكتبة Excel غير محمّلة.'); return; }
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx,.xls';
  input.style.display = 'none';
  input.addEventListener('change', function(){
    var f = input.files && input.files[0];
    if(!f) return;
    var reader = new FileReader();
    reader.onload = function(e){
      try{
        var wb = XLSX.read(e.target.result, {type:'array'});
        var ws = wb.Sheets[wb.SheetNames[0]];
        var rows = XLSX.utils.sheet_to_json(ws, {defval:''});
        if(!rows.length){ toast('الملف فارغ.'); return; }
        parseBooksExcel(rows);
      }catch(err){
        toast('تعذّر قراءة الملف: '+(err.message||''));
      }
    };
    reader.readAsArrayBuffer(f);
  });
  document.body.appendChild(input);
  input.click();
  setTimeout(function(){input.remove();},60000);
};
function parseBooksExcel(rows){
  var centerId = myRole()==='cs' ? (myCenterId()) : (S.centers[0]&&S.centers[0].id);
  if(!centerId){ toast('لا يوجد مركز. أضف مركزاً أولاً.'); return; }
  var items = [];
  rows.forEach(function(r){
    var name = String(r['اسم الكتاب']||r['الكتاب']||r.Name||r['كتاب']||'').trim();
    if(!name) return;
    items.push({
      id: uid(),
      data: {
        name: name,
        author: String(r['المؤلف']||r.Author||'').trim(),
        centerId: centerId,
        pagesCount: num(r['عدد الصفحات']||r.Pages||0),
        description: String(r['الوصف']||'').trim(),
        createdBy: SB.user ? SB.user.id : 'local',
        createdByRole: myRole()
      }
    });
  });
  if(!items.length){ toast('لا صفوف صالحة.'); return; }
  confirmBox('استيراد الكتب',
    'سيُضاف '+items.length+' كتاباً إلى المركز المحدد.',
    'استيراد',
    function(){
      batchPut('books', items).then(function(){
        toast('أُضيف '+items.length+' كتاباً');
      },function(e){ toast(errMsg(e)); });
    });
}
// ✅ نهاية الجزء 17 من 20 (بعد التحقق)
             // [الجزء 18: التقويم الهجري + الجدول الأسبوعي + الإجازات]
