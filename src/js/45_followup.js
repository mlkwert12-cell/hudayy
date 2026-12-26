/* ===== 45: تنبيه المشرف لكل طالب (غياب متكرر / توقف الحفظ) + تقرير شهري لولي الأمر ===== */
var FU_STALL_DAYS=14;
/* آخر يوم سُمِّع فيه الطالب (قرآن أو رشيدي). من لم يُسمَّع قط لا يُعدّ متوقفاً */
function fuLastRec(sid){
  var p=D.pg[sid]||{},last='';
  (p.rec||[]).concat(p.rash||[]).forEach(function(e){ if(e.d&&e.d>last)last=e.d; });
  return last;
}
function fuAlerts(){
  var td=today(),lim=addDays(td,-FU_STALL_DAYS),out=[],seen={};
  govFollowUp(govBuildX()).streaks.forEach(function(r){
    if(!D.sMap[r.studentId])return;
    out.push({id:'fu_abs_'+r.studentId+'_'+r.dates[r.dates.length-1],kind:'غياب',title:sName(r.studentId)+' — غاب 3 أيام متتالية',
      desc:'تواصل مع ولي أمره',link:{act:'profile',id:r.studentId},date:td});
  });
  govActiveEnrolls(govBuildX()).forEach(function(e){
    var sid=e.studentId; if(seen[sid]||!e.halaqaId||!D.sMap[sid])return; seen[sid]=1;
    var last=fuLastRec(sid);
    if(last&&last<lim&&!lvStuExcused(sid,td))
      out.push({id:'fu_stall_'+sid+'_'+last,kind:'تسميع',title:sName(sid)+' — توقف حفظه',
        desc:'لم يُسمَّع منذ أكثر من أسبوعين',link:{act:'profile',id:sid},date:td});
  });
  return out;
}
var __fu_cn=computeNotifs;
computeNotifs=function(){
  var out=__fu_cn.apply(this,arguments);
  try{
    if(myLevel()>=3&&myRole()!=='teacher'&&!exIsMe()){
      out=out.filter(function(n){return String(n.id).indexOf('gov_streak_')!==0;}).concat(fuAlerts().slice(0,30));
    }
  }catch(e){console.error('followup notifs',e);}
  return out;
};

/* ---------- تقرير ولي الأمر (يبقى بالعربية عمداً) ---------- */
function fuMonth(){
  var td=today(),early=Number(td.slice(8))<=7;                 /* أول أسبوع: تقرير الشهر السابق */
  var end=early?addDays(td.slice(0,8)+'01',-1):td;
  return {from:end.slice(0,8)+'01',to:end,label:Number(end.slice(5,7))+'/'+end.slice(0,4)};
}
function fuReportText(sid){
  var m=fuMonth(),pt=pointsOf(sid,m.from,m.to),p=D.pg[sid]||{},pages={},n=0;
  (p.rec||[]).concat(p.rash||[]).forEach(function(e){
    if(!inR(e.d,m.from,m.to))return; n++;
    if(e.g!=='redo'&&e.page!=null)pages[(e.juz||0)+':'+e.page]=1;
  });
  var L=['السلام عليكم ورحمة الله وبركاته','تقرير الطالب: '+sName(sid),'عن شهر '+m.label,'',
    'الحضور: '+pt.p+' · التأخر: '+pt.l+' · الغياب: '+pt.a+(pt.x?' · بعذر: '+pt.x:''),
    'مرات التسميع: '+n,'الصفحات المُسمَّعة: '+Object.keys(pages).length];
  if(pt.nExam)L.push('الاختبارات: '+pt.nExam);
  L.push('نقاط الشهر: '+pt.total,'','مع تحيات فرسان الأمة');
  return L.join('\n');
}
ACT.fuReport=function(d){
  var s=D.sMap[d.sid]; if(!s)return;
  var url=waLink(s.guardianPhone||s.phone,fuReportText(d.sid));
  if(!url){toast('لا يوجد رقم هاتف لولي الأمر في ملف الطالب');return;}
  window.open(url,'_blank','noopener');
};
