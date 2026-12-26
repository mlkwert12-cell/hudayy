/* ============================================================
   RASHIDI_PAGES — إعادة تعيين عدد دروس الرشيدي إلى 124
   ============================================================ */
var RASHIDI_PAGES = 124;
RLESSONS = RASHIDI_PAGES;
/* ============================================================
   rashOf — يعيد تعريفه: الصفحات 1..124 (بدل الدروس)
   ============================================================ */
function rashOf(sid){
  var p = D.pg[sid];
  var evs = ((p && p.rash) || []).slice().sort(function(a,b){
    return (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) || ((a.ts||0) - (b.ts||0));
  });
  var pages = {};
  evs.forEach(function(e){
    if(e.part) return; // جزء من الصفحة لا يُحتسب إتماماً للصفحة
    var n = num(e.page) || num(e.item); // توافق مع البيانات القديمة
    if(n >= 1 && n <= RASHIDI_PAGES) pages[n] = e;
  });
  var done = 0, reached = 0;
  for(var i = 1; i <= RASHIDI_PAGES; i++){
    if(pages[i] && pages[i].g !== 'redo'){ done++; reached = i; }
  }
  return {
    evs: evs,
    pages: pages,
    done: done,
    reached: reached,
    pct: Math.round(done / RASHIDI_PAGES * 100),
    completed: done >= RASHIDI_PAGES,
    last: evs[evs.length-1] || null
  };
}
/* ============================================================
   rashExamStatus — حالة الاختبارات
   ============================================================ */
function rashExamStatus(sid){
  var all = S.rashidiExams.filter(function(e){ return e.studentId === sid; });
  var trials = all.filter(function(e){ return e.type === 'trial'; })
    .sort(function(a,b){ return (b.date||'') < (a.date||'') ? -1 : 1; });
  var finals = all.filter(function(e){ return e.type === 'final'; })
    .sort(function(a,b){ return (b.date||'') < (a.date||'') ? -1 : 1; });
  function best(arr){
    if(!arr.length) return null;
    return arr.reduce(function(b, t){
      var tp = num(t.score) / (num(t.max) || 100);
      var bp = num(b.score) / (num(b.max) || 100);
      return tp > bp ? t : b;
    }, arr[0]);
  }
  var bestFinal = best(finals);
  var bestFinalPct = bestFinal ? Math.round(num(bestFinal.score) / (num(bestFinal.max) || 100) * 100) : null;
  return {
    trials: trials,
    finals: finals,
    bestTrial: best(trials),
    bestFinal: bestFinal,
    finalPct: bestFinalPct,
    passed: bestFinalPct != null && bestFinalPct >= 60
  };
}
/* ============================================================
   vRash — صفحة الرشيدي
   ============================================================ */
function vRash(){
  var list = S.students.filter(function(s){
    return s.status === 'مقبول' && (s.track || 'القرآن الكريم') === 'الرشيدي';
  }).sort(function(a,b){ return a.name < b.name ? -1 : 1; });
  var h = vh('الرشيدي',
    'الكتاب الرشيدي · '+RASHIDI_PAGES+' صفحة · اختبار تجريبي (معلم) + نهائي (مشرف)',
    W('<button type="button" class="btn pri" data-act="newRash">'+ico('plus')+'تسميع جديد</button>'));
  if(!list.length){
    return h + emptyBox('لا يوجد طلاب في مسار الرشيدي',
      'اختر «الرشيدي» في نوع الدراسة عند إضافة الطالب أو تعديله، ثم يظهر هنا.','');
  }
  var sid = S.ui.rashSid;
  if(!sid || !list.some(function(x){ return x.id === sid; })) sid = list[0].id;
  var st = rashOf(sid);
  var exam = rashExamStatus(sid);
  var s = D.sMap[sid];
  h += '<div class="filters">'+
    '<select id="rashSid" data-bind="rashSid">'+
      selOpts(list.map(function(x){ return [x.id, x.no+' — '+x.name]; }), sid)+
    '</select>'+
  '</div>';
  // KPIs
  h += '<section class="kpis">'+
    '<div class="kpi"><small>الصفحات المنجزة</small><b>'+st.done+'</b><i>من '+RASHIDI_PAGES+'</i></div>'+
    '<div class="kpi"><small>نسبة الإنجاز</small><b>'+st.pct+'%</b><i>'+esc(s.name)+'</i></div>'+
    '<div class="kpi"><small>آخر صفحة</small><b>'+(st.reached || '—')+'</b><i>'+(st.last ? esc(GRADES[st.last.g])+' · '+esc(st.last.d) : 'لم يبدأ')+'</i></div>'+
    '<div class="kpi"><small>الاختبار النهائي</small><b>'+(exam.finalPct != null ? exam.finalPct+'%' : '—')+'</b><i>'+(exam.passed ? '✓ ناجح' : exam.bestFinal ? 'لم يُجز' : 'لم يُجرَ')+'</i></div>'+
  '</section>';
  // شريط التقدم
  h += '<div class="card"><div class="prow"><span>التقدم العام</span><b class="num">'+st.done+' / '+RASHIDI_PAGES+'</b></div>'+
    '<div class="ptrack"><span style="width:'+st.pct+'%"></span></div></div>';
  // شبكة الصفحات
  h += '<div class="card"><h2>الصفحات ('+RASHIDI_PAGES+')</h2>'+
    '<div class="legend" style="margin:10px 0">'+
      '<span class="pg" style="padding:2px 10px;font-size:12px">لم تُسمَّع</span>'+
      '<span class="pg g-good" style="padding:2px 10px;font-size:12px">ج جيد</span>'+
      '<span class="pg g-vgood" style="padding:2px 10px;font-size:12px">جج جيد جداً</span>'+
      '<span class="pg g-excellent" style="padding:2px 10px;font-size:12px">م ممتاز</span>'+
      '<span class="pg g-redo" style="padding:2px 10px;font-size:12px">إعادة</span>'+
    '</div>'+
    '<div class="pages">'+
      range(1, RASHIDI_PAGES).map(function(pg){
        var ev = st.pages[pg];
        return '<button type="button" class="pg'+(ev ? ' g-'+ev.g : '')+'" '+
          'data-act="pickRashPage" data-s="'+esc(sid)+'" data-p="'+pg+'" '+
          'aria-label="صفحة '+pg+(ev ? ' '+GRADES[ev.g] : '')+'"'+(canWrite()?'':' disabled')+'>'+
          pg+'<small>'+(ev ? GRADES_SHORT[ev.g] : '')+'</small>'+
        '</button>';
      }).join('')+
    '</div>'+
  '</div>';
  // قسم الاختبارات
  if(st.completed){
    h += '<div class="card" style="border:2px solid var(--accent)">'+
      '<h2 style="color:var(--accent)">'+ico('check')+' الطالب أتمّ '+RASHIDI_PAGES+' صفحة — جاهز للاختبار</h2>'+
      '<div class="btns" style="margin-top:12px">'+
        W('<button type="button" class="btn" data-act="newRashExam" data-s="'+esc(sid)+'" data-t="trial">'+ico('plus')+'اختبار تجريبي (معلم)</button>')+
        (isAtLeast(3) ?
          '<button type="button" class="btn pri" data-act="newRashExam" data-s="'+esc(sid)+'" data-t="final">'+ico('cert')+'اختبار نهائي (مشرف)</button>'
          : '')+
      '</div>'+
    '</div>';
  }
  // سجل الاختبارات
  if(exam.trials.length || exam.finals.length){
    h += '<div class="card"><h2>سجل الاختبارات</h2>';
    if(exam.trials.length){
      h += '<h3 style="margin:10px 0 6px;font-size:14px">تجريبية ('+exam.trials.length+')</h3>'+
        '<div class="list">'+exam.trials.map(function(t){
          var pct = Math.round(num(t.score) / (num(t.max) || 100) * 100);
          return '<div class="li">'+
            '<div>'+
              '<span class="pill '+(pct >= 60 ? 'good' : 'warn')+'">'+pct+'%</span> '+
              fmt(t.score)+' / '+fmt(t.max)+
              '<small>'+esc(t.date)+(t.note ? ' · '+esc(t.note) : '')+'</small>'+
            '</div>'+
            W(' <button type="button" class="ibtn" data-act="delRashExam" data-id="'+t.id+'" aria-label="حذف">'+ico('trash')+'</button>')+
          '</div>';
        }).join('')+'</div>';
    }
    if(exam.finals.length){
      h += '<h3 style="margin:10px 0 6px;font-size:14px">نهائية ('+exam.finals.length+')</h3>'+
        '<div class="list">'+exam.finals.map(function(f){
          var pct = Math.round(num(f.score) / (num(f.max) || 100) * 100);
          return '<div class="li">'+
            '<div>'+
              '<span class="pill '+(pct >= 60 ? 'good' : 'bad')+'">'+pct+'%</span> '+
              fmt(f.score)+' / '+fmt(f.max)+
              '<small>'+esc(f.date)+(f.note ? ' · '+esc(f.note) : '')+'</small>'+
            '</div>'+
            (isAtLeast(3) ? '<button type="button" class="ibtn" data-act="delRashExam" data-id="'+f.id+'" aria-label="حذف">'+ico('trash')+'</button>' : '')+
          '</div>';
        }).join('')+'</div>';
    }
    h += '</div>';
  }
  // آخر التسميعات
  var recent = st.evs.slice().sort(function(a,b){
    return (b.ts||0) - (a.ts||0) || (a.d < b.d ? 1 : -1);
  }).slice(0, 10);
  if(recent.length){
    h += '<div class="card"><h2>آخر التسميعات</h2><div class="list">'+
      recent.map(function(e){
        var pg = num(e.page) || num(e.item);
        return '<div class="li">'+
          '<div>صفحة '+pg+
            ' <span class="pill '+(e.g === 'redo' ? 'warn' : 'acc')+'">'+GRADES[e.g]+'</span>'+
            '<small>'+esc(e.d)+esc(partTxt(e))+(e.note ? ' · '+esc(e.note) : '')+'</small>'+
          '</div>'+
          W('<button type="button" class="ibtn" data-act="delRash" data-s="'+esc(sid)+'" data-id="'+e.id+'" aria-label="حذف">'+ico('trash')+'</button>')+
        '</div>';
      }).join('')+'</div></div>';
  }
  // زر الانتقال للقرآن (للمشرف)
  if(isAtLeast(3) && st.completed && exam.passed){
    h += '<div class="card"><h2>الانتقال إلى القرآن الكريم</h2>'+
      '<p class="note">الطالب أتمّ الرشيدي ونجح في الاختبار النهائي. جاهز للانتقال إلى مسار القرآن (604 صفحة).</p>'+
      '<div class="btns" style="margin-top:10px">'+
        '<button type="button" class="btn pri" data-act="toQuranTrack" data-s="'+esc(sid)+'">نقل إلى القرآن الكريم</button>'+
      '</div>'+
    '</div>';
  }
  return h;
}
VIEWS.rash = vRash;
/* ============================================================
   rashForm — تسجيل صفحة رشيدي
   ============================================================ */
function rashForm(sid, page){
  var st = sid ? rashOf(sid) : null;
  var suggested = page || (st ? Math.min(RASHIDI_PAGES, st.done + 1) : 1);
  M.push({
    title: 'تسميع الرشيدي',
    values: {studentId: sid || '', page: suggested, g: 'good', d: today(), isPart:'', pagePart: suggested, part:'h'},
    fields: [
      {k:'studentId', l:'الطالب', t:'select', req:1, full:1,
        o: [['','اختر الطالب…']].concat(
          S.students.filter(function(s){
            return s.status === 'مقبول' && (s.track || 'القرآن الكريم') === 'الرشيدي';
          }).sort(function(a,b){return a.name<b.name?-1:1;})
          .map(function(s){return [s.id, s.no+' — '+s.name];})
        )},
      {k:'isPart', l:'جزء من الصفحة', t:'chk', full:1},
      {k:'page', l:'من صفحة (1–'+RASHIDI_PAGES+')', t:'number', req:1, min:1, max:RASHIDI_PAGES, hideIf:'isPart'},
      {k:'to', l:'إلى صفحة', t:'number', min:1, max:RASHIDI_PAGES, hint:'اتركه فارغاً لصفحة واحدة', hideIf:'isPart'},
      {k:'pagePart', l:'رقم الصفحة', t:'number', req:1, min:1, max:RASHIDI_PAGES, showIf:'isPart'},
      {k:'part', l:'المقدار', t:'select', o:PART_OPTS, showIf:'isPart'},
      {k:'g', l:'النتيجة', t:'select', o:[
        ['good','جيد'],['vgood','جيد جداً'],['excellent','ممتاز'],['redo','إعادة']
      ]},
      {k:'d', l:'التاريخ', t:'date', req:1},
      {k:'note', l:'ملاحظة المعلم', full:1}
    ],
    submit: function(x){
      if(!x.studentId) return 'اختر الطالب.';
      var isP = !!x.isPart;
      var pg = Math.round(num(isP ? x.pagePart : x.page));
      var pto = isP ? pg : ((x.to === '' || x.to == null) ? pg : Math.round(num(x.to)));
      if(pg < 1 || pg > RASHIDI_PAGES || pto < pg || pto > RASHIDI_PAGES) return 'الصفحات بين 1 و'+RASHIDI_PAGES+' والأخيرة بعد الأولى.';
      var added = [];
      return saveProg(x.studentId, function(p){
        if(!isP){
          p.rash = (p.rash || []).filter(function(e){
            var k = num(e.page) || num(e.item);
            return e.part || k < pg || k > pto;
          });
        }
        var base = Date.now();
        for(var i = pg; i <= pto; i++){
          var ent = withPart({
            id: uid(),
            d: x.d,
            page: i,
            g: x.g,
            note: String(x.note || '').trim(),
            ts: base + (i - pg)
          }, isP ? {part: x.part} : null);
          p.rash.push(ent);
          added.push(ent);
        }
      }).then(function(){
        S.ui.rashSid = x.studentId;
        toast(isP ? 'سُجّل جزء من الصفحة '+pg+' — '+(PARTS[x.part]||PARTS.h).l : 'سُجّلت '+(pto - pg + 1)+' صفحة');
        rashAutoMove(x.studentId, added);
      });
    }
  });
}
/* ============================================================
   rashExamForm — اختبار تجريبي/نهائي
   ============================================================ */
function rashExamForm(sid, type){
  if(myRole()==='teacher'){toast('غير متاح للمعلم.');return;}
  var st = rashOf(sid);
  if(!st.completed){
    toast('يجب إتمام جميع الصفحات ('+RASHIDI_PAGES+') أولاً.');
    return;
  }
  if(type === 'final' && !isAtLeast(3)){
    toast('الاختبار النهائي متاح للمشرف فما فوق.');
    return;
  }
  var s = D.sMap[sid];
  M.push({
    title: (type === 'trial' ? 'اختبار تجريبي' : 'اختبار نهائي') + ' — ' + (s ? s.name : ''),
    values: {score: '', max: 100, date: today()},
    fields: [
      {k:'score', l:'العلامة', t:'number', req:1, min:0},
      {k:'max', l:'من', t:'number', req:1, def:100},
      {k:'date', l:'التاريخ', t:'date', req:1},
      {k:'note', l:'ملاحظات (اختياري)', t:'textarea', full:1}
    ],
    submit: function(x){
      var sc = num(x.score), mx = num(x.max);
      if(mx <= 0) return 'أدخل العلامة العظمى.';
      if(sc > mx) return 'العلامة أكبر من العلامة العظمى.';
      var examId = uid();
      var data = {
        studentId: sid,
        type: type,
        score: sc,
        max: mx,
        date: x.date,
        note: String(x.note || '').trim(),
        by: SB.user ? SB.user.id : 'local',
        byRole: myRole(),
        ts: Date.now()
      };
      return Data.put('rashidiExams', examId, data).then(function(){
        toast('سُجّل الاختبار '+(type === 'trial' ? 'التجريبي' : 'النهائي'));
        if(type === 'final'){
          var pct = Math.round(sc / mx * 100);
          if(pct >= 60){
            var exists = S.certificates.find(function(c){
              return c.recipientType === 'student' &&
                     c.recipientId === sid &&
                     (c.kind === 'اجتياز اختبار الرشيدي' || c.source === 'rashidi-final');
            });
            if(!exists){
              var no = nextCert();
              var certData = {
                recipientType:'student',
                recipientId: sid,
                kind: 'اجتياز اختبار الرشيدي',
                juz: '',
                date: x.date,
                signer: '',
                note: 'نتيجة اختبار الرشيدي النهائي: '+sc+'/'+mx+' ('+pct+'%)',
                score: sc+' من '+mx,
                rating: cxRating(pct),
                certNo: no,
                auto: true,
                source: 'rashidi-final'
              };
              Data.put('certificates', uid(), certData).then(function(){
                toast('✓ صدرت الشهادة تلقائياً: '+certNo(no));
              });
            }
          }
        }
      });
    }
  });
}
/* ============================================================
   ACT: الرشيدي
   ============================================================ */
ACT.newRash = function(d){
  if(!canWrite()) return;
  rashForm(d && d.s, d && d.p ? num(d.p) : null);
};
ACT.pickRashPage = function(d){
  if(!canWrite()) return;
  rashForm(d.s, num(d.p));
};
ACT.delRash = function(d){
  if(!canWrite()) return;
  var _p = D.pg[d.s], _ev = _p && (_p.rash||[]).filter(function(e){return e.id===d.id;})[0];
  confirmBox('حذف التسميع','ستُحذف صفحة '+((_ev&&(num(_ev.page)||num(_ev.item)))||'—')+' من سجل الرشيدي.','حذف',function(){
    saveProg(d.s, function(p){
      p.rash = (p.rash || []).filter(function(e){return e.id !== d.id;});
    }).then(function(){toast('حُذفت');},function(e){toast(errMsg(e));});
  });
};
ACT.newRashExam = function(d){
  if(!canWrite()) return;
  rashExamForm(d.s, d.t);
};
ACT.delRashExam = function(d){
  if(!canWrite()) return;
  var e = S.rashidiExams.find(function(x){return x.id === d.id;});
  if(!e) return;
  if(e.type === 'final' && !isAtLeast(3)) return;
  confirmBox('حذف الاختبار','سيُحذف سجل هذا الاختبار نهائياً.','حذف',function(){
    Data.del('rashidiExams', e.id).then(function(){toast('حُذف');},function(er){toast(errMsg(er));});
  });
};
ACT.toQuranTrack = function(d){
  if(!isAtLeast(3)) return;
  var s = find('students', d.s);
  if(!s) return;
  if((s.track || 'القرآن الكريم') !== 'الرشيدي'){
    toast('هذا الطالب ليس في مسار الرشيدي.');
    return;
  }
  confirmBox('نقل إلى القرآن الكريم',
    'سيُنقل «'+s.name+'» إلى مسار القرآن الكريم (604 صفحة). يبقى سجل الرشيدي محفوظاً.',
    'نقل',
    function(){
      Data.del('homework', s.id).catch(function(){});
      Data.put('students', s.id, Object.assign({}, s, {
        track: 'القرآن الكريم',
        trackLog: (s.trackLog || []).concat([{
          from: 'الرشيدي', to: 'القرآن الكريم', date: today()
        }])
      })).then(function(){toast('نُقل الطالب');},function(e){toast(errMsg(e));});
    });
};
/* ============================================================
   النقل التلقائي من الرشيدي إلى القرآن عند إتمام كل صفحات الكتاب
   (عدد الصفحات من الإعدادات: rashidiPages)
   ============================================================ */
function rashAutoMove(sid, extra){
  var s = find('students', sid);
  if(!s) return;
  if((s.track || 'القرآن الكريم') !== 'الرشيدي') return;
  var pages = {}, cur = rashOf(sid);
  Object.keys(cur.pages).forEach(function(k){ if(cur.pages[k].g !== 'redo') pages[k] = 1; });
  (extra || []).forEach(function(e){
    if(e.part) return;
    var n = num(e.page);
    if(n >= 1 && n <= RASHIDI_PAGES){ if(e.g === 'redo') delete pages[n]; else pages[n] = 1; }
  });
  if(Object.keys(pages).length < RASHIDI_PAGES) return;
  Data.del('homework', s.id).catch(function(){});
  Data.put('students', s.id, Object.assign({}, s, {
    track: 'القرآن الكريم',
    trackLog: (s.trackLog || []).concat([{from: 'الرشيدي', to: 'القرآن الكريم', date: today(), auto: true}])
  })).then(function(){
    toast('أتمّ «'+s.name+'» صفحات الرشيدي ('+RASHIDI_PAGES+') ونُقل تلقائياً إلى مسار القرآن الكريم');
  }, function(){
    toast('أتمّ «'+s.name+'» صفحات الرشيدي — يلزم نقله إلى القرآن بواسطة المشرف.');
  });
}
function rashAutoMoveAll(plan){
  Object.keys(plan || {}).forEach(function(sid){
    if(plan[sid].rash && plan[sid].rash.length) rashAutoMove(sid, plan[sid].rash);
  });
}
/* ============================================================
   vQuran — صفحة القرآن (604)
   ============================================================ */
function vQuran(){
  var list = S.students.filter(function(s){
    return s.status === 'مقبول' && (s.track || 'القرآن الكريم') === 'القرآن الكريم';
  }).sort(function(a,b){return a.name<b.name?-1:1;});
  var h = vh('الحفظ والتسميع',
    'مصحف المدينة · 604 صفحة · 30 جزءاً',
    W('<button type="button" class="btn pri" data-act="newRec">'+ico('plus')+'تسميع جديد</button>'));
  if(!list.length){
    return h + emptyBox('لا يوجد طلاب في مسار القرآن',
      'الطلاب المسجلون في مسار الرشيدي يظهرون في صفحة الرشيدي.',
      '<button type="button" class="btn" data-act="nav" data-v="rash">الرشيدي</button>');
  }
  var sid = S.ui.quranSid;
  if(!sid || !list.some(function(x){ return x.id === sid; })) sid = list[0].id;
  var mm = memoOf(sid);
  var s = D.sMap[sid];
  var last = lastOf(sid);
  h += '<div class="filters">'+
    '<select id="quranSid" data-bind="quranSid">'+
      selOpts(list.map(function(x){ return [x.id, x.no+' — '+x.name]; }), sid)+
    '</select>'+
  '</div>';
  h += '<section class="kpis">'+
    '<div class="kpi"><small>الصفحات المحفوظة</small><b>'+mm.count+'</b><i>من 604</i></div>'+
    '<div class="kpi"><small>نسبة الإنجاز</small><b>'+mm.pct+'%</b><i>'+esc(s.name)+'</i></div>'+
    '<div class="kpi"><small>أجزاء مكتملة</small><b>'+mm.done+'</b><i>من 30</i></div>'+
    '<div class="kpi"><small>المتبقي</small><b>'+(604-mm.count)+'</b><i>صفحة</i></div>'+
  '</section>';
  function evBox(title, ev){
    if(!ev) return '<div class="kpi"><small>'+title+'</small><b>—</b><i>لا يوجد</i></div>';
    var a = absPage(ev.juz, ev.page);
    return '<div class="kpi"><small>'+title+'</small><b>صفحة '+a+'</b><i>الجزء '+ev.juz+' · '+esc(GRADES[ev.g])+' · '+esc(ev.d)+'</i></div>';
  }
  h += '<section class="kpis">'+
    evBox('آخر قراءة', last.read)+
    evBox('آخر حفظ متقن', last.mem)+
  '</section>';
  // متصفح المصحف
  var rawPage = S.ui.quranPage;
  var dflt = last.read ? absPage(last.read.juz, last.read.page) : 1;
  var qp = Math.min(604, Math.max(1, Math.round(num(rawPage)) || dflt));
  h += '<div class="card"><h2>تصفح المصحف</h2>'+
    '<div class="filters">'+
      '<button type="button" class="btn sm" data-act="qprev" data-n="'+qp+'">السابقة</button>'+
      '<input id="qpage" type="number" min="1" max="604" data-bind="quranPage" value="'+esc(rawPage === undefined ? dflt : rawPage)+'" style="max-width:110px;flex:0 1 110px">'+
      '<button type="button" class="btn sm" data-act="qnext" data-n="'+qp+'">التالية</button>'+
      '<a class="btn pri sm" href="'+esc(quranLink(qp))+'" target="_blank" rel="noopener">فتح صفحة '+qp+'</a>'+
    '</div>'+
    '<p class="note" style="margin-top:8px">الصفحة '+qp+' · الجزء '+absToJP(qp).juz+'</p>'+
  '</div>';
  // شبكة الأجزاء 30
  h += '<div class="card"><h2>الأجزاء (30)</h2>'+
    '<div class="juzs">'+
      range(1, 30).map(function(j){
        var n = mm.per[j], tot = juzPages(j);
        return '<button type="button" class="juz'+(n>=tot?' full':'')+'" '+
          'data-act="pickJuz" data-j="'+j+'" '+
          'aria-pressed="'+(num(S.ui.quranJuz||30)===j)+'">'+
          '<b>'+j+'</b>'+
          '<span class="bar"><i style="width:'+(n/tot*100)+'%"></i></span>'+
          '<small>'+n+'/'+tot+'</small>'+
        '</button>';
      }).join('')+
    '</div>'+
  '</div>';
  // شبكة الصفحات للجزء المختار
  var j = num(S.ui.quranJuz) || 30;
  var pagesHtml = range(1, juzPages(j)).map(function(p){
    var a = absPage(j, p);
    var ev = mm.pages[a];
    return '<button type="button" class="pg'+(ev ? ' g-'+ev.g : '')+'" '+
      'data-act="pickQPage" data-s="'+esc(sid)+'" data-j="'+j+'" data-p="'+p+'" '+
      'aria-label="صفحة '+a+(ev ? ' '+GRADES[ev.g] : '')+'"'+(canWrite()?'':' disabled')+'>'+
      a+'<small>'+(ev ? GRADES_SHORT[ev.g] : '')+'</small>'+
    '</button>';
  }).join('');
  h += '<div class="card"><div class="mh2"><h2 style="margin:0">الجزء '+j+'</h2>'+
    (mm.per[j] >= juzPages(j) ? W('<button type="button" class="btn sm pri" data-act="juzCert" data-s="'+esc(sid)+'" data-j="'+j+'">'+ico('cert')+'شهادة الجزء '+j+'</button>') : '')+
  '</div>'+
    '<div class="pages" style="margin-top:10px">'+pagesHtml+'</div>'+
    '<p class="note" style="margin-top:8px">اضغط أي صفحة لتسجيل تسميعها.</p>'+
  '</div>';
  // آخر التسميعات
  var recs = (D.pg[sid] && D.pg[sid].rec) || [];
  var recent = recs.slice().sort(function(a,b){
    return (b.ts||0) - (a.ts||0) || (a.d < b.d ? 1 : -1);
  }).slice(0, 12);
  if(recent.length){
    h += '<div class="card"><h2>آخر التسميعات</h2><div class="list">'+
      recent.map(function(r){
        var a = absPage(r.juz, r.page);
        return '<div class="li">'+
          '<div>'+
            '<a class="linkb" href="'+esc(quranLink(a))+'" target="_blank" rel="noopener">صفحة '+a+'</a>'+
            ' · ج'+r.juz+
            ' <span class="pill '+(r.g === 'redo' ? 'warn' : 'acc')+'">'+GRADES[r.g]+'</span>'+
            '<small>'+esc(r.d)+esc(partTxt(r))+(r.note ? ' · '+esc(r.note) : '')+'</small>'+
          '</div>'+
          W('<button type="button" class="ibtn" data-act="delRec" data-s="'+esc(sid)+'" data-id="'+r.id+'" aria-label="حذف">'+ico('trash')+'</button>')+
        '</div>';
      }).join('')+'</div></div>';
  }
  return h;
}
VIEWS.quran = vQuran;
/* ============================================================
   recForm — تسميع صفحة/صفحات قرآن
   ============================================================ */
function recForm(sid, juz, page){
  var lo = sid ? lastOf(sid) : {mem:null, read:null};
  var a0 = (juz && page) ? absPage(juz, page) : (lo.mem ? Math.min(604, absPage(lo.mem.juz, lo.mem.page) + 1) : 1);
  M.push({
    title: 'تسميع القرآن',
    values: {studentId: sid || '', from: a0, to: '', t:'new', g:'good', d: today(), note:'', isPart:'', pagePart:a0, part:'h'},
    fields: [
      {k:'studentId', l:'الطالب', t:'select', req:1, full:1,
        o:[['','اختر الطالب…']].concat(
          S.students.filter(function(s){return s.status === 'مقبول';})
            .sort(function(a,b){return a.name<b.name?-1:1;})
            .map(function(s){return [s.id, s.no+' — '+s.name];})
        )},
      {k:'isPart', l:'جزء من الصفحة', t:'chk', full:1},
      {k:'from', l:'من صفحة', t:'number', req:1, min:1, max:604, hint:'رقم صفحة المصحف (1–604)', hideIf:'isPart'},
      {k:'to', l:'إلى صفحة', t:'number', min:1, max:604, hint:'اتركه فارغاً لصفحة واحدة', hideIf:'isPart'},
      {k:'pagePart', l:'رقم الصفحة', t:'number', req:1, min:1, max:604, hint:'رقم صفحة المصحف (1–604)', showIf:'isPart'},
      {k:'part', l:'المقدار', t:'select', o:PART_OPTS, showIf:'isPart'},
      {k:'t', l:'نوع الأداء', t:'select', o:[['new','حفظ جديد'],['review','مراجعة'],['tilawa','تلاوة']]},
      {k:'g', l:'التقدير', t:'select', o:[
        ['good','جيد'],['vgood','جيد جداً'],['excellent','ممتاز'],['redo','إعادة']
      ]},
      {k:'d', l:'التاريخ', t:'date', req:1},
      {k:'note', l:'ملاحظات', full:1}
    ],
    submit: function(x){
      if(!x.studentId) return 'اختر الطالب.';
      var isP = !!x.isPart;
      var a = Math.round(num(isP ? x.pagePart : x.from));
      var b = isP ? a : ((x.to === '' || x.to == null) ? a : Math.round(num(x.to)));
      if(a < 1 || a > 604 || b < 1 || b > 604) return 'الصفحة بين 1 و604.';
      if(b < a) return 'الصفحة الأخيرة قبل الأولى.';
      if(b - a >= 60) return 'الحد 60 صفحة في الجلسة.';
      var base = Date.now();
      return saveProg(x.studentId, function(p){
        for(var i = a; i <= b; i++){
          var jp = absToJP(i);
          p.rec.push(withPart({
            id: uid(),
            d: x.d,
            juz: jp.juz,
            page: jp.page,
            g: x.g,
            t: x.t,
            note: String(x.note || '').trim(),
            ts: base + (i - a)
          }, isP ? {part: x.part} : null));
        }
      }).then(function(){
        S.ui.quranSid = x.studentId;
        if(isP){
          toast('سُجّل جزء من الصفحة '+a+' — '+(PARTS[x.part]||PARTS.h).l);
          return;
        }
        if(x.t === 'new'){
          return assignHomework(x.studentId, a, b, x.g, x.d).then(function(pg){
            toast('سُجّلت '+(b - a + 1)+' صفحة — وأُرسل للطالب واجب الدرس القادم: صفحة '+pg);
          });
        }
        toast('سُجّلت '+(b - a + 1)+' صفحة');
      });
    }
  });
}
/* ============================================================
   ACT: القرآن
   ============================================================ */
ACT.newRec = function(d){
  if(!canWrite()) return;
  var sid = (d && d.s) || S.ui.quranSid || '';
  recForm(sid);
};
ACT.pickQPage = function(d){
  if(!canWrite()) return;
  recForm(d.s, num(d.j), num(d.p));
};
ACT.pickJuz = function(d){
  S.ui.quranJuz = num(d.j);
  render();
};
ACT.qprev = function(d){
  S.ui.quranPage = Math.max(1, num(d.n) - 1);
  S.ui.quranJuz = absToJP(S.ui.quranPage).juz;
  render();
};
ACT.qnext = function(d){
  S.ui.quranPage = Math.min(604, num(d.n) + 1);
  S.ui.quranJuz = absToJP(S.ui.quranPage).juz;
  render();
};
ACT.delRec = function(d){
  if(!canWrite()) return;
  confirmBox('حذف التسميع','سيُحذف هذا التسميع ويُحدَّث تقدم الطالب.','حذف',function(){
    saveProg(d.s, function(p){
      p.rec = p.rec.filter(function(e){return e.id !== d.id;});
    }).then(function(){toast('حُذف');},function(e){toast(errMsg(e));});
  });
};
/* ============================================================
   شهادة إتمام جزء (سريعة)
   ============================================================ */
ACT.juzCert = function(d){
  if(!canWrite()) return;
  var s = D.sMap[d.s];
  if(!s) return;
  var j = num(d.j);
  if(!j) return;
  var no = nextCert();
  var cid = uid();
  Data.put('certificates', cid, {
    recipientType: 'student',
    recipientId: d.s,
    kind: 'إتمام جزء من القرآن',
    juz: j,
    date: today(),
    signer: '',
    note: '',
    certNo: no
  }).then(function(){
    toast('صدرت الشهادة '+certNo(no));
    setTimeout(function(){ openCert(cid); }, 200);
  },function(e){toast(errMsg(e));});
};
