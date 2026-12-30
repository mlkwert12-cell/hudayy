/* ===== 47: نسخة تلقائية أسبوعية · تقرير ولي الأمر الأسبوعي · تقرير المركز الشهري · خطة الحفظ · لوحة الشرف ===== */

/* ---------- أدوات مشتركة ---------- */
function grReady(){ return S.mode==='shared' ? (!!SB.user && COLS.concat(['settings']).every(function(c){return S.loaded[c];})) : true; }
function grStaff(){ return !exIsMe(); }
/* صفحات حفظ جديدة مختلفة خلال فترة */
function grPages(sid,from,to){
  var seen={};
  ((D.pg[sid]&&D.pg[sid].rec)||[]).forEach(function(e){
    if(e.t==='review'||e.t==='tilawa'||e.g==='redo'||!inR(e.d,from,to))return;
    var k=absPage(e.juz,e.page); seen[k]=Math.min(1,(seen[k]||0)+partFrac(e));
  });
  return Math.round(Object.keys(seen).reduce(function(a,k){return a+seen[k];},0)*100)/100;
}

/* ---------- 4) خطة الحفظ ---------- */
function grGoal(sid){ var g=D.pg[sid]&&D.pg[sid].goal; return (g&&num(g.pages)>0)?g:null; }
function grGoalState(sid){
  var g=grGoal(sid); if(!g)return null;
  var td=today(), done=grPages(sid,addDays(td,-6),td), want=num(g.pages);
  return {want:want,done:done,pct:Math.min(100,Math.round(done*100/want)),
    late:done<want && (g.since||'')<=addDays(td,-6) && !lvStuExcused(sid,td)};
}
function grGoalHtml(sid){
  var x=grGoalState(sid); if(!x)return '';
  return '<div class="gr-goal"><b>خطة الحفظ:</b> '+x.done+' / '+x.want+' <span>صفحة في آخر 7 أيام</span>'+
    '<div class="gr-bar"><i style="width:'+x.pct+'%"></i></div></div>';
}
ACT.grGoal=function(d){
  if(myLevel()<2||!canWrite()||!D.sMap[d.sid])return;
  var g=grGoal(d.sid);
  M.push({
    title:'خطة الحفظ الأسبوعية',
    values:{pages:g?g.pages:2},
    fields:[{k:'pages',l:'عدد الصفحات المطلوبة كل أسبوع',t:'number',full:1,hint:'اكتب 0 لإلغاء الخطة'}],
    submitLabel:'حفظ',
    submit:function(x){
      var n=Math.round(num(x.pages)*4)/4;
      if(n<0||n>100)return 'اكتب عدداً بين 0 و 100.';
      return saveProg(d.sid,function(p){ p.goal = n>0 ? {pages:n,since:(g&&g.pages===n&&g.since)||today()} : null; })
        .then(function(){toast('حُفظت خطة الحفظ');render();},function(e){return errMsg(e);});
    }
  });
};
var __gr_cn=computeNotifs;
computeNotifs=function(){
  var out=__gr_cn.apply(this,arguments);
  try{
    var lv=myLevel();
    if((lv===2||lv===3)&&grStaff()){
      var td=today(), week=addDays(td,-((new Date(td+'T00:00:00').getDay()+1)%7)), seen={}, n=0;
      S.enrollments.forEach(function(e){
        var sid=e.studentId;
        if(n>=30||seen[sid]||e.status!=='نشط'||e.year!==curYear()||!D.sMap[sid])return; seen[sid]=1;
        var x=grGoalState(sid); if(!x||!x.late)return; n++;
        out.push({id:'gr_goal_'+sid+'_'+week,kind:'تسميع',title:sName(sid)+' — متأخر عن خطة الحفظ',
          desc:x.done+' من '+x.want+' صفحة هذا الأسبوع',link:{act:'profile',id:sid},date:td});
      });
    }
  }catch(e){console.error('goal notifs',e);}
  return out;
};

/* ---------- 2) تقرير ولي الأمر الأسبوعي (رسالة واتساب بالعربية عمداً) ---------- */
function grWeek(sid){
  var td=today(), from=addDays(td,-6);
  return {from:from,to:td,pt:pointsOf(sid,from,td),pages:grPages(sid,from,td),
    prev:pointsOf(sid,addDays(td,-13),addDays(td,-7)),prevPages:grPages(sid,addDays(td,-13),addDays(td,-7))};
}
function grWeekText(sid){
  var w=grWeek(sid), pt=w.pt, g=grGoalState(sid);
  var L=['السلام عليكم ورحمة الله وبركاته','تقرير الطالب: '+sName(sid),'من '+w.from+' إلى '+w.to,'',
    'الحضور: '+pt.p+' · التأخر: '+pt.l+' · الغياب: '+pt.a+(pt.x?' · بعذر: '+pt.x:''),
    'صفحات الحفظ الجديدة: '+w.pages+' (الأسبوع السابق: '+w.prevPages+')',
    'نقاط الأسبوع: '+pt.total+' (الأسبوع السابق: '+w.prev.total+')'];
  if(g)L.push('خطة الحفظ: '+g.done+' من '+g.want+' صفحة');
  L.push('','مع تحيات فرسان الأمة');
  return L.join('\n');
}
ACT.grWeek=function(d){
  var s=D.sMap[d.sid]; if(!s)return;
  var url=waLink(s.guardianPhone||s.phone,grWeekText(d.sid));
  if(!url){toast('لا يوجد رقم هاتف لولي الأمر في ملف الطالب');return;}
  window.open(url,'_blank','noopener');
};
function grWeekCard(sid){
  var w=grWeek(sid), pt=w.pt;
  function diff(a,b){ return a>b?'<i class="gr-up">▲ '+Math.round((a-b)*100)/100+'</i>':a<b?'<i class="gr-down">▼ '+Math.round((b-a)*100)/100+'</i>':''; }
  return '<div class="card"><h2>تقرير هذا الأسبوع</h2>'+
    '<section class="kpis">'+
      '<div class="kpi"><small>الحضور</small><b>'+(pt.p+pt.l)+' / '+(pt.p+pt.l+pt.a)+'</b></div>'+
      '<div class="kpi"><small>صفحات جديدة</small><b>'+w.pages+'</b>'+diff(w.pages,w.prevPages)+'</div>'+
      '<div class="kpi"><small>نقاط الأسبوع</small><b>'+fmt(pt.total)+'</b>'+diff(pt.total,w.prev.total)+'</div>'+
    '</section>'+grGoalHtml(sid)+'</div>';
}
var __gr_portal=VIEWS.portal;
VIEWS.portal=function(){
  var h=__gr_portal.apply(this,arguments);
  var r=myRole(), sid=S.me&&S.me.studentId;
  if((r!=='student'&&r!=='parent')||!sid||!D.sMap[sid])return h;
  var i=h.indexOf('<section class="kpis">');
  return i<0 ? h+grWeekCard(sid) : h.slice(0,i)+grWeekCard(sid)+h.slice(i);
};

/* ---------- 5) لوحة الشرف والأوسمة ---------- */
var GR_MONTHS=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
function grMonth(){
  var ym=/^\d{4}-\d{2}$/.test(S.ui.grMonth||'')?S.ui.grMonth:today().slice(0,7);
  var y=+ym.slice(0,4), m=+ym.slice(5,7);
  return {ym:ym,from:ym+'-01',to:ym+'-'+pad(new Date(y,m,0).getDate()),label:GR_MONTHS[m-1]+' '+y};
}
ACT.grStep=function(d){
  var x=grMonth().ym, t=new Date(+x.slice(0,4),+x.slice(5,7)-1+num(d.n),1);
  var ym=t.getFullYear()+'-'+pad(t.getMonth()+1);
  if(ym<=today().slice(0,7)){S.ui.grMonth=ym;render();}
};
function grMonthBar(){
  return '<div class="btns"><button type="button" class="btn sm" data-act="grStep" data-n="-1">الشهر السابق</button>'+
    '<span class="pill acc">'+grMonth().label+'</span>'+
    '<button type="button" class="btn sm" data-act="grStep" data-n="1">الشهر التالي</button></div>';
}
function grHonorData(){
  var m=grMonth(), hid=S.ui.grHalaqa||'';
  if(hid&&!find('halaqat',hid))hid='';
  var rows=leaderRows(m.from,m.to,hid?function(e){return e.halaqaId===hid;}:null);
  rows.forEach(function(r){ r.pages=grPages(r.sid,m.from,m.to); });
  var maxPages=Math.max.apply(null,[0].concat(rows.map(function(r){return r.pages;})));
  rows=rows.filter(function(r){return r.pt.total>0;});
  rows.forEach(function(r,i){
    r.badges=[];
    if(i===0)r.badges.push('نجم الشهر');
    if(r.pages>0&&r.pages===maxPages)r.badges.push('الأكثر حفظاً');
    if(r.pt.p>=4&&!r.pt.a&&!r.pt.l)r.badges.push('المواظب');
  });
  return {m:m,hid:hid,rows:rows.slice(0,10)};
}
VIEWS.honor=function(){
  if(myLevel()<2||!grStaff())return '<div class="card"><p class="note">لا تملك صلاحية هذه الصفحة.</p></div>';
  var x=grHonorData();
  var h=vh('لوحة الشرف','أفضل 10 طلاب حسب نقاط الشهر',
    x.rows.length?'<button type="button" class="btn pri" data-act="grShare">'+ico('dl')+'صورة للمشاركة</button>':'');
  h+='<div class="card">'+grMonthBar()+
    '<div class="fld" style="margin-top:10px"><label for="grHalaqa">الحلقة</label><select id="grHalaqa"><option value="">كل الحلقات</option>'+
    (S.halaqat||[]).map(function(a){return '<option value="'+esc(a.id)+'"'+(a.id===x.hid?' selected':'')+'>'+esc(a.name)+'</option>';}).join('')+
    '</select></div></div>';
  h+='<div class="card">'+(x.rows.length?'<div class="list">'+x.rows.map(function(r,i){
    return '<div class="li"><div><span class="rk t'+(i+1)+'">'+(i+1)+'</span> '+
      '<button type="button" class="linkb" data-act="profile" data-id="'+r.sid+'">'+esc(r.name)+'</button>'+
      '<small>'+r.badges.map(function(b){return '<span class="pill acc">'+b+'</span> ';}).join('')+'</small></div>'+
      '<span class="amt">'+fmt(r.pt.total)+' <span>نقطة</span></span></div>';
  }).join('')+'</div>':'<p class="note">لا توجد نقاط في هذا الشهر.</p>')+'</div>';
  return h;
};
function grImg(src){
  return new Promise(function(res){ var i=new Image(); i.onload=function(){res(i);}; i.onerror=function(){res(null);}; i.src=src; });
}
/* صورة 1080×1350 بهوية التطبيق ونجمته */
function grDraw(x){
  var fonts=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load('900 60px Cairo','فرسان'),document.fonts.load('700 40px Cairo','فرسان')]).catch(function(){}):Promise.resolve();
  return fonts.then(function(){ return Promise.all([grImg(PX_STARIMG),grImg('fursan_lockup_white.png')]); }).then(function(im){
    var star=im[0], logo=im[1], c=document.createElement('canvas'); c.width=1080; c.height=1350;
    var g=c.getContext('2d'), bg=g.createRadialGradient(800,160,50,540,700,1100);
    bg.addColorStop(0,'#20878D'); bg.addColorStop(.45,'#0A5654'); bg.addColorStop(1,'#01302d');
    g.fillStyle=bg; g.fillRect(0,0,1080,1350);
    if(star){ g.globalAlpha=.18; [[-90,-90,300],[900,-70,260],[-70,1130,280],[880,1160,300]].forEach(function(s){g.drawImage(star,s[0],s[1],s[2],s[2]);}); g.globalAlpha=1; }
    g.direction='rtl'; g.textAlign='center';
    var y=60;
    if(logo){ var w=300, hh=w*logo.height/logo.width; if(hh>230){hh=230;w=hh*logo.width/logo.height;} g.drawImage(logo,540-w/2,y,w,hh); y+=hh; }
    g.fillStyle='#fff'; g.font='900 72px Cairo, sans-serif'; g.fillText('لوحة الشرف',540,y+100);
    g.fillStyle='#99E6DE'; g.font='700 38px Cairo, sans-serif';
    g.fillText(x.m.label+(x.hid?' · '+hName(x.hid):''),540,y+165);
    var top=y+205, rowH=Math.min(92,(1290-top)/Math.max(1,x.rows.length));
    x.rows.forEach(function(r,i){
      var ry=top+i*rowH, mid=ry+(rowH-12)/2;
      g.fillStyle=i<3?'#DAF2EF':'rgba(255,255,255,.12)';
      g.beginPath(); if(g.roundRect)g.roundRect(70,ry,940,rowH-12,22); else g.rect(70,ry,940,rowH-12); g.fill();
      var ink=i<3?'#04211F':'#fff';
      if(i<3&&star){ g.fillStyle='#0A5654'; g.beginPath(); g.arc(955,mid,32,0,7); g.fill(); g.drawImage(star,917,mid-38,76,76); }
      g.textBaseline='middle'; g.textAlign='center'; g.font='900 32px Cairo, sans-serif';
      if(i<3){ g.fillStyle='#04211F'; g.beginPath(); g.arc(955,mid,22,0,7); g.fill(); g.fillStyle='#fff'; } else g.fillStyle=ink;
      g.fillText(String(i+1),955,mid+2);
      g.fillStyle=ink; g.textAlign='right'; g.font='700 36px Cairo, sans-serif'; g.fillText(r.name,890,mid,520);
      g.textAlign='left'; g.font='900 34px Cairo, sans-serif'; g.fillText(fmt(r.pt.total)+' نقطة',105,mid);
      g.textBaseline='alphabetic';
    });
    return new Promise(function(res){ c.toBlob(res,'image/png'); });
  });
}
ACT.grShare=function(){
  if(myLevel()<2||!grStaff())return;
  var x=grHonorData(); if(!x.rows.length)return;
  grDraw(x).then(function(blob){
    if(!blob){toast('تعذّر إنشاء الصورة');return;}
    var url=URL.createObjectURL(blob);
    M.push({title:'صورة لوحة الشرف',wide:1,body:function(){
      return '<img src="'+url+'" alt="لوحة الشرف" style="width:100%;border-radius:14px">'+
        '<div class="btns" style="margin-top:10px"><button type="button" class="btn pri" data-act="grSend">مشاركة أو حفظ الصورة</button></div>';
    }});
    S.ui.grBlob=blob;
  });
};
ACT.grSend=function(){
  var blob=S.ui.grBlob; if(!blob)return;
  var name='لوحة-الشرف-'+grMonth().ym+'.png';
  var file=null; try{ file=new File([blob],name,{type:'image/png'}); }catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})) navigator.share({files:[file]}).catch(function(){});
  else downloadBlob(name,blob,'image/png');
};

/* ---------- 3) تقرير المركز الشهري ---------- */
function grCenters(){ return (S.centers||[]).slice(); }
function grCenterData(){
  var m=grMonth(), list=grCenters(), cid=S.ui.grCenter||'';
  if(!list.some(function(c){return c.id===cid;}))cid=list.length?list[0].id:'';
  var seen={}, rows=[], to=m.to<today()?m.to:today();
  S.enrollments.forEach(function(e){
    if(e.year!==curYear()||e.status!=='نشط'||seen[e.studentId]||!D.sMap[e.studentId])return;
    if(chOf(e).cid!==cid)return; seen[e.studentId]=1;
    var sid=e.studentId, last=fuLastRec(sid), goal=grGoalState(sid);
    rows.push({sid:sid,name:sName(sid),halaqa:hName(e.halaqaId),pt:pointsOf(sid,m.from,m.to),pages:grPages(sid,m.from,m.to),
      last:last,stalled:!!last&&last<addDays(today(),-FU_STALL_DAYS),goal:goal});
  });
  var t={p:0,l:0,a:0,pages:0,exams:0};
  rows.forEach(function(r){t.p+=r.pt.p;t.l+=r.pt.l;t.a+=r.pt.a;t.pages+=r.pages;t.exams+=r.pt.nExam;});
  var n=t.p+t.l+t.a;
  t.pages=Math.round(t.pages*100)/100;
  t.rate=n?Math.round((t.p+t.l)*100/n)+'%':'—';
  rows.sort(function(a,b){return b.pt.total-a.pt.total||(a.name<b.name?-1:1);});
  return {m:m,to:to,cid:cid,list:list,name:(find('centers',cid)||{}).name||'—',rows:rows,t:t,
    top:rows.filter(function(r){return r.pt.total>0;}).slice(0,10),
    /* التوقف والخطة يقاسان اليوم، فيظهران للشهر الحالي فقط */
    now:m.ym===today().slice(0,7),
    stalled:rows.filter(function(r){return r.stalled;}),
    late:rows.filter(function(r){return r.goal&&r.goal.late;})};
}
function grTable(head,rows){
  if(!rows.length)return '<p class="note">لا يوجد.</p>';
  return '<div class="tw"><table><thead><tr>'+head.map(function(a){return '<th>'+a+'</th>';}).join('')+'</tr></thead><tbody>'+
    rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+esc(c)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>';
}
function grReportBody(x){
  var t=x.t;
  var h='<div class="card rp-box"><h2>الملخص</h2>'+grTable(['الطلاب','نسبة الحضور','الغياب','صفحات الحفظ','الاختبارات'],[[x.rows.length,t.rate,t.a,t.pages,t.exams]])+'</div>';
  h+='<div class="card rp-box"><h2>أفضل الطلاب</h2>'+grTable(['#','الطالب','الحلقة','النقاط','صفحات الحفظ'],
    x.top.map(function(r,i){return [i+1,r.name,r.halaqa,r.pt.total,r.pages];}))+'</div>';
  if(x.now){
    h+='<div class="card rp-box"><h2>المتوقفون عن الحفظ (أكثر من 14 يوماً)</h2>'+grTable(['الطالب','الحلقة','آخر تسميع'],
      x.stalled.map(function(r){return [r.name,r.halaqa,r.last];}))+'</div>';
    if(x.late.length)h+='<div class="card rp-box"><h2>المتأخرون عن خطة الحفظ</h2>'+grTable(['الطالب','الحلقة','المنجز هذا الأسبوع','المطلوب'],
      x.late.map(function(r){return [r.name,r.halaqa,r.goal.done,r.goal.want];}))+'</div>';
  }
  return h;
}
VIEWS.monthrep=function(){
  if(myLevel()<3||!grStaff())return '<div class="card"><p class="note">لا تملك صلاحية هذه الصفحة.</p></div>';
  var x=grCenterData();
  var h=vh('تقرير الشهر','ملخص المركز: الحضور والحفظ وأفضل الطلاب',
    x.cid?'<button type="button" class="btn pri" data-act="grPrint">طباعة / PDF</button><button type="button" class="btn" data-act="grXlsx">'+ico('dl')+'تصدير Excel</button>':'');
  h+='<div class="card">'+grMonthBar()+(x.list.length>1?
    '<div class="fld" style="margin-top:10px"><label for="grCenter">المركز</label><select id="grCenter">'+
    x.list.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===x.cid?' selected':'')+'>'+esc(c.name)+'</option>';}).join('')+
    '</select></div>':'<p style="margin-top:8px"><b>'+esc(x.name)+'</b></p>')+'</div>';
  return h+(x.cid?grReportBody(x):'<div class="card"><p class="note">لا يوجد مركز.</p></div>');
};
ACT.grPrint=function(){
  if(myLevel()<3||!grStaff())return;
  var x=grCenterData(), w=window.open('','_blank');
  if(!w){toast('اسمح بالنوافذ المنبثقة');return;}
  var title='تقرير الشهر — '+x.name;
  w.document.write(standalone(title,'<div class="rp">'+rptLetterhead(title,x.m.label)+grReportBody(x)+'</div>','a4p'));
  w.document.close();
  toast('في نافذة الطباعة اختر «حفظ بصيغة PDF» والورق A4');
  setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} },700);
};
ACT.grXlsx=function(){
  if(myLevel()<3||!grStaff())return;
  var x=grCenterData();
  downloadXlsx('تقرير-الشهر-'+x.name+'-'+x.m.ym,[{name:'الطلاب',
    head:['الطالب','الحلقة','حاضر','متأخر','غائب','صفحات الحفظ','الاختبارات','النقاط','آخر تسميع'],
    rows:x.rows.map(function(r){return [r.name,r.halaqa,r.pt.p,r.pt.l,r.pt.a,r.pages,r.pt.nExam,r.pt.total,r.last];})}]);
};
document.addEventListener('change',function(ev){
  var id=ev.target&&ev.target.id;
  if(id==='grCenter'||id==='grHalaqa'){S.ui[id]=ev.target.value;render();}
});

/* ---------- القوائم ---------- */
NAV_ALL.push(['honor','لوحة الشرف','الشرف','star','الحلقة والتعليم'],['monthrep','تقرير الشهر','تقرير الشهر','rep','التقارير']);
NAV.push(NAV_ALL[NAV_ALL.length-2],NAV_ALL[NAV_ALL.length-1]);
ED_MENU.forEach(function(g){
  if(g.h==='الحلقة والتعليم')g.items.push(['honor','لوحة الشرف']);
  if(g.h==='التقارير')g.items.push(['monthrep','تقرير الشهر']);
});
var __gr_nav=navAllowed;
navAllowed=function(v){
  if(v==='honor')return myLevel()>=2&&grStaff();
  if(v==='monthrep')return myLevel()>=3&&grStaff();
  return __gr_nav.apply(this,arguments);
};

/* ---------- 1) النسخة الاحتياطية التلقائية الأسبوعية (تبقى على جهاز المدير العام) ---------- */
var GR_BK={list:[],busy:false,checked:''};
function grBkAllowed(){ return myLevel()>=6 && !S.va && S.mode==='shared'; }
function grIdb(mode,fn){
  return new Promise(function(res,rej){
    var o=indexedDB.open('fursan-backups',1);
    o.onupgradeneeded=function(){o.result.createObjectStore('b',{keyPath:'ts'});};
    o.onerror=function(){rej(o.error);};
    o.onsuccess=function(){
      var db=o.result, tx=db.transaction('b',mode), out=fn(tx.objectStore('b'));
      tx.oncomplete=function(){db.close();res(out&&out.result);};
      tx.onerror=tx.onabort=function(){db.close();rej(tx.error);};
    };
  });
}
function grBkList(){
  return grIdb('readonly',function(s){return s.getAll();}).then(function(a){
    GR_BK.list=(a||[]).sort(function(x,y){return y.ts-x.ts;}); return GR_BK.list;
  });
}
function grBkMake(){
  var out={exportedAt:new Date().toISOString(),version:'2.0',institution:S.settings.institution,settings:S.settings};
  COLS.forEach(function(c){out[c]=S[c];});
  var json=JSON.stringify(out), rec={ts:Date.now(),json:json,size:json.length,students:(S.students||[]).length,saved:false};
  return grIdb('readwrite',function(s){s.put(rec);}).then(grBkList).then(function(a){
    var old=a.slice(4); if(!old.length)return a;
    return grIdb('readwrite',function(s){old.forEach(function(r){s.delete(r.ts);});}).then(grBkList);
  });
}
function grBkTick(){
  if(GR_BK.busy||typeof indexedDB==='undefined'||!grReady()||!grBkAllowed())return;
  /* فحص واحد يومياً */
  if(GR_BK.checked===today())return;
  GR_BK.busy=true;
  grBkList().then(function(a){
    if(a.length&&Date.now()-a[0].ts<7*864e5)return null;
    if(!(S.students||[]).length)return null;
    return grBkMake().then(function(){toast('حُفظت النسخة الاحتياطية الأسبوعية على هذا الجهاز');});
  }).then(function(){GR_BK.checked=today();GR_BK.busy=false;if(S.view==='dash'||S.view==='set')refresh();},
          function(e){GR_BK.busy=false;GR_BK.checked=today();console.error('auto backup',e);});
}
setInterval(grBkTick,20000);
function grBkDate(ts){ var d=new Date(ts); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
ACT.grBkSave=function(d){
  if(!grBkAllowed())return;
  requirePassword(function(){
    var r=GR_BK.list.filter(function(x){return String(x.ts)===String(d.ts);})[0]; if(!r)return;
    downloadBlob('نسخة-احتياطية-'+grBkDate(r.ts)+'.json',r.json,'application/json;charset=utf-8');
    r.saved=true;
    grIdb('readwrite',function(s){s.put(r);}).then(function(){render();},function(){});
  });
};
ACT.grBkNow=function(){
  if(!grBkAllowed())return;
  grBkMake().then(function(){toast('أُنشئت النسخة');render();},function(){toast('تعذّر إنشاء النسخة على هذا الجهاز');});
};
function grBkRow(r){
  return '<div class="li"><div><b>'+grBkDate(r.ts)+'</b><small>'+fmt(r.size/1024)+' <span>كيلوبايت</span> · '+r.students+' <span>طالباً</span>'+
    (r.saved?' · <span>حُفظ ملفها</span>':'')+'</small></div>'+
    '<button type="button" class="btn sm'+(r.saved?'':' pri')+'" data-act="grBkSave" data-ts="'+r.ts+'">حفظ الملف</button></div>';
}
var __gr_set=VIEWS.set;
VIEWS.set=function(){
  var h=__gr_set.apply(this,arguments);
  if(!grBkAllowed())return h;
  return h+'<div class="card"><h2>النسخ التلقائي الأسبوعي</h2>'+
    '<p class="note">تُنشأ نسخة كل أسبوع عند فتح التطبيق وتبقى في هذا الجهاز (آخر 4 نسخ). احفظ ملفها خارج الجهاز أيضاً.</p>'+
    (GR_BK.list.length?'<div class="list">'+GR_BK.list.map(grBkRow).join('')+'</div>':'<p class="note">لا توجد نسخة بعد.</p>')+
    '<div class="btns" style="margin-top:10px"><button type="button" class="btn" data-act="grBkNow">إنشاء نسخة الآن</button></div></div>';
};
var __gr_dash=VIEWS.dash;
VIEWS.dash=function(){
  var h=__gr_dash.apply(this,arguments), r=GR_BK.list[0];
  if(!grBkAllowed()||!r||r.saved)return h;
  return '<div class="card" style="border:2px solid var(--accent)"><h2>نسخة احتياطية جاهزة</h2><div class="list">'+grBkRow(r)+'</div></div>'+h;
};

/* ---------- دعوة تفعيل الإشعارات في الصفحة الرئيسية (كان الزر مخفياً داخل صفحة الإشعارات) ---------- */
function grInApp(){ return /FBAN|FBAV|Instagram|Telegram|Line\/|; wv\)/i.test(navigator.userAgent); }
function grPushCard(){
  if(S.mode!=='shared'||!SB.user||S.va)return '';
  var later=0; try{later=+localStorage.getItem('pushLater')||0;}catch(e){}
  if(Date.now()-later<3*864e5)return '';
  var msg='', btn='';
  if(!pushSupported()){
    if(pushIsIOS()&&!pushStandalone())msg='على الآيفون: افتح الموقع في Safari، اضغط «مشاركة» ثم «إضافة إلى الشاشة الرئيسية»، وافتح التطبيق من أيقونته وفعّل الإشعارات.';
    else if(grInApp())msg='هذا المتصفح الداخلي لا يدعم الإشعارات. افتح الرابط في Chrome ثم فعّلها.';
    else return '';
  }else if(pushPerm()==='default'){
    msg='فعّل الإشعارات لتصلك التنبيهات على هذا الهاتف حتى والتطبيق مغلق.';
    btn='<button type="button" class="btn pri" data-act="pushEnable">تفعيل الإشعارات</button>';
  }else if(pushPerm()==='denied'){
    msg='الإشعارات محظورة على هذا الجهاز. من إعدادات الهاتف أو المتصفح اسمح بإشعارات الموقع.';
  }else if(PUSH_ST.err&&PUSH_ST.uid!==SB.user.id){
    msg='تعذّر تسجيل هذا الجهاز لاستقبال الإشعارات.';
    btn='<button type="button" class="btn pri" data-act="pushResub">إعادة المحاولة</button>';
  }else return '';
  return '<div class="card" style="border:2px solid var(--accent)"><h2>إشعارات الهاتف</h2><p class="note">'+msg+'</p>'+
    (btn&&PUSH_ST.err?'<p class="note" dir="ltr">'+esc(PUSH_ST.err)+'</p>':'')+
    '<div class="btns" style="margin-top:10px">'+btn+'<button type="button" class="btn" data-act="grPushLater">لاحقاً</button></div></div>';
}
ACT.grPushLater=function(){ try{localStorage.setItem('pushLater',String(Date.now()));}catch(e){} render(); };
['dash','portal'].forEach(function(v){
  var prev=VIEWS[v];
  VIEWS[v]=function(){
    var h=prev.apply(this,arguments);
    /* لوحة الطالب تستدعي البوابة: لا نكرر البطاقة */
    return h.indexOf('grPushLater')>=0?h:grPushCard()+h;
  };
});
