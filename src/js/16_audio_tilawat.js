/* ============================================================
   إضافة recordings إلى COLS و S
   ============================================================ */
/* ============================================================
   MEDIA — إدارة تسجيل الصوت
   ============================================================ */
var MEDIA = {
  recorder: null,
  chunks: [],
  stream: null,
  startTime: 0,
  supported: function(){
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  },
  start: function(){
    var self = MEDIA;
    if(!self.supported()) return Promise.reject(new Error('التسجيل غير مدعوم في هذا المتصفح'));
    return navigator.mediaDevices.getUserMedia({audio: true}).then(function(stream){
      self.stream = stream;
      self.chunks = [];
      var mime = '';
      if(MediaRecorder.isTypeSupported('audio/webm')) mime = 'audio/webm';
      else if(MediaRecorder.isTypeSupported('audio/mp4')) mime = 'audio/mp4';
      else if(MediaRecorder.isTypeSupported('audio/ogg')) mime = 'audio/ogg';
      self.recorder = mime ? new MediaRecorder(stream, {mimeType: mime}) : new MediaRecorder(stream);
      self.recorder.ondataavailable = function(ev){
        if(ev.data && ev.data.size > 0) self.chunks.push(ev.data);
      };
      self.recorder.start(1000);
      self.startTime = Date.now();
      return true;
    });
  },
  stop: function(){
    var self = MEDIA;
    return new Promise(function(resolve){
      if(!self.recorder) return resolve(null);
      self.recorder.onstop = function(){
        var blob = new Blob(self.chunks, {type: self.recorder.mimeType || 'audio/webm'});
        if(self.stream){
          self.stream.getTracks().forEach(function(t){ t.stop(); });
        }
        var duration = Math.round((Date.now() - self.startTime) / 1000);
        self.chunks = [];
        self.recorder = null;
        self.stream = null;
        resolve({blob: blob, duration: duration});
      };
      self.recorder.stop();
    });
  },
  cancel: function(){
    var self = MEDIA;
    if(self.recorder){
      try{ self.recorder.stop(); }catch(e){}
    }
    if(self.stream){
      self.stream.getTracks().forEach(function(t){ t.stop(); });
    }
    self.chunks = [];
    self.recorder = null;
    self.stream = null;
  }
};
/* ============================================================
   blobToBase64 — تحويل إلى base64 (للتخزين الصغير)
   ============================================================ */
function blobToBase64(blob){
  return new Promise(function(resolve, reject){
    var reader = new FileReader();
    reader.onload = function(){ resolve(reader.result); };
    reader.onerror = function(){ reject(reader.error); };
    reader.readAsDataURL(blob);
  });
}
/* ============================================================
   saveRecording — حفظ تسجيل مرتبط بطالب
   ============================================================ */
function teacherOfStudent(sid){
  var en = S.enrollments.filter(function(e){ return e.studentId === sid && e.status === 'نشط'; })
    .sort(function(a,b){ return String(b.year).localeCompare(String(a.year)); })[0];
  if(!en) return '';
  if(en.teacherId) return en.teacherId;
  var h = en.halaqaId && S.halaqat.filter(function(x){ return x.id === en.halaqaId; })[0];
  return (h && h.teacherId) || '';
}
function homeworkDoc(sid, fromPage, toPage, g, date){
  // التسميع الجيد: الواجب هو الصفحة التالية. الإعادة: يعيد الصفحة نفسها.
  var pg = (g === 'redo') ? fromPage : Math.min(604, toPage + 1);
  var jp = absToJP(pg);
  return {page: pg, doc: {
    studentId: sid, teacherId: teacherOfStudent(sid), page: pg, juz: jp.juz,
    kind: g === 'redo' ? 'redo' : 'next',
    from: date || today(), ts: Date.now(), by: SB.user ? SB.user.id : 'local'
  }};
}
function assignHomework(sid, fromPage, toPage, g, date){
  var h = homeworkDoc(sid, fromPage, toPage, g, date);
  return Data.put('homework', sid, h.doc).then(function(){ return h.page; });
}
function saveRecording(sid, meta, blob, duration){
  var _r = myRole();
  if((_r==='student'||_r==='parent') && ((S.me&&S.me.studentId)||(S.profile&&S.profile.student_id)||'') !== sid)
    return Promise.reject(new Error('ليس لديك صلاحية حفظ تسجيل لهذا الطالب.'));
  return blobToBase64(blob).then(function(dataUrl){
    var id = uid();
    var rec = {
      studentId: sid,
      page: meta.page || '',
      type: meta.type || 'tilawa',
      note: meta.note || '',
      date: today(),
      duration: duration || 0,
      dataUrl: dataUrl,
      teacherId: meta.teacherId || teacherOfStudent(sid),
      ts: Date.now(),
      by: SB.user ? SB.user.id : 'local'
    };
    return Data.put('recordings', id, rec).then(function(){
      return id;
    });
  });
}
/* ============================================================
   vRecord — صفحة تسجيل التسميع
   ============================================================ */
function vRecordings(){
  var sid = S.ui.recordSid || '';
  var list = S.students.filter(function(s){ return s.status === 'مقبول'; })
    .sort(function(a,b){ return a.name < b.name ? -1 : 1; });
  var h = vh('التسجيلات الصوتية',
    'سجّل تسميع الطالب واحفظه للرجوع إليه');
  h += '<div class="filters">'+
    '<select data-bind="recordSid">'+
      selOpts([['','اختر الطالب…']].concat(list.map(function(s){
        return [s.id, s.no+' — '+s.name];
      })), sid)+
    '</select>'+
  '</div>';
  if(!sid){
    return h + recPendingHtml() + emptyBox('اختر طالباً','بعد الاختيار تظهر التسجيلات السابقة وزر التسجيل.','');
  }
  var recordings = S.recordings.filter(function(r){ return r.studentId === sid; })
    .sort(function(a,b){ return (b.ts||0) - (a.ts||0); });
  if(!MEDIA.supported()){
    h += '<div class="banner">المتصفح لا يدعم التسجيل الصوتي. جرّب متصفحاً حديثاً (Chrome / Safari).</div>';
  } else {
    var rec = S.ui.recording ? S.ui.recording : null;
    if(rec){
      var secs = Math.round((Date.now() - rec.startedAt) / 1000);
      h += '<div class="card" style="border:2px solid var(--bad)">'+
        '<h2 style="color:var(--bad)">● جارٍ التسجيل...</h2>'+
        '<p>المدة: '+secs+' ثانية</p>'+
        '<div class="btns" style="margin-top:12px">'+
          '<button type="button" class="btn pri" data-act="stopRecording">'+ico('check')+'إيقاف وحفظ</button>'+
          '<button type="button" class="btn" data-act="cancelRecording">'+ico('x')+'إلغاء</button>'+
        '</div>'+
      '</div>';
    } else {
      h += '<div class="card"><h2>تسجيل جديد</h2>'+
        '<div class="cfg">'+
          '<div class="fld"><label>الصفحة / الدرس</label>'+
            '<input type="number" min="1" max="604" data-bind="recPage" value="'+esc(S.ui.recPage||'')+'" placeholder="رقم الصفحة (اختياري)"></div>'+
          '<div class="fld"><label>نوع التسجيل</label>'+
            '<select data-bind="recType">'+
              selOpts([
                ['tilawa','تلاوة'],
                ['new','حفظ جديد'],
                ['review','مراجعة'],
                ['rash','رشيدي']
              ], S.ui.recType||'tilawa')+
            '</select></div>'+
        '</div>'+
        '<div class="btns" style="margin-top:12px">'+
          W('<button type="button" class="btn pri" data-act="startRecording">'+ico('att')+'بدء التسجيل</button>')+
        '</div>'+
      '</div>';
    }
  }
  h += '<div class="card"><h2>التسجيلات السابقة ('+recordings.length+')</h2>';
  if(!recordings.length){
    h += '<p class="note">لا توجد تسجيلات لهذا الطالب بعد.</p>';
  } else {
    h += '<div class="list">'+recordings.map(function(r){
      return '<div class="li">'+
        '<div>'+
          (r.page?'<b>صفحة '+esc(r.page)+'</b> · ':'')+
          '<span class="pill acc">'+esc({tilawa:'تلاوة', new:'حفظ جديد', review:'مراجعة', rash:'رشيدي'}[r.type]||r.type)+'</span>'+
          '<small>'+esc(r.date)+' · '+r.duration+' ثانية'+(r.note?' · '+esc(r.note):'')+'</small>'+recFbHtml(r)+
        '</div>'+
        '<div class="btns">'+
          '<button type="button" class="btn" data-act="recFb" data-id="'+r.id+'">'+(r.fbTs?'تعديل التقييم':'ملاحظة / تقييم')+'</button>'+
          '<audio controls preload="none" style="max-width:200px">'+
            '<source src="'+esc(r.dataUrl)+'">'+
          '</audio>'+
          W('<button type="button" class="ibtn" data-act="delRecording" data-id="'+r.id+'" aria-label="حذف">'+ico('trash')+'</button>')+
        '</div>'+
      '</div>';
    }).join('')+'</div>';
  }
  h += '</div>';
  return h;
}
VIEWS.recordings = vRecordings;
/* ============================================================
   ACT — التسجيل الصوتي
   ============================================================ */
ACT.startRecording = function(){
  if(!canWrite()) return;
  var sid = S.ui.recordSid;
  if(!sid){ toast('اختر الطالب أولاً.'); return; }
  MEDIA.start().then(function(){
    S.ui.recording = {startedAt: Date.now()};
    render();
    toast('بدأ التسجيل...');
  },function(err){
    toast('تعذّر التسجيل: '+(err.message||''));
  });
};
ACT.stopRecording = function(){
  var sid = S.ui.recordSid;
  if(!sid) return;
  MEDIA.stop().then(function(res){
    if(!res){ toast('لا يوجد تسجيل.'); return; }
    if(res.duration < 1){
      toast('التسجيل قصير جداً.');
      return;
    }
    toast('جارٍ حفظ التسجيل...');
    saveRecording(sid, {
      page: num(S.ui.recPage) || '',
      type: S.ui.recType || 'tilawa'
    }, res.blob, res.duration).then(function(){
      S.ui.recording = null;
      S.ui.recPage = '';
      toast('حُفظ التسجيل ('+res.duration+' ثانية)');
      render();
    },function(e){
      S.ui.recording = null;
      toast('تعذّر الحفظ: '+(e.message||errMsg(e)));
      render();
    });
  });
};
ACT.cancelRecording = function(){
  MEDIA.cancel();
  S.ui.recording = null;
  render();
};
ACT.delRecording = function(d){
  if(!canWrite()) return;
  confirmBox('حذف التسجيل','سيُحذف التسجيل الصوتي نهائياً.','حذف',function(){
    Data.del('recordings', d.id).then(function(){
      toast('حُذف');
      render();
    },function(e){ toast(errMsg(e)); });
  });
};
/* ============================================================
   إضافة «التسجيلات» إلى NAV
   ============================================================ */
(function(){
  if(!NAV.some(function(n){ return n[0] === 'recordings'; })){
    var i = NAV.map(function(n){ return n[0]; }).indexOf('sessions');
    NAV.splice(i+1, 0, ['recordings','التسجيلات الصوتية','التسجيلات','msg','الحلقة والتعليم']);
  }
})();
/* ============================================================
   وظيفتي — صور الوظائف (تُحذف تلقائياً بعد 30 يوماً)
   تُحفظ في مجموعة recordings بنوع hw / hwreq لتستفيد من صلاحياتها
   ============================================================ */
var HW_DAYS=30;
function hwOld(x){return !x.ts||Date.now()-x.ts>HW_DAYS*86400000;}
function hwSplit(){
  var all=S.recordings||[];
  var isHw=function(x){return x.kind==='hw'||x.kind==='hwreq';};
  S.hwDocs=all.filter(function(x){return isHw(x)&&!hwOld(x);});
  S.hwExpired=all.filter(function(x){return isHw(x)&&hwOld(x);});
  S.recordings=all.filter(function(x){return !isHw(x);});
}
function hwList(kind){return (S.hwDocs||[]).filter(function(x){return x.kind===kind;}).sort(function(a,b){return b.ts-a.ts;});}
function hwImg(x){return /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(x.dataUrl||'')?x.dataUrl:'';}
function hwLeft(x){return Math.max(1,Math.ceil(HW_DAYS-(Date.now()-x.ts)/86400000));}
function hwThumb(x){
  var u=hwImg(x); if(!u)return '';
  return '<button type="button" data-act="hwZoom" data-id="'+esc(x.id)+'" style="border:0;background:none;padding:0"><img alt="صورة الوظيفة" src="'+u+'" style="width:88px;height:88px;object-fit:cover;border-radius:12px"></button>';
}
function hwStudentCard(sid){
  if(!jmCfg().hw)return '';
  var reqs=hwList('hwreq').filter(function(x){return x.studentId===sid;});
  var sent=hwList('hw').filter(function(x){return x.studentId===sid;});
  var done={};sent.forEach(function(x){if(x.reqId)done[x.reqId]=1;});
  var open=reqs.filter(function(r){return !done[r.id];});
  var h='<div class="card" id="hwCard"><h2>وظيفتي</h2>';
  h+=open.length?open.map(function(r){
    return '<div class="li"><div><b data-notr>📝 '+esc(r.text)+'</b><small>'+esc(r.date)+'</small></div>'+
      '<button type="button" class="btn pri" data-act="hwShoot" data-sid="'+esc(sid)+'" data-req="'+esc(r.id)+'">📷 تصوير وإرسال</button></div>';
  }).join(''):'<p class="note">لا توجد وظيفة مطلوبة الآن.</p>';
  h+='<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-act="hwShoot" data-sid="'+esc(sid)+'" data-req="">إرسال صورة وظيفة أخرى</button></div>';
  if(sent.length)h+='<div class="list" style="margin-top:10px">'+sent.map(function(x){
    return '<div class="li">'+hwThumb(x)+'<div><b>'+(x.seenTs?'✅ راجعها المعلم':'⏳ وصلت للمعلم')+'</b>'+
      (x.fbNote?'<p data-notr>'+esc(x.fbNote)+'</p>':'')+'<small>'+esc(x.date)+' · تُحذف بعد '+hwLeft(x)+' يوماً</small></div></div>';
  }).join('')+'</div>';
  return h+'<p class="note">تُحذف الصور تلقائياً بعد '+HW_DAYS+' يوماً.</p></div>';
}
function vHwPhotos(){
  var h=vh('وظائف الطلاب','اطلب وظيفة وراجع صور الطلاب');
  if(!jmCfg().hw&&myLevel()<6)return h+'<p class="note">قسم وظيفتي معطّل من الإدارة.</p>';
  h+='<div class="btns">'+W('<button type="button" class="btn pri" data-act="hwAsk">'+ico('plus')+'طلب وظيفة</button>')+'</div>';
  var sent=hwList('hw');
  h+='<div class="card"><h2>الوظائف المستلمة ('+sent.length+')</h2>';
  h+=sent.length?'<div class="list">'+sent.map(function(x){
    var r=hwList('hwreq').filter(function(q){return q.id===x.reqId;})[0];
    return '<div class="li">'+hwThumb(x)+'<div><b data-notr>'+esc(sName(x.studentId))+'</b>'+(r?'<p data-notr>'+esc(r.text)+'</p>':'')+
      '<small>'+esc(x.date)+' · '+(x.seenTs?'تمت المراجعة':'جديدة')+(x.fbNote?' · '+esc(x.fbNote):'')+'</small></div>'+
      '<div class="btns">'+W('<button type="button" class="btn" data-act="hwReview" data-id="'+esc(x.id)+'">مراجعة</button>')+'</div></div>';
  }).join('')+'</div>':'<p class="note">لم تصل وظائف بعد.</p>';
  return h+'<p class="note">تُحذف الصور تلقائياً بعد '+HW_DAYS+' يوماً.</p></div>';
}
function hwShrink(file){
  return new Promise(function(res,rej){
    var u=URL.createObjectURL(file),img=new Image();
    img.onload=function(){
      var k=Math.min(1,1400/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.7));
    };
    img.onerror=function(){URL.revokeObjectURL(u);rej(new Error('تعذّر فتح الصورة.'));};
    img.src=u;
  });
}
function hwBy(){return SB.user?SB.user.id:'local';}
ACT.hwShoot=function(d){
  /* عنصر خارج الصفحة: لا يضيع إن أُعيد رسم الشاشة أثناء التصوير */
  var inp=document.createElement('input');
  inp.type='file';inp.accept='image/*';inp.setAttribute('capture','environment');
  inp.onchange=function(){
    var f=inp.files&&inp.files[0]; if(!f)return;
    toast('جارٍ إرسال الوظيفة…');
    hwShrink(f).then(function(url){
      return Data.put('recordings',uid(),{kind:'hw',studentId:d.sid,teacherId:teacherOfStudent(d.sid),reqId:d.req||'',dataUrl:url,date:today(),ts:Date.now(),by:hwBy()});
    }).then(function(){toast('وصلت وظيفتك إلى المعلم ✅');render();},
      function(e){toast('تعذّر الإرسال: '+((e&&e.message)||errMsg(e)));});
  };
  if(!teacherOfStudent(d.sid)){toast('لا يوجد معلم مرتبط بحسابك بعد.');return;}
  inp.click();
};
ACT.hwAsk=function(){
  if(!canWrite())return;
  var list=S.students.filter(function(s){return teacherOfStudent(s.id);}).sort(function(a,b){return a.name<b.name?-1:1;});
  if(myRole()==='teacher')list=list.filter(function(s){return teacherOfStudent(s.id)===myTeacherId();});
  M.push({title:'طلب وظيفة',values:{sid:'',text:''},
    fields:[
      {k:'sid',l:'الطالب',t:'select',full:1,o:[['','كل الطلاب']].concat(list.map(function(s){return [s.id,s.name];}))},
      {k:'text',l:'الوظيفة المطلوبة',t:'textarea',req:1,full:1}
    ],
    submit:function(x){
      var text=String(x.text||'').trim(); if(!text)return 'اكتب الوظيفة المطلوبة.';
      var to=x.sid?[x.sid]:list.map(function(s){return s.id;});
      if(!to.length)return 'لا يوجد طلاب في حلقاتك.';
      return Promise.all(to.map(function(sid){
        return Data.put('recordings',uid(),{kind:'hwreq',studentId:sid,teacherId:teacherOfStudent(sid),text:text,date:today(),ts:Date.now(),by:hwBy()});
      })).then(function(){toast('أُرسلت الوظيفة إلى '+to.length+' طالب');});
    }});
};
ACT.hwZoom=function(d){
  var x=(S.hwDocs||[]).filter(function(q){return q.id===d.id;})[0]; if(!x||!hwImg(x))return;
  M.push({title:'صورة الوظيفة',body:function(){return '<img alt="صورة الوظيفة" src="'+hwImg(x)+'" style="width:100%;border-radius:10px">';}});
};
ACT.hwReview=function(d){
  var x=(S.hwDocs||[]).filter(function(q){return q.id===d.id;})[0]; if(!x||!canWrite())return;
  M.push({title:'مراجعة وظيفة '+sName(x.studentId),values:{note:x.fbNote||''},
    fields:[{k:'note',l:'ملاحظتك للطالب (اختياري)',t:'textarea',full:1}],
    submit:function(v){
      var nd=Object.assign({},x,{fbNote:String(v.note||'').trim(),seenTs:Date.now()});delete nd.id;
      return Data.put('recordings',x.id,nd).then(function(){toast('تمت المراجعة');});
    }});
};
/* الحذف التلقائي للمنتهية */
setInterval(function(){
  var r=myRole();
  if(r!=='teacher'&&r!=='student'&&r!=='parent'&&r!=='gm')return;
  (S.hwExpired||[]).splice(0,20).forEach(function(x){
    try{Data.del('recordings',x.id).catch(function(){});}catch(e){}
  });
},60000);
VIEWS.hwphotos=vHwPhotos;
(function(){
  var i=NAV.map(function(n){return n[0];}).indexOf('sessions');
  NAV.splice(i+2,0,['journey','الخريطة والوظائف','الخريطة','star','الحلقة والتعليم']);
  NAV.splice(i+1,0,['hwphotos','وظائف الطلاب','الوظائف','cert','الحلقة والتعليم']);
})();


/* ============================================================
   vTilawat — مكتبة التلاوات المرجعية
   ============================================================ */
var RECITERS = [
  {id:'ar.alafasy',     name:'مشاري العفاسي'},
  {id:'ar.husary',      name:'محمود خليل الحصري'},
  {id:'ar.minshawi',    name:'محمد صديق المنشاوي'},
  {id:'ar.shaatree',    name:'أبو بكر الشاطري'},
  {id:'ar.aymanswoaid', name:'أيمن سويد'}
];
/* حالة المشغّل عامة وثابتة: كائن Audio واحد لا يتأثر بإعادة رسم الواجهة */
var TIL = {cache:{}, loading:{}, audio:new Audio(), page:0, reciter:'', idx:0, urls:[], urls2:[], tried2:{}, err:'', started:false};
TIL.audio.preload = 'auto';
function tilReciterName(id){ return (RECITERS.filter(function(r){return r.id===id;})[0]||RECITERS[0]).name; }
function tilClean(a){
  var t = String(a.text||'');
  var sn = a.surah && a.surah.number;
  if(a.numberInSurah === 1 && sn !== 1 && sn !== 9){
    var w = t.split(' ');
    if(w.length > 4 && /^بِسْمِ/.test(w[0])) t = w.slice(4).join(' ');
  }
  return t;
}
function tilLoad(page, reciter){
  var key = page+'|'+reciter;
  if(TIL.cache[key]) return TIL.cache[key];
  if(TIL.loading[key]) return null;
  TIL.loading[key] = 1;
  var base = 'https://api.alquran.cloud/v1/page/'+page+'/';
  function get(ed){
    return fetch(base+ed).then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
      .then(function(j){ if(!j || !j.data || !j.data.ayahs || !j.data.ayahs.length) throw new Error('empty'); return j.data.ayahs; });
  }
  Promise.all([get('quran-uthmani'), get(reciter)]).then(function(res){
    var tx = res[0], au = {};
    res[1].forEach(function(x){ au[x.surah.number+':'+x.numberInSurah] = x; });
    var ayahs = [], urls = [], urls2 = [];
    tx.forEach(function(x){
      var a = au[x.surah.number+':'+x.numberInSurah];
      if(!a || !(a.audio || a.audioSecondary && a.audioSecondary.length)) return;
      ayahs.push({n:x.numberInSurah, s:x.surah.number, sn:x.surah.name, t:tilClean(x)});
      urls.push(a.audio || a.audioSecondary[0]);
      urls2.push((a.audioSecondary && a.audioSecondary[0]) || '');
    });
    if(!ayahs.length) throw new Error('no audio');
    TIL.cache[key] = {ayahs:ayahs, urls:urls, urls2:urls2};
  }).catch(function(){ TIL.cache[key] = {err:1}; }).then(function(){
    delete TIL.loading[key];
    if(S.view === 'tilawat' || S.view === 'portal') render();
  });
  return null;
}
/* تهيئة المشغّل للصفحة والقارئ الحاليين (تُوقف الصوت إن تغيّرا) */
function tilSync(page, reciter, data){
  if(TIL.page === page && TIL.reciter === reciter && TIL.urls.length) return;
  TIL.audio.pause();
  TIL.page = page; TIL.reciter = reciter; TIL.idx = 0; TIL.started = false; TIL.err = '';
  TIL.urls = data.urls; TIL.urls2 = data.urls2; TIL.tried2 = {};
  TIL.audio.src = TIL.urls[0];
}
function tilPlaying(){ return !TIL.audio.paused && !TIL.audio.ended; }
function tilFmt(t){ t = Math.max(0, Math.floor(t||0)); return Math.floor(t/60)+':'+('0'+(t%60)).slice(-2); }
function tilUI(){
  var pp = $('#tilPP'); if(pp) pp.textContent = tilPlaying() ? '⏸ إيقاف مؤقت' : '▶ '+(TIL.started ? 'متابعة' : 'تشغيل الصفحة كاملة');
  var p = $('#tilPos'); if(p) p.textContent = 'الآية '+(TIL.idx+1)+' من '+TIL.urls.length;
  var er = $('#tilErr'); if(er){ er.textContent = TIL.err; er.style.display = TIL.err ? 'block' : 'none'; }
  var box = $('#tilText');
  document.querySelectorAll('.til-ay').forEach(function(el){
    var on = +el.getAttribute('data-i') === TIL.idx && TIL.started;
    el.classList.toggle('til-on', on);
    if(on && box){
      var top = el.offsetTop - box.clientHeight/3;
      if(Math.abs(box.scrollTop - top) > box.clientHeight/4) box.scrollTo({top:Math.max(0,top), behavior:'smooth'});
    }
  });
}
function tilProg(){
  var a = TIL.audio, bar = $('#tilBar'), tm = $('#tilTime');
  if(bar) bar.style.width = (a.duration ? Math.min(100, a.currentTime/a.duration*100) : 0)+'%';
  if(tm) tm.textContent = tilFmt(a.currentTime)+' / '+tilFmt(a.duration);
}
function tilPlay(){
  var pr = TIL.audio.play();
  if(pr && pr.catch) pr.catch(function(e){
    if(e && e.name === 'NotAllowedError') TIL.err = 'اضغط زر التشغيل للبدء (المتصفح يمنع التشغيل التلقائي).';
    else if(e && e.name !== 'AbortError') TIL.err = 'تعذّر تشغيل الصوت. تحقق من الاتصال بالإنترنت.';
    tilUI();
  });
}
function tilGo(i, play){
  if(!TIL.urls.length) return;
  TIL.idx = Math.max(0, Math.min(TIL.urls.length-1, i));
  TIL.err = '';
  TIL.audio.src = TIL.urls[TIL.idx];
  TIL.started = true;
  if(play !== false) tilPlay();
  tilUI(); tilProg();
}
/* أحداث المشغّل: تُربط مرة واحدة */
(function(){
  var a = TIL.audio;
  a.addEventListener('ended', function(){
    if(TIL.idx < TIL.urls.length-1) tilGo(TIL.idx+1, true);
    else { TIL.started = false; TIL.idx = 0; TIL.audio.src = TIL.urls[0]; tilUI(); tilProg(); toast('انتهت الصفحة'); }
  });
  a.addEventListener('play', tilUI);
  a.addEventListener('pause', tilUI);
  a.addEventListener('loadedmetadata', tilProg);
  a.addEventListener('timeupdate', function(){
    if(S.view !== 'tilawat' && S.view !== 'portal'){ if(!a.paused) a.pause(); return; }
    tilProg();
  });
  a.addEventListener('error', function(){
    if(!TIL.urls.length) return;
    var i = TIL.idx;
    if(!TIL.tried2[i] && TIL.urls2[i] && a.src !== TIL.urls2[i]){
      TIL.tried2[i] = 1; a.src = TIL.urls2[i]; tilPlay(); return;
    }
    TIL.err = 'تعذّر تحميل صوت الآية '+(i+1)+'. جرّب قارئاً آخر أو اضغط «الآية التالية».';
    tilUI();
  });
})();
function tilPlayerHtml(page, reciter){
  var data = tilLoad(page, reciter);
  if(!data) return '<p class="note">جارٍ تحميل الصفحة والتلاوة…</p>';
  if(data.err) return '<p class="note">تعذّر تحميل التلاوة. تحقق من الاتصال ثم <button type="button" class="btn sm" data-act="tilRetry" data-p="'+page+'" data-r="'+esc(reciter)+'">أعد المحاولة</button></p>';
  tilSync(page, reciter, data);
  var h = '<div class="til-ctl">'+
      '<button type="button" class="btn sm" data-act="tilStep" data-d="-1">⏮ السابقة</button>'+
      '<button type="button" class="btn pri" id="tilPP" data-act="tilToggle"></button>'+
      '<button type="button" class="btn sm" data-act="tilStep" data-d="1">التالية ⏭</button>'+
    '</div>'+
    '<div class="til-prog" data-act="tilSeek"><i id="tilBar"></i></div>'+
    '<div class="note" style="display:flex;justify-content:space-between;margin-top:4px"><span id="tilPos"></span><span id="tilTime" dir="ltr"></span></div>'+
    '<div id="tilErr" class="note" style="display:none;color:var(--bad);margin-top:6px"></div>'+
    '<p class="note" style="margin:6px 0">القارئ: '+esc(tilReciterName(reciter))+' · اضغط أي آية للتشغيل منها</p>'+
    '<div id="tilText" class="til-page">';
  var lastS = 0;
  data.ayahs.forEach(function(a, i){
    if(a.n === 1 && a.s !== lastS){
      h += '<div class="til-sura">'+esc(a.sn)+'</div>'+((a.s!==1 && a.s!==9)?'<div class="til-bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':'');
    }
    lastS = a.s;
    h += '<span class="til-ay" data-act="tilGo" data-i="'+i+'">'+esc(a.t)+' <span class="til-n">﴿'+esc(a.n)+'﴾</span></span> ';
  });
  h += '</div><div class="note" style="text-align:center;margin-top:6px">صفحة '+page+'</div>';
  setTimeout(function(){ tilUI(); tilProg(); }, 0);
  return h;
}
function vTilawat(){
  var page = Math.min(604, Math.max(1, Math.round(num(S.ui.tilawaPage)) || 1));
  var reciter = S.ui.tilawaReciter || 'ar.alafasy';
  if(!RECITERS.some(function(r){ return r.id === reciter; })) reciter = 'ar.alafasy';
  var jp = absToJP(page);
  var h = vh('مكتبة التلاوات','تلاوة الصفحة كاملة من أولها إلى آخرها مع عرض نص الصفحة وتمييز الآية الجارية','');
  h += '<div class="filters">'+
    '<button type="button" class="btn sm" data-act="tilPage" data-d="-1">السابقة</button>'+
    '<input type="number" min="1" max="604" data-bind="tilawaPage" value="'+esc(page)+'" aria-label="رقم الصفحة" style="max-width:120px">'+
    '<button type="button" class="btn sm" data-act="tilPage" data-d="1">التالية</button>'+
    '<select data-bind="tilawaReciter">'+selOpts(RECITERS.map(function(r){ return [r.id, r.name]; }), reciter)+'</select>'+
  '</div>';
  h += '<div class="card"><h2>الصفحة '+page+' · الجزء '+jp.juz+'</h2>'+tilPlayerHtml(page, reciter)+'</div>';
  return h;
}
ACT.tilToggle = function(){
  if(!TIL.urls.length) return;
  if(tilPlaying()){ TIL.audio.pause(); return; }
  if(!TIL.started) tilGo(0, true); else { TIL.err=''; tilPlay(); tilUI(); }
};
ACT.tilPlayAll = function(){ tilGo(0, true); };
ACT.tilStep = function(d){ tilGo(TIL.idx + num(d.d), true); };
ACT.tilGo = function(d){ tilGo(num(d.i), true); };
ACT.tilSeek = function(d, ev){
  var e = ev || window.event, el = $('.til-prog');
  if(!el || !e || !TIL.audio.duration) return;
  var r = el.getBoundingClientRect();
  var f = (r.right - e.clientX) / r.width;   // الواجهة من اليمين لليسار
  TIL.audio.currentTime = Math.max(0, Math.min(1, f)) * TIL.audio.duration;
};
ACT.tilRetry = function(d){ delete TIL.cache[d.p+'|'+d.r]; render(); };
ACT.tilPage = function(d){
  S.ui.tilawaPage = Math.min(604, Math.max(1, (num(S.ui.tilawaPage) || 1) + num(d.d)));
  render();
};
VIEWS.tilawat = vTilawat;
/* ============================================================
   absToAyah — 604 صفحة → رقم آية تقريبي للصوت
   ============================================================ */
function absToAyah(page){
  // cdn.islamic.network يستخدم رقم الآية العالمي (1-6236)
  // تحويل تقريبي: 6236/604 ≈ 10.3 آية لكل صفحة
  return Math.max(1, Math.min(6236, Math.round(page * 6236 / 604)));
}
/* ============================================================
   إضافة «التلاوات» إلى NAV
   ============================================================ */
(function(){
  if(!NAV.some(function(n){ return n[0] === 'tilawat'; })){
    var i = NAV.map(function(n){ return n[0]; }).indexOf('sessions');
    NAV.splice(i+1, 0, ['tilawat','مكتبة التلاوات','التلاوات','quranbook','الحلقة والتعليم']);
  }
})();
/* ============================================================
   renderNav — النسخة النهائية (تدعم كل الأدوار)
   ============================================================ */
renderNav = function(){
  var r = myRole();
  // بوابة الطالب/ولي الأمر
  document.body.classList.toggle('is-student', r === 'student' || r === 'parent');
  if(r === 'student' || r === 'parent'){
    if(S.view !== 'portal' && S.view !== 'tilawat' && S.view !== 'rashVideos' && S.view !== 'library') S.view = 'portal';
    var navS = $('#nav');
    if(navS){
      navS.innerHTML =
        '<button type="button" data-act="nav" data-v="portal" aria-current="page">'+
          ico('students')+'بوابتي'+
        '</button>'+
        '<button type="button" data-act="logout">'+ico('logout')+'خروج</button>';
    }
    var tbS = $('#tabbar');
    if(tbS){
      tbS.innerHTML = '<button type="button" data-act="nav" data-v="portal" aria-current="page">'+
        ico('students')+'<span>بوابتي</span></button>';
    }
    return;
  }
  var h = '', g = '';
  NAV.forEach(function(n){
    var v = n[0];
    if(!navAllowed(v)) return;
    if(n[4] !== g){ g = n[4]; if(g) h += '<h4>'+g+'</h4>'; }
    h += '<button type="button" data-act="nav" data-v="'+v+'"'+
      (S.view === v ? ' aria-current="page"' : '')+'>'+
      ico(n[3]) + esc(n[1]) + '</button>';
  });
  h += '<h4>الحساب</h4><button type="button" data-act="logout">'+ico('logout')+'تسجيل الخروج</button>';
  var navEl = $('#nav');
  if(navEl) navEl.innerHTML = h;
  var prim = ['dash','sessions','quran','students'];
  var tb = $('#tabbar');
  if(tb){
    tb.innerHTML = prim.map(function(id){
      var n = NAV.filter(function(x){ return x[0] === id; })[0];
      if(!n) return '';
      return '<button type="button" data-act="nav" data-v="'+id+'"'+
        (S.view === id ? ' aria-current="page"' : '')+'>'+
        ico(n[3]) + '<span>' + esc(n[2]) + '</span></button>';
    }).join('') +
    '<button type="button" data-act="more"'+
    (prim.indexOf(S.view) < 0 ? ' aria-current="page"' : '')+'>'+
    ico('more') + '<span>المزيد</span></button>';
  }
};
/* ============================================================
   مستمع yearSel
   ============================================================ */

