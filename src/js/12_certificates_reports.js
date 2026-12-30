/* ============================================================
   3) صفحة الشهادات
   ============================================================ */
function certAgeDays(c){
  if(!c||!c.date) return 0;
  return Math.floor((Date.now()-new Date(c.date).getTime())/86400000);
}
function isCertOld(c){ return certAgeDays(c)>=365; }
function generateCertPDF(cert){
  return new Promise(function(resolve,reject){
    if(typeof html2pdf==='undefined'){ reject(new Error('مكتبة PDF غير محمّلة')); return; }
    var box=document.createElement('div');
    box.innerHTML=certMarkup(cert);
    box.style.cssText='position:fixed;left:-9999px;top:0;width:1123px;background:#fff;padding:0;';
    document.body.appendChild(box);
    function done(){ if(box.parentNode) box.parentNode.removeChild(box); }
    setTimeout(function(){
      var el=box.querySelector('.cert');
      if(!el){ done(); reject(new Error('لم يُعثر على الشهادة')); return; }
      html2pdf().from(el).set({
        margin:0, image:{type:'jpeg',quality:0.95}, pagebreak:{mode:'avoid-all'},
        html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff',logging:false},
        jsPDF:{unit:'mm',format:'a4',orientation:'landscape'}
      }).outputPdf('blob').then(function(b){ done(); resolve(b); },function(er){ done(); reject(er); });
    },600);
  });
}
async function generateCertsZip(certs,onProgress){
  if(typeof JSZip==='undefined') throw new Error('مكتبة ZIP غير محمّلة');
  var zip=new JSZip(), errors=[];
  for(var i=0;i<certs.length;i++){
    var c=certs[i];
    try{
      var pdf=await generateCertPDF(c);
      zip.file(fname(certName(c))+'-'+certNo(c.certNo)+'.pdf',pdf);
    }catch(er){ console.warn('PDF failed',c.id,er); errors.push(c); }
    if(onProgress) onProgress(i+1,certs.length);
  }
  var blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6}});
  return {blob:blob,errors:errors};
}
function vCerts(){
  var k = S.ui.ck || '';
  var fl = S.ui.ckfilter || 'all';
  var all = S.certificates;
  var nOld = all.filter(isCertOld).length;
  var rows = all.filter(function(c){ return !k || c.kind === k; });
  if(fl==='active') rows = rows.filter(function(c){ return !isCertOld(c); });
  if(fl==='old') rows = rows.filter(isCertOld);
  rows.sort(function(a, b){ return num(b.certNo) - num(a.certNo); });
  var h = vh('الشهادات',
    'شهادات رقمية للطلاب والمعلمين · يمكن حفظها وطباعتها' + (nOld ? ' · ' + nOld + ' قديمة' : ''),
    W('<button type="button" class="btn" data-act="exportCertsXlsx">' + ico('dl') + 'تحميل (Excel)</button>') +
    A('<button type="button" class="btn" data-act="downloadCertsZip" data-c="mine">' + ico('dl') + 'تنزيل الشهادات (ZIP)</button>') +
    W('<button type="button" class="btn pri" data-act="newCert">' + ico('plus') + 'شهادة جديدة</button>'));
  if(nOld && myLevel()>=3){
    h += '<div class="card" style="border:2px solid var(--bad)"><div class="mh2"><div>' +
      '<h2 style="color:var(--bad);margin:0">' + ico('warn') + ' ' + nOld + ' شهادة قديمة (أكثر من سنة)</h2>' +
      '<p class="note" style="margin-top:6px">نزّل نسخة ZIP قبل الحذف. تُحفظ نسخة من بيانات كل شهادة بالأرشيف داخل قاعدة البيانات، ولا يمكن استرجاعها من التطبيق.</p>' +
      '</div><div class="btns">' +
      '<button type="button" class="btn" data-act="downloadCertsZip" data-c="old">' + ico('dl') + 'تنزيل القديمة (ZIP)</button>' +
      '<button type="button" class="btn danger" data-act="deleteOldCerts">' + ico('trash') + 'حذف القديمة (' + nOld + ')</button>' +
      '</div></div></div>';
  }
  h += '<div class="filters">' +
    '<select id="ck" data-bind="ck">' + selOpts(CERT_KINDS, k, 'كل الأنواع') + '</select>' +
    '<div class="tabs" role="group">' +
      [['all','الكل (' + all.length + ')'],['active','النشطة (' + (all.length-nOld) + ')'],['old','القديمة (' + nOld + ')']].map(function(x){
        return '<button type="button" data-act="certFilter" data-k="' + x[0] + '" aria-pressed="' + (fl===x[0]) + '">' + x[1] + '</button>';
      }).join('') +
    '</div></div>';
  if(!rows.length){
    return h + emptyBox(fl==='old' ? 'لا توجد شهادات قديمة' : 'لا توجد شهادات',
      fl==='old' ? 'كل الشهادات حديثة.' : 'أصدر شهادة عند إتمام جزء أو اجتياز اختبار.',
      fl==='old' ? '' : W('<button type="button" class="btn pri" data-act="newCert">إصدار شهادة</button>'));
  }
  h += tbl([
    {h:'الرقم', f:function(c){ return esc(certNo(c.certNo)); }},
    {h:'المستلم', f:function(c){
      return esc(certName(c)) + '<span class="sub">' + (c.recipientType === 'teacher' ? 'معلم' : 'طالب') + '</span>';
    }},
    {h:'الشهادة', f:function(c){
      return esc(certTitle(c)) + (c.auto ? '<span class="pill acc">تلقائية</span>' : '') + (isCertOld(c) ? ' <span class="pill bad">قديمة</span>' : '');
    }},
    {h:'التاريخ', f:function(c){
      var age = certAgeDays(c);
      return '<span' + (age>=365 ? ' style="color:var(--bad)"' : '') + '>' + esc(c.date) + '<small style="display:block">منذ ' + age + ' يوم</small></span>';
    }},
    {h:'', a:1, f:function(c){
      return '<button type="button" class="ibtn" data-act="viewCert" data-id="' + c.id + '" aria-label="عرض">' + ico('eye') + '</button>' +
        ((myRole()==='student'||myRole()==='parent') ? '' : '<button type="button" class="ibtn" data-act="pdfCert" data-id="' + c.id + '" aria-label="تحميل PDF" title="PDF">' + ico('rep') + '</button>') +
        '<button type="button" class="ibtn" data-act="exportCert" data-id="' + c.id + '" aria-label="تحميل" title="HTML">' + ico('dl') + '</button>' +
        W('<button type="button" class="ibtn" data-act="delCert" data-id="' + c.id + '" aria-label="حذف">' + ico('trash') + '</button>');
    }}
  ], rows);
  return h;
}
VIEWS.certs = vCerts;
ACT.certFilter = function(d){ S.ui.ckfilter = d.k; render(); };
ACT.pdfCert = function(d){
  if(myRole()==='student'||myRole()==='parent') return;
  var c = find('certificates', d.id); if(!c) return;
  toast('جارٍ تجهيز PDF...');
  generateCertPDF(c).then(function(blob){
    downloadBlob('شهادة-' + fname(certName(c)) + '-' + certNo(c.certNo) + '.pdf', blob, 'application/pdf');
  }, function(er){ toast('تعذّر توليد PDF: ' + (er.message || '')); });
};
ACT.downloadCertsZip = async function(d){
  if(myLevel()<3){ toast('ليست لديك صلاحية'); return; }
  var certs = S.certificates.slice();   /* القائمة مفلترة أصلاً بحسب نطاقك */
  if(d.c==='old') certs = certs.filter(isCertOld);
  if(!certs.length){ toast('لا توجد شهادات للتنزيل'); return; }
  if(certs.length > 100 && !hbOk('ستُنشأ '+certs.length+' شهادة وقد يستغرق ذلك عدة دقائق. لا تُغلق الصفحة. متابعة؟', function(){ ACT.downloadCertsZip(d); })) return;
  M.push({
    title:'تنزيل ' + certs.length + ' شهادة',
    body:function(){
      return '<div class="card" style="text-align:center;padding:20px"><b>جارٍ التجهيز...</b>' +
        '<div class="ptrack" style="margin-top:12px;height:14px"><span id="zipBar" style="width:0%;transition:width .3s"></span></div>' +
        '<p class="note" id="zipStatus" style="margin-top:10px">0 / ' + certs.length + '</p>' +
        '<p class="note" style="font-size:12px">قد يستغرق دقيقة أو أكثر — لا تُغلق النافذة.</p></div>';
    }
  });
  try{
    var res = await generateCertsZip(certs, function(done,total){
      var b = document.getElementById('zipBar'), s = document.getElementById('zipStatus');
      if(b) b.style.width = Math.round(done/total*100) + '%';
      if(s) s.textContent = done + ' / ' + total;
    });
    downloadBlob('شهادات-' + (d.c==='old' ? 'القديمة' : 'نطاقي') + '-' + today() + '.zip', res.blob, 'application/zip');
    M.pop();
    toast('تم تنزيل ' + (certs.length - res.errors.length) + ' شهادة' + (res.errors.length ? ' — تعذّر ' + res.errors.length : ''));
  }catch(er){
    M.pop();
    toast('تعذّر التنزيل: ' + (er.message || ''));
  }
};
ACT.deleteOldCerts = function(){
  if(myLevel()<3) return;
  var olds = S.certificates.filter(isCertOld);
  if(!olds.length){ toast('لا توجد شهادات قديمة في نطاقك'); return; }
  confirmBox('حذف ' + olds.length + ' شهادة قديمة',
    'تُحفظ نسخة من بيانات كل شهادة بالأرشيف داخل قاعدة البيانات ثم تُحذف من القائمة، ولا يمكن استرجاعها من التطبيق. تأكد أنك نزّلت ZIP أولاً.',
    'حذف', async function(){
      var done = 0, myId = SB.user ? SB.user.id : 'local';
      for(var i=0;i<olds.length;i++){
        try{
          await Data.put('docs_archive', olds[i].id, Object.assign({}, olds[i], {archivedAt:new Date().toISOString(), archiveReason:'cert_1year_manual', archivedBy:myId}));
          await Data.del('certificates', olds[i].id);
          done++;
        }catch(er){ console.error('delete failed', olds[i].id, er); }
      }
      toast('تم حذف ' + done + ' من ' + olds.length + ' شهادة');
    });
};
/* ============================================================
   المذاكرات + شهادات نهاية المرحلة (للمعلم)
   ============================================================ */
function exKey(hid){return hid+'|'+curYear();}
function exDoc(hid){
  var key=exKey(hid);
  var d=(S.mgrades||[]).filter(function(g){return g.id===key;})[0];
  var h=find('halaqat',hid)||{};
  return d||{id:key,halaqaId:hid,teacherId:h.teacherId||'',centerId:h.centerId||'',year:curYear(),subjects:[],marks:{}};
}
function exStats(doc,sid){
  var m=(doc.marks&&doc.marks[sid])||{},vals=[];
  (doc.subjects||[]).forEach(function(sj){var v=m[sj];if(v!==''&&v!=null&&!isNaN(+v))vals.push(+v);});
  if(!vals.length)return null;
  var sum=vals.reduce(function(a,b){return a+b;},0),avg=sum/vals.length,fin=Math.round(avg);
  return {sum:Math.round(sum*10)/10,avg:Math.round(avg*10)/10,final:fin,rating:examRating(fin,exCfg(doc.centerId)),count:vals.length};
}
function vExamCerts(){
  var hs=S.halaqat.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  var hid=S.ui.exHal;
  if(!hs.some(function(x){return x.id===hid;}))hid=hs[0]&&hs[0].id||'';
  S.ui.exHal=hid;
  var h=vh('المذاكرات وشهادات نهاية المرحلة','أضف مذاكرة (اسم المادة) ثم علامة كل طالب من 100، وأنشئ الشهادات للجميع.');
  if(!hs.length)return h+emptyBox('لا توجد حلقات','أنشئ حلقة وسجّل فيها طلاباً أولاً.','');
  var doc=exDoc(hid);
  var cfg=exCfg(doc.centerId);
  var enr=S.enrollments.filter(function(e){return e.halaqaId===hid&&e.year===curYear()&&e.status==='نشط';});
  var seen={};enr=enr.filter(function(e){if(seen[e.studentId])return false;seen[e.studentId]=1;return !!D.sMap[e.studentId];});
  enr.sort(function(a,b){return sName(a.studentId)<sName(b.studentId)?-1:1;});
  h+='<div class="filters"><select id="exHal" data-bind="exHal" aria-label="الحلقة">'+
    hs.map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id===hid?' selected':'')+'>'+esc(x.name)+(x.level?' — '+esc(x.level):'')+'</option>';}).join('')+
    '</select>'+
    '<button type="button" class="btn" data-act="addExamSubject">'+ico('plus')+'إضافة مذاكرة</button>'+
    '<button type="button" class="btn" data-act="saveMarks">حفظ العلامات</button>'+
    '<button type="button" class="btn pri" data-act="makeExamCerts">'+ico('cert')+'إنشاء شهادات الجميع</button>'+
    (myLevel()>=3?'<button type="button" class="btn" data-act="examCfg">إعدادات التقييم</button>':'')+'</div>'+
    '<p class="note">التقدير: '+cfg.t.slice().sort(function(a,b){return b.m-a.m;}).map(function(x){return esc(x.n)+' من '+x.m;}).join(' · ')+' · دون ذلك: '+esc(cfg.low)+'</p>';
  if(!enr.length)return h+emptyBox('لا يوجد طلاب في هذه الحلقة','سجّل الطلاب في الحلقة من صفحة «التسجيلات».','');
  if(!(doc.subjects||[]).length)h+='<p class="note">لم تُضف مذاكرات بعد. اضغط «إضافة مذاكرة» واكتب اسم المادة.</p>';
  h+='<div class="tw"><table><thead><tr><th>الطالب</th>'+
    (doc.subjects||[]).map(function(sj,i){return '<th>'+esc(sj)+' <button type="button" class="ibtn" data-act="delExamSubject" data-i="'+i+'" aria-label="حذف المادة" title="حذف المادة">×</button></th>';}).join('')+
    '<th>'+esc(cfg.sumL)+'</th><th>'+esc(cfg.avgL)+'</th><th>'+esc(cfg.finL)+' /100</th><th>التقدير</th><th></th></tr></thead><tbody>'+
    enr.map(function(e){
      var sid=e.studentId,m=(doc.marks&&doc.marks[sid])||{},st=exStats(doc,sid);
      return '<tr><td><b>'+esc(sName(sid))+'</b></td>'+
        (doc.subjects||[]).map(function(sj){
          return '<td><input class="mg-in" type="number" min="0" max="100" step="any" inputmode="decimal" style="width:76px" data-s="'+esc(sid)+'" data-sub="'+esc(sj)+'" value="'+esc(m[sj]==null?'':m[sj])+'"></td>';
        }).join('')+
        '<td>'+(st?st.sum:'—')+'</td><td>'+(st?st.avg:'—')+'</td><td><b>'+(st?st.final:'—')+'</b></td><td>'+(st?esc(st.rating):'—')+'</td>'+
        '<td>'+(st?'<button type="button" class="btn sm" data-act="makeExamCert" data-s="'+esc(sid)+'">شهادة</button>':'')+'</td></tr>';
    }).join('')+'</tbody></table></div>';
  return h;
}
VIEWS.examcerts=vExamCerts;
function readMarks(doc){
  var marks=JSON.parse(JSON.stringify(doc.marks||{})),bad='';
  document.querySelectorAll('.mg-in').forEach(function(i){
    var sid=i.getAttribute('data-s'),sub=i.getAttribute('data-sub'),v=i.value.trim();
    marks[sid]=marks[sid]||{};
    if(v===''){delete marks[sid][sub];return;}
    var n=+v;if(isNaN(n)||n<0||n>100){bad='العلامات بين 0 و100.';return;}
    marks[sid][sub]=n;
  });
  return {marks:marks,bad:bad};
}
function putExDoc(doc){
  return Data.put('mgrades',doc.id,Object.assign({},doc,{halaqaId:doc.halaqaId,teacherId:doc.teacherId,centerId:doc.centerId,year:doc.year}));
}
ACT.addExamSubject=function(){
  if(!canWrite())return;
  var hid=S.ui.exHal;if(!hid)return;
  M.push({title:'إضافة مذاكرة',values:{},fields:[{k:'name',l:'اسم المادة / المذاكرة',req:1,full:1,hint:'مثال: التجويد، الفقه، السيرة'}],
    submit:function(x){
      var nm=String(x.name||'').trim();if(!nm)return 'أدخل اسم المادة.';
      var doc=exDoc(hid);
      if((doc.subjects||[]).indexOf(nm)>=0)return 'هذه المادة موجودة.';
      var rm=readMarks(doc);doc.marks=rm.marks;
      doc.subjects=(doc.subjects||[]).concat([nm]);
      return putExDoc(doc).then(function(){toast('أُضيفت المذاكرة');});
    }});
};
ACT.delExamSubject=function(d){
  if(!canWrite())return;
  var doc=exDoc(S.ui.exHal),nm=(doc.subjects||[])[+d.i];if(nm==null)return;
  confirmBox('حذف المادة','ستُحذف «'+nm+'» وعلاماتها.','حذف',function(){
    doc.subjects=doc.subjects.filter(function(x){return x!==nm;});
    Object.keys(doc.marks||{}).forEach(function(s){delete doc.marks[s][nm];});
    putExDoc(doc).then(function(){toast('حُذفت المادة');});
  });
};
ACT.saveMarks=function(){
  if(!canWrite())return;
  var doc=exDoc(S.ui.exHal),rm=readMarks(doc);
  if(rm.bad){toast(rm.bad);return;}
  doc.marks=rm.marks;
  putExDoc(doc).then(function(){toast('حُفظت العلامات');},function(e){toast('فشل الحفظ: '+errMsg(e));});
};
function examCertData(doc,sid){
  var st=exStats(doc,sid);if(!st)return null;
  var m=doc.marks[sid],subj=[];
  (doc.subjects||[]).forEach(function(sj){if(m[sj]!==''&&m[sj]!=null)subj.push({name:sj,grade:m[sj]});});
  var h=find('halaqat',doc.halaqaId)||{};
  var cf=exCfg(doc.centerId);
  return {kind:EXAM_KIND,subjects:subj,sum:st.sum,avg:st.avg,final:st.final,rating:st.rating,sumL:cf.sumL,avgL:cf.avgL,finL:cf.finL,
    examKey:doc.id,halaqaId:doc.halaqaId,level:h.level||'',signer:h.teacherId?tName(h.teacherId):''};
}
function issueExamCerts(sids){
  var doc=exDoc(S.ui.exHal),rm=readMarks(doc);
  if(rm.bad){toast(rm.bad);return;}
  doc.marks=rm.marks;
  var ps=[putExDoc(doc)],n=0,no=nextCert();
  sids.forEach(function(sid){
    var d=examCertData(doc,sid);if(!d)return;
    var old=S.certificates.filter(function(c){return c.kind===EXAM_KIND&&c.recipientId===sid&&c.examKey===doc.id;})[0];
    var id=old?old.id:uid(),cn=old?old.certNo:no++;
    ps.push(Data.put('certificates',id,Object.assign({},old||{},d,{recipientType:'student',recipientId:sid,date:today(),certNo:cn})));
    n++;
  });
  if(!n){toast('أدخل علامة واحدة على الأقل.');return;}
  Promise.all(ps).then(function(){toast('تم إنشاء/تحديث '+n+' شهادة، وهي تصل الآن إلى الطلاب.');},function(e){toast('فشل الحفظ: '+errMsg(e));});
}
ACT.makeExamCerts=function(){
  if(!canWrite())return;
  var doc=exDoc(S.ui.exHal);
  var sids=S.enrollments.filter(function(e){return e.halaqaId===doc.halaqaId&&e.year===curYear()&&e.status==='نشط';}).map(function(e){return e.studentId;});
  confirmBox('إنشاء الشهادات','ستُنشأ شهادة لكل طالب لديه علامات، وتُحدَّث الشهادات السابقة لنفس الحلقة والسنة.','إنشاء',function(){issueExamCerts(sids);});
};
ACT.examCfg=function(){
  if(myLevel()<3)return;
  var hid=S.ui.exHal,h=find('halaqat',hid);
  if(!h||!h.centerId){toast('اختر حلقة تتبع لمركز.');return;}
  var cid=h.centerId,cfg=exCfg(cid),t=cfg.t.slice().sort(function(a,b){return b.m-a.m;});
  while(t.length<4)t.push({n:'',m:''});
  var v={sumL:cfg.sumL,avgL:cfg.avgL,finL:cfg.finL,low:cfg.low};
  var fields=[
    {k:'sumL',l:'اسم «المجموع»'},{k:'avgL',l:'اسم «المتوسط»'},{k:'finL',l:'اسم «العلامة النهائية»',full:1}
  ];
  t.slice(0,4).forEach(function(x,i){
    v['n'+i]=x.n;v['m'+i]=x.m;
    fields.push({k:'n'+i,l:'اسم التقدير '+(i+1)},{k:'m'+i,l:'الحد الأدنى للعلامة',t:'number',min:0,max:100});
  });
  fields.push({k:'low',l:'التقدير لما دون الحد الأدنى الأخير',full:1});
  M.push({
    title:'إعدادات التقييم — '+((D.cMap[cid]&&D.cMap[cid].name)||'المركز'),
    values:v,fields:fields,wide:1,
    submit:function(x){
      var tiers=[];
      for(var i=0;i<4;i++){
        var n=String(x['n'+i]||'').trim(),m=x['m'+i];
        if(!n&&(m===''||m==null))continue;
        if(!n||m===''||isNaN(+m))return 'أكمل اسم التقدير وحده الأدنى لكل صف.';
        tiers.push({n:n,m:+m});
      }
      if(!tiers.length)return 'أدخل تقديراً واحداً على الأقل.';
      var cfgNew={t:tiers,low:String(x.low||'').trim()||EX_DEF.low,sumL:String(x.sumL||'').trim()||EX_DEF.sumL,avgL:String(x.avgL||'').trim()||EX_DEF.avgL,finL:String(x.finL||'').trim()||EX_DEF.finL};
      return Data.put('mgrades','cfg|'+cid,{kind:'cfg',centerId:cid,cfg:cfgNew}).then(function(){toast('حُفظت إعدادات التقييم لهذا المركز');});
    }
  });
};
ACT.makeExamCert=function(d){if(!canWrite())return;issueExamCerts([d.s]);};
/* ============================================================
   4) نموذج إصدار شهادة
   ============================================================ */
function certForm(rid, kind, juz){
  var kinds = allowedCertKinds();
  var opts = [['','اختر المستلم…']].concat(
    S.students.filter(function(s){ return s.status === 'مقبول'; })
      .sort(function(a,b){ return a.name < b.name ? -1 : 1; })
      .map(function(s){ return ['s:' + s.id, 'طالب — ' + s.name]; }),
    myLevel() < 3 ? [] : S.teachers.slice().sort(function(a,b){ return a.name < b.name ? -1 : 1; })
      .map(function(t){ return ['t:' + t.id, 'معلم — ' + t.name]; })
  );
  M.push({
    title: 'شهادة جديدة',
    values: { recipient: rid || '', kind: (kind && kinds.indexOf(kind) >= 0) ? kind : kinds[0], juz: juz || '', date: today(), mode: '', stage: '', score: '', rating: '' },
    fields: [
      {k:'recipient', l:'المستلم', t:'select', req:1, full:1, o:opts},
      {k:'kind', l:'نوع الشهادة', t:'select', o:kinds},
      {k:'juz', l:'الجزء (اختياري)', t:'number', min:1, max:30},
      {k:'mode', l:'طريقة الاختبار (اختياري)', t:'select', o:[['','—'],['ضبطًا','ضبطًا'],['غيبًا','غيبًا']]},
      {k:'stage', l:'المرحلة (للمراحل — اختياري)'},
      {k:'score', l:'العلامة (مثال: 48 من 50)'},
      {k:'rating', l:'التقدير (اختياري)', t:'select', o:[['','—'],['ممتاز','ممتاز'],['جيد جدًا','جيد جدًا'],['جيد','جيد'],['مقبول','مقبول']]},
      {k:'date', l:'التاريخ', t:'date', req:1},
      {k:'signer', l:'اسم الموقِّع (اختياري)'},
      {k:'note', l:'عبارة إضافية', full:1}
    ],
    submit: function(x){
      if(!x.recipient) return 'اختر المستلم.';
      if(allowedCertKinds().indexOf(x.kind) < 0) return 'شهادات القرآن يصدرها المشرف فقط.';
      var type = x.recipient.charAt(0) === 't' ? 'teacher' : 'student';
      var id = x.recipient.slice(2);
      var no = nextCert();
      var cid = uid();
      return Data.put('certificates', cid, {
        recipientType: type,
        recipientId: id,
        kind: x.kind,
        juz: x.juz ? num(x.juz) : '',
        mode: x.mode || '', stage: String(x.stage || '').trim(), score: String(x.score || '').trim(), rating: x.rating || '',
        date: x.date,
        signer: String(x.signer || '').trim(),
        note: String(x.note || '').trim(),
        certNo: no
      }).then(function(){
        toast('صدرت الشهادة ' + certNo(no));
        S.view = 'certs';
        render();
        setTimeout(function(){ openCert(cid); }, 60);
      });
    }
  });
}
ACT.newCert = function(d){
  if(myRole()==='teacher'){toast('غير متاح للمعلم.');return;}
  if(!canWrite()) return;
  if(myLevel() < 3){ toast('شهادات القرآن يصدرها المشرف. شهادات نهاية المرحلة من صفحة «المذاكرات».'); S.view = 'examcerts'; render(); return; }
  certForm(d && d.s ? 's:' + d.s : '', 'إتمام جزء من القرآن', d && d.j);
};
/* ============================================================
   5) عرض الشهادة
   ============================================================ */
function openCert(id){
  M.push({
    title: 'الشهادة',
    live: 1,
    wide: 1,
    body: function(){
      var c = find('certificates', id);
      if(!c) return '<p class="note">الشهادة غير موجودة.</p>';
      var _stu = (myRole()==='student'||myRole()==='parent');
      return '<div class="btns noprint">' +
        (_stu ? '' : '<button type="button" class="btn pri" data-act="exportCert" data-id="' + id + '">' + ico('dl') + 'حفظ (HTML)</button>') +
        '<button type="button" class="btn" data-act="printCert" data-id="' + id + '">' + ico('rep') + 'طباعة</button>' +
      '</div>' +
      certMarkup(c) +
      (_stu ? '' : '<p class="note">يُحفظ الملف بصيغة HTML. افتحه في المتصفح واختر طباعة ثم «حفظ بصيغة PDF».</p>');
    }
  });
}
ACT.viewCert = function(d){ openCert(d.id); };
ACT.exportCert = function(d){
  if(myRole()==='student'||myRole()==='parent') return;
  var c = find('certificates', d.id);
  if(!c) return;
  downloadBlob('شهادة-' + fname(certName(c)) + '-' + certNo(c.certNo) + '.html',
    standalone(certTitle(c), certMarkup(c), 'cert'), 'text/html;charset=utf-8');
};
ACT.printCert = function(d){
  var c = find('certificates', d.id);
  if(!c) return;
  var w = window.open('', '_blank');
  if(!w) return;
  w.document.write(standalone(certTitle(c), certMarkup(c), 'cert'));
  w.document.close();
  setTimeout(function(){ try{ w.print(); } catch(e){} }, 400);
};
ACT.delCert = function(d){
  if(!canWrite()) return;
  var c = find('certificates', d.id);
  if(!c) return;
  confirmBox('حذف الشهادة',
    'ستُحذف ' + certNo(c.certNo) + ' الخاصة بـ «' + certName(c) + '».',
    'حذف',
    function(){
      Promise.resolve(Data.put('docs_archive', c.id, Object.assign({}, c, {archivedAt:new Date().toISOString(), archiveReason:'cert_manual_delete', archivedBy:(SB.user?SB.user.id:'local')}))).catch(function(){})
        .then(function(){ return Data.del('certificates', c.id); })
        .then(function(){ toast('حُذفت وأُرشفت'); }, function(e){ toast(errMsg(e)); });
    });
};
/* ============================================================
   6) تصدير الشهادات إلى Excel
   ============================================================ */
ACT.exportCertsXlsx = function(){
  if(!S.certificates.length){ toast('لا توجد شهادات.'); return; }
  var head = ['رقم الشهادة', 'المستلم', 'نوع المستلم', 'نوع الشهادة', 'الجزء', 'التاريخ', 'ملاحظة'];
  var rows = S.certificates.slice().sort(function(a, b){ return num(a.certNo) - num(b.certNo); })
    .map(function(c){
      return [num(c.certNo), certName(c), c.recipientType === 'teacher' ? 'معلم' : 'طالب', c.kind, c.juz || '', c.date, c.note || ''];
    });
  downloadXlsx('الشهادات', [{ name: 'الشهادات', title: 'سجل الشهادات', head: head, rows: rows }], {});
};
/* ============================================================
   7) بيانات التقارير
   ============================================================ */
function reportData(){
  var Y = curYear();
  var kind = S.ui.rep || 'roster';
  var st = S.ui.rst || '';
  var sh = S.ui.rsh || '';
  var en = S.enrollments.filter(function(e){
    return e.year === Y && (!st || e.stage === st) && (!sh || e.shift === sh);
  });
  var stageIdx = stageList();
  en.sort(function(a, b){
    return (stageIdx.indexOf(a.stage) - stageIdx.indexOf(b.stage)) ||
      (a.section < b.section ? -1 : a.section > b.section ? 1 : 0) ||
      (sName(a.studentId) < sName(b.studentId) ? -1 : 1);
  });
  var r = { title: '', head: [], rows: [], nums: [], total: null };
  if(kind === 'roster'){
    r.title = 'كشف الطلاب — ' + Y;
    r.head = ['الرقم', 'الطالب', 'المرحلة', 'القسم', 'ذكور / إناث', 'حالة التسجيل', 'ولي الأمر', 'الهاتف'];
    r.rows = en.map(function(e){
      var s = D.sMap[e.studentId] || {};
      return [s.no || '', s.name || '', e.stage, e.section, e.shift, e.status, s.guardian || '', s.guardianPhone || s.phone || ''];
    });
  }
  return r;
}
/* ============================================================
   8) صفحة التقارير
   ============================================================ */
function vReports(){
  var kind = S.ui.rep || 'roster';
  var r = reportData();
  var h = vh('التقارير',
    'جاهزة للتصدير إلى CSV أو Excel',
    '<button type="button" class="btn" data-act="exportReport">' + ico('dl') + 'تصدير CSV</button>' +
    '<button type="button" class="btn pri" data-act="exportReportXlsx">' + ico('dl') + 'تصدير Excel</button>');
  var kinds = [['roster', 'كشف الطلاب']];
  h += '<div class="tabs" role="group">' +
    kinds.map(function(t){
      return '<button type="button" data-act="repKind" data-k="' + t[0] + '" aria-pressed="' + (kind === t[0]) + '">' + t[1] + '</button>';
    }).join('') +
  '</div>';
  h += '<div class="filters">' +
    '<select id="rst" data-bind="rst">' + selOpts(stageList(), S.ui.rst, 'كل المراحل') + '</select>' +
    '<select id="rsh" data-bind="rsh">' + selOpts(SHIFTS, S.ui.rsh, 'الكل') + '</select>' +
  '</div>';
  h += '<div class="card">' +
    '<div class="only-print"><b>' + esc(S.settings.institution) + '</b><br>' + esc(r.title) + ' · ' + today() + '</div>' +
    '<h2 class="noprint">' + esc(r.title) + '</h2>';
  if(!r.rows.length){
    h += emptyBox('لا توجد بيانات لهذا التقرير',
      'غيّر السنة أو المرحلة أو الفئة.', '');
  } else {
    var shown = r.rows.slice(0, LIMIT);
    var cols = r.head.map(function(hd, i){
      return {
        h: hd, n: r.nums.indexOf(i) >= 0,
        f: function(row){ return r.nums.indexOf(i) >= 0 ? fmt(row[i]) : esc(row[i]); }
      };
    });
    var foot = '';
    if(r.total){
      foot = '<tfoot><tr>' + r.head.map(function(hd, i){
        if(i === 0) return '<td>المجموع (' + fmt(r.rows.length) + ')</td>';
        var k = r.nums.indexOf(i);
        return k >= 0 ? '<td class="n">' + fmt(r.total[k]) + '</td>' : '<td></td>';
      }).join('') + '</tr></tfoot>';
    } else {
      foot = '<tfoot><tr><td colspan="' + r.head.length + '">العدد: ' + fmt(r.rows.length) + '</td></tr></tfoot>';
    }
    h += tbl(cols, shown, foot) + limitNote(r.rows.length) +
      '<p class="note noprint" style="margin-top:10px">للطباعة استخدم أمر الطباعة في المتصفح.</p>';
  }
  h += '</div>';
  return h;
}
VIEWS.rep = vReports;
ACT.repKind = function(d){ S.ui.rep = d.k; render(); };
/* ============================================================
   9) تصدير التقارير
   ============================================================ */
function csvOf(head, rows){
  return '\uFEFF' + [head].concat(rows).map(function(r){
    return r.map(function(c){
      return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"';
    }).join(',');
  }).join('\r\n');
}
ACT.exportReport = function(){
  var r = reportData();
  if(!r.rows.length){ toast('لا توجد بيانات.'); return; }
  var rows = r.rows.slice();
  if(r.total){
    rows.push(r.head.map(function(h, i){
      if(i === 0) return 'المجموع';
      var k = r.nums.indexOf(i);
      return k >= 0 ? r.total[k] : '';
    }));
  }
  downloadBlob(fname(r.title) + '.csv', csvOf(r.head, rows), 'text/csv;charset=utf-8');
};
ACT.exportReportXlsx = function(){
  var r = reportData();
  if(!r.rows.length){ toast('لا توجد بيانات.'); return; }
  var rows = r.rows.slice();
  if(r.total){
    rows.push(r.head.map(function(h, i){
      if(i === 0) return 'المجموع';
      var k = r.nums.indexOf(i);
      return k >= 0 ? r.total[k] : '';
    }));
  }
  if(typeof xpExport === 'function' && typeof XW !== 'undefined'){
    xpExport(fname(r.title), [{ name:'التقرير', title:r.title, head:r.head, rows:rows }], {}).then(
      function(){ toast('تم تنزيل الملف'); },
      function(){ exportReportXlsxLegacy(r, rows); });
    return;
  }
  exportReportXlsxLegacy(r, rows);
};
function exportReportXlsxLegacy(r, rows){
  if(typeof XLSX === 'undefined'){ toast('مكتبة Excel غير محمّلة.'); return; }
  try{
    var wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    var ws = XLSX.utils.aoa_to_sheet([r.head].concat(rows));
    ws['!cols'] = r.head.map(function(){ return { wch: 18 }; });
    XLSX.utils.book_append_sheet(wb, ws, 'التقرير');
    downloadBlob(fname(r.title) + '.xlsx',
      XLSX.write(wb, { type: 'array', bookType: 'xlsx' }),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } catch(e){ toast('تعذّر إنشاء الملف.'); }
}
/* ============================================================
   10) تقرير الطالب (HTML للأهل)
   ============================================================ */
function periodRange(){
  var k = S.ui.rpp || 'all';
  var t = today();
  if(k === '30'){
    var d = new Date(); d.setDate(d.getDate() - 30);
    return { f: d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()), t: t, label: 'آخر 30 يوماً' };
  }
  if(k === 'month') return { f: t.slice(0, 8) + '01', t: t, label: 'شهر ' + t.slice(0, 7) };
  return { f: '', t: '', label: 'كل الفترة' };
}
function reportMarkup(sid){
  var s = D.sMap[sid];
  if(!s) return '<p class="note">الطالب غير موجود.</p>';
  var pr = periodRange();
  var pt = pointsOf(sid, pr.f, pr.t);
  var mm = memoOf(sid);
  var tot = pt.p + pt.l + pt.a;
  var p = D.pg[sid] || {};
  var recs = (p.rec || []).filter(function(e){ return inR(e.d, pr.f, pr.t); })
    .sort(function(a, b){ return a.d < b.d ? 1 : -1; }).slice(0, 8);
  var exams = (p.exams || []).filter(function(e){ return inR(e.d, pr.f, pr.t); })
    .sort(function(a, b){ return a.d < b.d ? 1 : -1; });
  var notes = S.studentnotes.filter(function(n){ return n.studentId === sid; })
    .sort(function(a, b){ return (b.ts || 0) - (a.ts || 0); }).slice(0, 5);
  var en = S.enrollments.filter(function(e){ return e.studentId === sid && e.year === curYear(); })[0];
  var h = '<div class="rp">' +
    '<div class="rp-h">' +
      '<div><h2>تقرير الطالب</h2><small>' + esc(S.settings.institution) + '</small></div>' +
      '<div><b>' + esc(s.name) + '</b>' +
        '<small>رقم ' + esc(s.no) + (en ? ' · ' + esc(en.stage + ' ' + en.section + ' · ' + en.shift) : '') + '</small>' +
        '<small>' + esc(pr.label) + ' · ' + today() + '</small></div>' +
    '</div>';
  h += '<div class="rp-grid">' +
    '<div class="rp-box"><small>إجمالي النقاط</small><b>' + fmt(pt.total) + '</b></div>' +
    '<div class="rp-box"><small>الحضور</small><b>' + (tot ? Math.round(pt.p / tot * 100) + '%' : '—') + '</b>' +
      '<small>' + pt.p + ' حضور · ' + pt.l + ' تأخر · ' + pt.a + ' غياب</small></div>' +
    '<div class="rp-box"><small>الحفظ</small><b>' + mm.count + ' / 604</b>' +
      '<small>' + mm.pct + '% · ' + mm.done + ' جزءاً</small></div>' +
  '</div>';
  h += '<div><h3>تفصيل النقاط</h3><table><tbody>' +
    '<tr><td>الحضور</td><td class="n">' + sg(pt.att) + '</td></tr>' +
    '<tr><td>التسميع</td><td class="n">' + sg(pt.rec) + '</td></tr>' +
    '<tr><td>الاختبارات</td><td class="n">' + sg(pt.exam) + '</td></tr>' +
    '<tr><td>إضافات المعلم</td><td class="n">' + sg(pt.add) + '</td></tr>' +
    '<tr><td>مكافأة الحضور</td><td class="n">' + sg(pt.streak) + '</td></tr>' +
    '<tr><td><b>المجموع</b></td><td class="n"><b>' + fmt(pt.total) + '</b></td></tr>' +
  '</tbody></table></div>';
  if(recs.length){
    h += '<div><h3>آخر التسميعات</h3><table><thead><tr><th>التاريخ</th><th>الجزء</th><th>الصفحة</th><th>التقدير</th></tr></thead><tbody>' +
      recs.map(function(r){
        return '<tr><td>' + esc(r.d) + '</td><td>' + r.juz + '</td><td>' + r.page + '</td><td>' + GRADES[r.g] + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  if(exams.length){
    h += '<div><h3>الاختبارات</h3><table><thead><tr><th>التاريخ</th><th>الاختبار</th><th class="n">العلامة</th></tr></thead><tbody>' +
      exams.map(function(e){
        return '<tr><td>' + esc(e.d) + '</td><td>' + esc(e.title) + '</td><td class="n">' + fmt(e.mark) + ' / ' + fmt(e.max) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  if(notes.length){
    h += '<div><h3>ملاحظات</h3>' + notes.map(function(n){
      return '<div class="rp-note">' + esc(n.text) + ' <small>' + esc(n.date) + '</small></div>';
    }).join('') + '</div>';
  }
  h += '<div class="rp-foot">جزاكم الله خيراً على متابعتكم</div></div>';
  return h;
}
function fullReportMarkup(sid){
  var s = D.sMap[sid];
  if(!s) return '<p class="note">الطالب غير موجود.</p>';
  var t = today(), d30 = new Date(); d30.setDate(d30.getDate() - 30);
  var f30 = d30.getFullYear() + '-' + pad(d30.getMonth()+1) + '-' + pad(d30.getDate());
  var P = [ {f:'', t:''}, {f:f30, t:t} ];
  var p = D.pg[sid] || {};
  var en = S.enrollments.filter(function(e){ return e.studentId === sid && e.year === curYear(); })[0];
  var mm = memoOf(sid);
  function stats(r){
    var pt = pointsOf(sid, r.f, r.t), tot = pt.p + pt.l + pt.a;
    var rec = (p.rec || []).filter(function(e){ return inR(e.d, r.f, r.t); });
    var rash = (p.rash || []).filter(function(e){ return inR(e.d, r.f, r.t); });
    var ex = (p.exams || []).filter(function(e){ return inR(e.d, r.f, r.t); });
    var pcts = ex.filter(function(e){ return num(e.max) > 0; }).map(function(e){ return num(e.mark) / num(e.max) * 100; });
    return {pt:pt, rate: tot ? Math.round(pt.p / tot * 100) + '%' : '—',
      nw: rec.filter(function(e){ return e.t === 'new'; }).length + rash.length,
      rv: rec.filter(function(e){ return e.t === 'review'; }).length,
      tl: rec.filter(function(e){ return e.t === 'tilawa'; }).length,
      ne: ex.length, avg: pcts.length ? Math.round(pcts.reduce(function(a,b){ return a + b; }, 0) / pcts.length) + '%' : '—'};
  }
  var A = stats(P[0]), B = stats(P[1]);
  function row(l, a, b, bold){ return '<tr><td>' + (bold ? '<b>' + l + '</b>' : l) + '</td><td class="n">' + (bold ? '<b>' + a + '</b>' : a) + '</td><td class="n">' + (bold ? '<b>' + b + '</b>' : b) + '</td></tr>'; }
  var recs = (p.rec || []).filter(function(e){ return inR(e.d, f30, t); }).sort(function(a, b){ return a.d < b.d ? 1 : -1; }).slice(0, 14);
  var exams = (p.exams || []).filter(function(e){ return inR(e.d, f30, t); }).sort(function(a, b){ return a.d < b.d ? 1 : -1; });
  var certs = (S.certificates || []).filter(function(c){ return c.recipientId === sid || c.studentId === sid; }).length;
  var h = '<div class="rp a4rp">' +
    '<div class="rp-h"><div><h2>الإحصائيات الشاملة للطالب</h2><small>' + esc(S.settings.institution) + '</small></div>' +
      '<div><b>' + esc(s.name) + '</b><small>رقم ' + esc(s.no) + (en ? ' · ' + esc(en.stage + ' ' + en.section + ' · ' + en.shift) : '') + '</small>' +
      '<small>تاريخ الطباعة: ' + t + '</small></div></div>';
  h += '<div class="rp-grid">' +
    '<div class="rp-box"><small>الحفظ</small><b>' + mm.count + ' / 604</b><small>' + mm.pct + '% · ' + mm.done + ' جزءاً</small></div>' +
    '<div class="rp-box"><small>إجمالي النقاط</small><b>' + fmt(A.pt.total) + '</b><small>آخر 30 يوماً: ' + fmt(B.pt.total) + '</small></div>' +
    '<div class="rp-box"><small>نسبة الحضور</small><b>' + A.rate + '</b><small>آخر 30 يوماً: ' + B.rate + '</small></div>' +
    '<div class="rp-box"><small>الشهادات</small><b>' + certs + '</b></div></div>';
  h += '<div><h3>مقارنة: المجموع الكلي مقابل آخر 30 يوماً</h3><table><thead><tr><th>البند</th><th class="n">المجموع الكلي</th><th class="n">آخر 30 يوماً</th></tr></thead><tbody>' +
    row('أيام الحضور', A.pt.p, B.pt.p) + row('أيام التأخر', A.pt.l, B.pt.l) + row('أيام الغياب', A.pt.a, B.pt.a) +
    row('نسبة الحضور', A.rate, B.rate) +
    row('صفحات الحفظ الجديد', A.nw, B.nw) + row('صفحات المراجعة', A.rv, B.rv) + row('صفحات التلاوة', A.tl, B.tl) +
    row('عدد الاختبارات', A.ne, B.ne) + row('متوسط الاختبارات', A.avg, B.avg) +
    row('نقاط الحضور', sg(A.pt.att), sg(B.pt.att)) + row('نقاط التسميع', sg(A.pt.rec), sg(B.pt.rec)) +
    row('نقاط الاختبارات', sg(A.pt.exam), sg(B.pt.exam)) + row('إضافات المعلم', sg(A.pt.add), sg(B.pt.add)) +
    row('مكافأة الحضور', sg(A.pt.streak), sg(B.pt.streak)) +
    row('مجموع النقاط', fmt(A.pt.total), fmt(B.pt.total), true) +
  '</tbody></table></div>';
  if(recs.length){
    h += '<div><h3>تسميعات آخر 30 يوماً</h3><table><thead><tr><th>التاريخ</th><th>الجزء</th><th>الصفحة</th><th>النوع</th><th>التقدير</th></tr></thead><tbody>' +
      recs.map(function(r){ return '<tr><td>' + esc(r.d) + '</td><td>' + r.juz + '</td><td>' + r.page + '</td><td>' + esc({new:'حفظ جديد', review:'مراجعة', tilawa:'تلاوة'}[r.t] || r.t || '') + '</td><td>' + (GRADES[r.g] || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  if(exams.length){
    h += '<div><h3>اختبارات آخر 30 يوماً</h3><table><thead><tr><th>التاريخ</th><th>الاختبار</th><th class="n">العلامة</th></tr></thead><tbody>' +
      exams.map(function(e){ return '<tr><td>' + esc(e.d) + '</td><td>' + esc(e.title) + '</td><td class="n">' + fmt(e.mark) + ' / ' + fmt(e.max) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  h += '<div class="rp-foot">' + esc(S.settings.institution) + ' — جزاكم الله خيراً على متابعتكم</div></div>';
  return h;
}
ACT.printFullRpt = function(d){
  var s = D.sMap[d.id]; if(!s) return;
  var w = window.open('', '_blank');
  if(!w){ toast('اسمح بالنوافذ المنبثقة'); return; }
  w.document.write(standalone('إحصائيات ' + s.name, fullReportMarkup(d.id), 'a4p'));
  w.document.close();
  setTimeout(function(){ try{ w.print(); } catch(e){} }, 500);
};
ACT.pdfFullRpt = function(d){
  var s = D.sMap[d.id]; if(!s) return;
  if(typeof html2pdf === 'undefined'){ toast('مكتبة PDF غير محمّلة'); return; }
  toast('جارٍ إنشاء PDF…');
  var box = document.createElement('div');
  box.innerHTML = fullReportMarkup(d.id);
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px;background:#fff;color:#12222A;padding:24px;box-sizing:border-box;direction:rtl';
  document.body.appendChild(box);
  setTimeout(function(){
    html2pdf().from(box).set({margin:6, image:{type:'jpeg',quality:0.95}, html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff',logging:false},
      jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}, pagebreak:{mode:['css','legacy']}}).outputPdf('blob').then(function(b){
        box.remove(); downloadBlob('إحصائيات-' + fname(s.name) + '-' + today() + '.pdf', b, 'application/pdf'); toast('تم حفظ PDF');
      }, function(er){ box.remove(); toast('تعذّر إنشاء PDF: ' + ((er && er.message) || er)); });
  }, 400);
};
function reportText(sid){
  var s = D.sMap[sid];
  if(!s) return '';
  var pr = periodRange();
  var pt = pointsOf(sid, pr.f, pr.t);
  var mm = memoOf(sid);
  var en = S.enrollments.filter(function(e){ return e.studentId === sid && e.year === curYear(); })[0];
  var L = [
    'السلام عليكم ورحمة الله،',
    'تقرير الطالب/ة ' + s.name + ' (' + pr.label + ') من ' + S.settings.institution + ':',
    '- الحضور: ' + pt.p + ' حضور، ' + pt.l + ' تأخر، ' + pt.a + ' غياب',
    '- مجموع النقاط: ' + fmt(pt.total),
    '- الحفظ: ' + mm.count + ' صفحة من 600 (' + mm.pct + '%)، والأجزاء المكتملة: ' + mm.done
  ];
  L.push('جزاكم الله خيراً على متابعتكم.');
  return L.join('\n');
}
/* ============================================================
   11) نافذة تقرير الطالب
   ============================================================ */
function openReport(sid){
  M.push({
    title: function(){ return 'تقرير الطالب — ' + sName(sid); },
    live: 1,
    wide: 1,
    body: function(){
      var s = D.sMap[sid];
      if(!s) return '<p class="note">الطالب غير موجود.</p>';
      var text = reportText(sid);
      var link = waLink(s.guardianPhone || s.phone, text);
      return '<div class="filters noprint">' +
        '<select data-bind="rpp" aria-label="فترة التقرير">' +
          selOpts([['all', 'كل الفترة'], ['30', 'آخر 30 يوماً'], ['month', 'هذا الشهر']], S.ui.rpp || 'all') +
        '</select>' +
      '</div>' +
      '<div class="btns noprint" style="margin-top:10px">' +
        '<button type="button" class="btn pri" data-act="saveRpt" data-id="' + sid + '">' + ico('dl') + 'حفظ (HTML)</button>' +
        '<button type="button" class="btn pri" data-act="saveRptDocx" data-id="' + sid + '">' + ico('dl') + 'حفظ Word (.docx)</button>' +
        '<button type="button" class="btn" data-act="printRpt" data-id="' + sid + '">' + ico('rep') + 'طباعة / PDF</button>' +
        '<button type="button" class="btn pri" data-act="pdfFullRpt" data-id="' + sid + '">' + ico('dl') + 'إحصائيات كاملة A4 (PDF)</button>' +
        '<button type="button" class="btn" data-act="saveFullRptDocx" data-id="' + sid + '">' + ico('dl') + 'إحصائيات كاملة (Word)</button>' +
        '<button type="button" class="btn" data-act="printFullRpt" data-id="' + sid + '">' + ico('rep') + 'طباعة الإحصائيات A4</button>' +
        '<button type="button" class="btn" data-act="copyRpt" data-id="' + sid + '">' + ico('copy') + 'نسخ النص</button>' +
        (link ? '<a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener">' + ico('wa') + 'إرسال واتساب</a>' : '') +
      '</div>' +
      '<div class="card" style="margin-top:12px">' + reportMarkup(sid) + '</div>' +
      '<div class="fld" style="margin-top:12px">' +
        '<label>نص الرسالة للأهل</label>' +
        '<textarea class="cp" id="rptText" readonly>' + esc(text) + '</textarea>' +
      '</div>' +
      '<p class="note">يُحفظ التقرير بصيغة HTML.</p>';
    }
  });
}
ACT.report = function(d){ openReport(d.id); };
ACT.saveRpt = function(d){
  var s = D.sMap[d.id];
  if(!s) return;
  downloadBlob('تقرير-' + fname(s.name) + '-' + today() + '.html',
    standalone('تقرير الطالب ' + s.name, reportMarkup(d.id)), 'text/html;charset=utf-8');
};
ACT.printRpt = function(d){
  var s = D.sMap[d.id];
  if(!s) return;
  var w = window.open('', '_blank');
  if(!w){ toast('اسمح بالنوافذ المنبثقة'); return; }
  w.document.write(standalone('تقرير الطالب ' + s.name, reportMarkup(d.id)));
  w.document.close();
  setTimeout(function(){ try{ w.print(); } catch(e){} }, 400);
};
ACT.copyRpt = function(){
  var ta = $('#rptText');
  if(!ta) return;
  function manual(){ ta.focus(); ta.select(); toast('حدّد النص وانسخه يدوياً'); }
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(ta.value).then(function(){ toast('تم نسخ النص'); }, manual);
    } else { manual(); }
  } catch(e){ manual(); }
};
// ============================================================
// نهاية الجزء 15
// ============================================================
// [الجزء 16: الرسائل + الإشعارات + تنبيهات التقصير]
