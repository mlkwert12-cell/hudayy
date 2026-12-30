/* ============================================================
   35) الدورات التطويرية للمعلمين
       درس = فيديو يوتيوب + نموذج Google بعده. تُفتح الأسئلة بعد إكمال المشاهدة (تتبّع ثواني التشغيل الفعلية)،
       ثم يسجّل المعلم علامته فتُحفظ في «tcresults» ويراها مشرفوه ضمن نطاقهم.
       المجموعات: tcourses (الدروس، يديرها مدير إدارة فما فوق) · tcresults (سجل لكل معلم ولكل درس: المشاهدة والعلامة)
   ============================================================ */
function tcYtId(u){
  u = String(u == null ? '' : u).trim();
  if(/^[A-Za-z0-9_-]{11}$/.test(u)) return u;
  var m = u.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/);
  return m ? m[1] : '';
}
/* رابط نموذج Google: يُقبل فقط docs.google.com/forms أو forms.gle؛ يُعاد {embed (للتضمين إن أمكن), open} أو null */
function tcFormUrl(u){
  u = String(u == null ? '' : u).trim();
  var m = u.match(/^https:\/\/docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/e\/([A-Za-z0-9_-]{10,})(?:\/[A-Za-z]+)?(?:[?#].*)?$/);
  if(m) return {embed:'https://docs.google.com/forms/d/e/'+m[1]+'/viewform?embedded=true', open:'https://docs.google.com/forms/d/e/'+m[1]+'/viewform'};
  if(/^https:\/\/forms\.gle\/[A-Za-z0-9]{6,}$/.test(u) || /^https:\/\/docs\.google\.com\/forms\/[A-Za-z0-9_\-\/?=&%.]+$/.test(u)) return {embed:'', open:u};
  return null;
}

/* ---------- أسئلة الدرس الداخلي: نص ⇄ أسئلة (الإجابة الصحيحة تُعلَّم بـ * قبل الخيار) ---------- */
var TC_MAXQ = 100, TC_MAXOPT = 8;
function tcDigits(s){ return String(s).replace(/[٠-٩]/g, function(c){ return String(c.charCodeAt(0) - 1632); }); }
function tcParseQText(text){
  var qs = [], key = [], errors = [];
  var blocks = String(text == null ? '' : text).replace(/\r/g, '').split(/\n\s*\n+/).map(function(b){ return b.trim(); }).filter(Boolean);
  blocks.forEach(function(b, bi){
    var lines = b.split('\n').map(function(x){ return x.trim(); }).filter(Boolean);
    var q = tcDigits(lines[0]).replace(/^\s*(?:س|سؤال|Q)?\s*\d+\s*[.)\-–:،]\s*/i, '').trim() || lines[0];
    var opts = [], ok = -1, nOk = 0;
    lines.slice(1).forEach(function(l){
      var mark = false, s = l;
      for(var i = 0; i < 3; i++){
        var m1 = s.match(/^(?:\*+|[✓✔√]|\[\s*[xX✓]\s*\]|\(\s*[xX✓]\s*\))\s*/);
        if(m1){ mark = true; s = s.slice(m1[0].length); continue; }
        var m2 = s.match(/^(?:[-•·–—]|\(?[A-Da-dأبجدهـ]\)|[A-Da-d][.)]|[أبجد][.\-])\s+/);
        if(m2){ s = s.slice(m2[0].length); continue; }
        break;
      }
      s = s.trim();
      var m3 = s.match(/\s*(?:[✓✔√]|\*)\s*$/); if(m3 && s.length > m3[0].length){ mark = true; s = s.slice(0, s.length - m3[0].length).trim(); }
      if(!s) return;
      if(mark){ nOk++; ok = opts.length; }
      opts.push(s);
    });
    var n = bi + 1;
    if(q.length > 500) errors.push('السؤال ' + n + ': نصّه طويل جداً.');
    if(opts.length < 2) errors.push('السؤال ' + n + ' «' + q.slice(0, 30) + '»: يلزم خياران على الأقل.');
    else if(opts.length > TC_MAXOPT) errors.push('السؤال ' + n + ': الخيارات أكثر من ' + TC_MAXOPT + '.');
    else if(opts.some(function(o){ return o.length > 300; })) errors.push('السؤال ' + n + ': أحد الخيارات طويل جداً.');
    if(nOk !== 1 && opts.length >= 2) errors.push('السؤال ' + n + ' «' + q.slice(0, 30) + '»: ضع * قبل الإجابة الصحيحة (واحدة فقط).');
    qs.push({q: q, opts: opts}); key.push(ok);
  });
  if(!qs.length) errors.push('لا توجد أسئلة.');
  if(qs.length > TC_MAXQ) errors.push('الحد الأقصى ' + TC_MAXQ + ' سؤالاً.');
  return {qs: qs, key: key, errors: errors};
}
function tcQToText(qs, key){
  return (qs || []).map(function(x, i){
    return (i + 1) + '. ' + x.q + '\n' + (x.opts || []).map(function(o, j){ return (key && key[i] === j ? '*' : '- ') + (key && key[i] === j ? ' ' : '') + o; }).join('\n');
  }).join('\n\n');
}
/* بيانات FB_PUBLIC_LOAD_DATA_ من نموذج Google → {title, qs, skipped} (الاختيار الواحد/القائمة المنسدلة فقط) */
function tcParseFormData(arr){
  var out = {title: '', qs: [], skipped: 0};
  try{
    out.title = String((arr && arr[1] && arr[1][8]) || (arr && arr[3]) || '');
    var items = (arr && arr[1] && arr[1][1]) || [];
    items.forEach(function(it){
      if(!it || !Array.isArray(it)) return;
      var type = it[3], title = String(it[1] || '').trim();
      if(type === 6 || type === 8 || type == null) return;     // نص توضيحي/عنوان قسم
      var o = it[4] && it[4][0] && it[4][0][1];
      if((type === 2 || type === 3) && Array.isArray(o) && title){
        var opts = o.map(function(x){ return x && x[0] != null ? String(x[0]).trim() : ''; }).filter(Boolean);
        if(opts.length >= 2){ out.qs.push({q: title, opts: opts}); return; }
      }
      out.skipped++;
    });
  }catch(e){}
  return out;
}
function tcSafeImg(u){ u = String(u || ''); return /^https:\/\/[^\s"'<>]+$/.test(u) || /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u) ? u : ''; }
function tcKeyOf(lid){ var k = find('tckeys', lid); return k && Array.isArray(k.answers) ? k.answers : null; }
function tcMyId(){ return SB.user ? SB.user.id : 'local'; }
function tcMyTeacherId(){ var m = S.me || {}; return m.teacherId || m.asTeacherId || ''; }
function tcIsManager(){ return myLevel() >= 5; }
function tcLessons(){
  var isT = myRole() === 'teacher', my = isT ? tcMyTLevel() : '';
  return (S.tcourses || []).filter(function(l){ return tcIsManager() || l.active !== false; })
    .filter(function(l){ return !isT || !l.targetLevel || l.targetLevel === my; })
    .sort(function(a, b){ return (num(a.order) - num(b.order)) || String(a.title || '').localeCompare(String(b.title || ''), 'ar'); });
}
function tcRes(lid, by){
  by = by || tcMyId();
  return (S.tcresults || []).filter(function(r){ return r.lessonId === lid && r.by === by; })[0] || null;
}
function tcCounts(lid){
  var w = 0, s = 0, c = 0;
  (S.tcresults || []).forEach(function(r){ if(r.lessonId !== lid) return; if(r.watched) w++; if(r.score != null && r.score !== ''){ s++; if(r.confirmed || r.auto) c++; } });
  return {watched: w, solved: s, confirmed: c};
}
function tcHasScore(r){ return !!r && r.score != null && r.score !== ''; }
function tcCanConfirm(r){ return !!r && myLevel() >= 3 && tcHasScore(r) && !r.confirmed && !r.auto && r.by !== tcMyId(); }
function tcConfState(r){
  if(!tcHasScore(r)) return '';
  if(r.auto) return '<small>تصحيح تلقائي</small>';
  if(r.confirmed) return '<b style="color:#1a7f37">مؤكَّدة ✔</b>' + (r.confirmedName ? '<br><small>' + esc(r.confirmedName) + '</small>' : '') + (r.reportedScore != null && num(r.reportedScore) !== num(r.score) ? '<br><small>المُدخلة: ' + esc(num(r.reportedScore)) + '</small>' : '');
  return '<span style="color:#b45309">بانتظار التأكيد</span>';
}
function tcFmtScore(r){ return r && r.score != null && r.score !== '' ? (num(r.score) + ' / ' + num(r.max)) : ''; }
function tcStateText(l){
  var r = tcRes(l.id);
  if(r && r.score != null && r.score !== '') return '✅ أُنجز — العلامة ' + tcFmtScore(r) + (r.auto ? '' : (r.confirmed ? ' (مؤكَّدة من المشرف)' : ' (بانتظار تأكيد المشرف)'));
  if(r && r.watched) return '▶ شاهدتَ المقطع — بقي حلّ الأسئلة';
  return '⬜ لم تبدأ';
}
/* ---------- الصفحة ---------- */
NAV.splice(NAV.map(function(n){ return n[0]; }).indexOf('teachers') + 1, 0, ['courses', 'الدورات التطويرية', 'الدورات', 'quranbook', 'الحلقة والتعليم']);
/* القائمة المنسدلة تُبنى من ED_MENU: نُدرج الدورات في «الحلقة والتعليم» (وإلا تظهر في «أخرى» أسفل القائمة) */
(function(){
  var g = ED_MENU.filter(function(x){ return x.h === 'الحلقة والتعليم'; })[0];
  if(g && !g.items.some(function(i){ return i[0] === 'courses'; })){
    var k = g.items.map(function(i){ return i[0]; }).indexOf('week');
    g.items.splice(k < 0 ? g.items.length : k + 1, 0, ['courses', 'الدورات التطويرية']);
  }
})();
VIEWS.courses = function(){
  if(S.ui.tcRes) return tcResultsView(S.ui.tcRes);
  var rows = tcLessons(), mgr = tcIsManager(), sup = myLevel() >= 3;
  var btns = mgr ? '<button type="button" class="btn pri" data-act="tcAdd">+ درس جديد</button>' : '';
  var h = vh('الدورات التطويرية للمعلمين', 'شاهد المقطع ثم حلّ أسئلته؛ تُسجَّل علامتك تلقائياً', btns);
  if(myRole() === 'teacher') h += '<div class="banner">' + (tcMyTLevel() ? 'مستواك التطويري: <b>' + esc(tcMyTLevel()) + '</b> — تظهر لك دورات مستواك. وعند اجتيازها يرقّيك المشرف لمستوى أعلى.' : 'لم يُحدَّد مستواك التطويري بعد؛ يحدده المشرف.') + '</div>';
  if(!rows.length) return h + '<div class="card">' + emptyBox('لا توجد دروس بعد', mgr ? 'أضف أول درس: رابط فيديو يوتيوب ورابط نموذج Google بعده.' : 'سيضيف المسؤول الدروس هنا.') + '</div>';
  var nT = (S.teachers || []).length;
  return h + '<div class="card">' + tbl([
    {h:'#', f:function(l, i){ return esc(num(l.order) || (i + 1)); }},
    {h:'الدرس', f:function(l){ return '<b>' + esc(l.title || '') + '</b>' + (l.active === false ? ' <small>(مخفي)</small>' : ''); }},
    {h:'المستهدف', f:function(l){ return l.targetLevel ? '<span class="pill acc">' + esc(l.targetLevel) + '</span>' : '<small>الكل</small>'; }},
    {h:'حالتك', f:function(l){ return esc(tcStateText(l)); }},
    {h:sup ? 'المتابعة في نطاقك' : '', f:function(l){
      if(!sup) return '';
      var c = tcCounts(l.id);
      return 'شاهد <b>' + esc(c.watched) + '</b> · حلّ <b>' + esc(c.solved) + '</b>' + (nT ? ' <small>من ' + esc(nT) + '</small>' : '');
    }},
    {h:'', a:1, f:function(l){
      return '<button type="button" class="btn pri" data-act="tcOpen" data-id="' + esc(l.id) + '">' + (tcRes(l.id) ? 'فتح' : 'ابدأ') + '</button> ' +
        (sup ? '<button type="button" class="btn" data-act="tcResults" data-id="' + esc(l.id) + '">النتائج</button> ' : '') +
        (mgr ? '<button type="button" class="btn" data-act="tcEdit" data-id="' + esc(l.id) + '">تعديل</button> <button type="button" class="btn" data-act="tcDel" data-id="' + esc(l.id) + '">حذف</button>' : '');
    }}
  ], rows) + '</div>';
};
/* ---------- إدارة الدروس ---------- */
function tcFetchForm(url){
  var fu = tcFormUrl(url);
  if(!fu) return Promise.reject(new Error('رابط نموذج Google غير صالح.'));
  var cl = window.SB && SB.client;
  if(!cl || !cl.functions || S.mode !== 'shared') return Promise.reject(new Error('سحب الأسئلة يحتاج اتصالاً بالخادم؛ الصق الأسئلة يدوياً.'));
  return cl.functions.invoke('fetch-form', {body: {url: fu.open}}).then(function(r){
    if(r.error || !r.data || !r.data.data) throw new Error((r.data && r.data.error) || 'تعذّر سحب النموذج (قد يكون خاصاً أو يطلب تسجيل الدخول).');
    var f = tcParseFormData(r.data.data);
    if(!f.qs.length) throw new Error('لم أجد أسئلة اختيار من متعدد في هذا النموذج.');
    return f;
  });
}
function tcLessonForm(l, prefill){
  var isNew = !l; l = l || {};
  var native = prefill ? true : l.mode === 'native';
  var qtext = prefill || (l.mode === 'native' ? tcQToText(l.questions, tcKeyOf(l.id)) : '');
  M.push({
    title: isNew ? 'درس جديد' : 'تعديل الدرس',
    values: {targetLevel: l.targetLevel || '', title: l.title || '', video: l.videoId ? 'https://www.youtube.com/watch?v=' + l.videoId : '', formUrl: l.formUrl || '', native: native ? '1' : '', qtext: qtext, maxScore: l.maxScore != null ? l.maxScore : 10, order: l.order != null ? l.order : ((S.tcourses || []).length + 1), minPct: l.minPct || 90, active: (l.active === false && !prefill) ? '0' : '1'},
    fields: [
      {k:'title', l:'عنوان الدرس', t:'text', req:1, full:1},
      {k:'video', l:'رابط فيديو يوتيوب', t:'text', req:1, full:1},
      {k:'native', l:'اختبار داخل التطبيق بتصحيح تلقائي (بدل نموذج Google)', t:'chk', full:1},
      {k:'formUrl', l:'رابط نموذج Google', t:'text', full:1, hint:'في الوضع العادي: النموذج الذي يحلّه المعلم. وفي الاختبار الداخلي: اتركه لسحب الأسئلة منه تلقائياً.'},
      {k:'qtext', l:'أسئلة الاختبار', t:'textarea', full:1, showIf:'native', hint:'سؤال ثم خياراته، سطر لكل خيار، وسطر فارغ بين الأسئلة. ضع * قبل الإجابة الصحيحة. إن تركتَه فارغاً مع وجود رابط النموذج سُحبت الأسئلة وتعود لتحديد الصحيحة.'},
      {k:'maxScore', l:'العلامة العظمى', t:'number', req:1},
      {k:'order', l:'الترتيب', t:'number'},
      {k:'minPct', l:'نسبة المشاهدة المطلوبة %', t:'number'},
      {k:'targetLevel', l:'المستوى المستهدف', t:'select', o:[['', 'كل المعلمين']].concat(TLEVELS), hint:'يظهر الدرس للمعلمين في هذا المستوى فقط. بعد اجتيازهم تُرقّيهم فيروا دورات المستوى التالي.'},
      {k:'active', l:'الحالة', t:'select', o:[['1', 'ظاهر للمعلمين'], ['0', 'مخفي']]}
    ],
    submitLabel: 'حفظ',
    submit: function(x){
      var title = String(x.title || '').trim(), vid = tcYtId(x.video), furl = String(x.formUrl || '').trim(), fu = furl ? tcFormUrl(furl) : null, mx = num(x.maxScore), isN = !!x.native;
      if(!title) return 'اكتب عنوان الدرس.';
      if(!vid) return 'رابط يوتيوب غير صالح (مثال: https://www.youtube.com/watch?v=XXXXXXXXXXX).';
      if(furl && !fu) return 'رابط النموذج يجب أن يكون من Google Forms (docs.google.com/forms/... أو forms.gle/...).';
      if(!isN && !fu) return 'أدخل رابط نموذج Google، أو فعّل الاختبار الداخلي.';
      if(!(mx > 0)) return 'العلامة العظمى يجب أن تكون أكبر من صفر.';
      var pct = Math.min(100, Math.max(30, num(x.minPct) || 90)), id = isNew ? uid() : l.id;
      var base = {title: title, videoId: vid, formUrl: furl, maxScore: mx, order: num(x.order) || 0, minPct: pct, active: x.active !== '0', targetLevel: String(x.targetLevel || ''), by: tcMyId(), ts: l.ts || Date.now()};
      if(!isN) return Data.put('tcourses', id, Object.assign(base, {mode: 'google'})).then(function(){ toast('حُفظ الدرس'); });
      var txt = String(x.qtext || '').trim();
      if(!txt){
        if(!fu) return 'الصق الأسئلة، أو أدخل رابط النموذج لسحبها.';
        return tcFetchForm(furl).then(function(f){
          var text = tcQToText(f.qs, null);
          return Data.put('tcourses', id, Object.assign(base, {mode: 'native', questions: f.qs, qCount: f.qs.length, active: false})).then(function(){
            toast('سُحب ' + f.qs.length + ' سؤالاً' + (f.skipped ? ' (تُجوهل ' + f.skipped + ' من نوع غير مدعوم)' : '') + '. ضع * قبل الإجابة الصحيحة ثم احفظ.');
            setTimeout(function(){ tcLessonForm(find('tcourses', id) || Object.assign({id: id}, base, {mode: 'native', questions: f.qs}), text); }, 80);
          });
        }, function(e){ return errMsg(e); });
      }
      var pr = tcParseQText(txt);
      if(pr.errors.length) return pr.errors.slice(0, 4).join(' · ');
      return Data.put('tckeys', id, {answers: pr.key, by: tcMyId(), ts: Date.now()})
        .then(function(){ return Data.put('tcourses', id, Object.assign(base, {mode: 'native', questions: pr.qs, qCount: pr.qs.length})); })
        .then(function(){ toast('حُفظ الدرس (' + pr.qs.length + ' سؤالاً)'); });
    }
  });
}
ACT.tcAdd = function(){ if(tcIsManager()) tcLessonForm(null); };
ACT.tcEdit = function(d){ var l = find('tcourses', d.id); if(tcIsManager() && l) tcLessonForm(l); };
ACT.tcDel = function(d){
  var l = find('tcourses', d.id); if(!tcIsManager() || !l) return;
  if(!hbOk('حذف الدرس «' + (l.title || '') + '»؟ تبقى علامات المعلمين المسجّلة.', function(){ ACT.tcDel(d); })) return;
  Data.del('tcourses', l.id).then(function(){ return l.mode === 'native' ? Data.del('tckeys', l.id).catch(function(){}) : null; }).then(function(){ toast('حُذف الدرس'); });
};
/* ---------- النتائج ---------- */
function tcResultRows(lid){
  var rows = [], seen = {}, ls = find('tcourses', lid), tg = ls && ls.targetLevel || '';
  (S.teachers || []).forEach(function(t){
    var r = (S.tcresults || []).filter(function(x){ return x.lessonId === lid && (x.teacherId === t.id); })[0] || null;
    if(r) seen[r.id] = 1;
    if(tg && (t.tLevel || '') !== tg && !r) return;   // دورة موجّهة لمستوى: لا يُعدّ إلا معلموه (أو من أنجزها سابقاً)
    rows.push({tid: t.id, tLevel: t.tLevel || '', name: t.name || '', center: (D.cMap && D.cMap[t.centerId] && D.cMap[t.centerId].name) || '', r: r});
  });
  (S.tcresults || []).forEach(function(r){ if(r.lessonId === lid && !seen[r.id]) rows.push({name: r.name || '—', center: (D.cMap && D.cMap[r.centerId] && D.cMap[r.centerId].name) || '', r: r}); });
  return rows;
}
function tcResultsView(lid){
  var l = find('tcourses', lid);
  if(!l){ S.ui.tcRes = null; return VIEWS.courses(); }
  var rows = tcResultRows(lid), cn = tcCounts(lid), tot = rows.length;
  var h = vh('نتائج: ' + esc(l.title || ''), 'شاهد ' + cn.watched + ' · حلّ ' + cn.solved + ' (مؤكَّد ' + cn.confirmed + ') · لم يبدأ ' + Math.max(0, tot - cn.watched) + ' (من ' + tot + ' ضمن نطاقك)',
    '<button type="button" class="btn" data-act="tcBack">رجوع</button> <button type="button" class="btn" data-act="tcExport" data-id="' + esc(lid) + '">تصدير Excel</button>');
  return h + '<div class="card">' + tbl([
    {h:'المعلم', f:function(x){ return esc(x.name); }},
    {h:'المركز', f:function(x){ return esc(x.center); }},
    {h:'مستواه', f:function(x){ return x.tLevel ? esc(x.tLevel) : '—'; }},
    {h:'المشاهدة', f:function(x){ return x.r && x.r.watched ? '✔' : '—'; }},
    {h:'العلامة', f:function(x){ return x.r && x.r.score != null && x.r.score !== '' ? '<b>' + esc(tcFmtScore(x.r)) + '</b>' : '<small>لم يُنجز</small>'; }},
    {h:'الإثبات', f:function(x){ var r = x.r; return r && r.auto ? '<small>تصحيح تلقائي</small>' : (r && r.proof && tcSafeImg(r.proof.url) ? '<button type="button" class="btn" data-act="tcProof" data-id="' + esc(r.id) + '">عرض الصورة</button>' : (r && r.score != null && r.score !== '' ? '<small>—</small>' : '')); }},
    {h:'الحالة', f:function(x){ return tcConfState(x.r); }},
    {h:'التاريخ', f:function(x){ return x.r && x.r.doneAt ? esc(new Date(x.r.doneAt).toISOString().slice(0, 10)) : ''; }},
    {h:'', a:1, f:function(x){ var b = ''; if(tcCanConfirm(x.r)) b += '<button type="button" class="btn pri" data-act="tcReview" data-id="' + esc(x.r.id) + '">مراجعة وتأكيد</button> '; if(myLevel() >= 6 && x.r) b += '<button type="button" class="btn" data-act="tcSetScore" data-id="' + esc(x.r.id) + '">تعديل العلامة</button> '; if(isAtLeast(3) && x.tid && tcHasScore(x.r)) b += '<button type="button" class="btn" data-act="tPromote" data-id="' + esc(x.tid) + '" data-lt="' + esc(l.title || '') + '">ترقية المعلم</button>'; return b; }}
  ], rows) + '</div>';
}
ACT.tcResults = function(d){ if(myLevel() < 3) return; S.ui.tcRes = d.id; render(); window.scrollTo(0, 0); };
ACT.tcBack = function(){ S.ui.tcRes = null; render(); };
ACT.tcExport = function(d){
  var l = find('tcourses', d.id); if(!l || myLevel() < 3) return;
  var rows = tcResultRows(d.id).map(function(x){ return [x.name, x.center, x.r && x.r.watched ? 'نعم' : 'لا', x.r && x.r.score != null && x.r.score !== '' ? num(x.r.score) : '', num(l.maxScore), !tcHasScore(x.r) ? '' : (x.r.auto ? 'تصحيح تلقائي' : (x.r.confirmed ? 'مؤكَّدة' : 'بانتظار التأكيد')), x.r && x.r.doneAt ? new Date(x.r.doneAt).toISOString().slice(0, 10) : '']; });
  xpExport('دورة-' + fname(l.title || 'درس') + '-' + today(), [{name: 'النتائج', head: ['المعلم', 'المركز', 'شاهد', 'العلامة', 'العظمى', 'الحالة', 'التاريخ'], rows: rows}], {scope: l.title || ''});
};
ACT.tcReview = function(d){
  var r = find('tcresults', d.id); if(!tcCanConfirm(r)) return;
  var l = find('tcourses', r.lessonId) || {}, mx = num(r.max || l.maxScore), u = r.proof && tcSafeImg(r.proof.url) ? r.proof.url : '';
  M.push({title: 'مراجعة علامة ' + (r.name || ''),
    intro: (u ? '<p><img alt="صورة العلامة" src="' + esc(u) + '" style="max-width:100%;max-height:50vh;border-radius:8px"></p>' : '<p class="note">لا توجد صورة إثبات.</p>') + '<p>العلامة التي أدخلها المعلم: <b>' + esc(tcFmtScore(r)) + '</b>. طابِقها مع الصورة ثم أكّدها، أو صحّحها قبل التأكيد.</p>',
    values: {score: num(r.score)}, fields: [{k:'score', l:'العلامة المعتمدة (من ' + mx + ')', t:'number', req:1}], submitLabel: 'تأكيد العلامة',
    submit: function(x){
      var sc = num(x.score);
      if(String(x.score).trim() === '' || !(sc >= 0 && sc <= mx)) return 'العلامة يجب أن تكون بين 0 و ' + mx + '.';
      var m = S.me || {};
      return Data.put('tcresults', r.id, Object.assign({}, r, {score: sc, max: mx, reportedScore: num(r.score), confirmed: true, confirmedBy: tcMyId(), confirmedName: m.name || m.username || '', confirmedAt: Date.now()})).then(function(){ toast('تم تأكيد العلامة'); });
    }});
};
ACT.tcSetScore = function(d){
  var r = find('tcresults', d.id); if(!r || myLevel() < 6) return;
  var l = find('tcourses', r.lessonId) || {};
  M.push({title: 'تعديل علامة ' + (r.name || ''), values: {score: r.score != null ? r.score : ''}, fields: [{k:'score', l:'العلامة (من ' + num(r.max || l.maxScore) + ')', t:'number', req:1}], submitLabel: 'حفظ',
    submit: function(x){
      var sc = num(x.score), mx = num(r.max || l.maxScore);
      if(String(x.score).trim() === '' || !(sc >= 0 && sc <= mx)) return 'العلامة يجب أن تكون بين 0 و ' + mx + '.';
      return Data.put('tcresults', r.id, Object.assign({}, r, {score: sc, max: mx, editedBy: tcMyId(), editedAt: Date.now()})).then(function(){ toast('عُدّلت العلامة'); });
    }});
};
/* ---------- فتح الدرس: مشغّل + أسئلة ---------- */
var TCW = {saving: false, lid: '', played: 0, last: null, timer: 0, player: null, unlocked: false, dur: 0, apiP: null};
function tcLoadApi(){
  if(window.YT && window.YT.Player) return Promise.resolve();
  if(TCW.apiP) return TCW.apiP;
  TCW.apiP = new Promise(function(res, rej){
    var to = setTimeout(function(){ rej(new Error('timeout')); }, 9000), prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function(){ clearTimeout(to); try{ if(prev) prev(); }catch(e){} res(); };
    var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function(){ clearTimeout(to); rej(new Error('load')); };
    document.head.appendChild(s);
  });
  TCW.apiP.catch(function(){ TCW.apiP = null; });
  return TCW.apiP;
}
function tcPlayedKey(lid){ return 'tcPlayed:' + tcMyId() + ':' + lid; }
function tcLoadPlayed(lid){ try{ return num(localStorage.getItem(tcPlayedKey(lid))) || 0; }catch(e){ return 0; } }
function tcSavePlayed(){ try{ localStorage.setItem(tcPlayedKey(TCW.lid), String(Math.round(TCW.played))); }catch(e){} }
function tcUnlock(l, manual){
  if(TCW.unlocked) return; TCW.unlocked = true;
  var prev = tcRes(l.id) || {};
  var tid = tcMyTeacherId();
  Data.put('tcresults', l.id + '~' + tcMyId(), Object.assign({}, prev, {lessonId: l.id, by: tcMyId(), teacherId: prev.teacherId || tid, centerId: prev.centerId || (S.me && S.me.centerId) || '',
    name: prev.name || tcMyName(), watched: true, watchedAt: prev.watchedAt || Date.now(), watchedManual: !!manual || prev.watchedManual || false, max: l.maxScore, ts: Date.now()}))
    .catch(function(e){ toast('تعذّر حفظ المشاهدة: ' + errMsg(e)); });
  tcShowQuestions(l);
}
function tcMyName(){
  var t = D.tMap && D.tMap[tcMyTeacherId()];
  return (t && t.name) || (S.profile && S.profile.name) || '';
}
function tcShowQuestions(l){
  var lock = document.getElementById('tclocked'), box = document.getElementById('tcq'), fr = document.getElementById('tcform'), fu = tcFormUrl(l.formUrl);
  if(lock) lock.hidden = true;
  if(box) box.hidden = false;
  if(fr && fu && fu.embed && !fr.getAttribute('src')) fr.setAttribute('src', fu.embed);
  var fb = document.getElementById('tcfallback'); if(fb) fb.hidden = true;
}
function tcProgressUI(l){
  var pct = TCW.dur > 0 ? Math.min(100, TCW.played / TCW.dur * 100) : 0, need = l.minPct || 90;
  var bar = document.getElementById('tcbar'), msg = document.getElementById('tcmsg');
  if(bar) bar.style.width = pct.toFixed(0) + '%';
  if(msg && !TCW.unlocked) msg.textContent = 'المشاهدة الفعلية: ' + pct.toFixed(0) + '% — المطلوب ' + need + '% لفتح الأسئلة';
  return pct >= need;
}
function tcTick(l){
  if(!document.getElementById('tcwrap')){ tcStop(); return; }
  var p = TCW.player; if(!p || !p.getPlayerState) return;
  try{
    var st = p.getPlayerState(), t = p.getCurrentTime();
    if(!TCW.dur){ var d = p.getDuration(); if(d > 0) TCW.dur = d; }
    if(st === 1){ if(TCW.last != null){ var dt = t - TCW.last; if(dt > 0 && dt <= 2.6) TCW.played += dt; } TCW.last = t; } else TCW.last = null;
    if(TCW.dur && tcProgressUI(l)) tcUnlock(l, false);
    if(Math.round(TCW.played) % 5 === 0) tcSavePlayed();
  }catch(e){}
}
function tcStop(){
  if(TCW.timer){ clearInterval(TCW.timer); TCW.timer = 0; }
  tcSavePlayed();
  try{ if(TCW.player && TCW.player.destroy) TCW.player.destroy(); }catch(e){}
  TCW.player = null;
}
ACT.tcOpen = function(d){
  var l = find('tcourses', d.id); if(!l || myLevel() < 2) return;
  tcStop();
  var r = tcRes(l.id), fu = tcFormUrl(l.formUrl), already = !!(r && r.watched);
  TCW.lid = l.id; TCW.unlocked = already; TCW.played = tcLoadPlayed(l.id); TCW.last = null; TCW.dur = 0;
  M.push({
    title: l.title || 'درس', wide: 1,
    body: function(){
      var done = r && r.score != null && r.score !== '';
      return '<div class="tc">' +
        '<div id="tcwrap" style="position:relative;aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden"><div id="tcplayer" style="position:absolute;inset:0"></div></div>' +
        '<div style="height:8px;background:#E3ECEA;border-radius:6px;margin:10px 0 4px;overflow:hidden"><div id="tcbar" style="height:100%;width:0;background:#04403F"></div></div>' +
        '<p id="tcmsg" class="note">' + (already ? 'تمت المشاهدة ✔' : 'جارٍ تحميل المشغّل…') + '</p>' +
        '<div id="tcfallback" hidden><p class="note">تعذّر تحميل مشغّل يوتيوب داخل التطبيق (قد يكون محجوباً في شبكتك). شاهد المقطع من الرابط ثم اضغط الزر.</p>' +
          '<a class="btn" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=' + esc(l.videoId) + '">فتح المقطع في يوتيوب</a> ' +
          '<button type="button" class="btn pri" data-act="tcManual" data-id="' + esc(l.id) + '">أكملت مشاهدة المقطع</button></div>' +
        '<p id="tclocked" class="note"' + (already ? ' hidden' : '') + '>🔒 تُفتح أسئلة الدرس بعد إكمال المشاهدة (' + esc(l.minPct || 90) + '% من المقطع).</p>' +
        '<div id="tcq"' + (already ? '' : ' hidden') + '>' + tcQuestionsHtml(l, r, fu) + '</div>' +
        '<div class="mact"><button type="button" class="btn" data-act="close">إغلاق</button></div></div>';
    }
  });
  if(already){ tcShowQuestions(l); }
  setTimeout(function(){
    if(!document.getElementById('tcplayer')) return;
    tcLoadApi().then(function(){
      if(!document.getElementById('tcplayer')) return;
      TCW.player = new window.YT.Player('tcplayer', {videoId: l.videoId, width: '100%', height: '100%',
        playerVars: {rel: 0, modestbranding: 1, playsinline: 1, disablekb: 0},
        events: {onReady: function(){ var m = document.getElementById('tcmsg'); if(m && !TCW.unlocked) m.textContent = 'اضغط تشغيل. تُحتسب ثواني المشاهدة الفعلية فقط.'; try{ TCW.dur = TCW.player.getDuration() || 0; }catch(e){} tcProgressUI(l); },
                 onError: function(){ var f = document.getElementById('tcfallback'); if(f && !TCW.unlocked) f.hidden = false; }}});
      TCW.timer = setInterval(function(){ tcTick(l); }, 1000);
    }, function(){
      var f = document.getElementById('tcfallback'), m = document.getElementById('tcmsg');
      if(m && !TCW.unlocked) m.textContent = '';
      if(f && !TCW.unlocked) f.hidden = false;
    });
  }, 50);
};
function tcQuestionsHtml(l, r, fu){
  var done = r && r.score != null && r.score !== '';
  if(l.mode === 'native'){
    var h = '<h3 style="margin:14px 0 6px">اختبار الدرس</h3>';
    if(done) return h + '<div class="card"><p>✅ أنجزتَ الاختبار: <b>' + esc(tcFmtScore(r)) + '</b>' + (r.total ? ' — ' + esc(num(r.correct)) + ' إجابة صحيحة من ' + esc(num(r.total)) : '') + '</p></div>';
    return h + '<p class="note">أجب عن كل الأسئلة ثم اضغط «إنهاء الاختبار». لا يمكن إعادة الاختبار بعد التسليم.</p><form id="tcqform" novalidate>' +
      (l.questions || []).map(function(q, i){
        return '<fieldset class="card" style="margin:8px 0;border:1px solid #D6E0DE"><legend><b>' + (i + 1) + '. ' + esc(q.q) + '</b></legend>' +
          (q.opts || []).map(function(o, j){ return '<label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="tcq_' + i + '" value="' + j + '"> <span>' + esc(o) + '</span></label>'; }).join('') + '</fieldset>';
      }).join('') +
      '</form><div class="btns"><button type="button" class="btn pri" data-act="tcSubmitQ" data-id="' + esc(l.id) + '">إنهاء الاختبار</button></div>';
  }
  return '<h3 style="margin:14px 0 6px">أسئلة الدرس</h3>' +
    (fu && fu.embed ? '<iframe id="tcform" title="أسئلة الدرس" sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" style="width:100%;height:720px;border:1px solid #D6E0DE;border-radius:10px;background:#fff"></iframe>' : '<p class="note">هذا النموذج لا يمكن عرضه داخل التطبيق؛ افتحه من الزر ثم عُد لتسجيل علامتك.</p>') +
    (fu ? '<p><a class="btn" target="_blank" rel="noopener noreferrer" href="' + esc(fu.open) + '">فتح النموذج في نافذة جديدة</a></p>' : '') +
    '<div class="card" style="margin-top:10px"><h3 style="margin:0 0 6px">سجّل علامتك</h3>' +
    (done ? '<p>✅ سُجّلت علامتك: <b>' + esc(tcFmtScore(r)) + '</b>. للتصحيح راجع مشرفك.</p>' :
      '<p class="note">بعد إرسال النموذج تظهر لك علامتك في Google. اكتبها هنا <b>وأرفق صورة (لقطة شاشة) لصفحة النتيجة</b> — الصورة إجبارية.</p>' +
      '<div class="btns"><input id="tc_score" type="number" inputmode="decimal" min="0" max="' + esc(l.maxScore) + '" step="0.5" placeholder="العلامة من ' + esc(l.maxScore) + '" style="max-width:180px"></div>' +
      '<div class="fld full"><label for="tc_proof">صورة العلامة *</label><input id="tc_proof" type="file" accept="image/jpeg,image/png,image/webp"></div>' +
      '<div class="btns"><button type="button" class="btn pri" data-act="tcSaveScore" data-id="' + esc(l.id) + '">حفظ علامتي</button></div>') +
    '</div>';
}
/* ---------- صورة الإثبات ---------- */
function tcShrink(file){
  return new Promise(function(res, rej){
    if(!/^image\/(jpeg|png|webp)$/i.test(file.type)) return rej(new Error('الملف ليس صورة (jpg/png/webp).'));
    if(file.size > 20 * 1048576) return rej(new Error('الصورة كبيرة جداً (الحد 20 ميغابايت).'));
    var img = new Image(), u = URL.createObjectURL(file);
    img.onload = function(){
      try{
        var k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function(b){ URL.revokeObjectURL(u); b ? res(b) : rej(new Error('تعذّرت معالجة الصورة.')); }, 'image/jpeg', 0.78);
      }catch(e){ URL.revokeObjectURL(u); rej(e); }
    };
    img.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('تعذّر فتح الصورة.')); };
    img.src = u;
  });
}
function tcUploadProof(lid, blob){
  if(S.mode === 'shared' && window.SB && SB.client && SB.client.storage){
    var path = tcMyId() + '/tc-' + String(lid).replace(/[^A-Za-z0-9]/g, '').slice(0, 10) + '-' + Date.now().toString(36) + '-' + uid() + '.jpg';
    return SB.client.storage.from('ann-media').upload(path, blob, {contentType: 'image/jpeg', cacheControl: '31536000', upsert: false}).then(function(r){
      if(r.error) throw new Error('تعذّر رفع الصورة: ' + (r.error.message || r.error));
      return {url: SB.client.storage.from('ann-media').getPublicUrl(path).data.publicUrl, path: path, size: blob.size};
    });
  }
  return new Promise(function(res, rej){ var fr = new FileReader(); fr.onload = function(){ res({url: String(fr.result), size: blob.size, local: 1}); }; fr.onerror = function(){ rej(new Error('تعذّرت قراءة الصورة.')); }; fr.readAsDataURL(blob); });
}
ACT.tcProof = function(d){
  var r = find('tcresults', d.id), u = r && r.proof && tcSafeImg(r.proof.url); if(!u) return;
  M.push({title: 'صورة علامة ' + (r.name || ''), body: function(){ return '<p><img alt="صورة العلامة" src="' + esc(u) + '" style="max-width:100%;border-radius:8px"></p><p class="note">العلامة المسجّلة: ' + esc(tcFmtScore(r)) + '</p><div class="mact"><button type="button" class="btn" data-act="close">إغلاق</button></div>'; }});
};
ACT.tcManual = function(d){ var l = find('tcourses', d.id); if(l){ tcUnlock(l, true); toast('سُجّلت المشاهدة'); } };
function tcBaseRes(l, prev){
  return Object.assign({}, prev, {lessonId: l.id, by: tcMyId(), teacherId: prev.teacherId || tcMyTeacherId(), centerId: prev.centerId || (S.me && S.me.centerId) || '',
    name: prev.name || tcMyName(), watched: true, watchedAt: prev.watchedAt || Date.now(), max: num(l.maxScore), ts: Date.now()});
}
function tcFinishUI(msg){ toast(msg); tcStop(); M.pop(); render(); }
ACT.tcSaveScore = function(d){
  var l = find('tcourses', d.id), inp = document.getElementById('tc_score'), fi = document.getElementById('tc_proof'); if(!l || !inp || l.mode === 'native') return;
  var prev = tcRes(l.id) || {};
  if(!prev.watched && !TCW.unlocked){ toast('أكمل مشاهدة المقطع أولاً'); return; }
  if(prev.score != null && prev.score !== ''){ toast('علامتك مسجّلة مسبقاً'); return; }
  var raw = String(inp.value).trim(), sc = Number(raw), mx = num(l.maxScore);
  if(raw === '' || !isFinite(sc) || sc < 0 || sc > mx){ toast('أدخل علامة بين 0 و ' + mx); return; }
  var f = fi && fi.files && fi.files[0];
  if(!f){ toast('أرفق صورة العلامة أولاً (إجبارية)'); return; }
  if(TCW.saving) return; TCW.saving = true;
  tcShrink(f).then(function(b){ return tcUploadProof(l.id, b); }).then(function(pf){
    return Data.put('tcresults', l.id + '~' + tcMyId(), Object.assign(tcBaseRes(l, prev), {score: sc, proof: pf, doneAt: Date.now()}));
  }).then(function(){ TCW.saving = false; tcFinishUI('سُجّلت علامتك: ' + sc + ' / ' + mx); }, function(e){ TCW.saving = false; toast('تعذّر الحفظ: ' + errMsg(e)); });
};
/* تصحيح محلي (وضع التجربة بلا خادم فقط): في الوضع المشترك يتم التصحيح على الخادم عبر tc_submit */
function tcGradeLocal(l, ans){
  var key = tcKeyOf(l.id), n = (l.questions || []).length, ok = 0;
  if(!key) return null;
  for(var i = 0; i < n; i++) if(ans[i] === key[i]) ok++;
  return {correct: ok, total: n, score: Math.round(num(l.maxScore) * ok / n * 100) / 100};
}
ACT.tcSubmitQ = function(d){
  var l = find('tcourses', d.id); if(!l || l.mode !== 'native') return;
  var prev = tcRes(l.id) || {};
  if(!prev.watched && !TCW.unlocked){ toast('أكمل مشاهدة المقطع أولاً'); return; }
  if(prev.score != null && prev.score !== ''){ toast('علامتك مسجّلة مسبقاً'); return; }
  var n = (l.questions || []).length, ans = [], miss = 0;
  for(var i = 0; i < n; i++){
    var el = document.querySelector('input[name="tcq_' + i + '"]:checked');
    if(el) ans.push(Number(el.value)); else { ans.push(null); miss++; }
  }
  if(miss){ toast('بقي ' + miss + ' سؤال دون إجابة'); return; }
  if(!hbOk('إنهاء الاختبار وتسليم إجاباتك؟ لا يمكن التعديل بعد ذلك.', function(){ ACT.tcSubmitQ(d); })) return;
  if(TCW.saving) return; TCW.saving = true;
  if(S.mode === 'shared' && window.SB && SB.client){
    SB.client.rpc('tc_submit', {p_lesson: l.id, p_answers: ans}).then(function(r){
      TCW.saving = false;
      if(r.error){ toast('تعذّر التسليم: ' + errMsg(r.error)); return; }
      var row = Object.assign({id: l.id + '~' + tcMyId()}, r.data);
      RAW.tcresults = (RAW.tcresults || []).filter(function(x){ return x.id !== row.id; }).concat([row]);
      try{ applyScope(); }catch(e){}
      tcFinishUI('نتيجتك: ' + row.score + ' / ' + row.max + ' (' + row.correct + ' من ' + row.total + ')');
    }, function(e){ TCW.saving = false; toast('تعذّر التسليم: ' + errMsg(e)); });
    return;
  }
  var g = tcGradeLocal(l, ans);
  if(!g){ TCW.saving = false; toast('لم يُضَف مفتاح الإجابات لهذا الدرس'); return; }
  Data.put('tcresults', l.id + '~' + tcMyId(), Object.assign(tcBaseRes(l, prev), {score: g.score, correct: g.correct, total: g.total, answers: ans, auto: true, doneAt: Date.now()}))
    .then(function(){ TCW.saving = false; tcFinishUI('نتيجتك: ' + g.score + ' / ' + num(l.maxScore) + ' (' + g.correct + ' من ' + g.total + ')'); }, function(e){ TCW.saving = false; toast('تعذّر الحفظ: ' + errMsg(e)); });
};
