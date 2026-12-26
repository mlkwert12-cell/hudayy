/* ============================================================
   35_assistant.js — «المساعد الذكي» لمتابعة الحلقات (للمعلم والمشرف ومدير المنطقة والمدير)
   مبادئ التصميم:
   1) الأرقام يحسبها التطبيق نفسه (لا الذكاء الصنعي) فلا يهلوس في الأعداد، ولا تخرج أسماء الطلاب إلى أي جهة خارجية.
   2) صلاحيات المساعد = صلاحيات المستخدم: يعمل فقط على البيانات التي حمّلها التطبيق للمستخدم بعد فلترة دوره
      (المعلم: حلقاته · المشرف: مركزه · مدير المنطقة: مراكز منطقته · المدير العام: الكل). لا يوجد وصول أوسع.
   3) درجات الصلاحية (يضبطها المبرمج لكل دور من لوحة المبرمج ← المساعد التحليلي):
        0 = لا وصول · 1 = قراءة وتحليل · 2 = + تقارير وتنزيل Excel وطباعة PDF
        3 = اقتراح تعديلات (متاحة للمبرمج فقط عبر «مساعد المبرمج») · 4 = تنفيذ المعتمد (غير مفعّل عمداً)
      هذا المساعد للقراءة فقط: لا يكتب ولا يحذف أي بيانات.
   4) فهم الأسئلة بقواعد عربية محلية (فورية ومجانية). صياغة النصوص (تعاميم، أسئلة اختبارات...) تُجهَّز كطلب جاهز
      تنسخه إلى محادثة Claude؛ لا يُرسل إليه أي بيانات طلاب.
   ============================================================ */
var AS_DEFAULT_TIERS = {gm:2, admin:2, am:2, rm:2, cs:2, teacher:1, staff:1};
function asstTier(){
  var r = myRole(), c = (DV().asst || {}).roles || {};
  if(r in c){ var t = parseInt(c[r], 10); return (t>=0 && t<=2) ? t : 0; }
  return AS_DEFAULT_TIERS[r] || 0;
}
function asCanExport(){ return asstTier() >= 2 && myRole() !== 'teacher'; }

/* ---------- تطبيع العربية وفهم الأعداد والفترات ---------- */
function asNorm(s){
  return String(s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/[٠-٩]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\s+/g,' ').trim().toLowerCase();
}
var AS_NUMW = {واحد:1,اثنين:2,اثنان:2,ثلاث:3,ثلاثه:3,اربع:4,اربعه:4,خمس:5,خمسه:5,ست:6,سته:6,سبع:7,سبعه:7,ثماني:8,ثمانيه:8,تسع:9,تسعه:9,عشر:10,عشره:10};
function asNum(nq, def){
  var m = /(\d+)/.exec(nq); if(m) return Math.max(1, Math.min(200, parseInt(m[1],10)));
  var ws = nq.split(' ');
  for(var i=0;i<ws.length;i++){ var w = ws[i].replace(/^و/,''); if(AS_NUMW[w]) return AS_NUMW[w]; if(AS_NUMW[ws[i]]) return AS_NUMW[ws[i]]; }
  return def;
}
function asMonth(off){
  var d = new Date(); d = new Date(d.getFullYear(), d.getMonth()+off, 1);
  var e = new Date(d.getFullYear(), d.getMonth()+1, 0), p2 = function(x){ return pad(x); };
  return {f:d.getFullYear()+'-'+p2(d.getMonth()+1)+'-01', t:e.getFullYear()+'-'+p2(e.getMonth()+1)+'-'+p2(e.getDate())};
}
function asPeriod(nq, def){
  var td = today(), ws = weekStart(td);
  if(/اسبوع.*(الماضي|السابق)|الاسبوع الماضي/.test(nq)) return {f:addDays(ws,-7), t:addDays(ws,-1), label:'الأسبوع الماضي'};
  if(/شهر.*(الماضي|السابق)|الشهر الماضي/.test(nq)){ var p = asMonth(-1); return {f:p.f, t:p.t, label:'الشهر الماضي'}; }
  if(/اليوم/.test(nq)) return {f:td, t:td, label:'اليوم'};
  if(/اسبوع/.test(nq)) return {f:ws, t:addDays(ws,6), label:'هذا الأسبوع'};
  if(/شهر/.test(nq)){ var c = asMonth(0); return {f:c.f, t:c.t, label:'هذا الشهر'}; }
  if(def==='month'){ var c2 = asMonth(0); return {f:c2.f, t:c2.t, label:'هذا الشهر'}; }
  return {f:ws, t:addDays(ws,6), label:'هذا الأسبوع'};
}

/* ---------- أساسيات البيانات (كلها ضمن نطاق المستخدم أصلاً) ---------- */
function asEnr(){ return (S.enrollments||[]).filter(function(e){ return e.year===curYear() && e.status==='نشط' && !e.leave && D.sMap[e.studentId]; }); }
function asName(map, id){ var x = map && map[id]; return x && x.name ? x.name : '—'; }
function asHal(e){ var h = (S.halaqat||[]).filter(function(x){ return x.id===e.halaqaId; })[0]; return h ? (h.name||'—') : '—'; }
function asAtt(sid, f, t){
  var o = {p:0,l:0,a:0,x:0};
  (D.classDates||[]).forEach(function(d){
    if(!inR(d,f,t)) return;
    var st = (D.att[d]||{})[sid];
    if(st==='p') o.p++; else if(st==='l') o.l++;
    else if(st==='a'){ if(typeof lvStuExcused==='function' && lvStuExcused(sid,d)) o.x++; else o.a++; }
  });
  return o;
}
function asPct(n, d){ return d ? Math.round(n/d*100) : 0; }
function asRecs(sid, f, t){ return (((D.pg||{})[sid]||{}).rec||[]).filter(function(e){ return inR(e.d,f,t); }).length; }
function asDone(s){ return typeof sessDone==='function' ? sessDone(s) : (s && (s.status==='تمت' || s.status==='مغلقة')); }
function asTotals(list, f, t){
  var o = {p:0,l:0,a:0,x:0};
  list.forEach(function(e){ var a = asAtt(e.studentId,f,t); o.p+=a.p; o.l+=a.l; o.a+=a.a; o.x+=a.x; });
  o.rate = asPct(o.p+o.l, o.p+o.l+o.a); return o;
}

/* ---------- المهارات ---------- */
function asTopAbsentHalaqat(q, nq){
  var n = asNum(nq, 5), per = asPeriod(nq, 'week'), g = {};
  asEnr().forEach(function(e){
    var k = e.halaqaId || ('t'+e.teacherId), o = g[k] || (g[k] = {e:e, st:0, a:0, l:0, p:0});
    var a = asAtt(e.studentId, per.f, per.t); o.st++; o.a += a.a; o.l += a.l; o.p += a.p;
  });
  var rows = Object.keys(g).map(function(k){ return g[k]; }).filter(function(o){ return o.a > 0; }).sort(function(a,b){ return b.a-a.a; }).slice(0,n)
    .map(function(o,i){ return [i+1, asHal(o.e), asName(D.tMap,o.e.teacherId), asName(D.cMap,o.e.centerId), o.st, o.a, asPct(o.a,o.p+o.l+o.a)+'%']; });
  return {title:'أكثر '+n+' حلقات غياباً — '+per.label, sum:[rows.length ? 'الفترة: '+per.f+' إلى '+per.t : 'لا غيابات مسجّلة في هذه الفترة ضمن نطاقك.'],
    head:['#','الحلقة','المعلم','المركز','عدد الطلاب','عدد الغيابات','نسبة الغياب'], rows:rows};
}
function asStudentsPerCenter(){
  var g = {};
  asEnr().forEach(function(e){ var o = g[e.centerId] || (g[e.centerId] = {n:0,m:0,f:0,seen:{}}); if(o.seen[e.studentId]) return; o.seen[e.studentId]=1; o.n++; if((D.sMap[e.studentId]||{}).gender==='أنثى') o.f++; else o.m++; });
  var rows = Object.keys(g).map(function(c){
    var ct = D.cMap[c] || {}, rg = D.rMap[ct.regionId] || {};
    return [asName(D.cMap,c), rg.name||'—', g[c].n, g[c].m, g[c].f, (S.halaqat||[]).filter(function(h){return h.centerId===c;}).length, (S.teachers||[]).filter(function(t){return t.centerId===c;}).length];
  }).sort(function(a,b){ return b[2]-a[2]; });
  var tot = rows.reduce(function(s,r){ return s+r[2]; },0);
  rows.push(['الإجمالي','',tot,rows.reduce(function(s,r){return s+r[3];},0),rows.reduce(function(s,r){return s+r[4];},0),rows.reduce(function(s,r){return s+r[5];},0),rows.reduce(function(s,r){return s+r[6];},0)]);
  return {title:'عدد الطلاب في كل مركز', sum:['الطلاب النشطون للسنة '+curYear()+' ضمن نطاقك: '+fmt(tot)], head:['المركز','المنطقة','الطلاب','ذكور','إناث','الحلقات','المعلمون'], rows:rows};
}
function asAttendanceRate(q, nq){
  var per = asPeriod(nq, 'month'), g = {};
  asEnr().forEach(function(e){ (g[e.centerId] = g[e.centerId] || []).push(e); });
  var all = asTotals(asEnr(), per.f, per.t);
  var rows = Object.keys(g).map(function(c){ var t = asTotals(g[c], per.f, per.t); return [asName(D.cMap,c), t.p, t.l, t.a, t.x, t.rate+'%', t.rate]; })
    .sort(function(a,b){ return a[6]-b[6]; }).map(function(r){ return r.slice(0,6); });
  return {title:'نسبة الحضور والغياب — '+per.label, sum:['الإجمالي ضمن نطاقك: حضور '+all.rate+'% (حاضر '+fmt(all.p)+' · متأخر '+fmt(all.l)+' · غائب '+fmt(all.a)+(all.x?' · بعذر '+fmt(all.x):'')+')','نسبة الحضور = (حاضر + متأخر) ÷ إجمالي التسجيلات، والغياب بعذر معتمد لا يُحتسب. الأدنى حضوراً أولاً.'],
    head:['المركز','حاضر','متأخر','غائب','بعذر','نسبة الحضور'], rows:rows};
}
function asTeachersNotLogging(q, nq){
  var per = asPeriod(nq, 'week'), td = today(), hasStu = {};
  asEnr().forEach(function(e){ hasStu[e.teacherId] = (hasStu[e.teacherId]||0)+1; });
  var rows = (S.teachers||[]).filter(function(t){ return hasStu[t.id]; }).map(function(t){
    var done = (S.sessions||[]).filter(function(s){ return s.teacherId===t.id && asDone(s) && s.date; });
    var inP = done.filter(function(s){ return inR(s.date, per.f, per.t); }).length;
    var last = done.map(function(s){ return s.date; }).sort().pop() || '';
    return {t:t, inP:inP, last:last};
  }).filter(function(o){ return o.inP === 0; }).map(function(o){
    var days = o.last ? Math.floor((new Date(td) - new Date(o.last))/86400000) : null;
    return [o.t.name||'—', asName(D.cMap,o.t.centerId), hasStu[o.t.id], o.last || 'لم يسجّل قط', days===null ? '—' : days];
  }).sort(function(a,b){ return (b[4]==='—'?9999:b[4]) - (a[4]==='—'?9999:a[4]); });
  return {title:'المعلمون الذين لم يسجّلوا حصصاً — '+per.label, sum:[rows.length ? rows.length+' معلم لم يسجّل أي حصة منجزة بين '+per.f+' و'+per.t+' (ممن لديهم طلاب).' : 'جميع المعلمين ضمن نطاقك سجّلوا حصصاً في هذه الفترة ✅'],
    head:['المعلم','المركز','عدد طلابه','آخر حصة منجزة','أيام منذ آخر حصة'], rows:rows};
}
function asDecliningCenters(){
  var cur = asMonth(0), prv = asMonth(-1), g = {};
  asEnr().forEach(function(e){ (g[e.centerId] = g[e.centerId] || []).push(e); });
  var rows = Object.keys(g).map(function(c){
    var a = asTotals(g[c], cur.f, cur.t), b = asTotals(g[c], prv.f, prv.t), sc = function(m){ return (S.sessions||[]).filter(function(s){ return asDone(s) && inR(s.date,m.f,m.t) && ((D.tMap[s.teacherId]||{}).centerId===c); }).length; };
    return {c:c, a:a.rate, b:b.rate, d:a.rate-b.rate, sa:sc(cur), sb:sc(prv), has:(a.p+a.l+a.a)>0 && (b.p+b.l+b.a)>0};
  }).filter(function(o){ return o.has && o.d < 0; }).sort(function(x,y){ return x.d-y.d; });
  return {title:'المراكز التي تراجع أداؤها', sum:[rows.length ? rows.length+' مركز تراجعت نسبة حضوره عن الشهر الماضي.' : 'لا توجد مراكز تراجع حضورها مقارنة بالشهر الماضي ضمن نطاقك ✅','المقارنة: الشهر الحالي حتى اليوم مقابل الشهر الماضي كاملاً.'],
    head:['المركز','حضور الشهر الماضي','حضور هذا الشهر','التغيّر (نقطة)','حصص الشهر الماضي','حصص هذا الشهر'], rows:rows.map(function(o){ return [asName(D.cMap,o.c), o.b+'%', o.a+'%', o.d, o.sb, o.sa]; })};
}
function asCompareMonths(){
  var cur = asMonth(0), prv = asMonth(-1), en = asEnr();
  var a = asTotals(en, cur.f, cur.t), b = asTotals(en, prv.f, prv.t);
  var ses = function(m){ return (S.sessions||[]).filter(function(s){ return asDone(s) && inR(s.date,m.f,m.t); }).length; };
  var rec = function(m){ return en.reduce(function(s,e){ return s+asRecs(e.studentId,m.f,m.t); },0); };
  var row = function(n, x, y, pct){ var d = x-y; return [n, pct? x+'%':fmt(x), pct? y+'%':fmt(y), (d>0?'▲ +':(d<0?'▼ ':''))+(pct? d+' نقطة' : fmt(d))]; };
  return {title:'مقارنة هذا الشهر بالشهر الماضي', sum:['الشهر الحالي حتى اليوم مقابل الشهر الماضي كاملاً — لذا تتوقع الأعداد المطلقة أقل في الحالي؛ الأدق مقارنة النِّسَب.'],
    head:['المؤشر','هذا الشهر','الشهر الماضي','التغيّر'], rows:[row('نسبة الحضور',a.rate,b.rate,true), row('عدد الحضور',a.p,b.p), row('عدد التأخر',a.l,b.l), row('عدد الغياب',a.a,b.a), row('الحصص المنجزة',ses(cur),ses(prv)), row('عدد التسميعات',rec(cur),rec(prv)), ['الطلاب النشطون', fmt(en.length), '—', '—']]};
}
function asAbsentStudents(q, nq){
  var per = asPeriod(nq, 'month'), thr = /\d|ثلاث|اربع|خمس|ست|سبع|ثمان|تسع|عشر/.test(nq) ? asNum(nq,3) : 3, seen = {};
  var rows = [];
  asEnr().forEach(function(e){
    if(seen[e.studentId]) return; seen[e.studentId] = 1;
    var a = asAtt(e.studentId, per.f, per.t); if(a.a < thr) return;
    rows.push([asName(D.sMap,e.studentId), asName(D.cMap,e.centerId), asHal(e), asName(D.tMap,e.teacherId), a.a, asPct(a.p+a.l,a.p+a.l+a.a)+'%']);
  });
  rows.sort(function(x,y){ return y[4]-x[4]; });
  return {title:'الطلاب كثيرو الغياب — '+per.label, sum:[rows.length+' طالب بلغت غياباتهم '+thr+' فأكثر ('+per.f+' إلى '+per.t+'). يمكنك تغيير الحد بكتابة رقم، مثل «الطلاب الذين غابوا 5 مرات هذا الشهر».'],
    head:['الطالب','المركز','الحلقة','المعلم','عدد الغيابات','نسبة الحضور'], rows:rows.slice(0,200)};
}
function asLagging(q, nq){
  var days = /\d/.test(nq) ? asNum(nq,10) : 10, td = new Date(today()), seen = {}, rows = [];
  asEnr().forEach(function(e){
    if(seen[e.studentId]) return; seen[e.studentId] = 1;
    var m = lastOf(e.studentId).mem, d = m && m.d ? Math.floor((td - new Date(m.d))/86400000) : null;
    if(d !== null && d <= days) return;
    rows.push([asName(D.sMap,e.studentId), asName(D.cMap,e.centerId), asHal(e), asName(D.tMap,e.teacherId), m ? m.d : 'لا يوجد', d===null ? '—' : d, m ? ('جزء '+(m.juz||'؟')+(m.page?' · ص '+m.page:'')) : '—', d===null?9999:d]);
  });
  rows.sort(function(a,b){ return b[7]-a[7]; });
  return {title:'الطلاب المتأخرون في الحفظ', sum:[rows.length+' طالب لا حفظ جديداً مسجّلاً لهم منذ أكثر من '+days+' يوماً (أو لا حفظ لهم أصلاً).'],
    head:['الطالب','المركز','الحلقة','المعلم','آخر حفظ','أيام منذ آخر حفظ','موضع آخر حفظ'], rows:rows.slice(0,200).map(function(r){ return r.slice(0,7); })};
}
var AS_PLAN = [[/^لا تسميع/,'جلسة تسميع فردية هذا الأسبوع ثم متابعة قصيرة يومية'],[/^نسبة حضور/,'التواصل مع ولي الأمر لمعرفة سبب الغياب والاتفاق على موعد التزام'],[/^لا حصة/,'التأكد من إدراج الطالب في حصص الحلقة وتسجيلها'],[/^نقاط منخفضة/,'تحفيز بنقاط إضافية وتعزيز عند أول التزام']];
function asFollowUp(){
  var risks = computeInactivityRisk();
  var rows = risks.slice(0,300).map(function(r){
    var e = S.enrollments.filter(function(x){ return x.id===r.enrolled; })[0] || {};
    var plan = (r.reasons||[]).map(function(rs){ var m = AS_PLAN.filter(function(p){ return p[0].test(rs); })[0]; return m ? m[1] : ''; }).filter(Boolean);
    return [r.name, asName(D.cMap,e.centerId), asHal(e), asName(D.tMap,e.teacherId), r.score, (r.reasons||[]).join(' · '), plan.join(' ← ')];
  });
  return {title:'طلاب يحتاجون متابعة وخطط علاجية مقترحة', sum:[rows.length+' طالب معرّضون للانقطاع (درجة الخطر 5 فأكثر). الخطة المقترحة قاعدية جاهزة للتعديل من المعلم أو المشرف.'],
    head:['الطالب','المركز','الحلقة','المعلم','درجة الخطر','الأسباب','الخطة المقترحة'], rows:rows};
}
function asFindStudent(nq){
  var best = null, bl = 0;
  (S.students||[]).forEach(function(s){
    var t = asNorm(s.name).split(' ').filter(function(w){ return w.length>1; }).slice(0,3); if(t.length<2) return;
    var ok = t.slice(0,2).every(function(w){ return nq.indexOf(w) >= 0; });
    if(ok && t.length > bl){ best = s; bl = t.length; }
  });
  return best;
}
function asStudentProgress(q, nq){
  var s = asFindStudent(nq);
  if(!s) return {title:'تقدّم طالب', sum:['اكتب اسم الطالب (الاسم الأول والثاني على الأقل) ضمن نطاقك، مثل: «تقدم الطالب أحمد محمد خلال الأسابيع الأخيرة».'], head:[], rows:[]};
  var ws = weekStart(today()), rows = [], recs = [];
  for(var k=7;k>=0;k--){
    var f = addDays(ws,-7*k), t = addDays(f,6), a = asAtt(s.id,f,t), r = asRecs(s.id,f,t); recs.push(r);
    rows.push([f+' → '+t, a.p, a.l, a.a, r, fmt(pointsOf(s.id,f,t).total)]);
  }
  var l4 = recs.slice(4).reduce(function(x,y){return x+y;},0), p4 = recs.slice(0,4).reduce(function(x,y){return x+y;},0);
  return {title:'تقدّم الطالب: '+s.name, sum:['آخر 4 أسابيع: '+l4+' تسميع مقابل '+p4+' في الأربعة قبلها — '+(l4>p4?'تحسّن ▲':(l4<p4?'تراجع ▼':'ثبات')),'آخر حفظ: '+((lastOf(s.id).mem||{}).d||'لا يوجد')],
    head:['الأسبوع','حاضر','متأخر','غائب','التسميعات','النقاط'], rows:rows};
}
function asTeacherEval(q, nq){
  var td = today(), f30 = addDays(td,-29), ws = weekStart(td), risks = computeInactivityRisk(), tRisk = {}, en = asEnr();
  risks.forEach(function(r){ var e = S.enrollments.filter(function(x){return x.id===r.enrolled;})[0]; if(e) tRisk[e.teacherId] = (tRisk[e.teacherId]||0)+1; });
  var only = null;
  (S.teachers||[]).forEach(function(t){ var tk = asNorm(t.name).split(' ').filter(function(w){return w.length>1;}).slice(0,2); if(tk.length===2 && tk.every(function(w){return nq.indexOf(w)>=0;})) only = t; });
  var list = only ? [only] : (S.teachers||[]).slice();
  var out = [], det = [];
  list.forEach(function(t){
    var mine = en.filter(function(e){ return e.teacherId===t.id; }); if(!mine.length && !only) return;
    var done = (S.sessions||[]).filter(function(s){ return s.teacherId===t.id && asDone(s) && s.date; });
    var weeks = 0; for(var k=0;k<4;k++){ var f = addDays(ws,-7*k), tt = addDays(f,6); if(done.some(function(s){ return inR(s.date,f,tt); })) weeks++; }
    var at = asTotals(mine, f30, td), recs = mine.reduce(function(s,e){ return s+asRecs(e.studentId,f30,td); },0);
    var rpw = mine.length ? recs/mine.length/(30/7) : 0, rk = tRisk[t.id]||0;
    var tp = 0, tn = 0; (D.classDates||[]).forEach(function(d){ if(!inR(d,f30,td)) return; var st = ((D.tatt||{})[d]||{})[t.id]; if(st==='p'||st==='l'||st==='a'){ tn++; if(st==='p') tp++; } });
    var comp = [[weeks/4,35],[at.rate/100,30],[Math.min(1,rpw/2),20]]; if(tn) comp.push([tp/tn,15]);
    var wsum = comp.reduce(function(s,c){return s+c[1];},0), score = Math.round(comp.reduce(function(s,c){return s+c[0]*c[1];},0)/wsum*100);
    var st = [], wk = [], sg = [];
    if(weeks===4) st.push('انتظام ممتاز في تسجيل الحصص'); else if(weeks<=2){ wk.push('ضعف الانتظام في تسجيل الحصص ('+weeks+' من 4 أسابيع)'); sg.push('تذكير بتسجيل الحصة فور انتهائها ومراجعة جدول حصصه'); }
    if(mine.length && at.rate>=90) st.push('حضور طلاب مرتفع ('+at.rate+'%)'); else if(mine.length && at.rate<75){ wk.push('حضور طلاب منخفض ('+at.rate+'%)'); sg.push('خطة تواصل مع أولياء الأمور وتحفيز الحضور'); }
    if(mine.length && rpw>=2) st.push('نشاط تسميع جيد'); else if(mine.length && rpw<0.7){ wk.push('تسميع قليل لكل طالب'); sg.push('زيارة إشرافية وتدريب على تنظيم وقت التسميع'); }
    if(mine.length && rk/mine.length>0.2){ wk.push('نسبة مرتفعة من الطلاب المعرّضين للانقطاع ('+rk+')'); sg.push('وضع خطة علاجية للطلاب المعرّضين مع المشرف'); }
    if(tn && tp/tn<0.8){ wk.push('غياب أو تأخر متكرر للمعلم'); sg.push('محادثة إدارية حول الالتزام بالمواعيد'); }
    out.push([t.name||'—', asName(D.cMap,t.centerId), mine.length, weeks+'/4', at.rate+'%', rpw.toFixed(1), rk, tn ? asPct(tp,tn)+'%' : '—', score, st.join('؛ ')||'—', wk.join('؛ ')||'—', sg.join('؛ ')||'—']);
    if(only) det = [st, wk, sg];
  });
  out.sort(function(a,b){ return b[8]-a[8]; });
  var sum = ['آخر 30 يوماً. الدرجة (0–100) = انتظام الحصص 35% + حضور الطلاب 30% + نشاط التسميع 20% + انضباط المعلم 15% (إن وُجد تسجيل حضور معلمين). هي أداة مساعدة وليست حكماً نهائياً.'];
  if(only && det.length){ sum.unshift('نقاط القوة: '+(det[0].join('، ')||'—')+' | نقاط الضعف: '+(det[1].join('، ')||'—')+' | للتطوير: '+(det[2].join('، ')||'—')); }
  return {title: only ? 'تقييم أداء المعلم: '+only.name : 'تقرير أداء المعلمين', sum:sum,
    head:['المعلم','المركز','الطلاب','أسابيع نشطة','حضور الطلاب','تسميع/طالب/أسبوع','معرّضون للانقطاع','انضباط المعلم','الدرجة','نقاط القوة','نقاط الضعف','اقتراحات التطوير'], rows:out};
}

/* ---------- صياغة النصوص: طلب جاهز لمحادثة Claude (بلا بيانات طلاب) + قالب محلي للتعميم ---------- */
function asPrompt(kind, q){
  var org = (S.settings && S.settings.institution) || 'مؤسسة تحفيظ القرآن';
  var base = 'أنت مساعد تربوي لمؤسسة «'+org+'» لتحفيظ القرآن الكريم. أجب بالعربية الفصحى المبسّطة وبشكل منظّم وعملي. لا تذكر أسماء طلاب.\n\n';
  var t = {
    circular: 'اكتب تعميماً/رسالة إدارية رسمية مهذّبة بحسب الطلب التالي، بمقدمة قصيرة وبنود واضحة وخاتمة، وفي نهايتها مكان للتاريخ والتوقيع:\n',
    exam: 'أعدّ اختباراً (مع نموذج الإجابة وسلّم التقدير) بحسب الطلب التالي. نوّع الأسئلة بين تسميع وأسئلة فهم وأحكام تجويد مناسبة للمستوى:\n',
    interview: 'أعدّ أسئلة مقابلة لتعيين معلمي حلقات تحفيظ (علمية، تربوية، سلوكية، مواقف عملية) مع معيار تقييم لكل محور بحسب الطلب التالي:\n',
    review: 'اقترح خطة مراجعة منظّمة (أسبوعية ويومية) بحسب الطلب التالي، مع طريقة قياس الإنجاز:\n',
    program: 'اقترح برامج تربوية وأنشطة تحفيزية لمراكز تحفيظ بحسب الطلب التالي، مع الأهداف وآلية التنفيذ والتكلفة التقريبية:\n'
  }[kind];
  return base + t + '«' + String(q).slice(0,600) + '»';
}
function asGen(kind, title){
  return function(q){
    var res = {title:title, sum:['هذا طلب جاهز: انسخه والصقه في محادثة Claude. لا تضع فيه أسماء طلاب أو أرقام هواتف.'], head:[], rows:[], prompt:asPrompt(kind, q)};
    if(kind==='circular'){
      var org = (S.settings && S.settings.institution) || '';
      res.text = 'بسم الله الرحمن الرحيم\n\nتعميم\nإلى: ........................\nمن: إدارة '+org+'\nالتاريخ: '+today()+'\n\nالسلام عليكم ورحمة الله وبركاته،\n\nنفيدكم بـ ........................\n\nوعليه نأمل:\n1) ........................\n2) ........................\n\nشاكرين لكم حسن تعاونكم.\n\nالتوقيع: ........................';
      res.sum.push('وهذا قالب تعميم جاهز للتعديل مباشرة.');
    }
    return res;
  };
}

/* ---------- أخطاء التطبيق (للمبرمج): تُجمع في هذا الجهاز فقط ---------- */
var AS_ERR_KEY = 'asstErrLog';
function asErrList(){ try{ return JSON.parse(localStorage.getItem(AS_ERR_KEY)||'[]')||[]; }catch(e){ return []; } }
function asErrPush(kind, msg){
  try{
    var l = asErrList(); msg = String(msg||'').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi,'<id>').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'<email>').slice(0,240);
    l.push({t:Date.now(), k:kind, m:msg, v:S.view||'', r:myRole()}); localStorage.setItem(AS_ERR_KEY, JSON.stringify(l.slice(-120)));
  }catch(e){}
}
window.addEventListener('error', function(e){ asErrPush('js', e && e.message); });
window.addEventListener('unhandledrejection', function(e){ asErrPush('promise', e && e.reason && (e.reason.message || e.reason)); });
var _put_p30 = Data.put, _del_p30 = Data.del;
Data.put = function(col){ var r = _put_p30.apply(Data, arguments); try{ if(r && r.then) return r.then(null, function(e){ asErrPush('save:'+col, e && e.message); throw e; }); }catch(x){} return r; };
Data.del = function(col){ var r = _del_p30.apply(Data, arguments); try{ if(r && r.then) return r.then(null, function(e){ asErrPush('delete:'+col, e && e.message); throw e; }); }catch(x){} return r; };
var AS_ERR_HINTS = [[/row-level security|permission denied|42501|policy/i,'صلاحيات قاعدة البيانات (RLS): المستخدم يحاول عملية لا تسمح بها سياسة الخادم — راجع دوره أو السياسة'],[/failed to fetch|networkerror|network request/i,'انقطاع الشبكة أو حجب الاتصال بالخادم'],[/jwt|401|expired|not authenticated/i,'انتهت الجلسة — يلزم تسجيل دخول جديد'],[/مغلقة|locked|قفل/i,'محاولة تعديل حصة مغلقة (نافذة التعديل انتهت)'],[/duplicate|unique|23505/i,'تكرار سجل موجود مسبقاً'],[/is not a function|undefined|null/i,'خلل برمجي في الواجهة (متغير غير معرّف) — انسخ الرسالة لمساعد المبرمج']];
function asAppErrors(){
  var l = asErrList(), g = {};
  l.forEach(function(e){ var k = e.k+'|'+e.m, o = g[k] || (g[k] = {k:e.k, m:e.m, n:0, last:0, v:e.v, r:e.r}); o.n++; if(e.t>o.last){ o.last = e.t; o.v = e.v; o.r = e.r; } });
  var rows = Object.keys(g).map(function(k){ return g[k]; }).sort(function(a,b){ return b.n-a.n || b.last-a.last; }).map(function(o){
    var h = AS_ERR_HINTS.filter(function(x){ return x[0].test(o.m); })[0];
    return [new Date(o.last).toLocaleString('en-GB'), o.k, o.m, o.n, o.v||'—', o.r||'—', h ? h[1] : 'غير مصنّف'];
  });
  var res = {title:'أخطاء التطبيق على هذا الجهاز', sum:[rows.length ? rows.length+' نوع خطأ (آخر 120 حدثاً). تُجمع أخطاء الواجهة والعمليات الفاشلة على هذا الجهاز فقط؛ للأخطاء من أجهزة المستخدمين الآخرين استعمل سجلات Supabase.' : 'لا أخطاء مسجّلة على هذا الجهاز ✅'],
    head:['آخر حدوث','النوع','الرسالة','المرات','الشاشة','الدور','التفسير المحتمل'], rows:rows};
  if(rows.length) res.prompt = 'حلّل أخطاء تطبيق ويب (HTML/JS على Vercel مع Supabase) لإدارة حلقات تحفيظ، واذكر السبب المرجّح والإصلاح لكل خطأ بترتيب الأولوية:\n'+rows.slice(0,15).map(function(r){ return '- ['+r[1]+'] '+r[2]+' (×'+r[3]+', شاشة '+r[4]+')'; }).join('\n');
  return res;
}

/* ---------- سجل المهارات وفهم السؤال ---------- */
var AS_SKILLS = [
  {id:'circular', m:[/تعميم|رساله اداريه|رسايل اداريه|صياغه (رساله|اعلان|تعميم)/], run:asGen('circular','صياغة تعميم')},
  {id:'examGen', m:[/(اعداد|اعد|اكتب|انشئ|صمم|اقترح|جهز)/,/(اسئله|اختبار)/,/(حفظ|تجويد)/], run:asGen('exam','إعداد اختبار')},
  {id:'interview', m:[/مقابل/,/معلم/,/اسئله|اعداد|اعد/], run:asGen('interview','أسئلة مقابلة معلمين')},
  {id:'review', m:[/خطه? مراجعه|خطط مراجعه|خطه للمراجعه/], run:asGen('review','خطة مراجعة')},
  {id:'program', m:[/برنامج|برامج/,/تربوي|للمراكز|تحفيزي/], run:asGen('program','برامج تربوية مقترحة')},
  {id:'appErrors', dev:1, m:[/اخطاء|خطا|اعطال|تعطل|فشل/,/التطبيق|العمليات|الوظائف|سجل/], run:asAppErrors},
  {id:'topAbsentHalaqat', m:[/حلق/,/غياب|غائب/], run:asTopAbsentHalaqat},
  {id:'studentsPerCenter', m:[/(كم|عدد)/,/طالب|طلاب/,/مركز|المراكز/], run:asStudentsPerCenter},
  {id:'attendanceRate', m:[/نسبه|معدل/,/حضور|غياب/], run:asAttendanceRate},
  {id:'teachersNotLogging', m:[/معلم/,/(لم|ما|لا) ?(يسجل|تسجل|سجل|يقوم)|غير مسجل|بدون تسجيل/,/حصص|حصه/], run:asTeachersNotLogging},
  {id:'decliningCenters', m:[/مراكز?|المراكز/,/تراجع|انخفض|هبط|تدني/], run:asDecliningCenters},
  {id:'compareMonths', m:[/قارن|مقارنه/,/شهر/], run:asCompareMonths},
  {id:'teacherEval', m:[/تقييم|اداء|نقاط القوه|نقاط الضعف|انتظام/,/معلم|المعلمين|معلمين/], run:asTeacherEval},
  {id:'absentStudents', m:[/طالب|طلاب|الطلبه/,/(كثير|متكرر)[ء-ي]* ?(الغياب|غياب)|اكثر غيابا|يغيبون|غابوا|تغيبوا/], run:asAbsentStudents},
  {id:'lagging', m:[/متاخر|تاخر/,/حفظ/], run:asLagging},
  {id:'followUp', m:[/قائمه|قوائم|متابعه|علاج|منقطع|انقطاع|معرض|ضعيف/,/طالب|طلاب|الطلبه/], run:asFollowUp},
  {id:'studentProgress', m:[/تقدم|تطور|مستوي|تقرير/,/طالب|الطالبه|طالبه/], run:asStudentProgress}
];
function asMatch(nq){
  var best = null, bs = 0;
  AS_SKILLS.forEach(function(sk, i){
    if(sk.dev && !isDev()) return;
    var ok = sk.m.every(function(r){ return r.test(nq); }); if(!ok) return;
    var sc = sk.m.length*10 - i*0.01; if(sc > bs){ bs = sc; best = sk; }
  });
  return best;
}
var AS_CHIPS = ['اعرض لي أكثر خمس حلقات غيابًا هذا الأسبوع','كم عدد الطلاب في كل مركز؟','ما نسبة الحضور والغياب هذا الشهر؟','من المعلمون الذين لم يسجلوا حصصهم هذا الأسبوع؟','ما المراكز التي تراجع أداؤها؟','قارن نتائج هذا الشهر بالشهر الماضي','الطلاب كثيرو الغياب هذا الشهر','الطلاب المتأخرون في الحفظ','قائمة الطلاب الذين يحتاجون متابعة وخطة علاجية','تقرير أداء المعلمين','اكتب تعميمًا عن موعد الاختبارات','أعدّ اختبار حفظ وتجويد للجزء الثلاثين'];
function asLog(id){ try{ var l = JSON.parse(localStorage.getItem('asstUseLog')||'[]'); l.push({t:Date.now(), s:id, r:myRole()}); localStorage.setItem('asstUseLog', JSON.stringify(l.slice(-100))); }catch(e){} }

/* ---------- الواجهة ---------- */
function asScopeText(){
  var r = myRole(), n = (S.centers||[]).length;
  if(r==='teacher') return 'حلقاتك وطلابك فقط';
  if(r==='cs') return 'مركزك: '+((S.centers||[]).map(function(c){return c.name;}).join('، ')||'—');
  if(r==='rm') return 'مراكز منطقتك ('+n+' مركز)';
  return 'جميع المراكز ضمن صلاحياتك ('+n+' مركز)';
}
function asList(){ S.ui.asst = S.ui.asst || []; return S.ui.asst; }
function asTable(res){
  if(!res.head || !res.head.length) return '';
  return '<div class="tw" style="overflow-x:auto;margin-top:8px"><table class="tbl"><thead><tr>'+res.head.map(function(h){ return '<th>'+esc(h)+'</th>'; }).join('')+'</tr></thead><tbody>'+
    (res.rows.length ? res.rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+esc(c)+'</td>'; }).join('')+'</tr>'; }).join('') : '<tr><td colspan="'+res.head.length+'" class="note">لا نتائج</td></tr>')+'</tbody></table></div>';
}
function vAsst(){
  var tier = asstTier(); if(!tier) return vh('المساعد الذكي','غير متاح لدورك. يمكن للمبرمج تفعيله من لوحة المبرمج.');
  var list = asList();
  var h = vh('المساعد الذكي','يجيب عن أسئلتك من بيانات '+esc(asScopeText())+' — القراءة فقط، دون تعديل أي بيانات');
  h += '<div class="card"><p class="note">اسأل بالعربية مثل: «اعرض لي أكثر خمس حلقات غيابًا هذا الأسبوع». أرقامك تُحسب داخل التطبيق من بياناتك فقط، ولا تُرسَل أسماء الطلاب لأي جهة خارجية. '+(asCanExport()?'يمكنك تنزيل أي نتيجة Excel أو طباعتها PDF.':'')+'</p>'+
    '<textarea id="asq" rows="2" style="width:100%" placeholder="اكتب سؤالك هنا"></textarea>'+
    '<div class="btns" style="margin-top:8px"><button type="button" class="btn pri" data-act="asAsk">اسأل</button>'+(list.length?'<button type="button" class="btn" data-act="asClear">مسح النتائج</button>':'')+'</div>'+
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">'+AS_CHIPS.map(function(c,i){ return '<button type="button" class="btn sm" data-act="asChip" data-i="'+i+'">'+esc(c)+'</button>'; }).join('')+'</div></div>';
  list.slice().reverse().forEach(function(it, ri){
    var i = list.length-1-ri, res = it.res;
    h += '<div class="card"><div class="note">سؤالك: '+esc(it.q)+'</div><h2 style="margin:6px 0">'+esc(res.title)+'</h2>'+
      (res.sum||[]).map(function(s){ return '<p>'+esc(s)+'</p>'; }).join('')+asTable(res)+
      (res.text ? '<pre style="white-space:pre-wrap;background:var(--bg,#f4f7f7);padding:10px;border-radius:10px;margin-top:8px">'+esc(res.text)+'</pre>' : '')+
      (res.prompt ? '<details style="margin-top:8px"><summary style="cursor:pointer">📋 طلب جاهز لمحادثة Claude</summary><pre style="white-space:pre-wrap;background:var(--bg,#f4f7f7);padding:10px;border-radius:10px">'+esc(res.prompt)+'</pre></details>' : '')+
      '<div class="btns noprint" style="margin-top:8px">'+
      (res.prompt ? '<button type="button" class="btn sm" data-act="asCopy" data-i="'+i+'">نسخ الطلب</button>' : '')+
      (res.text ? '<button type="button" class="btn sm" data-act="asCopyText" data-i="'+i+'">نسخ القالب</button>' : '')+
      (asCanExport() && res.rows && res.rows.length ? '<button type="button" class="btn sm" data-act="asXlsx" data-i="'+i+'">تنزيل Excel</button><button type="button" class="btn sm" data-act="asPdf" data-i="'+i+'">طباعة / PDF</button>' : '')+
      '</div></div>';
  });
  return h;
}
ACT.asAsk = function(){
  var q = document.getElementById('asq'), text = q ? q.value.trim() : ''; if(!text || !asstTier()) return;
  var nq = asNorm(text), sk = asMatch(nq), res;
  try{
    if(sk){ res = sk.run(text, nq); asLog(sk.id); }
    else res = {title:'لم أفهم السؤال', sum:['جرّب صياغة مثل أحد الأمثلة أدناه، أو اذكر ما تريد بوضوح: حلقات/مراكز/معلمين/طلاب + غياب/حضور/حفظ + الفترة (هذا الأسبوع، هذا الشهر).'], head:[], rows:[]};
  }catch(e){ console.error('assistant', e); asErrPush('assistant', e && e.message); res = {title:'تعذّر تنفيذ السؤال', sum:['حدث خطأ أثناء التحليل: '+((e&&e.message)||e)], head:[], rows:[]}; }
  asList().push({q:text, res:res}); if(asList().length>10) asList().shift(); render();
};
ACT.asChip = function(d){ var q = document.getElementById('asq'); if(q){ q.value = AS_CHIPS[num(d.i)] || ''; q.focus(); } };
ACT.asClear = function(){ S.ui.asst = []; render(); };
ACT.asCopy = function(d){ var it = asList()[num(d.i)]; if(!it || !it.res.prompt) return; try{ navigator.clipboard.writeText(it.res.prompt).then(function(){ toast('نُسخ الطلب — الصقه في محادثة Claude'); }, function(){ toast('تعذّر النسخ'); }); }catch(e){ toast('تعذّر النسخ'); } };
ACT.asCopyText = function(d){ var it = asList()[num(d.i)]; if(!it || !it.res.text) return; try{ navigator.clipboard.writeText(it.res.text).then(function(){ toast('نُسخ القالب'); }, function(){ toast('تعذّر النسخ'); }); }catch(e){ toast('تعذّر النسخ'); } };
ACT.asXlsx = function(d){
  if(!asCanExport()){ toast('التنزيل غير متاح لدورك'); return; }
  var it = asList()[num(d.i)]; if(!it) return; var r = it.res;
  downloadXlsx('المساعد - '+r.title.slice(0,30).replace(/[\\\/?*\[\]:]/g,''), [{name:r.title.slice(0,28).replace(/[\\\/?*\[\]:]/g,'') || 'تقرير', head:r.head, rows:r.rows}]);
};
ACT.asPdf = function(d){
  if(!asCanExport()){ toast('الطباعة غير متاحة لدورك'); return; }
  var it = asList()[num(d.i)]; if(!it) return; var r = it.res;
  var org = (S.settings && S.settings.institution) || '';
  var body = '<h2>'+esc(r.title)+'</h2><p>'+esc(org)+' — '+esc(today())+' — النطاق: '+esc(asScopeText())+'</p>'+(r.sum||[]).map(function(s){ return '<p>'+esc(s)+'</p>'; }).join('')+asTable(r);
  var w = window.open('', '_blank'); if(!w) return;
  w.document.write(standalone(r.title, body, 'a4p')); w.document.close();
  setTimeout(function(){ try{ w.print(); }catch(e){} }, 400);
};
VIEWS.asst = vAsst;
NAV_ALL.push(['asst','المساعد الذكي','المساعد','msg','التقارير']);
var _navAllowed_p30 = navAllowed;
navAllowed = function(v){ if(v==='asst') return asstTier() > 0; return _navAllowed_p30.apply(this, arguments); };

/* ---------- تبويب «المساعد التحليلي» في لوحة المبرمج ---------- */
var AS_ROLE_LIST = [['gm','المدير العام'],['am','مدير الإدارة'],['rm','مدير المنطقة'],['cs','مشرف المركز'],['teacher','المعلم'],['student','الطالب'],['parent','ولي الأمر']];
function devAsstCard(){
  var cur = (DV().asst || {}).roles || {};
  var use = []; try{ use = JSON.parse(localStorage.getItem('asstUseLog')||'[]'); }catch(e){}
  var h = '<form class="card" id="devasst" novalidate><h2>المساعد التحليلي (درجات الصلاحية)</h2>'+
    '<p class="note">المساعد يعمل فقط على بيانات المستخدم نفسه (حسب فلترة دوره)، ولا يكتب ولا يحذف أي بيانات. اختر لكل دور: <b>0</b> بلا وصول · <b>1</b> قراءة وتحليل · <b>2</b> + تقارير وتنزيل Excel/PDF. '+
    'الدرجة 3 (اقتراح تعديلات) متاحة لك أنت فقط عبر «مساعد المبرمج»، والدرجة 4 (تنفيذ المعتمد على البيانات) غير مفعّلة عمداً. المعلم لا يُسمح له بالتنزيل مهما كانت درجته.</p>'+
    '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>الدور</th><th>الدرجة</th></tr></thead><tbody>'+
    AS_ROLE_LIST.map(function(r){ var v = (r[0] in cur) ? cur[r[0]] : (AS_DEFAULT_TIERS[r[0]]||0);
      return '<tr><td>'+r[1]+'</td><td><select name="as|'+r[0]+'">'+[0,1,2].map(function(x){ return '<option value="'+x+'"'+(String(v)===String(x)?' selected':'')+'>'+x+'</option>'; }).join('')+'</select></td></tr>'; }).join('')+
    '</tbody></table></div><div class="mact" style="margin-top:12px"><button type="submit" class="btn pri">حفظ</button></div></form>';
  var by = {}; use.forEach(function(u){ var k = u.s+'|'+u.r; by[k] = (by[k]||0)+1; });
  h += '<div class="card"><h2>استعمال المساعد على هذا الجهاز</h2>'+(Object.keys(by).length ? '<table class="tbl"><thead><tr><th>المهارة</th><th>الدور</th><th>المرات</th></tr></thead><tbody>'+Object.keys(by).map(function(k){ var p = k.split('|'); return '<tr><td>'+esc(p[0])+'</td><td>'+esc(p[1])+'</td><td>'+by[k]+'</td></tr>'; }).join('')+'</tbody></table>' : '<p class="note">لا استعمال مسجّل بعد.</p>')+
    '<p class="note">يُسجَّل اسم المهارة والدور فقط، لا نص الأسئلة. لتحليل الأخطاء اسأل المساعد: «ما الأخطاء التي ظهرت في التطبيق؟» (من لوحة المساعد بحسابك).</p></div>';
  return h;
}
document.addEventListener('submit', function(ev){
  if(!ev.target || ev.target.id!=='devasst') return;
  ev.preventDefault(); if(!isDev() || !canWrite()) return;
  var roles = {};
  [].forEach.call(ev.target.querySelectorAll('select[name^="as|"]'), function(s){ var r = s.name.split('|')[1], v = parseInt(s.value,10); if(v !== (AS_DEFAULT_TIERS[r]||0)) roles[r] = v; });
  var d = Object.assign({}, DV()); if(Object.keys(roles).length) d.asst = {roles:roles}; else delete d.asst;
  devReplace(d).then(function(){ DEV_SIG = null; toast('حُفظت درجات المساعد'); render(); }, function(e){ toast('فشل الحفظ: '+errMsg(e)); });
});
