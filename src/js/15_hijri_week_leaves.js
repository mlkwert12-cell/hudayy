/* ============================================================
   toHijri — تحويل ميلادي → هجري (أم القرى عبر Intl + تصحيح بالأيام حسب المنطقة؛ احتياطياً خوارزمية حسابية)
   ============================================================ */
var HIJRI_MONTHS = ['محرّم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
var GREG_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var WEEKDAYS_AR = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function toHijriArith(y, m, d){
  var a = Math.floor((14 - m) / 12);
  var y2 = y + 4800 - a;
  var m2 = m + 12 * a - 3;
  var jdn = d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
            Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  var l0 = jdn - 1948440 + 10632;
  var n = Math.floor((l0 - 1) / 10631);
  var l1 = l0 - 10631 * n + 354;
  var j = Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) +
          Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238);
  var l2 = l1 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
           Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  var hm = Math.floor((24 * l2) / 709);
  var hd = l2 - Math.floor((709 * hm) / 24);
  var hy = 30 * n + j - 30;
  return {y: hy, m: hm, d: hd};
}
/* تصحيح الهجري بالأيام (-3..+3): للمركز (mgrades/sesscfg|<id>.hijriAdjust) ثم العام (settings.hijriAdjust). الشروع بالشهر يختلف بين البلدان بالرؤية،
   فالأساس أم القرى (Intl) ويضبط المشرف الفرق لمنطقته. */
function hijriAdjClamp(v){v=Math.round(num(v));return Math.max(-3,Math.min(3,isFinite(v)?v:0));}
function hijriAdjust(){
  try{
    var vals=[];
    (S.mgrades||[]).forEach(function(g){
      if(g&&g.kind==='cfg'&&typeof g.id==='string'&&g.id.indexOf('sesscfg|')===0&&g.hijriAdjust!==undefined&&g.hijriAdjust!==null&&g.hijriAdjust!==''){
        var inScope=!(S.centers&&S.centers.length)||S.centers.some(function(c){return c.id===g.centerId;});
        if(inScope)vals.push(hijriAdjClamp(g.hijriAdjust));
      }
    });
    var u=uniq(vals);
    if(u.length===1)return u[0];
    var d=(S.settings||{}).hijriAdjust;
    return (d===undefined||d===null||d==='')?0:hijriAdjClamp(d);
  }catch(e){return 0;}
}
var _hijriFmt=null;
function toHijriUQ(y,m,d,adj){
  try{
    if(!_hijriFmt)_hijriFmt=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'});
    var dt=new Date(Date.UTC(y,m-1,d+adj,12)),o={};
    _hijriFmt.formatToParts(dt).forEach(function(p){o[p.type]=parseInt(p.value,10);});
    if(o.year>1300&&o.year<1600&&o.month>=1&&o.month<=12&&o.day>=1&&o.day<=30)return {y:o.year,m:o.month,d:o.day};
  }catch(e){}
  return null;
}
function toHijri(y, m, d, adjOverride){
  var adj=(adjOverride===undefined)?hijriAdjust():hijriAdjClamp(adjOverride);
  var r=toHijriUQ(y,m,d,adj);
  if(r)return r;
  var dt=new Date(Date.UTC(y,m-1,d+adj,12));
  return toHijriArith(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate());
}
function hijriFromIso(iso){
  var parts = String(iso||'').split('-');
  if(parts.length < 3) return null;
  try{
    return toHijri(num(parts[0]), num(parts[1]), num(parts[2]));
  }catch(e){ return null; }
}
function hijriDate(iso){
  var h = hijriFromIso(iso);
  if(!h) return '';
  var d = String(iso||'').split('-');
  var idx = new Date(num(d[0]), num(d[1])-1, num(d[2])).getDay();
  return WEEKDAYS_AR[idx] + ' ' + h.d + ' ' + HIJRI_MONTHS[h.m-1] + ' ' + h.y + 'هـ';
}
function gregDate(iso){
  if(!iso) return '';
  var d = String(iso).split('-');
  if(d.length < 3) return iso;
  var idx = new Date(num(d[0]), num(d[1])-1, num(d[2])).getDay();
  return WEEKDAYS_AR[idx] + ' ' + num(d[2]) + ' ' + GREG_MONTHS[num(d[1])-1] + ' ' + d[0];
}
/* ============================================================
   updateHijriBadge — إظهار الهجري في الشريط العلوي
   ============================================================ */
function updateHijriBadge(){
  var el = $('#hijriBadge');
  if(!el){
    var top = document.querySelector('.top');
    if(!top) return;
    el = document.createElement('span');
    el.id = 'hijriBadge';
    el.className = 'chip';
    el.style.fontSize = '11px';
    el.style.display = 'none';
    top.appendChild(el);
  }
  var h = hijriFromIso(today());
  if(!h){ el.style.display = 'none'; return; }
  el.style.display = '';
  el.textContent = h.d + ' ' + HIJRI_MONTHS[h.m-1] + ' ' + h.y + 'هـ';
  el.title = gregDate(today());
}
/* ============================================================
   weekStart — بداية الأسبوع (السبت)
   ============================================================ */
function weekStart(iso){
  var d = new Date((iso || today()) + 'T00:00:00');
  var day = d.getDay(); // 0=أحد … 6=سبت
  // السبت = 6 → نرجع 0 أيام (نفس اليوم)
  // الأحد = 0 → نرجع 1
  // الاثنين = 1 → نرجع 2
  var diff = day === 6 ? 0 : (day + 1) % 7;
  d.setDate(d.getDate() - diff);
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function addDays(iso, n){
  var d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
/* ============================================================
   vWeek — الجدول الأسبوعي
   ============================================================ */
function vWeek(){
  var start = S.ui.weekStart || weekStart();
  var end = addDays(start, 6);
  var tid = myRole()==='teacher' ? myTeacherId() : '';
  var cid = myRole()==='cs' ? myCenterId() : '';
  var sessions = S.sessions.filter(function(x){
    if(x.date < start || x.date > end) return false;
    if(x.status === 'ملغاة') return false;
    if(tid && x.teacherId !== tid) return false;
    return true;
  });
  var days = range(0, 6).map(function(i){ return addDays(start, i); });
  var h = vh('الجدول الأسبوعي',
    gregDate(start) + ' — ' + gregDate(end),
    '<button type="button" class="btn" data-act="weekPrev">'+ico('x')+'السابق</button>'+
    '<button type="button" class="btn" data-act="weekToday">اليوم</button>'+
    '<button type="button" class="btn" data-act="weekNext">التالي</button>'+
    W('<button type="button" class="btn pri" data-act="newSession">'+ico('plus')+'حصة</button>'));
  h += '<div class="week-grid">';
  days.forEach(function(d){
    var daySess = sessions.filter(function(x){ return x.date === d; });
    var hd = hijriFromIso(d);
    var isToday = d === today();
    h += '<div class="week-day"'+(isToday?' style="border:2px solid var(--accent)"':'')+'>'+
      '<h4>'+
        esc(WEEKDAYS_AR[new Date(d+'T00:00:00').getDay()])+
        '<br><small style="font-weight:400;color:var(--ink-2)">'+d.slice(8)+'</small>'+
        (hd?'<br><small style="font-weight:400;color:var(--ink-2);font-size:10px">'+hd.d+' '+HIJRI_MONTHS[hd.m-1]+'</small>':'')+
      '</h4>';
    if(daySess.length){
      daySess.slice(0, 4).forEach(function(x){
        var t = {ar:ed_sessNames(x)};
        var cls = x.status === 'تمت' ? 'week-sess' : 'week-sess muted';
        h += '<div class="'+cls+'" data-act="openSession" data-id="'+x.id+'" title="'+esc(x.title||t.ar)+'">'+
          esc((x.time||'').slice(0,5)+' '+t.ar)+'</div>';
      });
      if(daySess.length > 4){
        h += '<div class="note" style="font-size:10px;text-align:center;margin-top:4px">+'+(daySess.length-4)+' أخرى</div>';
      }
    } else {
      h += '<div class="note" style="font-size:11px;text-align:center;color:var(--ink-2);padding:14px 0">لا حصص</div>';
    }
    h += '</div>';
  });
  h += '</div>';
  return h;
}
VIEWS.week = vWeek;
ACT.weekPrev = function(){
  S.ui.weekStart = addDays(S.ui.weekStart || weekStart(), -7);
  render();
};
ACT.weekNext = function(){
  S.ui.weekStart = addDays(S.ui.weekStart || weekStart(), 7);
  render();
};
ACT.weekToday = function(){
  S.ui.weekStart = weekStart();
  render();
};
/* ============================================================
   vLeaves — إدارة الإجازات
   ============================================================ */
function vLeaves(){
  var rows = S.enrollments.filter(function(e){
    return e.leave && e.leave.from && e.status === 'نشط';
  }).sort(function(a,b){
    return a.leave.from < b.leave.from ? 1 : -1;
  });
  var h = vh('الإجازات والانقطاعات',
    'تسجيل إجازة لطالب يوقف التنبيهات عن غيابه',
    W('<button type="button" class="btn pri" data-act="markLeave">'+ico('plus')+'تسجيل إجازة</button>'));
  if(!rows.length){
    return h + emptyBox('لا توجد إجازات',
      'كل الطلاب النشطين في انتظام. عند تسجيل إجازة، يظهر هنا.',
      W('<button type="button" class="btn pri" data-act="markLeave">تسجيل إجازة</button>'));
  }
  h += tbl([
    {h:'الطالب', f:function(e){
      return '<button type="button" class="linkb" data-act="profile" data-id="'+esc(e.studentId)+'">'+
        esc(sName(e.studentId))+'</button>';
    }},
    {h:'من', f:function(e){ return esc(e.leave.from); }},
    {h:'إلى', f:function(e){ return esc(e.leave.to || '—'); }},
    {h:'السبب', f:function(e){ return esc(e.leave.reason || '—'); }},
    {h:'', a:1, f:function(e){
      return W('<button type="button" class="ibtn" data-act="endLeave" data-e="'+esc(e.id)+'" aria-label="إنهاء الإجازة">'+ico('check')+'</button>');
    }}
  ], rows);
  return h;
}
VIEWS.leaves = vLeaves;
/* ============================================================
   leaveForm — تسجيل إجازة
   ============================================================ */
ACT.markLeave = function(pre){
  if(!canWrite()) return;
  var preE = (pre && pre.e) || '';
  var Y = curYear();
  var ens = S.enrollments.filter(function(e){
    return e.year === Y && e.status === 'نشط' && !e.leave;
  }).sort(function(a,b){ return sName(a.studentId) < sName(b.studentId) ? -1 : 1; });
  if(!ens.length){ toast('لا يوجد طلاب نشطون بلا إجازة.'); return; }
  M.push({
    title:'تسجيل إجازة',
    values:{enrollmentId: preE, from: today(), to:'', reason:''},
    fields:[
      {k:'enrollmentId', l:'الطالب', t:'select', req:1, full:1,
        o:[['','اختر الطالب…']].concat(
          ens.map(function(e){ return [e.id, enLabel(e)]; })
        )},
      {k:'from', l:'من تاريخ', t:'date', req:1},
      {k:'to', l:'إلى تاريخ (اختياري)', t:'date'},
      {k:'reason', l:'السبب', full:1}
    ],
    submit:function(x){
      if(!x.enrollmentId) return 'اختر الطالب.';
      if(!x.from) return 'أدخل تاريخ البداية.';
      if(x.to && x.to < x.from) return 'تاريخ النهاية قبل البداية.';
      var e = find('enrollments', x.enrollmentId);
      if(!e) return 'التسجيل غير موجود.';
      var data = Object.assign({}, e, {
        leave:{
          from: x.from,
          to: x.to || '',
          reason: String(x.reason||'').trim(),
          markedAt: today()
        }
      });
      delete data.id;
      return Data.put('enrollments', e.id, data).then(function(){
        toast('سُجّلت الإجازة');
      });
    }
  });
};
ACT.endLeave = function(d){
  if(!canWrite()) return;
  var e = find('enrollments', d.e);
  if(!e || !e.leave) return;
  confirmBox('إنهاء الإجازة',
    'سينتهي وضع الإجازة ويعود الطالب للنشاط العادي.',
    'إنهاء',
    function(){
      var data = Object.assign({}, e);
      delete data.leave;
      delete data.id;
      Data.put('enrollments', e.id, data).then(function(){
        toast('انتهت الإجازة');
      },function(er){ toast(errMsg(er)); });
    });
};
ACT.markLeaveFor = function(d){ if(S.modals.length){S.modals=[];M.draw();} ACT.markLeave({e:d.e}); };
/* ============================================================
   استثناء الإجازة من التنبيهات (تعديل msgQueue)
   ============================================================ */
var _origMsgQueue = msgQueue;
msgQueue = function(){
  var items = _origMsgQueue();
  // فلترة الغياب: تجاهل الطلاب في إجازة
  var Y = curYear();
  var onLeave = {};
  S.enrollments.forEach(function(e){
    if(e.leave && e.leave.from && e.leave.from <= today() &&
       (!e.leave.to || e.leave.to >= today())){
      onLeave[e.studentId] = true;
    }
  });
  return items.filter(function(it){
    if(it.kind !== 'غياب') return true;
    // it.key = 'absent_YYYY-MM-DD_SID'
    var m = /^absent_[^_]+_(.+)$/.exec(it.key);
    if(!m) return true;
    return !onLeave[m[1]];
  });
};
/* ============================================================
   عرض التاريخ الهجري في الملف
   ============================================================ */
var _origProfileExtra = (typeof profileExtra === 'function') ? profileExtra : null;
if(_origProfileExtra){
  profileExtra = function(sid){
    var h = _origProfileExtra(sid);
    var e = S.enrollments.filter(function(x){
      return x.studentId === sid && x.year === curYear() && x.status === 'نشط';
    })[0];
    if(e && e.leave && e.leave.from){
      var leave = '<div class="pill warn">إجازة من '+esc(e.leave.from)+(e.leave.to?' إلى '+esc(e.leave.to):'')+'</div>';
      return leave + h;
    }
    return h;
  };
}
/* ============================================================
   تحديث hijriBadge تلقائيًا
   ============================================================ */
var _origRender_p18 = render;
render = function(){
  _origRender_p18.apply(this, arguments);
  updateHijriBadge();
};
// ✅ نهاية الجزء 18 من 20 (بعد التحقق)
             // [الجزء 19: الاختبارات القرآنية + التنبؤ بالانقطاع + مقارنة المراكز]
/* ============================================================
   vExams — صفحة الاختبارات القرآنية
   ============================================================ */
function vExams(){
  var q = (S.ui.exq || '').trim().toLowerCase();
  var exType = S.ui.extype || '';
  var rows = S.exams.filter(function(e){
    if(exType && e.type !== exType) return false;
    if(!q) return true;
    var s = D.sMap[e.studentId];
    return s && (s.name + ' ' + s.no).toLowerCase().indexOf(q) >= 0;
  }).sort(function(a, b){
    return a.date < b.date ? 1 : a.date > b.date ? -1 : (num(b.ts) - num(a.ts));
  });
  var h = vh('الاختبارات القرآنية',
    'اختبارات قصيرة (تفسير/تجويد/حفظ) للطلاب، تُحتسب نقاطها تلقائياً',
    W('<button type="button" class="btn pri" data-act="newQExam">'+ico('plus')+'اختبار جديد</button>'));
  h += '<div class="filters">'+
    '<input id="exq" type="search" data-bind="exq" value="'+esc(S.ui.exq||'')+'" placeholder="بحث باسم الطالب" aria-label="بحث">'+
    '<select id="extype" data-bind="extype">'+
      selOpts([
        ['quiz','اختبار قصير'],
        ['mid','نصف الفصل'],
        ['final','نهائي'],
        ['review','مراجعة']
      ], exType, 'كل الأنواع')+
    '</select>'+
  '</div>';
  if(!rows.length){
    return h + emptyBox('لا توجد اختبارات',
      'سجّل أول اختبار قرآني (تفسير/تجويد/حفظ). يُحتسب تلقائياً في نقاط الطالب.',
      W('<button type="button" class="btn pri" data-act="newQExam">اختبار جديد</button>'));
  }
  h += tbl([
    {h:'التاريخ', f:function(e){return esc(e.date);}},
    {h:'الطالب', f:function(e){
      return '<button type="button" class="linkb" data-act="profile" data-id="'+esc(e.studentId)+'">'+
        esc(sName(e.studentId))+'</button>';
    }},
    {h:'النوع', f:function(e){
      return esc(EXAM_TYPES[e.type] || e.type);
    }},
    {h:'الموضوع', f:function(e){return esc(e.subject || '—');}},
    {h:'العلامة', n:1, f:function(e){
      var pct = Math.round(num(e.score) / (num(e.max) || 100) * 100);
      return '<b>'+fmt(e.score)+' / '+fmt(e.max)+'</b><span class="sub">'+pct+'%</span>';
    }},
    {h:'', a:1, f:function(e){
      return W('<button type="button" class="ibtn" data-act="delQExam" data-id="'+e.id+'" aria-label="حذف">'+ico('trash')+'</button>');
    }}
  ], rows.slice(0, LIMIT)) + limitNote(rows.length);
  return h;
}
VIEWS.exams = vExams;
/* ============================================================
   qExamForm — إضافة اختبار قرآني
   ============================================================ */
function qExamForm(sid){
  if(myRole()==='teacher'){toast('غير متاح للمعلم.');return;}
  var opts = [['','اختر الطالب…']].concat(
    S.students.filter(function(s){ return s.status === 'مقبول'; })
      .sort(function(a, b){ return a.name < b.name ? -1 : 1; })
      .map(function(s){ return [s.id, s.no + ' — ' + s.name]; })
  );
  M.push({
    title: 'اختبار قرآني جديد',
    values: {studentId: sid || '', type:'quiz', date: today(), max:100, score:''},
    fields: [
      {k:'studentId', l:'الطالب', t:'select', req:1, full:1, o:opts},
      {k:'type', l:'نوع الاختبار', t:'select', o:[
        ['quiz','اختبار قصير'],
        ['mid','نصف الفصل'],
        ['final','نهائي'],
        ['review','مراجعة']
      ]},
      {k:'subject', l:'الموضوع (سورة/جزء/باب)'},
      {k:'score', l:'العلامة', t:'number', req:1, min:0},
      {k:'max', l:'من', t:'number', req:1, def:100},
      {k:'date', l:'التاريخ', t:'date', req:1},
      {k:'note', l:'ملاحظات', t:'textarea', full:1}
    ],
    submit: function(x){
      if(!x.studentId) return 'اختر الطالب.';
      var sc = num(x.score), mx = num(x.max);
      if(mx <= 0) return 'أدخل العلامة العظمى.';
      if(sc > mx) return 'العلامة أكبر من العلامة العظمى.';
      var data = {
        studentId: x.studentId,
        type: x.type,
        subject: String(x.subject || '').trim(),
        score: sc,
        max: mx,
        date: x.date,
        note: String(x.note || '').trim(),
        createdBy: SB.user ? SB.user.id : 'local',
        ts: Date.now()
      };
      return Data.put('exams', uid(), data).then(function(){
        /* احتساب في نقاط الطالب */
        return saveProg(x.studentId, function(p){
          p.exams = p.exams || [];
          p.exams.push({
            id: uid(),
            d: x.date,
            title: (EXAM_TYPES[x.type] || 'اختبار') + (x.subject ? ' — ' + x.subject : ''),
            mark: sc,
            max: mx,
            ts: Date.now(),
            source: 'exam'
          });
        });
      }).then(function(){
        toast('سُجّل الاختبار وأُضيف لنقاط الطالب');
      });
    }
  });
}
ACT.newQExam = function(d){
  if(!canWrite()) return;
  qExamForm(d && d.s);
};
ACT.delQExam = function(d){
  if(!canWrite()) return;
  var e = S.exams.find(function(x){ return x.id === d.id; });
  if(!e) return;
  confirmBox('حذف الاختبار',
    'سيُحذف الاختبار نهائياً (تبقى النقاط المضافة في سجل الطالب).',
    'حذف',
    function(){
      Data.del('exams', e.id).then(function(){
        toast('حُذف');
      }, function(er){ toast(errMsg(er)); });
    });
};
/* ============================================================
   computeInactivityRisk — التنبؤ بالانقطاع
   ============================================================ */
function computeInactivityRisk(){
  var Y = curYear();
  var now = Date.now();
  var risks = [];
  S.enrollments.filter(function(e){
    return e.year === Y && e.status === 'نشط' && !e.leave;
  }).forEach(function(e){
    var sid = e.studentId;
    var s = D.sMap[sid];
    if(!s) return;
    var pt = pointsOf(sid, '', '');
    var tot = pt.p + pt.l + pt.a;
    var attRate = tot ? Math.round(pt.p / tot * 100) : 0;
    var last = lastOf(sid);
    var lastSeen = last.read ? new Date(last.read.d).getTime() : 0;
    var daysSinceRec = lastSeen ? Math.floor((now - lastSeen) / 86400000) : 999;
    var lastSession = S.sessions.filter(function(x){
      return x.date && x.teacherId === e.teacherId &&
        x.status === 'تمت' && x.date <= today();
    }).sort(function(a, b){ return a.date < b.date ? 1 : -1; })[0];
    var daysSinceSess = lastSession
      ? Math.floor((now - new Date(lastSession.date).getTime()) / 86400000)
      : 999;
    var score = 0;
    if(daysSinceRec > 14) score += 3;
    else if(daysSinceRec > 7) score += 2;
    else if(daysSinceRec > 3) score += 1;
    if(attRate < 50) score += 3;
    else if(attRate < 70) score += 2;
    else if(attRate < 85) score += 1;
    if(daysSinceSess > 14) score += 2;
    else if(daysSinceSess > 7) score += 1;
    if(pt.total < 10) score += 1;
    if(score >= 5){
      risks.push({
        sid: sid,
        name: s.name,
        no: s.no,
        score: score,
        attRate: attRate,
        daysSinceRec: daysSinceRec,
        daysSinceSess: daysSinceSess,
        enrolled: e.id,
        reasons: [
          daysSinceRec > 7 ? 'لا تسميع منذ '+daysSinceRec+' يوم' : '',
          attRate < 70 ? 'نسبة حضور منخفضة ('+attRate+'%)' : '',
          daysSinceSess > 7 ? 'لا حصة له منذ '+daysSinceSess+' يوم' : '',
          pt.total < 10 ? 'نقاط منخفضة ('+fmt(pt.total)+')' : ''
        ].filter(Boolean)
      });
    }
  });
  risks.sort(function(a, b){ return b.score - a.score; });
  return risks;
}
/* ============================================================
   vInsights — صفحة التنبؤ بالانقطاع
   ============================================================ */
function vInsights(){
  var risks = computeInactivityRisk();
  var high = risks.filter(function(r){ return r.score >= 7; });
  var mid = risks.filter(function(r){ return r.score >= 5 && r.score < 7; });
  var h = vh('التنبؤ بالانقطاع',
    'طلاب في خطر بناءً على الحضور والتسميع والنقاط',
    risks.length && canWrite()
      ? '<button type="button" class="btn" data-act="notifyAtRisk">إرسال تنبيهات لأولياء الأمور</button>'
      : '');
  if(!risks.length){
    return h + emptyBox('لا يوجد طلاب في خطر',
      'كل الطلاب المنتظمين بخير. تُحدَّث هذه الصفحة تلقائياً عند تسجيل الحضور والتسميع.','');
  }
  h += '<div class="kpis">'+
    '<div class="kpi"><small>خطر مرتفع</small><b style="color:var(--bad)">'+high.length+'</b></div>'+
    '<div class="kpi"><small>خطر متوسط</small><b style="color:var(--amber)">'+mid.length+'</b></div>'+
    '<div class="kpi"><small>إجمالي</small><b>'+risks.length+'</b></div>'+
  '</div>';
  h += '<div class="card"><h2>الطلاب المعرّضون للانقطاع</h2>'+
    '<div class="list">'+risks.slice(0, 50).map(function(r){
      var cls = r.score >= 7 ? 'bad' : 'warn';
      return '<div class="li">'+
        '<div style="min-width:0">'+
          '<button type="button" class="linkb" data-act="profile" data-id="'+esc(r.sid)+'">'+esc(r.name)+'</button>'+
          ' <span class="pill '+cls+'">خطر '+r.score+'</span>'+
          '<small>'+esc(r.reasons.join(' · '))+'</small>'+
        '</div>'+
        W('<button type="button" class="btn sm" data-act="riskActions" data-sid="'+esc(r.sid)+'" data-e="'+esc(r.enrolled)+'">إجراء</button>')+
      '</div>';
    }).join('')+'</div>'+
  '</div>';
  return h;
}
VIEWS.insights = vInsights;
ACT.riskActions = function(d){
  var s = D.sMap[d.sid];
  if(!s) return;
  var link = waLink(phoneOfS(s),
    'السلام عليكم ولي أمر الطالب ' + s.name + '، نودّ الاطمئنان على ابنكم ونتطلّع لزيارته للحلقة قريباً. ' + S.settings.institution);
  M.push({
    title:'إجراءات — '+s.name,
    body: function(){
      return '<div class="btns">'+
        (link ? '<a class="btn pri" href="'+esc(link)+'" target="_blank" rel="noopener">'+ico('wa')+'مراسلة ولي الأمر</a>' : '')+
        '<button type="button" class="btn" data-act="profile" data-id="'+esc(d.sid)+'">فتح الملف</button>'+
        '<button type="button" class="btn" data-act="markLeaveFor" data-sid="'+esc(d.sid)+'" data-e="'+esc(d.e)+'">تسجيل إجازة</button>'+
      '</div>';
    }
  });
};
ACT.notifyAtRisk = function(){
  if(!canWrite()) return;
  var risks = computeInactivityRisk();
  var withPhone = risks.filter(function(r){
    var s = D.sMap[r.sid];
    return s && phoneOfS(s);
  });
  if(!withPhone.length){ toast('لا يوجد طلاب بأرقام هواتف.'); return; }
  confirmBox('إرسال تنبيهات',
    'سيتم فتح واتساب لكل طالب في القائمة (بهاتف ولي الأمر). متابعة؟',
    'متابعة',
    function(){
      S.ui.riskList = withPhone;
      S.ui.riskIndex = 0;
      openNextRiskWa();
    });
};
function openNextRiskWa(){
  var list = S.ui.riskList || [];
  var i = S.ui.riskIndex || 0;
  if(i >= list.length){
    toast('انتهت القائمة ('+list.length+' طالب)');
    S.ui.riskList = null;
    return;
  }
  var r = list[i];
  var s = D.sMap[r.sid];
  var text = 'السلام عليكم ولي أمر الطالب ' + s.name + '، نودّ الاطمئنان على ابنكم ونتطلّع لزيارة الحلقة قريباً. ' + S.settings.institution;
  var link = waLink(phoneOfS(s), text);
  if(link) window.open(link, '_blank', 'noopener');
  S.ui.riskIndex = i + 1;
  setTimeout(openNextRiskWa, 500);
}
/* ============================================================
   vCompare — مقارنة المراكز
   ============================================================ */
function vCompare(){
  if(!isAtLeast(4)){
    return '<div class="card"><p class="note">مقارنة المراكز متاحة لمدير المنطقة والمدير العام فقط.</p></div>';
  }
  var Y = curYear();
  var todayDate = today();
  var centersData = S.centers.map(function(c){
    var cs = computeCenterStats(c.id);
    var en = S.enrollments.filter(function(e){
      return e.centerId === c.id && e.year === Y && e.status === 'نشط';
    });
    var sids = {};
    en.forEach(function(e){ sids[e.studentId] = true; });
    var totalP = 0, totalA = 0, pointsSum = 0, recCount = 0;
    Object.keys(sids).forEach(function(sid){
      var pt = pointsOf(sid, '', '');
      totalP += pt.p;
      totalA += pt.p + pt.l + pt.a;
      pointsSum += pt.total;
      var mm = memoOf(sid);
      recCount += mm.count;
    });
    var attRate = totalA ? Math.round(totalP / totalA * 100) : null;
    var avgPoints = en.length ? Math.round(pointsSum / en.length) : 0;
    var teacherScores = S.teachers.filter(function(t){ return t.centerId === c.id; })
      .map(function(t){ return tStats(t.id).avg; })
      .filter(function(x){ return x != null; });
    var avgTeacher = teacherScores.length
      ? Math.round(teacherScores.reduce(function(a,b){ return a+b; },0) / teacherScores.length)
      : null;
    return {
      center: c,
      students: cs.students,
      teachers: cs.teachers,
      halaqat: cs.halaqat,
      attRate: attRate,
      avgPoints: avgPoints,
      totalRec: recCount,
      avgTeacher: avgTeacher
    };
  }).sort(function(a, b){
    return (b.avgPoints || 0) - (a.avgPoints || 0);
  });
  var h = vh('مقارنة المراكز',
    'السنة '+Y+' · مرتّبة حسب متوسط النقاط للطالب');
  if(!centersData.length){
    return h + emptyBox('لا توجد مراكز','أضف مراكز أولاً من صفحة «المراكز والحلقات».','');
  }
  h += tbl([
    {h:'#', f:function(d){
      var i = centersData.indexOf(d);
      return '<span class="rk t'+(i<3?i+1:'')+'">'+(i+1)+'</span>';
    }},
    {h:'المركز', f:function(d){ return esc(d.center.name); }},
    {h:'الطلاب', n:1, f:function(d){ return d.students; }},
    {h:'المعلمون', n:1, f:function(d){ return d.teachers; }},
    {h:'الحلقات', n:1, f:function(d){ return d.halaqat; }},
    {h:'نسبة الحضور', n:1, f:function(d){
      return d.attRate == null ? '—' : '<b>'+d.attRate+'%</b>';
    }},
    {h:'متوسط النقاط', n:1, f:function(d){
      return '<b>'+fmt(d.avgPoints)+'</b>';
    }},
    {h:'صفحات محفوظة', n:1, f:function(d){ return fmt(d.totalRec); }},
    {h:'تقييم المعلمين', n:1, f:function(d){
      return d.avgTeacher == null ? '—' : d.avgTeacher+'%';
    }}
  ], centersData);
  /* مخطط مرسوم */
  var maxPts = Math.max.apply(null, [1].concat(centersData.map(function(d){ return d.avgPoints; })));
  h += '<div class="card" style="margin-top:14px"><h2>الترتيب البصري</h2>'+
    stackBars(
      centersData.map(function(d){
        return {label:d.center.name, vals:[d.avgPoints], total:fmt(d.avgPoints), detail:'نقطة/طالب'};
      }),
      [{n:'متوسط النقاط', c:'c-a'}]
    )+
  '</div>';
  return h;
}
VIEWS.compare = vCompare;
/* ============================================================
   إضافة الصفحات إلى القائمة الجانبية
   ============================================================ */
(function(){
  function insertAfter(afterId, item){
    var idx = NAV.map(function(n){ return n[0]; }).indexOf(afterId);
    if(idx < 0) return;
    if(NAV.some(function(n){ return n[0] === item[0]; })) return;
    NAV.splice(idx + 1, 0, item);
  }
  insertAfter('points', ['exams','الاختبارات القرآنية','الاختبارات','cert','الحلقة والتعليم']);
  insertAfter('rep', ['insights','التنبؤ بالانقطاع','الإنذارات','warn','التقارير']);
  insertAfter('insights', ['compare','مقارنة المراكز','المقارنة','rep','التقارير']);
  insertAfter('sessions', ['week','الجدول الأسبوعي','الجدول','sess','الحلقة والتعليم']);
  insertAfter('students', ['leaves','الإجازات','الإجازات','att','الإدارة']);
})();
// ✅ نهاية الجزء 19 من 20 (بعد التحقق)
             // [الجزء 20: الصوتيات + التلاوات + boot النهائي + إغلاق]
