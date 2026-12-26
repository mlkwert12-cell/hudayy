/* ============================================================
   الدرس القادم وأهدافه في لوحة المعلم — توزيع تلقائي حسب مستوى الحلقة وجدولها الأسبوعي
   المصدر: منهاج المستويات CURR (3 أيام/5 أيام) + جدول الحلقة (pnSched) + خطط الكتب المستوردة (books/lessons.objectives).
   لكل حلقة: أقرب يوم دوام قادم ← صفّ ذلك اليوم من المنهاج ← لكل حصة: تلقين / كتاب (مع الدرس القادم وأهدافه) / متابعة / نشاط.
   المنطق في دوال نقية تستقبل C (يبنيه nxCtx).
   ============================================================ */
function nxCtx(){
  return {today:today(),nowMin:(function(){var n=new Date();return n.getHours()*60+n.getMinutes();})(),
    shift:lvShift,dow:pnDow,curr:CURR,plan:CU_PLAN,period:CU_PERIOD,dayn:CU_DAYN,
    books:S.books||[],lessons:S.lessons||[],sessions:S.sessions||[],halaqat:S.halaqat||[],
    pnSched:pnSched,pnPlanOf:pnPlanOf,pnDayIdx:pnDayIdx,levelNum:cuLevelNum,plKey:plKey,plSubjKeys:plSubjKeys};
}
function nxKind(sub){
  var t=String(sub||'');
  if(/^\s*تلقين/.test(t))return 'talqeen';
  if(/^\s*تلاوة/.test(t))return 'recite';
  if(/^\s*نشاط/.test(t))return 'activity';
  if(/متابعات فردية/.test(t))return 'followup';
  return 'book';
}
var NX_KIND_AR={talqeen:'تلقين',recite:'تلاوة المعلم',activity:'نشاط',followup:'متابعة فردية',book:'كتاب'};
function nxFindBook(C,sub,cid){
  var keys=C.plSubjKeys(sub),list=C.books.filter(function(b){return b.centerId===cid;});
  for(var i=0;i<keys.length;i++){
    if(!keys[i])continue;
    var hit=list.filter(function(b){return C.plKey(b.name)===keys[i];})[0];
    if(hit)return hit;
  }
  return null;
}
function nxLessonsOf(C,bookId){
  return C.lessons.filter(function(l){return l.bookId===bookId;}).sort(function(a,b){return (+a.order||0)-(+b.order||0);});
}
function nxDoneOrder(C,ha,book){
  var mx=0;
  C.sessions.forEach(function(x){
    if(x.bookId!==book.id||x.status!=='تمت')return;
    if(x.halaqaId?x.halaqaId!==ha.id:x.teacherId!==ha.teacherId)return;
    mx=Math.max(mx,+x.lessonOrder||0);
  });
  return mx;
}
function nxSlotDone(C,ha,date,round,book){
  return C.sessions.some(function(x){
    if(x.date!==date||(x.status!=='تمت'&&x.status!=='مغلقة'))return false;
    if(x.halaqaId&&x.halaqaId===ha.id&&(+x.round||0)===round)return true;
    return !!(book&&x.teacherId===ha.teacherId&&x.bookId===book.id&&(!x.halaqaId||x.halaqaId===ha.id));
  });
}
function nxDayLabel(C,date){
  var i=0,d=C.today; while(d<date&&i<30){d=C.shift(d,1);i++;}
  var N=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  return (i===0?'اليوم':(i===1?'غداً':N[C.dow(date)]))+' — '+date;
}
function nxPlanFor(C,ha){
  var n=C.levelNum(ha),cur=n&&C.curr[n],s=C.pnSched(ha);
  if(!cur)return {halaqa:ha,err:'لم يُحدَّد مستوى الحلقة (من تعديل الحلقة).'};
  if(!s)return {halaqa:ha,err:'لم يحدد المشرف أيام الحلقة ووقت بدايتها.'};
  var plan=C.pnPlanOf(s),list=cur['d'+plan];
  for(var i=0;i<14;i++){
    var date=C.shift(C.today,i);
    if(s.days.indexOf(C.dow(date))<0)continue;
    var idx=C.pnDayIdx(s,date),row=list[idx];
    if(!row)continue;
    var used={},slots=[];
    row.forEach(function(sub,k){
      var kind=row.length===1?'followup':nxKind(sub),book=null,lesson=null,note='',lessons=[];
      if(kind==='book'){
        book=nxFindBook(C,sub,ha.centerId);
        if(!book)note='no-book';
        else{
          lessons=nxLessonsOf(C,book.id);
          if(!lessons.length)note='no-lessons';
        }
      }
      var round=k+1,done=nxSlotDone(C,ha,date,round,book);
      if(book&&lessons.length&&!done){
        var after=lessons.filter(function(l){return (+l.order||0)>nxDoneOrder(C,ha,book);});
        var pos=used[book.id]||0; used[book.id]=pos+1;
        lesson=after[pos]||null;
        if(!lesson)note='finished';
      }
      slots.push({i:k,round:round,sub:sub,kind:kind,book:book,lesson:lesson,note:note,done:done,
        minutes:row.length===3?C.period[k][1]:0,label:row.length===1?'اليوم كاملاً':C.period[k][0]});
    });
    var act=slots.filter(function(x){return x.kind==='talqeen'||x.kind==='book';});
    if(i===0&&act.length&&act.every(function(x){return x.done;}))continue;      /* اكتملت حصص اليوم ⇒ الأقرب التالي */
    return {halaqa:ha,level:n,plan:plan,date:date,isToday:i===0,dayIdx:idx,start:s.start,slots:slots};
  }
  return {halaqa:ha,err:'لا يوجد يوم دوام قادم في الجدول.'};
}
/* تغطية خطط الكتب للمنهاج: كل مادة «كتاب» في المنهاج مقابل كتب المركز ودروسها وأهدافها */
function nxCoverage(C,cid){
  var seen={},rows=[];
  Object.keys(C.curr).forEach(function(lv){
    ['d3','d5'].forEach(function(k){
      C.curr[lv][k].forEach(function(row){
        if(row.length===1)return;
        row.forEach(function(sub){
          if(nxKind(sub)!=='book')return;
          var key=lv+'|'+C.plKey(sub); if(seen[key])return; seen[key]=1;
          var b=nxFindBook(C,sub,cid),ls=b?nxLessonsOf(C,b.id):[];
          rows.push({level:+lv,sub:sub,book:b,lessons:ls.length,withGoals:ls.filter(function(l){return String(l.objectives||'').trim();}).length});
        });
      });
    });
  });
  return rows;
}

/* ---------------- الواجهة ---------------- */
function nxSlotHtml(p,x){
  var h='<div class="hq-row nx-slot" style="align-items:flex-start"><div style="flex:1"><b>'+esc(x.label)+'</b>'+
    (x.minutes?' <small>'+x.minutes+' دقيقة</small>':'')+' <span class="pill'+(x.done?' good':'')+'">'+(x.done?'✔ تمّت':esc(NX_KIND_AR[x.kind]))+'</span>';
  if(x.kind==='book'){
    h+='<div style="margin-top:4px"><b>'+esc(x.book?x.book.name:x.sub)+'</b></div>';
    if(x.lesson)h+='<small>الدرس '+esc(x.lesson.order)+': '+esc(x.lesson.title||'')+'</small>'+(plGoalsHtml(x.lesson)||'<small class="note"> — لا أهداف مسجّلة لهذا الدرس</small>');
    else if(x.note==='no-book')h+='<div class="note">لا توجد خطة لهذا الكتاب بعد'+(isAtLeast(3)?' — استوردها من «الكتب»':' — أبلغ المشرف')+'.</div>';
    else if(x.note==='no-lessons')h+='<div class="note">الكتاب بلا دروس مسجّلة بعد.</div>';
    else if(x.note==='finished')h+='<div class="note">✔ أنهيتم دروس هذا الكتاب.</div>';
  }else h+='<div style="margin-top:4px">'+esc(x.sub)+'</div>';
  h+='</div>';
  if(p.isToday&&!x.done&&(x.kind==='talqeen'||(x.kind==='book'&&x.lesson))&&canWrite())
    h+='<button type="button" class="btn sm pri" data-act="nxOpen" data-halaqa="'+esc(p.halaqa.id)+'" data-round="'+x.round+'" data-kind="'+x.kind+'"'+(x.book?' data-book="'+esc(x.book.id)+'"':'')+'>فتح الحصة</button>';
  return h+'</div>';
}
function nxTeacherCard(tid){
  if(typeof CURR==='undefined'||!CURR)return '';
  var C=nxCtx(),hs=(S.halaqat||[]).filter(function(h){return h.teacherId===tid;});
  try{ sbFor(tid,C.today).forEach(function(h){if(hs.indexOf(h)<0)hs.push(h);}); }catch(e){}
  if(!hs.length)return '';
  var plans=hs.map(function(h){return nxPlanFor(C,h);});
  if(plans.every(function(p){return p.err;}))return '';
  var h='';
  plans.forEach(function(p){
    if(p.err){h+='<div class="card"><h2>'+esc(p.halaqa.name)+'</h2><p class="note">'+esc(p.err)+'</p></div>';return;}
    h+='<div class="card"><h2>الدرس القادم وأهدافه — '+esc(p.halaqa.name)+'</h2>'+
      '<p class="note">المستوى '+p.level+' · '+esc(CU_PLAN[p.plan])+' · '+esc(nxDayLabel(C,p.date))+' · '+esc(CU_DAYN[p.dayIdx])+' · يبدأ '+esc(p.start)+'</p>'+
      p.slots.map(function(x){return nxSlotHtml(p,x);}).join('')+'</div>';
  });
  return h;
}
ACT.nxOpen=function(d){ACT.newSession({halaqa:d.halaqa,round:d.round,kind:d.kind,book:d.book||''});};

function nxCoverageHtml(){
  if(typeof CURR==='undefined'||!isAtLeast(3))return '';
  var centers=(S.centers||[]).slice().sort(function(a,b){return a.name<b.name?-1:1;});
  if(!centers.length)return '';
  var cid=S.ui.nxCenter&&centers.some(function(c){return c.id===S.ui.nxCenter;})?S.ui.nxCenter:plDefaultCenter();
  var rows=nxCoverage(nxCtx(),cid),ok=rows.filter(function(r){return r.lessons>0;}),goals=rows.filter(function(r){return r.lessons>0&&r.withGoals===r.lessons;});
  var missing=rows.filter(function(r){return !r.book;}),noLessons=rows.filter(function(r){return r.book&&!r.lessons;}),partial=rows.filter(function(r){return r.lessons&&r.withGoals<r.lessons;});
  var h='<div class="card"><h3>تغطية خطط الكتب للمنهاج</h3>'+
    (centers.length>1?'<div class="filters"><select '+bindAttr('nxCenter')+' aria-label="المركز">'+selOpts(centers.map(function(c){return [c.id,c.name];}),cid)+'</select></div>':'')+
    '<div class="sumpills"><span class="pill">كتب المنهاج '+rows.length+'</span><span class="pill good">بخطة دروس '+ok.length+'</span><span class="pill good">أهداف كاملة '+goals.length+'</span>'+
    '<span class="pill warn">بلا كتاب '+missing.length+'</span><span class="pill warn">بلا دروس '+noLessons.length+'</span></div>';
  function lst(title,list,fmt){return list.length?'<p style="margin:8px 0 2px"><b>'+title+'</b></p>'+list.slice(0,40).map(function(r){return '<div class="lv-dec"><small>مستوى '+r.level+'</small> '+fmt(r)+'</div>';}).join('')+(list.length>40?'<p class="note">… و'+(list.length-40)+' أخرى</p>':''):'';}
  h+=lst('كتب ليست في مكتبة المركز',missing,function(r){return esc(r.sub);});
  h+=lst('كتب بلا دروس',noLessons,function(r){return esc(r.book.name);});
  h+=lst('دروس بلا أهداف كاملة',partial,function(r){return esc(r.book.name)+' <small>('+r.withGoals+'/'+r.lessons+' بأهداف)</small>';});
  h+='<div class="btns" style="margin-top:10px">'+
    (missing.length?'<button type="button" class="btn pri" data-act="nxCreateBooks" data-c="'+esc(cid)+'">إنشاء الكتب الناقصة ('+Object.keys(missing.reduce(function(a,r){a[nxBookKey(r.sub)]=1;return a;},{})).length+')</button>':'')+
    '<button type="button" class="btn" data-act="nav" data-v="books">استيراد خطط الكتب</button>'+
    '<button type="button" class="btn" data-act="nxTemplate">قالب Excel لخطة كتاب</button></div>'+
    '<p class="note">بعد إنشاء الكتب واستيراد خطتها (ملف Excel بعمودي «اسم الدرس» و«أهداف الدرس») تُوزَّع تلقائياً على معلمي المركز حسب مستوى حلقاتهم، ويظهر لكل معلم درسه القادم وأهدافه حسب جدول حلقته.</p></div>';
  return h;
}
function nxBookKey(sub){return plKey(sub);}
ACT.nxCreateBooks=function(d){
  if(!isAtLeast(3)||!canWrite())return;
  var cid=d.c,C=nxCtx(),seen={},names=[];
  nxCoverage(C,cid).forEach(function(r){
    if(r.book)return;
    var k=nxBookKey(r.sub); if(seen[k])return; seen[k]=1;
    names.push(String(r.sub).replace(/\s*\([^)]*\)\s*$/,'').trim()||r.sub);
  });
  if(!names.length){toast('كل كتب المنهاج موجودة.');return;}
  confirmBox('إنشاء كتب المنهاج','سيُنشأ '+names.length+' كتاباً بأسماء المنهاج في هذا المركز، لتستورد خطتها بعدها. المتابعة؟','إنشاء',function(){
    Promise.all(names.map(function(n){
      return Data.put('books',uid(),{name:n,centerId:cid,createdBy:SB.user?SB.user.id:'local',createdByRole:myRole()});
    })).then(function(){toast('أُنشئ '+names.length+' كتاباً');render();},function(e){toast(errMsg(e));});
  });
};
ACT.nxTemplate=function(){
  downloadXlsx('قالب-خطة-كتاب',[{name:'اسم الكتاب',head:['الخطة (اكتب اسم الكتاب هنا بين قوسين)'],
    rows:[['الشهر','القسم','اسم الدرس','أهداف الدرس'],['الأول','','الدرس الأول: …','أن يتعرف الطالب على …'],['','','','أن يحفظ الطالب …'],
          ['','','الدرس الثاني: …','أن يذكر الطالب …'],['','','','أن يطبّق الطالب …']]}]);
};
