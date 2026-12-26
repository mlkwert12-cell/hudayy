/* ============================================================
   QUICK_MSG_TEMPLATES — قوالب جاهزة
   ============================================================ */
var QUICK_MSG_TEMPLATES = {
  absent: 'السلام عليكم ولي أمر الطالب {الاسم}، نفيدكم بغياب ابنكم عن حصة اليوم {التاريخ}. نرجو الاطمئنان عليه وإبلاغنا بالسبب. {المؤسسة}',
  session: 'السلام عليكم {الاسم}، تذكير بحصتكم اليوم {التاريخ} الساعة {الوقت}: {العنوان}. {المؤسسة}',
  account: 'السلام عليكم {الاسم}، تم تجهيز حسابكم في {المؤسسة} بصلاحية «{الصلاحية}». رابط التطبيق: {الرابط}',
  weekly_report: 'السلام عليكم ولي أمر الطالب {الاسم}، تقرير أسبوعي: الحضور {حضور}، الغياب {غياب}، النقاط {نقاط}. {المؤسسة}',
  encouragement: 'ما شاء الله {الاسم}! أتممت {إنجاز}. واصل وبارك الله فيك. {المؤسسة}'
};
var TPL_NAMES = {
  absent: 'غياب الطالب (لولي الأمر)',
  session: 'تذكير بحصة (للمعلم)',
  account: 'إرسال الحساب',
  weekly_report: 'تقرير أسبوعي',
  encouragement: 'تشجيع الطالب'
};
/* ============================================================
   msgCfg — إعدادات الرسائل مع القيم الافتراضية
   ============================================================ */
function msgCfg(){
  var m = S.settings.msg || {};
  var r = m.rules || {};
  var dfltRules = (DEF.msg && DEF.msg.rules) || {};
  var dfltTpl = (DEF.msg && DEF.msg.tpl) || QUICK_MSG_TEMPLATES;
  return {
    paused: !!m.paused,
    appUrl: m.appUrl || (DEF.msg && DEF.msg.appUrl) || APP_URL,
    tpl: Object.assign({}, QUICK_MSG_TEMPLATES, dfltTpl, m.tpl || {}),
    rules: {
      absent: Object.assign({on:true, time:'14:00'}, dfltRules.absent, r.absent),
      session: Object.assign({on:true, lead:60}, dfltRules.session, r.session)
    }
  };
}
/* ============================================================
   fillTpl — استبدال المتغيرات
   ============================================================ */
function fillTpl(t, v){
  return String(t||'').replace(/\{([^}]+)\}/g, function(m, k){
    return v[k] != null ? String(v[k]) : m;
  });
}
/* ============================================================
   baseVars — المتغيرات الأساسية
   ============================================================ */
function baseVars(){
  return {
    'المؤسسة': S.settings.institution,
    'التاريخ': today(),
    'السنة': curYear(),
    'الرابط': msgCfg().appUrl
  };
}
/* ============================================================
   addMin — إضافة دقائق إلى تاريخ+وقت
   ============================================================ */
function addMin(date, time, m){
  var p = String(time||'00:00').split(':');
  var d = new Date(date + 'T' + pad(num(p[0])) + ':' + pad(num(p[1])) + ':00');
  d.setMinutes(d.getMinutes() + m);
  return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()) + ' ' +
    pad(d.getHours()) + ':' + pad(d.getMinutes());
}
/* ============================================================
   phoneOfS — هاتف ولي الأمر أو الطالب
   ============================================================ */
function phoneOfS(s){
  return (s && (s.guardianPhone || s.phone)) || '';
}
/* ============================================================
   audience — المستقبلون حسب الفئة
   ============================================================ */
function audience(aud, stage){
  var out = [];
  if(aud === 'teachers'){
    S.teachers.filter(function(t){return t.status !== 'موقوف';})
      .forEach(function(t){out.push({id:t.id, name:t.name, phone:t.phone});});
  } else if(aud === 'supervisors'){
    S.supervisors.filter(function(t){return t.status !== 'موقوف';})
      .forEach(function(t){out.push({id:t.id, name:t.name, phone:t.phone});});
  } else {
    var Y = curYear();
    S.students.filter(function(s){return s.status === 'مقبول';}).forEach(function(s){
      if(stage){
        var e = S.enrollments.filter(function(x){
          return x.studentId === s.id && x.year === Y && x.status === 'نشط';
        })[0];
        if(!e || e.stage !== stage) return;
      }
      out.push({id:s.id, name:s.name, phone:phoneOfS(s)});
    });
  }
  return out;
}
/* ============================================================
   msgQueue — قائمة الرسائل الجاهزة
   ============================================================ */
function msgQueue(){
  var cfg = msgCfg();
  var td = today();
  var mon = td.slice(0,7);
  var items = [];
  var bv = baseVars();
  var sent = {};
  S.msglog.forEach(function(l){sent[l.id] = 1;});
  function add(key, kind, who, name, phone, text, dueAt){
    items.push({
      key: key, kind: kind, who: who, name: name, phone: phone,
      text: text, dueAt: dueAt, sent: !!sent[key]
    });
  }
  if(cfg.paused) return items;
  var Y = curYear();
  // غياب الطلاب
  if(cfg.rules.absent.on){
    var marks = D.att[td] || {};
    Object.keys(marks).forEach(function(sid){
      if(marks[sid] !== 'a') return;
      var s = D.sMap[sid]; if(!s) return;
      add(
        'absent_'+td+'_'+sid,
        'غياب',
        'ولي أمر',
        s.name,
        phoneOfS(s),
        fillTpl(cfg.tpl.absent, Object.assign({}, bv, {'الاسم': s.name})),
        td+' '+cfg.rules.absent.time
      );
    });
  }
  // تذكير بحصص اليوم للمعلمين
  if(cfg.rules.session.on){
    S.sessions.filter(function(x){
      return x.date === td && x.status !== 'ملغاة' && x.teacherId;
    }).forEach(function(x){
      var t = D.tMap[x.teacherId]; if(!t) return;
      add(
        'session_'+x.id+'_'+t.id,
        'حصة',
        'معلم',
        t.name,
        t.phone,
        fillTpl(cfg.tpl.session, Object.assign({}, bv, {
          'الاسم': t.name,
          'الوقت': x.time || '',
          'العنوان': x.title || ''
        })),
        addMin(td, x.time || '08:00', -num(cfg.rules.session.lead))
      );
    });
  }
  // رسائل مجدولة
  S.msgsched.forEach(function(sc){
    if(!sc.when) return;
    var dueAt = String(sc.when).replace('T',' ');
    audience(sc.aud, sc.stage).forEach(function(r){
      add(
        'sch_'+sc.id+'_'+r.id,
        'مجدولة',
        sc.aud === 'students' ? 'ولي أمر' : (sc.aud === 'teachers' ? 'معلم' : 'مشرف'),
        r.name,
        r.phone,
        fillTpl(sc.text, Object.assign({}, bv, {'الاسم': r.name})),
        dueAt
      );
    });
  });
  return items;
}
/* ============================================================
   msgItem — عرض رسالة واحدة
   ============================================================ */
function msgItem(it, when){
  var link = waLink(it.phone, it.text);
  var sendBtn = link
    ? '<a class="btn pri sm" href="'+esc(link)+'" target="_blank" rel="noopener" data-act="msgSent" data-key="'+esc(it.key)+'" data-kind="'+esc(it.kind)+'" data-name="'+esc(it.name)+'">'+ico('wa')+'إرسال</a>'
    : '<span class="pill bad">لا رقم</span>';
  return '<div class="li"><div style="min-width:0">'+
    '<b>'+esc(it.name)+'</b> '+
    '<span class="pill acc">'+esc(it.kind)+'</span> '+
    '<span class="pill">'+esc(it.who)+'</span>'+
    '<small>'+(when ? 'يحين '+esc(it.dueAt.slice(11))+((it.dueAt.slice(0,10) !== today()) ? ' · '+esc(it.dueAt.slice(0,10)) : '') : '')+
    ' <span data-notr>'+esc(it.text.length > 110 ? it.text.slice(0, 110)+'…' : it.text)+'</span></small></div>'+
    '<div class="btns" style="flex:none">'+
      (when ? '' : sendBtn +
        W('<button type="button" class="btn sm" data-act="msgDone" data-key="'+esc(it.key)+'" data-kind="'+esc(it.kind)+'" data-name="'+esc(it.name)+'">تم</button>'))+
    '</div></div>';
}
/* ============================================================
   vMsg — صفحة الرسائل
   ============================================================ */
function vMsg(){
  var tab = S.ui.mtab || 'queue';
  var cfg = msgCfg();
  var h = vh('الرسائل',
    'رسائل واتساب جاهزة تظهر في موعدها وتتحكم بتوقيتها');
  h += '<div class="tabs" role="group" aria-label="أقسام الرسائل">'+
    [['queue','اليوم'],['compose','رسالة جديدة'],['rules','القوالب والمواعيد']].map(function(t){
      return '<button type="button" data-act="mtab" data-k="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>';
    }).join('')+
  '</div>';
  h += '<div class="banner">واتساب لا يسمح للصفحات بالإرسال التلقائي. تجهّز الصفحة النص والرقم، وعند حلول الموعد تظهر الرسالة هنا ويضغط المستخدم «إرسال» فيُفتح واتساب والنص جاهز. لا يُرسَل شيء والصفحة مغلقة.</div>';
  if(tab === 'queue'){
    if(cfg.paused){
      return h+'<div class="card">'+emptyBox('الرسائل الجاهزة متوقفة',
        'أوقفتها من «القوالب والمواعيد». أعد تشغيلها لتظهر رسائل اليوم.',
        W('<button type="button" class="btn pri" data-act="msgResume">استئناف</button>'))+'</div>';
    }
    var q = msgQueue();
    var n = nowStr();
    var due = q.filter(function(i){ return !i.sent && i.dueAt <= n; });
    var up = q.filter(function(i){ return !i.sent && i.dueAt > n; })
      .sort(function(a,b){ return a.dueAt < b.dueAt ? -1 : 1; });
    var dn = q.filter(function(i){ return i.sent; });
    h += '<div class="kpis">'+
      '<div class="kpi"><small>جاهزة للإرسال الآن</small><b>'+due.length+'</b></div>'+
      '<div class="kpi"><small>قادمة اليوم</small><b>'+up.length+'</b></div>'+
      '<div class="kpi"><small>أُرسلت</small><b>'+dn.length+'</b></div>'+
    '</div>';
    h += '<div class="card"><h2>جاهزة الآن</h2>'+
      (due.length
        ? '<div class="list">'+due.slice(0, LIMIT).map(function(i){ return msgItem(i, false); }).join('')+'</div>'
        : '<p class="note">لا توجد رسائل جاهزة الآن. تظهر هنا رسائل الغياب بعد تسجيل الحضور، وتذكير الحصص، والرسائل المجدولة عند حلول موعدها.</p>')+
    '</div>';
    if(up.length){
      h += '<div class="card"><h2>قادمة</h2><div class="list">'+
        up.slice(0, 50).map(function(i){ return msgItem(i, true); }).join('')+
      '</div></div>';
    }
    return h;
  }
  if(tab === 'compose'){
    var c = S.ui.cmp || {aud:'students', stage:'', text:'', when:''};
    var rec = audience(c.aud, c.stage);
    var txt = c.text || '';
    var bv = baseVars();
    h += '<div class="card"><h2>رسالة جديدة</h2><div class="cfg">'+
      '<div class="fld"><label>المرسَل إليهم</label>'+
        '<select data-bind="cmp.aud">'+
          selOpts([
            ['students','أولياء أمور الطلاب المقبولين'],
            ['teachers','المعلمون'],
            ['supervisors','المشرفون']
          ], c.aud)+
        '</select>'+
      '</div>'+
      (c.aud === 'students' ?
        '<div class="fld"><label>المرحلة</label>'+
          '<select data-bind="cmp.stage">'+
            selOpts(stageList(), c.stage, 'كل المراحل')+
          '</select>'+
        '</div>' : '')+
      '<div class="fld"><label>قالب جاهز</label>'+
        '<select data-act-change="tplPick">'+
          '<option value="">اختر قالباً…</option>'+
          Object.keys(TPL_NAMES).map(function(k){
            return '<option value="'+k+'">'+esc(TPL_NAMES[k])+'</option>';
          }).join('')+
        '</select>'+
      '</div>'+
      '<div class="fld full"><label>نص الرسالة</label>'+
        '<textarea data-bind="cmp.text" placeholder="اكتب الرسالة. يمكنك استخدام {الاسم} و{المؤسسة} و{التاريخ}">'+esc(txt)+'</textarea>'+
        '<span class="hint">يُستبدل {الاسم} باسم كل مستلم.</span>'+
      '</div>'+
      '<div class="fld"><label>موعد الإرسال (للجدولة)</label>'+
        '<input type="datetime-local" data-bind="cmp.when" value="'+esc(c.when||'')+'">'+
      '</div>'+
    '</div>'+
    '<div class="btns" style="margin-top:12px">'+
      W('<button type="button" class="btn pri" data-act="msgSchedule">'+ico('sess')+'جدولة الرسالة</button>')+
    '</div>'+
    '<p class="note" style="margin-top:8px">الجدولة تضع الرسالة في قائمة «اليوم» عند حلول الموعد. أو أرسل الآن من القائمة التالية.</p></div>';
    h += '<div class="card"><h2>المستلمون ('+fmt(rec.length)+')</h2>'+
      (!txt.trim() ? '<p class="note">اكتب نص الرسالة لتظهر أزرار الإرسال.</p>' : '')+
      (rec.length
        ? '<div class="list">'+rec.slice(0, LIMIT).map(function(r){
            var it = {
              key: 'man_'+Date.now().toString(36)+'_'+r.id,
              kind: 'يدوية',
              name: r.name,
              phone: r.phone,
              text: fillTpl(txt, Object.assign({}, bv, {'الاسم': r.name}))
            };
            var link = txt.trim() ? waLink(r.phone, it.text) : '';
            return '<div class="li">'+
              '<div><b>'+esc(r.name)+'</b><small>'+esc(r.phone||'لا رقم هاتف')+'</small></div>'+
              (!txt.trim() ? '' :
                link
                  ? '<a class="btn pri sm" href="'+esc(link)+'" target="_blank" rel="noopener">'+ico('wa')+'إرسال</a>'
                  : '<span class="pill bad">لا رقم</span>')+
            '</div>';
          }).join('')+'</div>'
        : '<p class="note">لا يوجد مستلمون مطابقون.</p>')+
    '</div>';
    var sc = S.msgsched.slice().sort(function(a,b){ return a.when < b.when ? -1 : 1; });
    h += '<div class="card"><h2>رسائل مجدولة</h2>'+
      (sc.length
        ? tbl([
            {h:'الموعد', f:function(x){ return esc(String(x.when).replace('T',' ')); }},
            {h:'المستلمون', f:function(x){
              return esc({students:'أولياء الأمور', teachers:'المعلمون', supervisors:'المشرفون'}[x.aud] || '')+
                (x.stage ? ' · '+esc(x.stage) : '');
            }},
            {h:'النص', f:function(x){
              return '<span data-notr>'+esc(x.text.length > 70 ? x.text.slice(0,70)+'…' : x.text)+'</span>';
            }},
            {h:'', a:1, f:function(x){
              return W('<button type="button" class="ibtn" data-act="delSched" data-id="'+x.id+'" aria-label="حذف">'+ico('trash')+'</button>');
            }}
          ], sc)
        : '<p class="note">لا توجد رسائل مجدولة.</p>')+
    '</div>';
    return h;
  }
  // rules
  var R = cfg.rules;
  function chk(n,l,on){
    return '<label class="chk"><input type="checkbox" name="'+n+'"'+(on?' checked':'')+'> '+l+'</label>';
  }
  h += '<form class="card" id="msgform" novalidate><h2>متى تظهر الرسائل</h2><div class="cfg">'+
    '<div class="fld full">'+chk('paused','إيقاف كل الرسائل الجاهزة مؤقتاً',cfg.paused)+'</div>'+
    '<div class="fld">'+chk('absent_on','رسالة غياب الطالب لولي الأمر',R.absent.on)+
      '<label>تظهر بعد الساعة</label>'+
      '<input type="time" name="absent_time" value="'+esc(R.absent.time)+'"></div>'+
    '<div class="fld">'+chk('session_on','تذكير المعلم بحصة اليوم',R.session.on)+
      '<label>قبل موعد الحصة بـ (دقيقة)</label>'+
      '<input type="number" min="0" name="session_lead" value="'+esc(R.session.lead)+'"></div>'+
  '</div>';
  h += '<h2 style="margin-top:18px">نصوص القوالب</h2><div class="cfg">'+
    Object.keys(TPL_NAMES).map(function(k){
      return '<div class="fld"><label>'+esc(TPL_NAMES[k])+'</label>'+
        '<textarea name="tpl_'+k+'">'+esc(cfg.tpl[k] || QUICK_MSG_TEMPLATES[k] || '')+'</textarea></div>';
    }).join('')+
    '<div class="fld full"><label>رابط التطبيق في رسالة الحساب</label>'+
      '<input name="appUrl" value="'+esc(cfg.appUrl)+'"></div>'+
  '</div>'+
  '<p class="note" style="margin-top:8px">المتغيرات: {الاسم} {المؤسسة} {التاريخ} {الوقت} {العنوان} {السنة} {الرابط}</p>'+
  '<div class="ferr" id="mferr" role="alert"></div>'+
  W('<div class="mact" style="margin-top:12px"><button type="submit" class="btn pri">حفظ</button></div>')+
  '</form>';
  return h;
}
VIEWS.msg = vMsg;
ACT.mtab = function(d){ S.ui.mtab = d.k; render(); };
function msgDropSched(key){
  var m = /^sch_([^_]+)_/.exec(key||'');
  if(m && m[1]) Data.del('msgsched', m[1]).catch(function(){});
}
ACT.msgSent = function(d){
  if(!canWrite()) return;
  Data.put('msglog', d.key, {
    ts: Date.now(),
    kind: d.kind,
    name: d.name,
    date: today()
  });
  msgDropSched(d.key);
};
ACT.msgDone = function(d){
  if(!canWrite()) return;
  Data.put('msglog', d.key, {
    ts: Date.now(),
    kind: d.kind,
    name: d.name,
    date: today(),
    manual: true
  }).then(function(){ toast('سُجّلت كمُرسَلة'); });
  msgDropSched(d.key);
};
ACT.msgResume = function(){
  if(!canWrite()) return;
  var m = Object.assign({}, S.settings.msg || {}, {paused:false});
  saveSettings({msg: m}).then(function(){ toast('استؤنفت الرسائل'); });
};
ACT.msgSchedule = function(){
  if(!canWrite()) return;
  var c = S.ui.cmp || {};
  if(!String(c.text || '').trim()){ toast('اكتب نص الرسالة أولاً.'); return; }
  if(!c.when){ toast('حدّد موعد الإرسال.'); return; }
  Data.put('msgsched', uid(), {
    aud: c.aud || 'students',
    stage: c.stage || '',
    text: c.text,
    when: c.when,
    ts: Date.now()
  }).then(function(){
    S.ui.cmp = {aud:c.aud || 'students', stage:c.stage || '', text:'', when:''};
    render();
    toast('جُدولت الرسالة');
  }, function(e){ toast(errMsg(e)); });
};
ACT.delSched = function(d){
  confirmBox('حذف الرسالة المجدولة','لن تظهر هذه الرسالة في موعدها.','حذف',function(){
    Data.del('msgsched', d.id).then(function(){ toast('حُذفت'); }, function(e){ toast(errMsg(e)); });
  });
};
/* ============================================================
   مستمع تعديلات cmp (dotted keys)
   ============================================================ */
document.addEventListener('input', function(ev){
  var k = ev.target.getAttribute && ev.target.getAttribute('data-bind');
  if(!k || k.indexOf('cmp.') !== 0) return;
  ev.stopImmediatePropagation();
  S.ui.cmp = Object.assign({aud:'students', stage:'', text:'', when:''}, S.ui.cmp || {});
  S.ui.cmp[k.slice(4)] = ev.target.value;
  if(k === 'cmp.aud') S.ui.cmp.stage = '';
  render();
}, true);
document.addEventListener('change', function(ev){
  var t = ev.target;
  if(t.getAttribute && t.getAttribute('data-act-change') === 'tplPick'){
    var k = t.value;
    if(!k) return;
    S.ui.cmp = Object.assign({aud:'students', stage:'', when:''}, S.ui.cmp || {}, {
      text: msgCfg().tpl[k] || QUICK_MSG_TEMPLATES[k] || ''
    });
    if(k === 'session') S.ui.cmp.aud = 'teachers';
    if(k === 'absent') S.ui.cmp.aud = 'students';
    render();
  }
});
document.addEventListener('submit', function(ev){
  if(ev.target.id !== 'msgform') return;
  ev.preventDefault();
  if(!canWrite()) return;
  var f = ev.target;
  var g = function(n){ return f.elements[n]; };
  var tpl = {};
  Object.keys(TPL_NAMES).forEach(function(k){
    var v = String(g('tpl_'+k).value || '').trim();
    tpl[k] = v || QUICK_MSG_TEMPLATES[k];
  });
  var m = {
    paused: g('paused').checked,
    appUrl: String(g('appUrl').value || '').trim() || APP_URL,
    tpl: tpl,
    rules: {
      absent: {on: g('absent_on').checked, time: g('absent_time').value || '14:00'},
      session: {on: g('session_on').checked, lead: Math.max(0, num(g('session_lead').value))}
    }
  };
  saveSettings({msg:m}).then(function(){ toast('حُفظت إعدادات الرسائل'); },
    function(e){ var er = $('#mferr'); if(er) er.textContent = errMsg(e); });
});
/* ============================================================
   computeNotifs — الإشعارات الذكية
   ============================================================ */
/* طلاب تكرر عندهم «لم يسمع» أو «عنده اختبار» REC_STREAK مرات متتالية (من recOutcome في الحصص) */
function recStreakAlerts(){
  var by = {}, res = {};
  (S.sessions||[]).filter(function(x){return x.recOutcome;}).sort(function(a,b){
    return String((b.date||'')+' '+(b.time||'')).localeCompare(String((a.date||'')+' '+(a.time||''))) || num(b.savedAt)-num(a.savedAt);
  }).forEach(function(x){
    Object.keys(x.recOutcome).forEach(function(sid){ (by[sid]=by[sid]||[]).push({o:x.recOutcome[sid], id:x.id}); });
  });
  Object.keys(by).forEach(function(sid){
    var l = by[sid], k = l[0].o, n = 0;
    if(!REC_ST[k]) return;
    while(n < l.length && l[n].o === k) n++;
    if(n >= REC_STREAK) res[sid] = {kind:k, n:n, last:l[0].id};
  });
  return res;
}
function computeNotifs(){
  var out = [];
  var today0 = today();
  var now = new Date();
  var y = now.getFullYear();
  var m = pad(now.getMonth()+1);
  var d = pad(now.getDate());
  var sevenDaysAgo = (function(){
    var x = new Date(); x.setDate(x.getDate()-7);
    return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
  })();
  var notifsCfg = Object.assign({}, DEF.notifs, S.settings.notifs || {});
  var inact = Object.assign({}, DEF.notifs.inactivity, (notifsCfg.inactivity || {}));
  var role = myRole();
  var lvl = myLevel();
  function add(id, kind, title, desc, link){
    out.push({id:id, kind:kind, title:title, desc:desc, link:link, date:today0});
  }
  // طلبات التعديل/فتح الحصة: للمشرف الطلبات المعلّقة، وللمعلم قرارات اليوم
  if(lvl >= 3){
    var pq = (S.editRequests||[]).filter(function(r){return r.status==='pending';});
    if(pq.length) add('er_pend_'+pq.length+'_'+pq.map(function(r){return r.id;}).sort()[0], 'طلبات',
      pq.length+' طلب بانتظار موافقتك', 'طلبات تعديل أو فتح حصة من المعلمين', {act:'nav', v:'editreq'});
  } else if(lvl >= 2){
    var myIdN = SB.user && SB.user.id;
    (S.editRequests||[]).filter(function(r){return r.by===myIdN && (r.status==='approved'||r.status==='rejected') && num(r.decidedAt) > Date.now()-864e5;}).forEach(function(r){
      add('er_dec_'+r.id, 'طلبات',
        (r.kind==='open'?(r.status==='approved'?'وافق المشرف على فتح الحصة':'رُفض طلب فتح الحصة'):(r.status==='approved'?'وافق المشرف على تعديل الحصة':'رُفض طلب تعديل الحصة')),
        r.decisionNote || (r.sessionTitle||''), {act:'nav', v:r.kind==='open'?'sessions':'editreq'});
    });
  }
  // طالب لا يسمع: 3 مرات متتالية «لم يسمع» أو «عنده اختبار» (للمعلم والمشرف)
  if(lvl >= 2){
    var rsk = recStreakAlerts();
    Object.keys(rsk).forEach(function(sid){
      if(!D.sMap[sid]) return;
      var a = rsk[sid];
      add('rs_'+sid+'_'+a.kind+'_'+a.last, 'تسميع',
        sName(sid)+(a.kind==='nolisten'?' لا يسمع':' عنده اختبار باستمرار'),
        (a.kind==='nolisten'?'لم يسمع ':'عنده اختبار ')+a.n+' مرات متتالية — تابع الطالب مع ولي أمره',
        {act:'profile', id:sid});
    });
  }
  // غياب اليوم
  if(lvl >= 2){
    var marks = D.att[today0] || {};
    var absCount = 0;
    Object.keys(marks).forEach(function(sid){
      if(marks[sid] === 'a') absCount++;
    });
    if(absCount > 0){
      add('abs_'+today0, 'غياب',
        absCount+' طالب غائب اليوم',
        'راجع الحضور وأرسل تنبيهات لأولياء الأمور',
        {act:'nav', v:'sessions'});
    }
  }
  // طلاب بلا تسميع منذ أسبوع
  if(lvl >= 2){
    var staleStudents = [];
    S.enrollments.filter(function(e){
      return e.year === curYear() && e.status === 'نشط';
    }).forEach(function(e){
      var last = lastOf(e.studentId);
      if(!last.read || last.read.d < sevenDaysAgo){
        staleStudents.push(e.studentId);
      }
    });
    if(staleStudents.length){
      add('stale_rec_'+today0, 'تسميع',
        staleStudents.length+' طالب بلا تسميع منذ أسبوع',
        'تواصل مع معلميهم أو أولياء الأمور',
        {act:'nav', v:'quran'});
    }
  }
  // للمعلم: دروس قادمة
  if(role === 'teacher'){
    var tid = myTeacherId();
    if(tid){
      var t = D.tMap[tid];
      var myBooks = (t && t.selectedBooks) || [];
      var dueBooks = [];
      myBooks.forEach(function(bid){
        var next = nextLessonFor(tid, bid);
        if(next && next.title) dueBooks.push(next.title);
      });
      if(dueBooks.length){
        add('lessons_'+today0, 'دروس',
          dueBooks.length+' درساً قادماً في كتبك',
          dueBooks.slice(0,3).join(' · '),
          {act:'nav', v:'books'});
      }
    }
  }
  // للمشرف: لا حصص هذا الأسبوع
  if(lvl >= 3){
    var weekSess = S.sessions.filter(function(x){
      return x.date >= sevenDaysAgo && x.status !== 'ملغاة';
    }).length;
    if(weekSess === 0){
      add('no_sess_'+today0, 'حصص',
        'لا توجد حصص مسجلة هذا الأسبوع',
        'تأكد من متابعة المعلمين',
        {act:'nav', v:'sessions'});
    }
  }
  // تقصير المستخدم نفسه
  var myLast = S.user && S.user.last_seen;
  if(myLast && inact[role]){
    var daysAgo = Math.floor((Date.now() - new Date(myLast).getTime()) / 86400000);
    if(daysAgo >= num(inact[role])){
      add('inactivity_'+role+'_'+today0, 'تذكير',
        'لم تفتح التطبيق منذ '+daysAgo+' أيام',
        'رجاءً راجع مهامك ومتابعة طلابك',
        null);
    }
  }
  // مهام إدارية
  if(lvl >= 6){
    var pending = (SB.users || []).filter(function(u){ return u.role === 'pending'; }).length;
    if(pending > 0){
      add('pending_'+today0, 'إدارة',
        pending+' مستخدم بانتظار الموافقة',
        'افتح «الحسابات» لمنح الصلاحيات',
        {act:'nav', v:'acc'});
    }
  }
  // الشهادات القديمة / التي ستصبح قديمة
  if(lvl >= 3){
    var oldC = S.certificates.filter(isCertOld);
    if(oldC.length){
      add('certs_old_'+today0, 'شهادات', '⚠️ '+oldC.length+' شهادة قديمة (أكثر من سنة)',
        'نزّل النسخ ثم احذفها من صفحة الشهادات', {act:'nav', v:'certs'});
    }
    var soonC = S.certificates.filter(function(c){ var a = certAgeDays(c); return a >= 335 && a < 365; });
    if(soonC.length){
      var left = 365 - Math.max.apply(null, soonC.map(certAgeDays));
      add('certs_soon_'+today0, 'شهادات', soonC.length+' شهادة ستصبح قديمة بعد '+left+' يوم',
        'نزّل نسخة PDF من صفحة الشهادات', {act:'nav', v:'certs'});
    }
  }
  // تحديد المُقروء
  S.notifications.filter(function(n){ return !!n.readAt; }).forEach(function(n){   /* كان يُحتسب «مقروءاً» ليوم القراءة فقط فتعود إشعارات ذات معرّف ثابت غير مقروءة في اليوم التالي */
    out.forEach(function(it){
      if(it.id === n.id) it.read = true;
    });
  });
  return out;
}
/* ============================================================
   vNotifs — صفحة الإشعارات (تكملة)
   ============================================================ */
function vNotifs(){
  var list = computeNotifs();
  var unread = list.filter(function(n){ return !n.read; }).length;
  var h = vh('الإشعارات',
    unread+' إشعار جديد من '+list.length);
  if(!list.length){
    return h + emptyBox('لا إشعارات','كل شيء تحت السيطرة حالياً.','');
  }
  var ICONS = {
    'غياب': 'att',
    'تسميع': 'quran',
    'حصص': 'sess',
    'دروس': 'books',
    'إدارة': 'acc',
    'تذكير': 'clock',
    'شهادات': 'cert'
  };
  h += '<div class="notif-list card">'+
    list.map(function(n){
      var icon = ICONS[n.kind] || 'bell';
      return '<div class="notif-item'+(n.read?'':' unread')+'">'+
        ico(icon)+
        '<div style="flex:1;min-width:0">'+
          '<b>'+esc(n.title)+'</b>'+
          '<small>'+esc(n.desc||'')+'</small>'+
        '</div>'+
        '<div class="btns" style="flex:none">'+
          (n.link ? '<button type="button" class="btn sm" data-act="goto" data-a="'+esc(n.link.act)+'" data-v="'+esc(n.link.v||'')+'">فتح</button>' : '')+
          (!n.read ? '<button type="button" class="ibtn" data-act="markNotifRead" data-id="'+esc(n.id)+'" aria-label="تحديد كمقروء">'+ico('check')+'</button>' : '')+
        '</div>'+
      '</div>';
    }).join('')+
  '</div>';
  h += '<div class="btns" style="margin-top:12px">'+
    '<button type="button" class="btn" data-act="markAllNotifsRead">تحديد الكل كمقروء</button>'+
  '</div>';
  return h;
}
VIEWS.notifs = vNotifs;
/* ============================================================
   ACT — الإشعارات
   ============================================================ */
ACT.markNotifRead = function(d){
  if(!canWrite()) return;
  Data.put('notifications', d.id+(SB.user?'~'+SB.user.id:''), {
    date: today(),
    readAt: Date.now(),
    by: SB.user ? SB.user.id : 'local'
  }).then(function(){ render(); });
};
ACT.markAllNotifsRead = function(){
  if(!canWrite()) return;
  var list = computeNotifs();
  var ps = list.filter(function(n){ return !n.read; }).map(function(n){
    return Data.put('notifications', n.id+(SB.user?'~'+SB.user.id:''), {
      date: today(),
      readAt: Date.now(),
      by: SB.user ? SB.user.id : 'local'
    });
  });
  Promise.all(ps).then(function(){
    toast('حُدّدت '+ps.length+' إشعاراً كمقروء');
    render();
  });
};
ACT.goto = function(d){
  if(d.v){
    if(S.modals.length){ S.modals=[]; M.draw(); }
    S.view = d.v;
    render();
    window.scrollTo(0,0);
  } else if(d.a){
    var fn = ACT[d.a];
    if(fn) fn(d);
  }
};
/* ============================================================
   زر الإشعارات في الشريط العلوي
   ============================================================ */
ACT.openNotifs = function(){
  var list = computeNotifs();
  var unread = list.filter(function(n){ return !n.read; });
  if(!list.length){
    toast('لا توجد إشعارات جديدة');
    return;
  }
  S.view = 'notifs';
  render();
  window.scrollTo(0,0);
};
/* ============================================================
   تحديث عدّاد الإشعارات في الشريط العلوي
   ============================================================ */
function updateNotifCount(){
  var el = $('#notifCount');
  if(!el) return;
  try{
    var list = computeNotifs();
    var unread = list.filter(function(n){ return !n.read; }).length;
    if(unread > 0){
      el.textContent = unread > 99 ? '99+' : String(unread);
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  } catch(e){ /* لا تُسقط التطبيق */ }
}
/* استدعِ updateNotifCount() بعد كل render */
var _origRender_p16 = render;
render = function(){
  _origRender_p16.apply(this, arguments);
  updateNotifCount();
};
// ✅ نهاية الجزء 16 من 20 (بعد التحقق)
             // [الجزء 17: الإعدادات + البحث الشامل + 2FA + النسخ الاحتياطي]
