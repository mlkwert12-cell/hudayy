/* ============================================================
   sg — تنسيق رقم بإشارة
   ============================================================ */
function sg(n){
  n = num(n);
  return (n > 0 ? '+' : '') + n;
}
/* ============================================================
   vAtt — الحضور المستقل (للمشرف)
   ============================================================ */
function vAtt(){
  var date = S.ui.adate || today();
  var Y = curYear();
  var ast = S.ui.ast || '';
  var asec = S.ui.asec || '';
  var ash = S.ui.ash || '';
  var atc = S.ui.atc || '';
  var rows = S.enrollments.filter(function(e){
    if(e.year !== Y || e.status !== 'نشط') return false;
    if(ast && e.stage !== ast) return false;
    if(asec && e.section !== asec) return false;
    if(ash && e.shift !== ash) return false;
    if(atc && e.teacherId !== atc) return false;
    return true;
  }).sort(byName);
  var marks = D.att[date] || {};
  var c = {p:0, l:0, a:0, u:0};
  rows.forEach(function(e){
    var m = marks[e.studentId];
    if(m) c[m]++; else c.u++;
  });
  var h = vh('الحضور',
    'حاضر / متأخر / غائب · '+esc(date),
    W('<button type="button" class="btn pri" data-act="allPresent">'+ico('att')+'تسجيل الكل حضور</button>'));
  h += '<div class="filters">'+
    '<input id="adate" type="date" data-bind="adate" value="'+esc(date)+'" aria-label="التاريخ">'+
    '<select id="ast" data-bind="ast">'+selOpts(stageList(), ast, 'كل المراحل')+'</select>'+
    '<select id="asec" data-bind="asec">'+selOpts(S.settings.sections, asec, 'كل الأقسام')+'</select>'+
    '<select id="ash" data-bind="ash">'+selOpts(SHIFTS, ash, 'الكل')+'</select>'+
    (S.teachers.length ?
      '<select id="atc" data-bind="atc">'+selOpts(S.teachers.map(function(t){return [t.id, t.name];}), atc, 'كل المعلمين')+'</select>' : '')+
  '</div>';
  h += '<div class="sumpills">'+
    '<span class="pill good">حاضر '+c.p+'</span>'+
    '<span class="pill warn">متأخر '+c.l+'</span>'+
    '<span class="pill bad">غائب '+c.a+'</span>'+
    '<span class="pill">غير محدد '+c.u+'</span>'+
  '</div>';
  if(!rows.length){
    return h + emptyBox('لا يوجد طلاب', 'سجّل طلاباً في السنة الحالية أو غيّر الفلاتر.', '');
  }
  h += '<div class="alist">';
  rows.forEach(function(e){
    var m = marks[e.studentId];
    h += '<div class="arow">'+
      '<div>'+
        '<button type="button" class="linkb" data-act="profile" data-id="'+esc(e.studentId)+'">'+esc(sName(e.studentId))+'</button>'+
        '<small>'+esc(e.stage+' '+e.section+' · '+e.shift+(e.teacherId?' · '+tName(e.teacherId):''))+'</small>'+
      '</div>'+
      '<div class="seg3">'+
        Object.keys(ATT).map(function(k){
          return '<button type="button" class="s-'+k+'" data-act="attMark" data-sid="'+esc(e.studentId)+'" data-st="'+k+'" aria-pressed="'+(m===k)+'"'+(canWrite()?'':' disabled')+'>'+ATT[k]+'</button>';
        }).join('')+
      '</div>'+
    '</div>';
  });
  h += '</div>';
  return h;
}
VIEWS.att = vAtt;
ACT.attMark = function(d){
  if(!canWrite()) return;
  var m = {};
  m[d.sid] = d.st;
  Data.mergeMarks('attendance', S.ui.adate || today(), m)
    .catch(function(e){toast(errMsg(e));});
};
ACT.allPresent = function(){
  if(!canWrite()) return;
  var date = S.ui.adate || today();
  var Y = curYear();
  var ast = S.ui.ast || '';
  var asec = S.ui.asec || '';
  var ash = S.ui.ash || '';
  var atc = S.ui.atc || '';
  var rows = S.enrollments.filter(function(e){
    if(e.year !== Y || e.status !== 'نشط') return false;
    if(ast && e.stage !== ast) return false;
    if(asec && e.section !== asec) return false;
    if(ash && e.shift !== ash) return false;
    if(atc && e.teacherId !== atc) return false;
    return true;
  });
  if(!rows.length){toast('لا يوجد طلاب.');return;}
  var m = {};
  rows.forEach(function(e){m[e.studentId] = 'p';});
  Data.mergeMarks('attendance', date, m)
    .then(function(){toast('سُجّل '+rows.length+' طالب حاضراً');},function(e){toast(errMsg(e));});
};
/* ============================================================
   vPoints — قائمة النقاط
   ============================================================ */
function pointsPeriodRange(){
  var k = S.ui.ppd || 'all';
  var t = today();
  if(k === 'week'){
    var d = new Date(); d.setDate(d.getDate() - 7);
    return {f:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()), t:t, label:'آخر أسبوع'};
  }
  if(k === 'month'){
    return {f:t.slice(0,8)+'01', t:t, label:'هذا الشهر'};
  }
  return {f:'', t:'', label:'كل الفترة'};
}
function vPoints(){
  var pr = pointsPeriodRange();
  var q = (S.ui.pq || '').trim().toLowerCase();
  var pst = S.ui.pst || '';
  var psh = S.ui.psh || '';
  var rows = leaderRows(pr.f, pr.t, function(e){
    if(pst && e.stage !== pst) return false;
    if(psh && e.shift !== psh) return false;
    return true;
  }).filter(function(r){
    if(!q) return true;
    return (r.name + ' ' + r.no).toLowerCase().indexOf(q) >= 0;
  });
  var mx = Math.max.apply(null, [1].concat(rows.map(function(r){return r.pt.total;})));
  var h = vh('النقاط',
    'حضور + تسميع + اختبارات + إضافات · '+esc(pr.label),
    W('<button type="button" class="btn" data-act="newExam">'+ico('plus')+'درجة اختبار</button>'+
      '<button type="button" class="btn pri" data-act="newPoints">'+ico('plus')+'إضافة نقاط</button>'));
  h += '<div class="filters">'+
    '<input id="pq" type="search" data-bind="pq" value="'+esc(S.ui.pq||'')+'" placeholder="بحث بالاسم" aria-label="بحث">'+
    '<select id="ppd" data-bind="ppd">'+
      selOpts([['all','كل الفترة'],['month','هذا الشهر'],['week','آخر أسبوع']], S.ui.ppd || 'all')+
    '</select>'+
    '<select id="pst" data-bind="pst">'+selOpts(stageList(), pst, 'كل المراحل')+'</select>'+
    '<select id="psh" data-bind="psh">'+selOpts(SHIFTS, psh, 'الكل')+'</select>'+
  '</div>';
  if(!rows.length){
    return h + emptyBox('لا توجد بيانات', 'سجّل حضوراً أو تسميعاً أو اختبارات لتظهر النقاط.', '');
  }
  function cell(v){
    return '<span class="v '+(v>0?'pos':v<0?'neg':'')+'">'+sg(v)+'</span>';
  }
  h += tbl([
    {h:'#', f:function(r){
      var i = rows.indexOf(r);
      return '<span class="rk t'+(i<3?i+1:'')+'">'+(i+1)+'</span>';
    }},
    {h:'الطالب', f:function(r){
      return '<button type="button" class="linkb" data-act="pointsOf" data-id="'+r.sid+'">'+esc(r.name)+'</button>'+
        '<span class="sub">'+esc(r.e.stage+' '+r.e.section+' · '+r.e.shift)+'</span>';
    }},
    {h:'حضور', n:1, f:function(r){return cell(r.pt.att);}},
    {h:'تسميع', n:1, f:function(r){return cell(r.pt.rec);}},
    {h:'اختبارات', n:1, f:function(r){return cell(r.pt.exam);}},
    {h:'إضافات', n:1, f:function(r){return cell(r.pt.add);}},
    {h:'مكافأة', n:1, f:function(r){return cell(r.pt.streak);}},
    {h:'المجموع', n:1, f:function(r){
      return '<b>'+fmt(r.pt.total)+'</b>'+
        '<div class="pbar"><i style="width:'+Math.max(0, r.pt.total/mx*100)+'%"></i></div>';
    }}
  ], rows.slice(0, LIMIT)) + limitNote(rows.length);
  return h;
}
VIEWS.points = vPoints;
/* ============================================================
   openPoints — تفصيل نقاط طالب
   ============================================================ */
function openPoints(sid){
  M.push({
    title: function(){return 'نقاط '+sName(sid);},
    live: 1,
    wide: 1,
    body: function(){
      var s = D.sMap[sid];
      if(!s) return '<p class="note">الطالب غير موجود.</p>';
      var pt = pointsOf(sid, '', '');
      var R = rules();
      var p = D.pg[sid] || {};
      var badges = computeBadges(sid);
      var items = [
        ['الحضور', pt.att, pt.p+' حضور · '+pt.l+' تأخر · '+pt.a+' غياب'],
        ['التسميع', pt.rec, pt.nRec+' تسميعة'],
        ['الاختبارات والمذاكرات', pt.exam, pt.nExam+' اختبار'],
        ['إضافات المعلم', pt.add, pt.nAdd+' إضافة'],
        ['مكافأة الحضور المتواصل', pt.streak, Math.round(pt.streak / (num(R.streakBonus)||1))+' مكافأة · كل '+R.streakDays+' حصة']
      ];
      var mx = Math.max.apply(null, [1].concat(items.map(function(i){return Math.abs(i[1]);})));
      var exams = (p.exams || []).slice().sort(function(a,b){return a.d < b.d ? 1 : -1;});
      var adds = (p.adds || []).slice().sort(function(a,b){return a.d < b.d ? 1 : -1;});
      var h = '<div class="mh2">'+
        '<div><span class="note">رقم '+esc(s.no)+'</span></div>'+
        '<div class="btns">'+
          W('<button type="button" class="btn sm" data-act="newExam" data-s="'+esc(sid)+'">'+ico('plus')+'درجة اختبار</button>'+
            '<button type="button" class="btn sm pri" data-act="newPoints" data-s="'+esc(sid)+'">'+ico('plus')+'إضافة نقاط</button>')+
        '</div>'+
      '</div>';
      h += '<div class="sumrow">'+
        '<div><small>المجموع</small><b>'+fmt(pt.total)+'</b></div>'+
        '<div><small>الحضور</small><b>'+fmt(pt.att + pt.streak)+'</b></div>'+
        '<div><small>التسميع والاختبارات</small><b>'+fmt(pt.rec + pt.exam + pt.add)+'</b></div>'+
      '</div>';
      h += items.map(function(i){
        return '<div class="bdrow">'+
          '<div>'+i[0]+'<small>'+esc(i[2])+'</small></div>'+
          '<div class="pbar"><i style="width:'+(Math.abs(i[1])/mx*100)+'%;background:'+(i[1]<0?'var(--bad)':'var(--accent)')+'"></i></div>'+
          '<div class="v '+(i[1]>0?'pos':i[1]<0?'neg':'')+'">'+sg(i[1])+'</div>'+
        '</div>';
      }).join('');
      if(badges.length){
        h += '<div><h3 style="margin-bottom:6px">الشارات ('+badges.length+')</h3>'+
          '<div class="badge-grid">'+badges.map(function(b){
            return '<div class="badge-card"'+(b.gold?' style="border-color:var(--amber);background:var(--amber-soft)"':'')+'>'+
              '<svg viewBox="0 0 24 24">'+(IC[b.icon||'badge'])+'</svg>'+
              '<b>'+esc(b.title)+'</b>'+
              '<small>'+esc(b.desc||'')+'</small>'+
            '</div>';
          }).join('')+'</div></div>';
      }
      h += '<div><h3 style="margin-bottom:6px">الاختبارات والمذاكرات</h3>';
      if(exams.length){
        h += '<div class="list">'+exams.map(function(e){
          return '<div class="li">'+
            '<div>'+esc(e.title)+'<small>'+esc(e.d)+' · '+fmt(e.mark)+' من '+fmt(e.max)+'</small></div>'+
            '<div class="amt">'+
              sg(Math.round(num(e.mark)/(num(e.max)||100)*100*num(R.examFactor)))+
              W(' <button type="button" class="ibtn" data-act="delExam" data-s="'+esc(sid)+'" data-id="'+e.id+'" aria-label="حذف">'+ico('trash')+'</button>')+
            '</div>'+
          '</div>';
        }).join('')+'</div>';
      } else {
        h += '<p class="note">لا توجد درجات اختبارات.</p>';
      }
      h += '</div>';
      h += '<div><h3 style="margin-bottom:6px">إضافات المعلم</h3>';
      if(adds.length){
        h += '<div class="list">'+adds.map(function(e){
          return '<div class="li">'+
            '<div>'+esc(e.reason || 'إضافة نقاط')+'<small>'+esc(e.d)+'</small></div>'+
            '<div class="amt">' + sg(e.points) +
              W(' <button type="button" class="ibtn" data-act="delAdd" data-s="'+esc(sid)+'" data-id="'+e.id+'" aria-label="حذف">'+ico('trash')+'</button>')+
            '</div>'+
          '</div>';
        }).join('')+'</div>';
      } else {
        h += '<p class="note">لا توجد إضافات.</p>';
      }
      h += '</div>';
      return h;
    }
  });
}
ACT.pointsOf = function(d){ openPoints(d.id); };
/* ============================================================
   pointsForm — إضافة نقاط
   ============================================================ */
function pointsForm(sid){
  M.push({
    title: 'إضافة نقاط',
    values: {studentId: sid || '', d: today()},
    fields: [
      {k:'studentId', l:'الطالب', t:'select', req:1, full:1,
        o:[['','اختر الطالب…']].concat(S.students.filter(function(s){return s.status === 'مقبول';})
          .sort(function(a,b){return a.name<b.name?-1:1;})
          .map(function(s){return [s.id, s.no + ' — ' + s.name];}))},
      {k:'points', l:'النقاط (سالبة للخصم)', t:'number', req:1, min:-1000},
      {k:'d', l:'التاريخ', t:'date', req:1},
      {k:'reason', l:'السبب', full:1, req:1}
    ],
    submit: function(x){
      if(!x.studentId) return 'اختر الطالب.';
      var pts = num(x.points);
      if(!pts) return 'أدخل عدد النقاط.';
      return saveProg(x.studentId, function(p){
        p.adds.push({
          id:uid(),
          d:x.d,
          points:pts,
          reason:String(x.reason||'').trim(),
          ts:Date.now()
        });
      }).then(function(){toast('أُضيفت النقاط');});
    }
  });
}
ACT.newPoints = function(d){if(canWrite()) pointsForm(d && d.s);};
/* ============================================================
   examForm — إضافة درجة اختبار
   ============================================================ */
function examForm(sid){
  M.push({
    title: 'درجة اختبار أو مذاكرة',
    values: {studentId: sid || '', max:100, d: today()},
    fields: [
      {k:'studentId', l:'الطالب', t:'select', req:1, full:1,
        o:[['','اختر الطالب…']].concat(S.students.filter(function(s){return s.status === 'مقبول';})
          .sort(function(a,b){return a.name<b.name?-1:1;})
          .map(function(s){return [s.id, s.no + ' — ' + s.name];}))},
      {k:'title', l:'عنوان الاختبار', req:1, full:1},
      {k:'mark', l:'العلامة', t:'number', req:1},
      {k:'max', l:'من', t:'number', req:1},
      {k:'d', l:'التاريخ', t:'date', req:1, full:1}
    ],
    submit: function(x){
      if(!x.studentId) return 'اختر الطالب.';
      var mk = num(x.mark), mx = num(x.max);
      if(mx <= 0) return 'أدخل العلامة العظمى.';
      if(mk > mx) return 'العلامة أكبر من العلامة العظمى.';
      return saveProg(x.studentId, function(p){
        p.exams.push({
          id:uid(),
          d:x.d,
          title:String(x.title||'').trim(),
          mark:mk,
          max:mx,
          ts:Date.now()
        });
      }).then(function(){toast('سُجّلت الدرجة');});
    }
  });
}
ACT.newExam = function(d){if(myRole()==='teacher'){toast('غير متاح للمعلم.');return;}if(canWrite()) examForm(d && d.s);};
/* ============================================================
   delExam / delAdd
   ============================================================ */
ACT.delExam = function(d){
  if(!canWrite()) return;
  saveProg(d.s, function(p){
    p.exams = p.exams.filter(function(e){return e.id !== d.id;});
  }).then(function(){toast('حُذفت');},function(e){toast(errMsg(e));});
};
ACT.delAdd = function(d){
  if(!canWrite()) return;
  saveProg(d.s, function(p){
    p.adds = p.adds.filter(function(e){return e.id !== d.id;});
  }).then(function(){toast('حُذفت');},function(e){toast(errMsg(e));});
};
/* ============================================================
   computeBadges — النسخة الكاملة (تُستبدل Part 7)
   ============================================================ */
function computeBadges(sid){
  var badges = [];
  var mm = memoOf(sid);
  var pt = pointsOf(sid, '', '');
  var ro = rashOf(sid);
  if(mm.done >= 1)  badges.push({title:'أتمّ جزءاً', desc:mm.done+' جزءاً', icon:'quran'});
  if(mm.done >= 5)  badges.push({title:'حافظ متميز', desc:'5 أجزاء', icon:'quran'});
  if(mm.done >= 10) badges.push({title:'حافظ متقدم', desc:'10 أجزاء', icon:'quran'});
  if(mm.done >= 20) badges.push({title:'حافظ معظم القرآن', desc:'20 جزءاً', icon:'quran'});
  if(mm.done >= 30) badges.push({title:'ختم القرآن', desc:'30 جزءاً', icon:'cert', gold:true});
  if(pt.p >= 30)  badges.push({title:'مواصل', desc:pt.p+' حضور', icon:'att'});
  if(pt.p >= 100) badges.push({title:'منتظم', desc:pt.p+' حضور', icon:'att'});
  if(pt.total >= 100)  badges.push({title:'100 نقطة', desc:'إنجاز', icon:'star'});
  if(pt.total >= 500)  badges.push({title:'500 نقطة', desc:'إنجاز متميز', icon:'star', gold:true});
  if(pt.total >= 1000) badges.push({title:'1000 نقطة', desc:'نجم', icon:'star', gold:true});
  if(pt.nRec >= 50)  badges.push({title:'مجتهد', desc:pt.nRec+' تسميعة', icon:'quran'});
  if(pt.nRec >= 100) badges.push({title:'مثابر', desc:pt.nRec+' تسميعة', icon:'quran'});
  if(pt.nRec >= 300) badges.push({title:'تسميع وفير', desc:pt.nRec+' تسميعة', icon:'quran', gold:true});
  if(ro.done >= RLESSONS) badges.push({title:'ختم الرشيدي', desc:'إتمام الكتاب', icon:'quranbook', gold:true});
  if(pt.streak >= 15) badges.push({title:'سلسلة الحضور', desc:'حضور متواصل', icon:'att'});
  return badges;
}
// ✅ نهاية الجزء 13 من 20 (بعد التحقق)
 // [الجزء 14: القرآن (604) + الرشيدي (124) + الاختبارات + الشهادة التلقائية]
