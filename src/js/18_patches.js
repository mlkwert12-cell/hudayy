/* ===== وحدة شهادات الفيديو ===== */
(function(){
  if(!NAV.some(function(n){return n[0]==='videoCerts';})) NAV.push(['videoCerts','شهادات فيديو المعلمين','شهادات الفيديو','cert','التقارير']);
  var C={cream:'#FFF8E6',mint:'#E3ECEA',teal:'#04403F',tealD:'#032F2F',ink:'#0E3B3A',ink2:'#5C7977',gold:'#A68B52',goldL:'#D8C08C',white:'#FFFFFF'};
  var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function E(v){return esc(String(v==null?'':v));}
  function F(size,w,disp){return (w||500)+' '+size+'px '+(disp?'"Cairo"':'"Cairo"')+',Tahoma,sans-serif';}
  function monthKey(s){var m=String(s||'').match(/(20\d{2})[-\/.](\d{1,2})/);return m?m[1]+'-'+('0'+m[2]).slice(-2):'';}
  function monthLabel(k){var p=k.split('-');return MON[(+p[1]||1)-1]+' '+p[0];}
  function teacherData(tid){
    var t=(S.teachers||[]).filter(function(x){return x.id===tid;})[0];if(!t)return null;
    var st=tStats(tid)||{};
    var map={};
    (S.tevals||[]).filter(function(e){return e.teacherId===tid;}).forEach(function(e){
      var k=monthKey(e.period||e.date);if(!k)return;(map[k]||(map[k]=[])).push(num(e.pct));
    });
    var months=Object.keys(map).sort().slice(-4).map(function(k){
      var a=map[k];return {label:monthLabel(k),score:Math.round(a.reduce(function(x,y){return x+y;},0)/a.length)};
    });
    var center=(t.centerId&&D.cMap&&D.cMap[t.centerId]&&D.cMap[t.centerId].name)||'';
    return {name:t.name||'المعلم الكريم',center:center,students:st.students||0,attendance:st.rate==null?null:st.rate,score:st.avg==null?null:st.avg,months:months,female:(typeof S.gender!=='undefined'&&S.gender==='إناث')};
  }
  /* ---------- الشعار ---------- */
  var logoImg=null,logoSrc='';
  function loadLogo(cb){
    try{
      var v=getComputedStyle(document.documentElement).getPropertyValue('--logo-img');
      var m=v.match(/url\(\s*["']?([^"')]+)["']?\s*\)/);
      if(m&&m[1]===logoSrc&&logoImg){cb();return;}
      if(m){logoSrc=m[1];var im=new Image();im.onload=function(){logoImg=im;cb();};im.onerror=function(){cb();};im.src=m[1];return;}
    }catch(e){}
    cb();
  }
  function fontsReady(cb){
    var done=false;function go(){if(!done){done=true;loadLogo(cb);}}
    try{
      if(document.fonts&&document.fonts.load){
        Promise.all([document.fonts.load('700 40px "Cairo"','فرسان'),document.fonts.load('500 30px "Cairo"','فرسان'),document.fonts.load('700 30px "Cairo"','فرسان')]).then(go,go);
        setTimeout(go,2500);
      }else go();
    }catch(e){go();}
  }
  /* ---------- رسم ---------- */
  function T(ctx,text,x,y,font,color,maxW){ctx.font=font;ctx.fillStyle=color;ctx.textAlign='center';ctx.direction='rtl';ctx.fillText(text,x,y,maxW||900);}
  function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
  function bg(ctx,w,h){
    brandSyncC(C);
    var g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,C.cream);g.addColorStop(1,C.mint);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.lineWidth=6;ctx.strokeStyle=C.gold;rr(ctx,36,36,w-72,h-72,34);ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle=C.teal;rr(ctx,58,58,w-116,h-116,26);ctx.stroke();
  }
  function logo(ctx,cx,cy,r){
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.closePath();ctx.fillStyle=C.white;ctx.fill();ctx.clip();
    if(logoImg)ctx.drawImage(logoImg,cx-r,cy-r,r*2,r*2);ctx.restore();
    ctx.lineWidth=5;ctx.strokeStyle=C.gold;ctx.beginPath();ctx.arc(cx,cy,r+4,0,Math.PI*2);ctx.stroke();
  }
  function statBox(ctx,x,y,w,h,val,label,k){
    ctx.fillStyle=C.white;rr(ctx,x,y,w,h,22);ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=C.goldL;ctx.stroke();
    T(ctx,val,x+w/2,y+h*.52,F(Math.round(h*.4),700,true),C.tealD,w-20);
    T(ctx,label,x+w/2,y+h*.84,F(Math.round(h*.17),500),C.ink2,w-16);
    void k;
  }
  function fmt(v,suf){return v==null?'—':v+(suf||'');}
  /* الشهادة الثابتة 1080×1350 (للمعاينة وحفظ الصورة) */
  function drawCard(ctx,w,h,d){
    bg(ctx,w,h);
    logo(ctx,w/2,185,92);
    T(ctx,brandOrg2(),w/2,340,F(32,500),C.teal);
    T(ctx,brandApp(),w/2,408,F(58,700,true),C.ink);
    T(ctx,vcTxt('title'),w/2,515,F(48,700,true),C.gold);
    T(ctx,d.female?'تُقدَّم للمعلمة الفاضلة':'يُقدَّم للمعلم الفاضل',w/2,580,F(28,500),C.ink2);
    T(ctx,(d.female?'الأستاذة ':'الأستاذ ')+d.name,w/2,680,F(66,700,true),C.tealD,w-170);
    if(d.center)T(ctx,d.center,w/2,740,F(28,500),C.ink2,w-200);
    var bw=270,gap=34,x0=(w-(bw*3+gap*2))/2,by=800,bh=150;
    statBox(ctx,x0,by,bw,bh,fmt(d.students),'طالباً مشرفاً عليهم');
    statBox(ctx,x0+bw+gap,by,bw,bh,fmt(d.attendance,'%'),'نسبة الحضور');
    statBox(ctx,x0+(bw+gap)*2,by,bw,bh,fmt(d.score,'%'),'متوسط التقييم');
    if(d.months.length){
      T(ctx,'التقييم الشهري',w/2,995,F(28,700),C.ink);
      var n=d.months.length,cw=150,cg=40,tx=(w-(n*cw+(n-1)*cg))/2,base=1110,mh=100;
      d.months.forEach(function(m,i){
        var x=tx+i*(cw+cg),hh=Math.max(6,mh*Math.min(100,m.score)/100);
        ctx.fillStyle=C.mint;rr(ctx,x+cw/2-28,base-mh,56,mh,12);ctx.fill();
        ctx.fillStyle=C.teal;rr(ctx,x+cw/2-28,base-hh,56,hh,12);ctx.fill();
        T(ctx,m.score+'%',x+cw/2,base-mh-12,F(24,700),C.tealD,cw);
        T(ctx,m.label,x+cw/2,base+32,F(21,500),C.ink2,cw+20);
      });
    }else T(ctx,'لا توجد تقييمات شهرية مسجلة بعد',w/2,1100,F(26,500),C.ink2);
    T(ctx,vcTxt('closing'),w/2,1232,F(34,700,true),C.ink);
    T(ctx,new Date().toLocaleDateString('ar',{year:'numeric',month:'long',day:'numeric'}),w/2,1274,F(22,500),C.ink2);
  }
  /* الفيديو العمودي 1080×1920: 4 مشاهد × 4 ثوانٍ */
  function ease(t){t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3);}
  function drawFrame(ctx,w,h,d,sec){
    sec=sec%16;
    bg(ctx,w,h);
    var sc=Math.floor(sec/4),lt=sec%4;
    var al=Math.min(1,lt/.6)*Math.min(1,(4-lt)/.5);
    ctx.save();ctx.globalAlpha=Math.max(0,al);
    var rise=(1-ease(lt/.8))*40;ctx.translate(0,rise);
    if(sc===0){
      logo(ctx,w/2,h*.27,150);
      T(ctx,brandOrg2(),w/2,h*.43,F(40,500),C.teal);
      T(ctx,brandApp(),w/2,h*.48,F(70,700,true),C.ink);
      T(ctx,vcTxt('title'),w/2,h*.58,F(62,700,true),C.gold);
      T(ctx,(d.female?'الأستاذة ':'الأستاذ ')+d.name,w/2,h*.67,F(80,700,true),C.tealD,w-160);
      if(d.center)T(ctx,d.center,w/2,h*.72,F(34,500),C.ink2,w-200);
    }else if(sc===1){
      T(ctx,'ملخص الأداء',w/2,h*.2,F(64,700,true),C.gold);
      var k=ease(lt/2);
      var bw=720,bh=210,x=(w-bw)/2;
      statBox(ctx,x,h*.28,bw,bh,d.students==null?'—':Math.round(d.students*k)+'','طالباً مشرفاً عليهم');
      statBox(ctx,x,h*.28+bh+36,bw,bh,d.attendance==null?'—':Math.round(d.attendance*k)+'%','نسبة الحضور');
      statBox(ctx,x,h*.28+(bh+36)*2,bw,bh,d.score==null?'—':Math.round(d.score*k)+'%','متوسط التقييم');
    }else if(sc===2){
      T(ctx,'التقييمات الشهرية',w/2,h*.2,F(64,700,true),C.gold);
      if(!d.months.length){T(ctx,'لا توجد تقييمات شهرية مسجلة بعد',w/2,h*.5,F(38,500),C.ink2);}
      else{
        var n=d.months.length,cw=190,cg=40,tx=(w-(n*cw+(n-1)*cg))/2,base=h*.68,mh=620,kk=ease(lt/1.6);
        d.months.forEach(function(m,i){
          var xx=tx+i*(cw+cg),hh=Math.max(8,mh*Math.min(100,m.score)/100*kk);
          ctx.fillStyle=C.mint;rr(ctx,xx+cw/2-48,base-mh,96,mh,18);ctx.fill();
          ctx.fillStyle=C.teal;rr(ctx,xx+cw/2-48,base-hh,96,hh,18);ctx.fill();
          T(ctx,Math.round(m.score*kk)+'%',xx+cw/2,base-hh-18,F(36,700),C.tealD,cw);
          T(ctx,m.label,xx+cw/2,base+52,F(28,500),C.ink2,cw+30);
        });
      }
    }else{
      logo(ctx,w/2,h*.27,130);
      T(ctx,'شكراً لعطائكم',w/2,h*.46,F(74,700,true),C.gold);
      T(ctx,(d.female?'الأستاذة ':'الأستاذ ')+d.name,w/2,h*.55,F(70,700,true),C.tealD,w-160);
      T(ctx,vcClosing2()[0],w/2,h*.64,F(42,500),C.ink,w-160);
      if(vcClosing2()[1])T(ctx,vcClosing2()[1],w/2,h*.69,F(42,500),C.ink);
    }
    ctx.restore();
    ctx.fillStyle='rgba(187,166,123,.25)';ctx.fillRect(110,h-120,w-220,8);
    ctx.fillStyle=C.teal;ctx.fillRect(110,h-120,(w-220)*(sec/16),8);
  }
  /* ---------- الواجهة ---------- */
  var anim=null;
  function stop(){if(anim){cancelAnimationFrame(anim);anim=null;}if(window.__vcPrev){try{window.__vcPrev.pause();}catch(e){}window.__vcPrev=null;}}
  function curData(){return teacherData(S.ui.vcTeacher);}
  function paintCard(){
    var c=document.getElementById('vcCard');if(!c)return;
    var d=curData();if(!d)return;
    fontsReady(function(){var cv=document.getElementById('vcCard');if(!cv)return;drawCard(cv.getContext('2d'),cv.width,cv.height,d);var v=document.getElementById('vcVid');if(v)drawFrame(v.getContext('2d'),v.width,v.height,d,0.9);});
  }
  function vcRender(){
    stop();
    var teachers=(S.teachers||[]).slice().sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''),'ar');});
    var sel=S.ui.vcTeacher;
    if(!teachers.some(function(t){return t.id===sel;}))sel=(teachers[0]&&teachers[0].id)||'';
    S.ui.vcTeacher=sel;
    var h=vh('شهادات فيديو المعلمين','شهادة شكر وتقدير من بيانات المعلم الفعلية: صورة، فيديو متحرك، أو طباعة','');
    if(!sel)return h+'<div class="card vc-empty">لا يوجد معلمون متاحون لحسابك.</div>';
    h+='<div class="vc-wrap"><div class="card"><div class="vc-toolbar"><label for="vcTeacher"><b>المعلم</b></label><select id="vcTeacher" data-bind="vcTeacher">'+
      teachers.map(function(t){return '<option value="'+E(t.id)+'"'+(t.id===sel?' selected':'')+'>'+E(t.name||'معلم')+'</option>';}).join('')+
      '</select></div><p class="note" style="margin:8px 0 0">تُعرض الأرقام الفعلية فقط (الحضور، التقييم، عدد الطلاب)؛ وما لم يُسجَّل يظهر «—».</p></div>';
    h+='<div class="vc-grid"><div class="card"><canvas id="vcCard" class="vc-cv" width="1080" height="1350" aria-label="الشهادة"></canvas>'+
      '<p class="vc-cap">الشهادة</p><div class="vc-actions noprint">'+ed_vcBtns1()+'</div></div>'+
      '<div class="card"><canvas id="vcVid" class="vc-cv" width="1080" height="1920" aria-label="الفيديو" style="max-width:300px"></canvas>'+
      '<div class="vc-prog"><i id="vcProg"></i></div><p class="vc-cap">الفيديو (16 ثانية)</p>'+
      '<div class="vc-actions noprint">'+ed_vcBtns2()+'</div>'+
      '<p class="note" id="vcMsg" style="text-align:center;margin-top:8px">أبقِ هذه الصفحة مفتوحة أثناء التسجيل.</p></div></div></div>';
    setTimeout(paintCard,0);
    return h;
  }
  VIEWS.videoCerts=vcRender;
  function save(blob,name){
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},60000);
  }
  function fnm(d,ext){return 'شهادة-'+String(d.name).replace(/[\\/:*?"<>|\s]+/g,'-')+'.'+ext;}
  /* صوت الشهادة: تلاوة آية (القمر 17 و22) من cdn.islamic.network */
  var VC_AYAT=[4863,4868];
  function vcUrl(n){return 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+n+'.mp3';}
  function vcPreviewAudio(){
    try{
      var a=new Audio(),i=0;a.crossOrigin='anonymous';a.src=vcUrl(VC_AYAT[0]);
      a.onended=function(){i++;if(i<VC_AYAT.length){a.src=vcUrl(VC_AYAT[i]);a.play().catch(function(){});}};
      window.__vcPrev=a;a.play().catch(function(){});
    }catch(e){}
  }
  function vcAudioSetup(done){
    var fin=false;function end(v){if(fin)return;fin=true;done(v);}
    try{
      var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return end(null);
      var ac=new AC(),dest=ac.createMediaStreamDestination(),el=new Audio(),idx=0;
      el.crossOrigin='anonymous';el.preload='auto';
      ac.createMediaElementSource(el).connect(dest);
      el.onended=function(){idx++;if(idx<VC_AYAT.length){el.src=vcUrl(VC_AYAT[idx]);el.play().catch(function(){});}};
      el.onerror=function(){end(null);};
      el.oncanplaythrough=function(){end({stream:dest.stream,
        play:function(){try{if(ac.resume)ac.resume();}catch(e){}el.play().catch(function(){});},
        stop:function(){try{el.pause();ac.close();}catch(e){}}});};
      setTimeout(function(){end(null);},6000);
      el.src=vcUrl(VC_AYAT[0]);el.load();
    }catch(e){end(null);}
  }
  ACT.vcPlay=function(){
    var d=curData(),c=document.getElementById('vcVid');if(!d||!c)return;
    stop();vcPreviewAudio();var ctx=c.getContext('2d'),t0=performance.now(),pg=document.getElementById('vcProg');
    fontsReady(function(){
      t0=performance.now();
      (function loop(now){
        var sec=(now-t0)/1000;
        if(!document.getElementById('vcVid')||sec>=16){anim=null;if(pg)pg.style.width='0';var cv=document.getElementById('vcVid');if(cv)drawFrame(cv.getContext('2d'),cv.width,cv.height,d,0.9);return;}
        drawFrame(ctx,c.width,c.height,d,sec);if(pg)pg.style.width=(sec/16*100)+'%';
        anim=requestAnimationFrame(loop);
      })(performance.now());
    });
  };
  ACT.vcPng=function(){
    var d=curData(),c=document.getElementById('vcCard');if(!d||!c)return;
    fontsReady(function(){
      drawCard(c.getContext('2d'),c.width,c.height,d);
      c.toBlob(function(b){if(b){save(b,fnm(d,'png'));toast('تم حفظ الصورة');}else toast('تعذّر إنشاء الصورة');},'image/png');
    });
  };
  ACT.vcPrint=function(){
    var c=document.getElementById('vcCard');if(!c)return;
    var url=c.toDataURL('image/png');
    var w=window.open('','_blank');
    if(!w){toast('اسمح بالنوافذ المنبثقة للطباعة، أو احفظ الصورة ثم اطبعها');return;}
    w.document.write('<!doctype html><title>شهادة</title><style>@page{margin:0}body{margin:0}img{width:100%;display:block}</style><img src="'+url+'">');
    w.document.close();w.onload=function(){w.focus();w.print();};
  };
  ACT.vcRecord=function(){
    var d=curData(),msg=document.getElementById('vcMsg');if(!d)return;
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){toast('تسجيل الفيديو غير مدعوم في هذا المتصفح (مثل الآيفون)؛ احفظ الشهادة كصورة PNG أو جرّب من الحاسوب أو أندرويد.');return;}
    stop();
    var mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].filter(function(m){return MediaRecorder.isTypeSupported(m);})[0];
    if(!mime){toast('لا يوجد ترميز فيديو مدعوم في هذا المتصفح.');return;}
    var ext=mime.indexOf('mp4')>=0?'mp4':'webm';
    var cv=document.createElement('canvas');cv.width=1080;cv.height=1920;var ctx=cv.getContext('2d');
    fontsReady(function(){ vcAudioSetup(function(au){
      var rec,chunks=[],st=cv.captureStream(30);
      if(au){try{au.stream.getAudioTracks().forEach(function(tr){st.addTrack(tr);});}catch(e){au=null;}}
      if(!au)toast('تعذّر تحميل الصوت (يلزم اتصال بالإنترنت)؛ سيُحفظ الفيديو بدون صوت.');
      try{rec=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:4000000});}catch(e){toast('تعذّر بدء التسجيل');return;}
      rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
      rec.onerror=function(){toast('حدث خطأ أثناء التسجيل');};
      rec.onstop=function(){
        if(au)au.stop();
        var m=document.getElementById('vcMsg');if(m)m.textContent='تم إنشاء الفيديو.';
        var b=new Blob(chunks,{type:mime});if(!b.size){toast('لم يُنتج الفيديو');return;}
        save(b,fnm(d,ext));toast('تم حفظ الفيديو');
      };
      drawFrame(ctx,cv.width,cv.height,d,0);rec.start(200);if(au)au.play();
      var t0=performance.now(),pg=document.getElementById('vcProg');
      (function loop(now){
        var sec=(now-t0)/1000;
        if(sec>=16){if(rec.state==='recording')rec.stop();if(pg)pg.style.width='0';return;}
        drawFrame(ctx,cv.width,cv.height,d,sec);
        var m=document.getElementById('vcMsg');if(m)m.textContent='جارٍ التسجيل… '+Math.ceil(16-sec)+' ث';
        var p=document.getElementById('vcProg');if(p)p.style.width=(sec/16*100)+'%';
        requestAnimationFrame(loop);
      })(performance.now());
    }); });
    void msg;
  };
  // حذف التسجيلات الصوتية التي تجاوز عمرها سبعة أيام من بيانات التطبيق.
  if(!window.__fursanRecordingExpiryStarted){
    window.__fursanRecordingExpiryStarted=true;
    window.__fursanRecordingExpiryTimer=setInterval(function(){
      if(!S||!S.loaded||!S.loaded.recordings||!Array.isArray(S.recordings))return;
      var cutoff=Date.now()-7*24*60*60*1000;
      S.recordings.slice().forEach(function(r){
        var ts=Number(r.ts)||Date.parse(r.date||'');
        if(ts&&ts<cutoff&&!r.__expiryDeleting){
          r.__expiryDeleting=true;
          Data.del('recordings',r.id).then(function(){
            S.recordings=S.recordings.filter(function(x){return x.id!==r.id;});
          }).catch(function(e){r.__expiryDeleting=false;console.warn('تعذر حذف تسجيل منتهي:',e);});
        }
      });
    },60000);
  }
})();
/* ===== رجوع + قوائم منسدلة + شريط الجوال + ملاءمة الشهادة ===== */
var __hist=[], __lastView=null, __goingBack=false;
function pageLabel(){
  var n=NAV.filter(function(x){return x[0]===S.view;})[0];
  var s=n?n[1]:(S.view||'');
  try{
    if(S.ui&&S.ui.session) s+=' — شاشة الحصة المفتوحة';
    else if(S.modals&&S.modals.length){
      var m=S.modals[S.modals.length-1], tt=typeof m.title==='function'?m.title():m.title;
      if(tt) s+=' — نافذة «'+tt+'»';
    }
  }catch(e){}
  return s;
}
function waMessage(){
  var errs=(window.__hbErrs||[]).slice(), last=errs[errs.length-1];
  var ua=navigator.userAgent||'';
  var br=/Edg\//.test(ua)?'Edge':/Chrome\//.test(ua)?'Chrome':/Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'متصفح';
  var os=/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iOS':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'';
  var lines=['بلاغ تلقائي — '+brandApp(),
    '📍 مكان الخطأ: '+pageLabel(),
    '❗ السبب: '+(last?String(last.m).slice(0,300):'لم يُسجَّل خطأ برمجي (ربما بطء أو انقطاع اتصال)'),
    last&&last.s?'📄 الموقع في الكود: '+last.s:'',
    errs.length>1?'🔢 عدد الأخطاء المسجّلة: '+errs.length:'',
    '👤 المرسل: '+((S.profile&&S.profile.name)||'—')+' ('+roleName(myRole())+')',
    '📱 الجهاز: '+os+' · '+br+' · '+screen.width+'×'+screen.height+' · '+(navigator.onLine?'متصل':'غير متصل'),
    '🕒 '+new Date().toLocaleString('ar'),
    'التفاصيل الكاملة في صفحة «تذاكر الدعم».'];
  return lines.filter(Boolean).join('\n').slice(0,1500);
}
function updateBack(){
  var b=document.getElementById('topBack'); if(!b) return;
  var on=(S.modals&&S.modals.length>0)||(S.ui&&S.ui.session)||__hist.length>0;
  b.classList.toggle('on',!!on);
}
ACT.back=function(){
  if(S.modals&&S.modals.length){M.pop();return;}
  if(S.ui&&S.ui.session){ACT.closeSession();return;}
  if(!__hist.length) return;
  __goingBack=true; S.view=__hist.pop(); render(); window.scrollTo(0,0);
};
var __render0=render;
render=function(){
  if(__lastView===null) __lastView=S.view;
  if(__lastView!==S.view){
    if(!__goingBack){ if(__hist[__hist.length-1]!==__lastView) __hist.push(__lastView); if(__hist.length>30) __hist.shift(); }
    __lastView=S.view;
  }
  __goingBack=false;
  var r=__render0.apply(this,arguments);
  try{updateBack();}catch(e){}
  return r;
};
/* قوائم النظام المنسدلة + أوضاع الشريط السفلي بالجوال */
function tabMode(){try{return localStorage.getItem('tabMode')||'full';}catch(e){return 'full';}}
function applyTabMode(){
  var m=tabMode(), b=document.body; if(!b) return;
  b.classList.toggle('tab-icons',m==='icons');
  b.classList.toggle('tab-collapsed',m==='collapsed');
}
ACT.tabMode=function(){
  var next={full:'icons',icons:'collapsed',collapsed:'full'}[tabMode()]||'full';
  try{localStorage.setItem('tabMode',next);}catch(e){}
  applyTabMode(); render();
};
function enhanceNav(){
  var nav=document.getElementById('nav');
  if(nav){
    var open=S.navOpen=S.navOpen||{}, kids=[].slice.call(nav.children), groups=[], cur=null;
    kids.forEach(function(el){
      if(el.tagName==='H4'){cur={h:el,items:[]};groups.push(cur);}
      else if(cur) cur.items.push(el);
    });
    groups.forEach(function(g){
      var name=groups.indexOf(g)+'|'+g.h.textContent.trim();
      var active=g.items.some(function(b){return b.getAttribute&&b.getAttribute('aria-current')==='page';});
      var isOpen=active||!!open[name];
      var wrap=document.createElement('div'); wrap.className='navgrp'; wrap.hidden=!isOpen;
      g.h.parentNode.insertBefore(wrap,g.h.nextSibling);
      g.items.forEach(function(b){wrap.appendChild(b);});
      g.h.classList.add('navh'); g.h.setAttribute('role','button'); g.h.setAttribute('tabindex','0');
      g.h.setAttribute('aria-expanded',isOpen?'true':'false'); g.h.setAttribute('data-g',name);
    });
  }
  var tb=document.getElementById('tabbar');
  if(tb&&!tb.querySelector('.tb-dots')){
    var dots=document.createElement('button'); dots.type='button'; dots.className='tb-dots';
    dots.setAttribute('data-act','tabMode'); dots.setAttribute('aria-label','خيارات الشريط'); dots.title='إظهار / إخفاء الأسماء والخيارات';
    dots.textContent='⋮'; tb.appendChild(dots);
  }
  applyTabMode();
}
function toggleNavGroup(h){
  var name=h.getAttribute('data-g'), wrap=h.nextElementSibling;
  if(!wrap||!wrap.classList.contains('navgrp')) return;
  var open=wrap.hidden; wrap.hidden=!open;
  h.setAttribute('aria-expanded',open?'true':'false');
  (S.navOpen=S.navOpen||{})[name]=open;
}
document.addEventListener('click',function(ev){
  var h=ev.target.closest&&ev.target.closest('#nav h4.navh'); if(h) toggleNavGroup(h);
});
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Enter'&&ev.key!==' ') return;
  var h=ev.target.closest&&ev.target.closest('#nav h4.navh'); if(h){ev.preventDefault();toggleNavGroup(h);}
});
var __renderNav0=renderNav;
renderNav=function(){ __renderNav0.apply(this,arguments); try{enhanceNav();}catch(e){} };
/* الشهادة تبقى A4 وتتصغّر لتناسب عرض الشاشة */
var __certQ=false;
function fitCerts(){
  var W=1123,H=794;
  [].slice.call(document.querySelectorAll('#mroot .cert, #main .cert')).forEach(function(c){
    var box=c.parentNode;
    if(!box.classList||!box.classList.contains('certbox')){
      box=document.createElement('div'); box.className='certbox';
      c.parentNode.insertBefore(box,c); box.appendChild(c);
    }
    var avail=box.clientWidth||W, s=Math.min(1,avail/W);
    c.style.transform='scale('+s+')';
    c.style.right=Math.max(0,(avail-W*s)/2)+'px';
    box.style.height=Math.ceil(H*s)+'px';
  });
}
new MutationObserver(function(){
  if(__certQ) return; __certQ=true;
  requestAnimationFrame(function(){__certQ=false;try{fitCerts();}catch(e){}});
}).observe(document.body,{childList:true,subtree:true});
window.addEventListener('resize',function(){try{fitCerts();}catch(e){}});
window.addEventListener('orientationchange',function(){setTimeout(function(){try{fitCerts();}catch(e){}},200);});

/* ============================================================
   التعديل الأول: القوائم والتنقل  |  التعديل الثاني: صفحة الطالب والشهادات
   (طبقة إضافية — تعمل فوق الكود الموجود دون حذف شيء منه)
   ============================================================ */
var ED_QEXAM='نتيجة اختبار قرآني';
if(CERT_KINDS.indexOf(ED_QEXAM)<0) CERT_KINDS.push(ED_QEXAM);
CERT_SHORT[ED_QEXAM]='اختبار قرآني';

/* ---------- 1) القائمة المنظّمة ---------- */
var ED_MENU=[
  {h:'الحلقة والتعليم',items:[['sessions','الحصص'],['tilawat','التلاوات'],['recordings','التسجيلات الصوتية'],['hwphotos','وظائف الطلاب'],['journey','الخريطة والوظائف'],['week','الجدول الأسبوعي'],['editreq','طلبات تعديل المذكرات'],['certs','الشهادات']]},
  {h:'الاختبارات',items:[['exams','الاختبارات القرآنية'],['tExam','اختبار طالب'],['nomExams','الاختبارات الترشيحية']]},
  {h:'الكتب',items:[['books','الكتب'],['rashVideos','فيديوهات الرشيدي']]},
  {h:'الإدارة',items:[['staff','كل الموظفين']]},
  {h:'الإشراف',items:[['visits','الزيارات الاشرافية'],['tEval','تقييم المعلمين']]},
  {h:'التقارير',items:[['examcerts','المذاكرات والشهادات'],['sessStats','إحصاءات الحصص']]},
  {h:'الإعدادات',items:[['set','الإعدادات']]},
  {h:'الشهادات',special:1,items:[['centerCerts','شهادات المراكز'],['videoCerts','شهادات الفيديو']]}
];
function ed_allowed(v){
  var l=myLevel();
  if(v==='dash') return true;
  if(v==='staff') return l>=2;
  if(v==='centerCerts') return l>=3;
  if(v==='videoCerts') return l>=2;
  if(v==='rashVideos') return true;
  if(v==='tExam'||v==='visits') return l>=2;
  if(v==='nomExams'||v==='tEval') return l>=3;
  if(v==='sessStats') return l>=5;
  return navAllowed(v);
}
function ed_label(v,def){
  if(v==='staff') return myLevel()>=3?'كل الموظفين':'طلابي';
  if(v==='videoCerts'&&myRole()==='teacher') return 'شهادتي (فيديو)';
  if(v==='visits'&&myRole()==='teacher') return 'زياراتي الإشرافية';
  return def;
}
function ed_icoOf(v){
  var n=NAV.filter(function(x){return x[0]===v;})[0];
  return n?n[3]:({staff:'students',centerCerts:'cert',videoCerts:'cert',rashVideos:'quranbook',tExam:'cert',nomExams:'cert',visits:'eye',tEval:'star',sessStats:'rep'}[v]||'dash');
}
function ed_menu(){
  var used={dash:1,students:1,teachers:1,supervisors:1,regions:1,acc:1},groups=[];
  ED_MENU.forEach(function(g){
    g.items.forEach(function(i){used[i[0]]=1;});
    var its=g.items.filter(function(i){return ed_allowed(i[0]);}).map(function(i){return [i[0],ed_label(i[0],i[1])];});
    if(its.length) groups.push({h:g.h,special:g.special,items:its});
  });
  var RL={enroll:'تسجيل الطلاب',rep:'تقارير عامة',notifs:'كل الإشعارات'};
  var rest=NAV.filter(function(n){return !used[n[0]]&&ed_allowed(n[0]);}).map(function(n){return [n[0],RL[n[0]]||n[1]];});
  if(rest.length) groups.push({h:'أخرى',items:rest});
  return groups;
}
function ed_btn(act,v,label,cur,extra){
  return '<button type="button" role="menuitem" data-act="'+act+'" data-v="'+v+'"'+(cur?' aria-current="page"':'')+(extra||'')+'>'+ico(ed_icoOf(v))+esc(label)+'</button>';
}
function ed_navHtml(){
  var h=ed_btn('nav','dash','لوحة التحكم',S.view==='dash');
  ed_menu().forEach(function(g){
    h+='<h4>'+esc(g.h)+'</h4>';
    g.items.forEach(function(i){h+=ed_btn('nav',i[0],i[1],S.view===i[0]);});
  });
  h+='<h4>الحساب</h4><button type="button" data-act="logout">'+ico('logout')+'تسجيل الخروج</button>';
  return h;
}
function ed_ddHtml(){
  var h='<div class="dd-grp">'+ed_btn('ddNav','dash','لوحة التحكم',S.view==='dash')+'</div>';
  ed_menu().forEach(function(g){
    h+='<div class="dd-grp'+(g.special?' dd-special':'')+'"><div class="dd-h">'+esc(g.h)+'</div>';
    g.items.forEach(function(i){h+=ed_btn('ddNav',i[0],i[1],S.view===i[0]);});
    h+='</div>';
  });
  h+='<div class="dd-grp"><button type="button" role="menuitem" data-act="ddLogout">'+ico('logout')+'تسجيل الخروج</button></div>';
  return h;
}
function ed_ddClose(){
  var a=document.getElementById('ddBack'),m=document.getElementById('ddMenu');
  if(a)a.remove(); if(m)m.remove();
  var b=document.getElementById('topMenu'); if(b)b.setAttribute('aria-expanded','false');
}
function ed_ddOpen(){
  ed_ddClose();
  var r=myRole(); if(r==='student'||r==='parent') return;
  var back=document.createElement('div'); back.id='ddBack'; back.className='dd-back'; back.setAttribute('data-act','ddClose');
  var m=document.createElement('div'); m.id='ddMenu'; m.className='dd-menu'; m.setAttribute('role','menu'); m.setAttribute('aria-label','القائمة');
  m.innerHTML=ed_ddHtml();
  var btn=document.getElementById('topMenu'),top=document.querySelector('.top'),bt=52;
  if(btn&&btn.offsetParent!==null) bt=Math.round(btn.getBoundingClientRect().bottom);
  else if(top) bt=Math.round(top.getBoundingClientRect().bottom);
  bt=Math.max(6,bt+6);
  m.style.top=bt+'px'; m.style.maxHeight='min(78vh, calc(100vh - '+(bt+16)+'px))';
  document.body.appendChild(back); document.body.appendChild(m);
  var b=document.getElementById('topMenu'); if(b)b.setAttribute('aria-expanded','true');
}
ACT.more=function(){ if(document.getElementById('ddMenu')) ed_ddClose(); else ed_ddOpen(); };
ACT.ddClose=ed_ddClose;
ACT.ddNav=function(d){ ed_ddClose(); ACT.nav(d); };
ACT.ddLogout=function(){ ed_ddClose(); if(ACT.logout) ACT.logout({}); };
document.addEventListener('keydown',function(e){ if(e.key==='Escape') ed_ddClose(); });
window.addEventListener('resize',function(){ if(window.innerWidth>860) ed_ddClose(); });

function ed_ensureTop(){
  var top=document.querySelector('.top');
  if(!top||document.getElementById('topMenu')) return;
  var b=document.createElement('button');
  b.type='button'; b.className='ibtn'; b.id='topMenu'; b.setAttribute('data-act','more');
  b.setAttribute('aria-label','القائمة'); b.setAttribute('aria-haspopup','true'); b.setAttribute('aria-expanded','false'); b.title='القائمة';
  b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
  var ref=top.querySelector('.logo-top');
  top.insertBefore(b,ref||top.firstChild);
}
var __ed_rn=renderNav;
renderNav=function(){
  __ed_rn.apply(this,arguments);
  try{
    var r=myRole();
    if(r==='student'||r==='parent'){
      var nv=document.getElementById('nav'),tb=document.getElementById('tabbar');
      if(nv) nv.innerHTML=
        '<button type="button" data-act="nav" data-v="portal"'+(S.view==='portal'?' aria-current="page"':'')+'>'+ico('students')+'بوابتي</button>'+
        '<button type="button" data-act="nav" data-v="tilawat"'+(S.view==='tilawat'?' aria-current="page"':'')+'>'+ico('quranbook')+'مكتبة التلاوات</button>'+
        '<button type="button" data-act="nav" data-v="library"'+(S.view==='library'?' aria-current="page"':'')+'>'+ico('books')+'المكتبة العلمية</button>'+
        (ed_isR(ed_sid())?'<button type="button" data-act="nav" data-v="rashVideos"'+(S.view==='rashVideos'?' aria-current="page"':'')+'>'+ico('quranbook')+'فيديوهات الرشيدي</button>':'')+
        '<button type="button" data-act="logout">'+ico('logout')+'خروج</button>';
      if(tb) tb.innerHTML=
        '<button type="button" data-act="nav" data-v="portal"'+(S.view==='portal'?' aria-current="page"':'')+'>'+ico('students')+'<span>بوابتي</span></button>'+
        '<button type="button" data-act="nav" data-v="tilawat"'+(S.view==='tilawat'?' aria-current="page"':'')+'>'+ico('quranbook')+'<span>التلاوات</span></button>'+
        '<button type="button" data-act="nav" data-v="library"'+(S.view==='library'?' aria-current="page"':'')+'>'+ico('books')+'<span>المكتبة</span></button>'+
        (ed_isR(ed_sid())?'<button type="button" data-act="nav" data-v="rashVideos"'+(S.view==='rashVideos'?' aria-current="page"':'')+'>'+ico('quranbook')+'<span>الفيديو</span></button>':'');
    }else{
      var nav=document.getElementById('nav');
      if(nav){ nav.innerHTML=ed_navHtml(); enhanceNav(); }
    }
    ed_ensureTop();
  }catch(e){ console.error('ed nav',e); }
};

/* ---------- كل الموظفين (كل من يحتاج حساب) ---------- */
var ED_STAFF_TABS=[['teachers','المعلمون'],['supervisors','المشرفون'],['students','الطلاب'],['regions','المناطق'],['acc','الحسابات']];
VIEWS.staff=function(){
  var tabs=ED_STAFF_TABS.filter(function(t){return navAllowed(t[0])&&VIEWS[t[0]];});
  if(!tabs.length) return vh('كل الموظفين','')+emptyBox('لا توجد صفحات متاحة','ليست لديك صلاحية على هذا القسم.','');
  var cur=S.ui.staffTab;
  if(!tabs.some(function(t){return t[0]===cur;})) cur=tabs[0][0];
  S.ui.staffTab=cur;
  var bar='<div class="card staffbar"><div class="tabs" role="group">'+tabs.map(function(t){
    return '<button type="button" data-act="staffTab" data-k="'+t[0]+'" aria-pressed="'+(cur===t[0])+'">'+esc(t[1])+'</button>';
  }).join('')+'</div>'+(tabs.length>1?'<p class="note" style="margin-top:8px">المعلمون والمشرفون والطلاب والمناطق — كل من يحتاج حساباً في مكان واحد.</p>':'')+'</div>';
  return bar+VIEWS[cur]();
};
ACT.staffTab=function(d){ S.ui.staffTab=d.k; render(); };

/* ---------- شهادات المراكز ---------- */
function ed_centerOf(c){
  var cid='';
  if(c.recipientType==='teacher'){
    var t=D.tMap[c.recipientId]; cid=(t&&t.centerId)||'';
    if(!cid){ var h=S.halaqat.filter(function(x){return x.teacherId===c.recipientId;})[0]; cid=(h&&h.centerId)||''; }
  }else{
    var en=S.enrollments.filter(function(e){return e.studentId===c.recipientId;}).sort(function(a,b){return a.year<b.year?1:-1;})[0];
    if(en){ cid=en.centerId||''; if(!cid&&en.halaqaId){ var hh=S.halaqat.filter(function(x){return x.id===en.halaqaId;})[0]; cid=(hh&&hh.centerId)||''; } }
  }
  return cid;
}
function ed_centerName(k){ return k==='_none'?'بدون مركز':((D.cMap&&D.cMap[k]&&D.cMap[k].name)||'مركز'); }
VIEWS.centerCerts=function(){
  var all=S.certificates.slice().sort(function(a,b){return num(b.certNo)-num(a.certNo);});
  var general=myLevel()>=5,groups={};
  all.forEach(function(c){ var k=ed_centerOf(c)||'_none'; (groups[k]=groups[k]||[]).push(c); });
  var h=vh('شهادات المراكز','كل شهادات المراكز في مكان واحد · '+all.length+' شهادة',
    general?'<button type="button" class="btn pri" data-act="downloadCertsZip" data-c="mine">'+ico('dl')+'تنزيل كل الشهادات (ZIP)</button>':'');
  var keys=Object.keys(groups).sort(function(a,b){return ed_centerName(a).localeCompare(ed_centerName(b),'ar');});
  if(!keys.length) return h+emptyBox('لا توجد شهادات','ستظهر هنا شهادات كل مركز عند إصدارها.','');
  keys.forEach(function(k){
    var rows=groups[k];
    h+='<div class="card"><div class="mh2"><div><h2>'+esc(ed_centerName(k))+'</h2><p class="note">'+rows.length+' شهادة</p></div>'+
      (general?'<div class="btns"><button type="button" class="btn sm" data-act="downloadCenterCerts" data-cid="'+esc(k)+'">'+ico('dl')+'تنزيل شهادات المركز</button></div>':'')+'</div>'+
      tbl([
        {h:'الرقم',f:function(c){return esc(certNo(c.certNo));}},
        {h:'المستلم',f:function(c){return esc(certName(c))+'<span class="sub">'+(c.recipientType==='teacher'?'معلم':'طالب')+'</span>';}},
        {h:'الشهادة',f:function(c){return esc(certTitle(c));}},
        {h:'التاريخ',f:function(c){return esc(c.date);}},
        {h:'',a:1,f:function(c){return '<button type="button" class="ibtn" data-act="viewCert" data-id="'+c.id+'" aria-label="عرض">'+ico('eye')+'</button>';}}
      ],rows.slice(0,30))+
      (rows.length>30?'<p class="note" style="margin-top:8px">يُعرض أحدث 30 من '+rows.length+'. التنزيل يشمل الكل.</p>':'')+'</div>';
  });
  return h;
};
ACT.downloadCenterCerts=async function(d){
  if(myLevel()<5){ toast('ليست لديك صلاحية'); return; }
  var certs=S.certificates.filter(function(c){return (ed_centerOf(c)||'_none')===d.cid;});
  if(!certs.length){ toast('لا توجد شهادات للتنزيل'); return; }
  if(certs.length>100 && !hbOk('ستُنشأ '+certs.length+' شهادة وقد يستغرق ذلك عدة دقائق. لا تُغلق الصفحة. متابعة؟', function(){ ACT.downloadCenterCerts(d); })) return;
  M.push({title:'تنزيل '+certs.length+' شهادة',body:function(){
    return '<div class="card" style="text-align:center;padding:20px"><b>جارٍ التجهيز...</b>'+
      '<div class="ptrack" style="margin-top:12px;height:14px"><span id="zipBar" style="width:0%;transition:width .3s"></span></div>'+
      '<p class="note" id="zipStatus" style="margin-top:10px">0 / '+certs.length+'</p></div>';
  }});
  try{
    var res=await generateCertsZip(certs,function(done,total){
      var b=document.getElementById('zipBar'),s=document.getElementById('zipStatus');
      if(b)b.style.width=Math.round(done/total*100)+'%'; if(s)s.textContent=done+' / '+total;
    });
    downloadBlob('شهادات-'+fname(ed_centerName(d.cid))+'-'+today()+'.zip',res.blob,'application/zip');
    M.pop(); toast('تم تنزيل '+(certs.length-res.errors.length)+' شهادة'+(res.errors.length?' — تعذّر '+res.errors.length:''));
  }catch(er){ M.pop(); toast('تعذّر التنزيل: '+(er.message||'')); }
};

/* ---------- 2) صفحة الطالب ---------- */
function ed_sid(){ return (S.me&&S.me.studentId)||(S.profile&&S.profile.student_id)||''; }
function ed_lastInfo(sid){
  var r=lastOf(sid).read; if(!r) return null;
  var ses=r.sessionId?(S.sessions||[]).filter(function(x){return x.id===r.sessionId;})[0]:null;
  var les=(ses&&ses.lessonId&&D.lessonMap)?D.lessonMap[ses.lessonId]:null;
  return {page:absPage(r.juz,r.page),juz:r.juz,date:r.d,ses:ses,les:les};
}
function ed_kv(l,v){ return '<div><small>'+l+'</small>'+(v?esc(v):'—')+'</div>'; }
function ed_tilCard(sid){
  var i=ed_lastInfo(sid),h='<div class="card ed-card"><h2>مكتبة التلاوات</h2>';
  if(!i){
    return h+'<p class="note">لا توجد تلاوات مسجّلة بعد، وستبدأ المكتبة من الصفحة 1.</p>'+ed_tilBtns(sid)+'</div>';
  }
  var ses=i.ses;
  h+='<div class="kv">'+
    ed_kv('الصفحة التي وصل إليها',i.page+' (الجزء '+i.juz+')')+
    ed_kv('عنوان الدرس',(i.les&&i.les.title)||(ses&&ses.title)||'')+
    ed_kv('الحصة',ses?((ses.title||ses.type||'حصة')+' · '+(ses.date||'')):(i.date||''))+
    ed_kv('وقت الدرس',(ses&&ses.time)||'')+
  '</div>';
  return h+ed_tilBtns(sid)+'</div>';
}
function ed_tilBtns(sid){
  return '<div class="btns" style="margin-top:10px">'+
    '<button type="button" class="btn pri" data-act="tilOpenFor" data-sid="'+esc(sid)+'" data-play="1">'+ico('quran')+'اقرأ لي</button>'+
    '<button type="button" class="btn" data-act="tilOpenFor" data-sid="'+esc(sid)+'" data-play="0">'+ico('quranbook')+'فتح التلاوات</button></div>';
}
function ed_autoRead(page){
  var n=0,iv=setInterval(function(){
    n++;
    if(S.view!=='tilawat'||n>60){ clearInterval(iv); return; }
    if(TIL.page===num(page)&&TIL.urls&&TIL.urls.length){ clearInterval(iv); tilGo(0,true); }
  },250);
}
ACT.tilOpenFor=function(d){
  var i=ed_lastInfo(d.sid); S.ui.tilawaPage=i?i.page:1;
  if(S.modals.length){ S.modals=[]; M.draw(); }
  S.view='tilawat'; render(); window.scrollTo(0,0);
  if(d.play==='1') ed_autoRead(S.ui.tilawaPage);
};
ACT.readMe=function(){
  if(TIL.urls&&TIL.urls.length) tilGo(0,true);
  else ed_autoRead(Math.min(604,Math.max(1,Math.round(num(S.ui.tilawaPage))||1)));
};
var __ed_vt=VIEWS.tilawat;
VIEWS.tilawat=function(){
  var h=__ed_vt.apply(this,arguments);
  var btn='<div class="btns ed-readme"><button type="button" class="btn pri" data-act="readMe">'+ico('quran')+'اقرأ لي</button></div>';
  var k='<div class="card"><h2>الصفحة ',ix=h.indexOf(k);
  return ix<0?h+btn:h.slice(0,ix)+btn+h.slice(ix);
};
var __ed_nav=ACT.nav;
ACT.nav=function(d){
  try{
    if(d&&d.v==='tilawat'){
      var r=myRole();
      if(r==='student'||r==='parent'){ var i=ed_lastInfo(ed_sid()); S.ui.tilawaPage=i?i.page:1; }
    }
  }catch(e){}
  return __ed_nav.apply(this,arguments);
};

function ed_recCard(sid,canRec){
  var recs=(S.recordings||[]).filter(function(r){return r.studentId===sid;}).sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,8);
  var h='<div class="card ed-card"><h2>التسجيلات الصوتية</h2>';
  if(canRec){
    var rec=S.ui.tRec&&S.ui.tRec.sid===sid;
    if(!MEDIA.supported()) h+='<p class="note">المتصفح لا يدعم التسجيل الصوتي.</p>';
    else if(rec) h+='<p style="color:var(--bad)"><b>● جارٍ التسجيل…</b></p><div class="btns">'+
      '<button type="button" class="btn pri" data-act="tRecStop" data-sid="'+esc(sid)+'">'+ico('check')+'إيقاف وحفظ للطالب</button>'+
      '<button type="button" class="btn" data-act="tRecCancel">'+ico('x')+'إلغاء</button></div>';
    else h+='<div class="btns"><button type="button" class="btn pri" data-act="tRecStart" data-sid="'+esc(sid)+'">'+ico('att')+'تسجيل للطالب</button></div>';
  }
  if(recs.length) h+='<div class="list" style="margin-top:10px">'+recs.map(function(r){
    var mine=r.by&&SB.user&&r.by===SB.user.id;
    return '<div class="li"><div>'+(r.page?'<b>صفحة '+esc(r.page)+'</b> · ':'')+'<small>'+esc(r.date)+' · '+esc(r.duration)+' ثانية · '+(mine?'سجّلته أنت':'تسجيل')+'</small></div>'+
      '<audio controls preload="none" style="max-width:200px"><source src="'+esc(r.dataUrl)+'"></audio></div>';
  }).join('')+'</div>';
  else h+='<p class="note" style="margin-top:8px">لا توجد تسجيلات صوتية بعد.</p>';
  return h+'</div>';
}
ACT.tRecStart=function(d){
  if(myLevel()<2) return;
  MEDIA.start().then(function(){ S.ui.tRec={sid:d.sid}; M.draw(); toast('بدأ التسجيل…'); },
    function(e){ toast('تعذّر التسجيل: '+((e&&e.message)||'')); });
};
ACT.tRecCancel=function(){ MEDIA.cancel(); S.ui.tRec=null; M.draw(); };
ACT.tRecStop=function(d){
  if(myLevel()<2) return;
  var sid=d.sid,i=ed_lastInfo(sid);
  MEDIA.stop().then(function(res){
    S.ui.tRec=null;
    if(!res){ M.draw(); return; }
    if(res.duration<1){ toast('التسجيل قصير جداً.'); M.draw(); return; }
    if(res.blob.size>2500000){ toast('التسجيل طويل. سجّل مقطعاً أقصر (حتى دقيقتين تقريباً).'); M.draw(); return; }
    toast('جارٍ حفظ التسجيل…');
    saveRecording(sid,{page:i?i.page:'',type:'tilawa',teacherId:teacherOfStudent(sid)||myTeacherId()},res.blob,res.duration).then(function(){
      toast('حُفظ التسجيل للطالب'); M.draw();
    },function(e){ toast('تعذّر الحفظ: '+((e&&e.message)||errMsg(e))); M.draw(); });
  });
};

function ed_certCard(sid,staff){
  var certs=S.certificates.filter(function(c){return c.recipientType==='student'&&c.recipientId===sid;}).sort(function(a,b){return num(b.certNo)-num(a.certNo);});
  var h='<div class="card ed-card"><h2>الشهادات التي تلقاها</h2>';
  if(!certs.length) return h+'<p class="note">لم يتلقَّ أي شهادة بعد.</p></div>';
  return h+'<div class="list">'+certs.map(function(c){
    return '<div class="li"><div><b>'+esc(certTitle(c))+'</b><small>رقم '+esc(certNo(c.certNo))+' · '+esc(c.date)+(c.auto?' · تلقائية':'')+'</small></div>'+
      '<div class="btns"><button type="button" class="btn sm" data-act="viewCert" data-id="'+c.id+'">عرض</button>'+
      (staff?'<button type="button" class="ibtn" data-act="pdfCert" data-id="'+c.id+'" aria-label="PDF" title="PDF">'+ico('rep')+'</button>':'')+'</div></div>';
  }).join('')+'</div></div>';
}
function ed_ptCard(sid){
  var pt=pointsOf(sid,'','');
  return '<div class="card ed-card"><h2>النقاط</h2><div class="sumrow">'+
    '<div><small>مجموع النقاط</small><b>'+fmt(pt.total)+'</b></div>'+
    '<div><small>حضور</small><b>'+pt.p+'</b></div>'+
    '<div><small>تأخر</small><b>'+pt.l+'</b></div>'+
    '<div><small>غياب</small><b>'+pt.a+'</b></div></div></div>';
}
function ed_examCard(sid,asStu){
  var stu=asStu!=null?asStu:ed_isStudentRole();
  var ex=(S.exams||[]).filter(function(e){return e.studentId===sid;}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:(num(b.ts)-num(a.ts));});
  var h='<div class="card ed-card"><h2>الاختبارات القرآنية</h2>';
  if(!ex.length) return h+'<p class="note">لم يُختبر في أي اختبار قرآني بعد.</p></div>';
  return h+'<div class="list">'+ex.slice(0,15).map(function(e){
    var title=esc((EXAM_TYPES[e.type]||e.type)+(e.subject?' — '+e.subject:''));
    if(stu&&e.src==='teacher'){
      var msg=e.status==='candidate'?'<span class="pill warn">عليك الاختبار عند المشرف</span>':
        e.status==='passed'?'<span class="pill acc">اجتزت الاختبار عند المشرف</span>':'<span class="pill warn">يرجى التحضير أكثر</span>';
      return '<div class="li"><div><b>'+title+'</b><small>'+esc(e.date)+'</small></div>'+msg+'</div>';
    }
    var pct=Math.round(num(e.score)/(num(e.max)||100)*100);
    return '<div class="li"><div><b>'+title+'</b><small>'+esc(e.date)+'</small></div>'+
      '<span class="amt">'+fmt(e.score)+' / '+fmt(e.max)+' · '+pct+'%</span></div>';
  }).join('')+'</div></div>';
}
function ed_progCard(sid){
  var mm=memoOf(sid);
  var recs=((D.pg[sid]&&D.pg[sid].rec)||[]).slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,10);
  var h='<div class="card ed-card"><h2>التقدّم الكامل</h2><div class="sumrow">'+
    '<div><small>الحفظ</small><b>'+mm.count+' / 604</b></div>'+
    '<div><small>أجزاء مكتملة</small><b>'+mm.done+'</b></div>'+
    '<div><small>النسبة</small><b>'+mm.pct+'%</b></div></div>';
  if(recs.length) h+='<h3 style="margin:12px 0 6px">آخر التسميعات</h3><div class="list">'+recs.map(function(r){
    var a=absPage(r.juz,r.page);
    return '<div class="li"><div><b>صفحة '+a+'</b> · الجزء '+r.juz+' <span class="pill '+(r.g==='redo'?'warn':'acc')+'">'+esc(GRADES[r.g]||'')+'</span>'+
      '<small>'+esc(r.d)+(r.t==='review'?' · مراجعة':r.t==='tilawa'?' · تلاوة':' · حفظ جديد')+esc(partTxt(r))+(r.note?' · '+esc(r.note):'')+'</small></div></div>';
  }).join('')+'</div>';
  else h+='<p class="note" style="margin-top:8px">لا توجد تسميعات بعد.</p>';
  return h+'<div class="btns" style="margin-top:10px"><button type="button" class="btn sm" data-act="nav" data-v="quran">'+ico('quran')+'خريطة الحفظ</button></div></div>';
}
function ed_studentExtras(sid){
  var staff=myLevel()>=2;
  return '<div class="ed-sec"><h3 style="margin:14px 0 8px">ما يراه الطالب وتقدّمه الكامل</h3>'+
    ed_tilCard(sid)+ed_recCard(sid,staff)+ed_certCard(sid,staff)+ed_ptCard(sid)+ed_examCard(sid)+'</div>';
}
var __ed_op=openProfile;
openProfile=function(sid){
  var push=M.push;
  M.push=function(o){
    M.push=push;
    if(o&&typeof o.body==='function'){
      var b=o.body;
      o.body=function(){ var base=b.apply(this,arguments); try{ return base+ed_studentExtras(sid); }catch(e){ console.error(e); return base; } };
    }
    return push.call(M,o);
  };
  try{ __ed_op(sid); }finally{ M.push=push; }
};
var __ed_vp=VIEWS.portal;
VIEWS.portal=function(){
  var h=__ed_vp.apply(this,arguments),sid=ed_sid();
  if(!sid) return h;
  var hasCert=S.certificates.some(function(c){return c.recipientType==='student'&&c.recipientId===sid;});
  return h+ed_tilCard(sid)+(hasCert?'':ed_certCard(sid,false))+ed_examCard(sid);
};

/* ---------- لوحة المعلم: إشعارات + مراسلة الدعم ---------- */
function ed_teacherCard(){
  var recs=computeNotifs().filter(function(n){return (n.kind==='تسجيل'||n.kind==='إعادة')&&!n.read;});
  var others=computeNotifs().filter(function(n){return n.kind!=='تسجيل'&&n.kind!=='إعادة'&&!n.read;}).length;
  var h='<div class="card"><div class="mh2"><h2>الإشعارات</h2><div class="btns">'+
    '<button type="button" class="btn sm" data-act="openSupport">'+ico('msg')+'مراسلة الدعم</button></div></div>';
  if(recs.length) h+='<div class="list">'+recs.map(function(n){
    return '<div class="li" style="flex-wrap:wrap"><div><b>'+esc(n.title)+'</b><small>'+esc(n.desc||'')+'</small></div>'+
      '<div class="btns">'+(n.rec&&n.rec.dataUrl?'<audio controls preload="none" style="max-width:200px"><source src="'+esc(n.rec.dataUrl)+'"></audio>':'')+
      '<button type="button" class="btn sm" data-act="markNotifRead" data-id="'+esc(n.id)+'">تم</button></div></div>';
  }).join('')+'</div>';
  else h+='<p class="note">لا توجد إشعارات جديدة.</p>';
  if(others) h+='<p class="note" style="margin-top:8px">لديك '+others+' إشعار آخر. <button type="button" class="linkb" data-act="nav" data-v="notifs">عرض الكل</button></p>';
  return h+'</div>';
}
var __ed_vd=VIEWS.dash;
VIEWS.dash=function(){
  var h=__ed_vd.apply(this,arguments);
  if(myRole()!=='teacher') return h;
  var card=ed_teacherCard(),k='<div class="card"><h2>طلابي (حسب النقاط)</h2>',ix=h.indexOf(k);
  return ix<0?h+card:h.slice(0,ix)+card+h.slice(ix);
};
var __ed_cn=computeNotifs;
computeNotifs=function(){
  var out=__ed_cn.apply(this,arguments);
  try{
    var role=myRole(),now=Date.now(),W14=14*86400000;
    function isRead(id){ return (S.notifications||[]).some(function(n){return n.id===id&&n.readAt;}); }
    if(role==='teacher'){
      var tid=myTeacherId(),me=SB.user&&SB.user.id;
      (S.recordings||[]).filter(function(r){return r.teacherId===tid&&r.by&&r.by!==me&&(now-(r.ts||0))<W14;})
        .sort(function(a,b){return (b.ts||0)-(a.ts||0);}).forEach(function(r){
          var id='rec_'+r.id;
          out.unshift({id:id,kind:'تسجيل',title:'تسجيل صوتي جديد من '+sName(r.studentId),
            desc:(r.page?'صفحة '+r.page+' · ':'')+r.date+' · '+r.duration+' ثانية',link:{act:'nav',v:'recordings'},date:today(),rec:r,read:isRead(id)});
        });
    }
    if(role==='teacher'){
      hwList('hw').filter(function(r){return !r.seenTs&&r.teacherId===myTeacherId();}).forEach(function(r){
        var id='hw_'+r.id;
        out.unshift({id:id,kind:'وظيفة',title:'وظيفة جديدة من '+sName(r.studentId),desc:r.date,link:{act:'nav',v:'hwphotos'},date:today(),read:isRead(id)});
      });
    }
    if(role==='student'||role==='parent'){
      hwList('hwreq').filter(function(r){return r.studentId===ed_sid();}).forEach(function(r){
        var id='hwq_'+r.id;
        out.unshift({id:id,kind:'وظيفة',title:'وظيفة مطلوبة منك',desc:r.text,link:{act:'nav',v:'portal'},date:today(),read:isRead(id)});
      });
    }
    if(role==='student'||role==='parent'){
      var sid=ed_sid();
      S.certificates.filter(function(c){return c.recipientType==='student'&&c.recipientId===sid&&(now-new Date(c.date).getTime())<7*86400000;})
        .forEach(function(c){
          var id='cert_'+c.id;
          out.unshift({id:id,kind:'شهادات',title:'وصلتك شهادة جديدة',desc:certTitle(c),link:{act:'nav',v:'portal'},date:today(),read:isRead(id)});
        });
    }
  }catch(e){ console.error('ed notifs',e); }
  return out;
};

/* ---------- الشهادة التلقائية عند تسجيل علامة الاختبار ---------- */
function ed_autoExamCert(examId,e){
  var old=S.certificates.filter(function(c){return c.kind===ED_QEXAM&&c.examKey===examId;})[0];
  var id=old?old.id:'qx_'+examId,cn=old?old.certNo:nextCert();
  var mx=num(e.max)||100,sc=num(e.score),signer='';
  try{ var tid=teacherOfStudent(e.studentId); signer=tid?tName(tid):''; }catch(x){}
  var doc=Object.assign({},old||{},{kind:ED_QEXAM,recipientType:'student',recipientId:e.studentId,date:e.date||today(),certNo:cn,
    examKey:examId,subject:e.subject||'',examType:e.type||'',score:sc,max:mx,pct:Math.round(sc/mx*100),auto:true,signer:signer});
  return Data.put('certificates',id,doc).then(function(){ toast('أُنشئت شهادة الاختبار وأُرسلت للطالب تلقائياً'); },
    function(er){ toast('تعذّر إنشاء الشهادة: '+errMsg(er)); });
}
var __ed_dput=Data.put;
Data.put=function(col,id,data){
  var p=__ed_dput.apply(Data,arguments);
  try{
    if(col==='exams'&&data&&data.studentId&&data.score!=null&&data.max&&!data.src){
      p=Promise.resolve(p).then(function(r){ try{ ed_autoExamCert(id,data); }catch(x){ console.error(x); } return r; });
    }
  }catch(e){}
  return p;
};

/* ---------- نصوص الشهادات القابلة للتعديل ---------- */
var ED_TPL={
  'إتمام جزء من القرآن':'تشهد {المؤسسة} بأن {الصفة} المذكور اسمه أعلاه قد {أتمّ} حفظ الجزء {الجزء} من القرآن الكريم.',
  'اجتياز اختبار جزء':'تشهد {المؤسسة} بأن {الصفة} المذكور اسمه أعلاه قد {اجتاز} بنجاح اختبار الجزء {الجزء} من القرآن الكريم.',
  'إتمام مرحلة تعليمية':'تشهد {المؤسسة} بأن {الصفة} المذكور اسمه أعلاه قد {أتمّ} المرحلة التعليمية بنجاح.',
  'تفوق وتميّز':'تمنح {المؤسسة} هذه الشهادة إلى {الصفة} المذكور اسمه أعلاه نظير تفوّقه وتميّزه.',
  'شكر وتقدير':'تتقدّم {المؤسسة} بجزيل الشكر والتقدير إلى {الصفة} المذكور اسمه أعلاه على جهوده المبذولة.',
  'إتمام الكتاب الرشيدي':'تشهد {المؤسسة} بأن {الصفة} المذكور اسمه أعلاه قد {أتمّ} كتاب «الرشيدي المطور» كاملاً.',
  'اجتياز اختبار الرشيدي':'تشهد {المؤسسة} بأن {الصفة} المذكور اسمه أعلاه قد {اجتاز} الاختبار النهائي لكتاب «الرشيدي المطور» بنجاح.'
};
ED_TPL[ED_QEXAM]='تشهد {المؤسسة} بأن {الصفة} المذكور اسمه أعلاه قد {أدّى} الاختبار القرآني وحصل على العلامة {العلامة} من {من} ({النسبة}).';
function ed_ctx(c){
  var isT=c.recipientType==='teacher',rec=isT?D.tMap[c.recipientId]:D.sMap[c.recipientId];
  var fem=!isT&&rec&&rec.gender==='أنثى';
  return {name:rec?rec.name:'—',fem:!!fem,who:isT?'الأستاذ(ة)':(fem?'الطالبة':'الطالب'),org:S.settings.institution};
}
function ed_fill(tpl,c){
  var x=ed_ctx(c);
  var map={'الاسم':x.name,'المؤسسة':x.org,'الصفة':x.who,'أتمّ':x.fem?'أتمّت':'أتمّ','اجتاز':x.fem?'اجتازت':'اجتاز','أدّى':x.fem?'أدّت':'أدّى',
    'الجزء':c.juz||'','الاختبار':c.subject||'','العلامة':c.score!=null?c.score:'','من':c.max!=null?c.max:'','النسبة':c.pct!=null?c.pct+'%':'','التاريخ':c.date||''};
  return String(tpl).replace(/\{([^{}]+)\}/g,function(m,k){ return Object.prototype.hasOwnProperty.call(map,k)?String(map[k]):m; });
}
function ed_qexamMarkup(c){
  var x=ed_ctx(c);
  return '<div class="cert">'+certLogosHtml()+'<div class="c-org">'+esc(x.org)+'</div><div class="c-t">'+esc(certTitle(c))+'</div>'+
    '<p>تُمنح هذه الشهادة إلى</p><div class="c-n">'+esc(x.name)+'</div><p>'+esc(ed_fill(ED_TPL[ED_QEXAM],c))+'</p>'+
    (c.subject?'<p>الموضوع: '+esc(c.subject)+'</p>':'')+(c.note?'<p>'+esc(c.note)+'</p>':'')+
    '<div class="c-f"><span>التاريخ: '+esc(c.date)+'</span><span>رقم الشهادة: '+esc(certNo(c.certNo))+'</span>'+(c.signer?'<span>'+esc(c.signerRole||'المعلم')+': '+esc(c.signer)+'</span>':'')+'</div></div>';
}
var __ed_cm=certMarkup;
certMarkup=function(c){
  var out=c.kind===ED_QEXAM?ed_qexamMarkup(c):__ed_cm(c);
  try{
    if(c.kind===EXAM_KIND) return out;
    var custom=(S.settings.certTexts||{})[c.kind];
    if(custom&&String(custom).trim()){
      var nw=ed_fill(custom,c);
      out=out.replace(/(<div class="c-n">[\s\S]*?<\/div>)<p>[\s\S]*?<\/p>/,function(m,a){ return a+'<p>'+esc(nw)+'</p>'; });
    }
  }catch(e){ console.error('ed cert text',e); }
  return out;
};
/* ============================================================
   v83: قوالب الشهادات الجديدة
   فاتحة (إتقان · اجتياز اختبار جزء/مرحلة/القرآن كاملًا · الرشيدي) — داكنة (شكر وتقدير · تفوّق وتميّز)
   كل التنسيق مضمَّن في العناصر نفسها ليعمل في العرض والطباعة والتصدير (PDF/HTML) وصفحة التحقق.
   ============================================================ */
var CX_LIGHT = {'إتمام جزء من القرآن':1,'اجتياز اختبار جزء':1,'اجتياز اختبار مرحلة':1,'إتمام مرحلة تعليمية':1,'إتقان القرآن كاملًا':1,'إتمام الكتاب الرشيدي':1,'اجتياز اختبار الرشيدي':1};
var CX_DARK = {'شكر وتقدير':1,'تفوق وتميّز':1};
CX_LIGHT[ED_QEXAM] = 1;
function cxIs(c){ return !!c && c.kind !== EXAM_KIND && !!(CX_LIGHT[c.kind] || CX_DARK[c.kind]); }
/* باركود التحقق: ختم صغير أبيض في الركن السفلي الأيمن فوق المساحة الخضراء، دون حدود أو عبارات تزاحم التصميم */
function cxQrCompact(c, g){
  var px = Math.min(g.size, 76);
  var svg = QR.svg(certVerifyUrl(c), {px:px, color:g.color, logo:g.logo ? certQrLogo() : '', shape:g.shape});
  if(!svg) return '';
  var dark = !!CX_DARK[c.kind];
  return '<div class="c-qr" title="امسح للتحقق من الشهادة" style="position:absolute;bottom:' + (dark ? 44 : 28) + 'px;right:' + (dark ? 52 : 34) + 'px;z-index:2;line-height:0;padding:4px;background:#FFFFFF;border-radius:8px;box-sizing:content-box;width:' + px + 'px;height:' + px + 'px;direction:ltr">' + svg + '</div>';
}
var CX_LOGO = "data:image/png;base64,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";
var CX_BG_L = "<svg aria-hidden=\"true\" width=\"1123\" height=\"794\" viewBox=\"0 0 1123 794\" style=\"position:absolute;left:0;top:0\"><defs><linearGradient id=\"clg\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#20878D\"><\/stop><stop offset=\"1\" stop-color=\"#013B37\"><\/stop><\/linearGradient><linearGradient id=\"clau\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#F3E3B0\"><\/stop><stop offset=\"1\" stop-color=\"#9C7A2E\"><\/stop><\/linearGradient><clipPath id=\"clc\"><path d=\"M1123,0 H790 C900,230 730,520 850,794 H1123 Z\"><\/path><\/clipPath><\/defs><path d=\"M1123,0 H752 C862,230 692,520 812,794 H1123 Z\" fill=\"#99E6DE\" opacity=\".35\"><\/path><path d=\"M1123,0 H771 C881,230 711,520 831,794 H1123 Z\" fill=\"url(#clau)\"><\/path><path d=\"M1123,0 H790 C900,230 730,520 850,794 H1123 Z\" fill=\"url(#clg)\"><\/path><g clip-path=\"url(#clc)\"><g opacity=\"0.4\"><g transform=\"rotate(0.0 1123 794)\"><polygon points=\"1373.0,794.0 1299.8,867.2 1299.8,970.8 1196.2,970.8 1123.0,1044.0 1049.8,970.8 946.2,970.8 946.2,867.2 873.0,794.0 946.2,720.8 946.2,617.2 1049.8,617.2 1123.0,544.0 1196.2,617.2 1299.8,617.2 1299.8,720.8\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(11.25 1123 794)\"><polygon points=\"1338.0,794.0 1275.0,857.0 1275.0,946.0 1186.0,946.0 1123.0,1009.0 1060.0,946.0 971.0,946.0 971.0,857.0 908.0,794.0 971.0,731.0 971.0,642.0 1060.0,642.0 1123.0,579.0 1186.0,642.0 1275.0,642.0 1275.0,731.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(22.5 1123 794)\"><polygon points=\"1298.0,794.0 1246.7,845.3 1246.7,917.7 1174.3,917.7 1123.0,969.0 1071.7,917.7 999.3,917.7 999.3,845.3 948.0,794.0 999.3,742.7 999.3,670.3 1071.7,670.3 1123.0,619.0 1174.3,670.3 1246.7,670.3 1246.7,742.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(33.75 1123 794)\"><polygon points=\"1260.5,794.0 1220.2,834.3 1220.2,891.2 1163.3,891.2 1123.0,931.5 1082.7,891.2 1025.8,891.2 1025.8,834.3 985.5,794.0 1025.8,753.7 1025.8,696.8 1082.7,696.8 1123.0,656.5 1163.3,696.8 1220.2,696.8 1220.2,753.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(45.0 1123 794)\"><polygon points=\"1223.0,794.0 1193.7,823.3 1193.7,864.7 1152.3,864.7 1123.0,894.0 1093.7,864.7 1052.3,864.7 1052.3,823.3 1023.0,794.0 1052.3,764.7 1052.3,723.3 1093.7,723.3 1123.0,694.0 1152.3,723.3 1193.7,723.3 1193.7,764.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(56.25 1123 794)\"><polygon points=\"1188.0,794.0 1169.0,813.0 1169.0,840.0 1142.0,840.0 1123.0,859.0 1104.0,840.0 1077.0,840.0 1077.0,813.0 1058.0,794.0 1077.0,775.0 1077.0,748.0 1104.0,748.0 1123.0,729.0 1142.0,748.0 1169.0,748.0 1169.0,775.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(67.5 1123 794)\"><polygon points=\"1155.5,794.0 1146.0,803.5 1146.0,817.0 1132.5,817.0 1123.0,826.5 1113.5,817.0 1100.0,817.0 1100.0,803.5 1090.5,794.0 1100.0,784.5 1100.0,771.0 1113.5,771.0 1123.0,761.5 1132.5,771.0 1146.0,771.0 1146.0,784.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><circle cx=\"1123\" cy=\"794\" r=\"260.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/circle><polygon points=\"1415.5,794.0 1411.8,797.7 1411.8,802.8 1406.7,802.8 1403.0,806.5 1399.3,802.8 1394.2,802.8 1394.2,797.7 1390.5,794.0 1394.2,790.3 1394.2,785.2 1399.3,785.2 1403.0,781.5 1406.7,785.2 1411.8,785.2 1411.8,790.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1410.1,848.6 1406.5,852.3 1406.5,857.5 1401.3,857.5 1397.6,861.1 1394.0,857.5 1388.8,857.5 1388.8,852.3 1385.1,848.6 1388.8,845.0 1388.8,839.8 1394.0,839.8 1397.6,836.1 1401.3,839.8 1406.5,839.8 1406.5,845.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1394.2,901.2 1390.5,904.8 1390.5,910.0 1385.3,910.0 1381.7,913.7 1378.0,910.0 1372.8,910.0 1372.8,904.8 1369.2,901.2 1372.8,897.5 1372.8,892.3 1378.0,892.3 1381.7,888.7 1385.3,892.3 1390.5,892.3 1390.5,897.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1368.3,949.6 1364.7,953.2 1364.7,958.4 1359.5,958.4 1355.8,962.1 1352.2,958.4 1347.0,958.4 1347.0,953.2 1343.3,949.6 1347.0,945.9 1347.0,940.7 1352.2,940.7 1355.8,937.1 1359.5,940.7 1364.7,940.7 1364.7,945.9\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1333.5,992.0 1329.8,995.7 1329.8,1000.8 1324.7,1000.8 1321.0,1004.5 1317.3,1000.8 1312.2,1000.8 1312.2,995.7 1308.5,992.0 1312.2,988.3 1312.2,983.2 1317.3,983.2 1321.0,979.5 1324.7,983.2 1329.8,983.2 1329.8,988.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1291.1,1026.8 1287.4,1030.5 1287.4,1035.7 1282.2,1035.7 1278.6,1039.3 1274.9,1035.7 1269.7,1035.7 1269.7,1030.5 1266.1,1026.8 1269.7,1023.2 1269.7,1018.0 1274.9,1018.0 1278.6,1014.3 1282.2,1018.0 1287.4,1018.0 1287.4,1023.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1242.7,1052.7 1239.0,1056.3 1239.0,1061.5 1233.8,1061.5 1230.2,1065.2 1226.5,1061.5 1221.3,1061.5 1221.3,1056.3 1217.7,1052.7 1221.3,1049.0 1221.3,1043.8 1226.5,1043.8 1230.2,1040.2 1233.8,1043.8 1239.0,1043.8 1239.0,1049.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1190.1,1068.6 1186.5,1072.3 1186.5,1077.5 1181.3,1077.5 1177.6,1081.1 1174.0,1077.5 1168.8,1077.5 1168.8,1072.3 1165.1,1068.6 1168.8,1065.0 1168.8,1059.8 1174.0,1059.8 1177.6,1056.1 1181.3,1059.8 1186.5,1059.8 1186.5,1065.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1135.5,1074.0 1131.8,1077.7 1131.8,1082.8 1126.7,1082.8 1123.0,1086.5 1119.3,1082.8 1114.2,1082.8 1114.2,1077.7 1110.5,1074.0 1114.2,1070.3 1114.2,1065.2 1119.3,1065.2 1123.0,1061.5 1126.7,1065.2 1131.8,1065.2 1131.8,1070.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1080.9,1068.6 1077.2,1072.3 1077.2,1077.5 1072.0,1077.5 1068.4,1081.1 1064.7,1077.5 1059.5,1077.5 1059.5,1072.3 1055.9,1068.6 1059.5,1065.0 1059.5,1059.8 1064.7,1059.8 1068.4,1056.1 1072.0,1059.8 1077.2,1059.8 1077.2,1065.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1028.3,1052.7 1024.7,1056.3 1024.7,1061.5 1019.5,1061.5 1015.8,1065.2 1012.2,1061.5 1007.0,1061.5 1007.0,1056.3 1003.3,1052.7 1007.0,1049.0 1007.0,1043.8 1012.2,1043.8 1015.8,1040.2 1019.5,1043.8 1024.7,1043.8 1024.7,1049.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"979.9,1026.8 976.3,1030.5 976.3,1035.7 971.1,1035.7 967.4,1039.3 963.8,1035.7 958.6,1035.7 958.6,1030.5 954.9,1026.8 958.6,1023.2 958.6,1018.0 963.8,1018.0 967.4,1014.3 971.1,1018.0 976.3,1018.0 976.3,1023.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"937.5,992.0 933.8,995.7 933.8,1000.8 928.7,1000.8 925.0,1004.5 921.3,1000.8 916.2,1000.8 916.2,995.7 912.5,992.0 916.2,988.3 916.2,983.2 921.3,983.2 925.0,979.5 928.7,983.2 933.8,983.2 933.8,988.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"902.7,949.6 899.0,953.2 899.0,958.4 893.8,958.4 890.2,962.1 886.5,958.4 881.3,958.4 881.3,953.2 877.7,949.6 881.3,945.9 881.3,940.7 886.5,940.7 890.2,937.1 893.8,940.7 899.0,940.7 899.0,945.9\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"876.8,901.2 873.2,904.8 873.2,910.0 868.0,910.0 864.3,913.7 860.7,910.0 855.5,910.0 855.5,904.8 851.8,901.2 855.5,897.5 855.5,892.3 860.7,892.3 864.3,888.7 868.0,892.3 873.2,892.3 873.2,897.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"860.9,848.6 857.2,852.3 857.2,857.5 852.0,857.5 848.4,861.1 844.7,857.5 839.5,857.5 839.5,852.3 835.9,848.6 839.5,845.0 839.5,839.8 844.7,839.8 848.4,836.1 852.0,839.8 857.2,839.8 857.2,845.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"855.5,794.0 851.8,797.7 851.8,802.8 846.7,802.8 843.0,806.5 839.3,802.8 834.2,802.8 834.2,797.7 830.5,794.0 834.2,790.3 834.2,785.2 839.3,785.2 843.0,781.5 846.7,785.2 851.8,785.2 851.8,790.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"860.9,739.4 857.2,743.0 857.2,748.2 852.0,748.2 848.4,751.9 844.7,748.2 839.5,748.2 839.5,743.0 835.9,739.4 839.5,735.7 839.5,730.5 844.7,730.5 848.4,726.9 852.0,730.5 857.2,730.5 857.2,735.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"876.8,686.8 873.2,690.5 873.2,695.7 868.0,695.7 864.3,699.3 860.7,695.7 855.5,695.7 855.5,690.5 851.8,686.8 855.5,683.2 855.5,678.0 860.7,678.0 864.3,674.3 868.0,678.0 873.2,678.0 873.2,683.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"902.7,638.4 899.0,642.1 899.0,647.3 893.8,647.3 890.2,650.9 886.5,647.3 881.3,647.3 881.3,642.1 877.7,638.4 881.3,634.8 881.3,629.6 886.5,629.6 890.2,625.9 893.8,629.6 899.0,629.6 899.0,634.8\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"937.5,596.0 933.8,599.7 933.8,604.8 928.7,604.8 925.0,608.5 921.3,604.8 916.2,604.8 916.2,599.7 912.5,596.0 916.2,592.3 916.2,587.2 921.3,587.2 925.0,583.5 928.7,587.2 933.8,587.2 933.8,592.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"979.9,561.2 976.3,564.8 976.3,570.0 971.1,570.0 967.4,573.7 963.8,570.0 958.6,570.0 958.6,564.8 954.9,561.2 958.6,557.5 958.6,552.3 963.8,552.3 967.4,548.7 971.1,552.3 976.3,552.3 976.3,557.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1028.3,535.3 1024.7,539.0 1024.7,544.2 1019.5,544.2 1015.8,547.8 1012.2,544.2 1007.0,544.2 1007.0,539.0 1003.3,535.3 1007.0,531.7 1007.0,526.5 1012.2,526.5 1015.8,522.8 1019.5,526.5 1024.7,526.5 1024.7,531.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1080.9,519.4 1077.2,523.0 1077.2,528.2 1072.0,528.2 1068.4,531.9 1064.7,528.2 1059.5,528.2 1059.5,523.0 1055.9,519.4 1059.5,515.7 1059.5,510.5 1064.7,510.5 1068.4,506.9 1072.0,510.5 1077.2,510.5 1077.2,515.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1135.5,514.0 1131.8,517.7 1131.8,522.8 1126.7,522.8 1123.0,526.5 1119.3,522.8 1114.2,522.8 1114.2,517.7 1110.5,514.0 1114.2,510.3 1114.2,505.2 1119.3,505.2 1123.0,501.5 1126.7,505.2 1131.8,505.2 1131.8,510.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1190.1,519.4 1186.5,523.0 1186.5,528.2 1181.3,528.2 1177.6,531.9 1174.0,528.2 1168.8,528.2 1168.8,523.0 1165.1,519.4 1168.8,515.7 1168.8,510.5 1174.0,510.5 1177.6,506.9 1181.3,510.5 1186.5,510.5 1186.5,515.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1242.7,535.3 1239.0,539.0 1239.0,544.2 1233.8,544.2 1230.2,547.8 1226.5,544.2 1221.3,544.2 1221.3,539.0 1217.7,535.3 1221.3,531.7 1221.3,526.5 1226.5,526.5 1230.2,522.8 1233.8,526.5 1239.0,526.5 1239.0,531.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1291.1,561.2 1287.4,564.8 1287.4,570.0 1282.2,570.0 1278.6,573.7 1274.9,570.0 1269.7,570.0 1269.7,564.8 1266.1,561.2 1269.7,557.5 1269.7,552.3 1274.9,552.3 1278.6,548.7 1282.2,552.3 1287.4,552.3 1287.4,557.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1333.5,596.0 1329.8,599.7 1329.8,604.8 1324.7,604.8 1321.0,608.5 1317.3,604.8 1312.2,604.8 1312.2,599.7 1308.5,596.0 1312.2,592.3 1312.2,587.2 1317.3,587.2 1321.0,583.5 1324.7,587.2 1329.8,587.2 1329.8,592.3\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1368.3,638.4 1364.7,642.1 1364.7,647.3 1359.5,647.3 1355.8,650.9 1352.2,647.3 1347.0,647.3 1347.0,642.1 1343.3,638.4 1347.0,634.8 1347.0,629.6 1352.2,629.6 1355.8,625.9 1359.5,629.6 1364.7,629.6 1364.7,634.8\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1394.2,686.8 1390.5,690.5 1390.5,695.7 1385.3,695.7 1381.7,699.3 1378.0,695.7 1372.8,695.7 1372.8,690.5 1369.2,686.8 1372.8,683.2 1372.8,678.0 1378.0,678.0 1381.7,674.3 1385.3,678.0 1390.5,678.0 1390.5,683.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1410.1,739.4 1406.5,743.0 1406.5,748.2 1401.3,748.2 1397.6,751.9 1394.0,748.2 1388.8,748.2 1388.8,743.0 1385.1,739.4 1388.8,735.7 1388.8,730.5 1394.0,730.5 1397.6,726.9 1401.3,730.5 1406.5,730.5 1406.5,735.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><\/g><g opacity=\"0.25\"><g transform=\"rotate(0.0 1123 0)\"><polygon points=\"1273.0,0.0 1229.1,43.9 1229.1,106.1 1166.9,106.1 1123.0,150.0 1079.1,106.1 1016.9,106.1 1016.9,43.9 973.0,0.0 1016.9,-43.9 1016.9,-106.1 1079.1,-106.1 1123.0,-150.0 1166.9,-106.1 1229.1,-106.1 1229.1,-43.9\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(11.25 1123 0)\"><polygon points=\"1252.0,0.0 1214.2,37.8 1214.2,91.2 1160.8,91.2 1123.0,129.0 1085.2,91.2 1031.8,91.2 1031.8,37.8 994.0,0.0 1031.8,-37.8 1031.8,-91.2 1085.2,-91.2 1123.0,-129.0 1160.8,-91.2 1214.2,-91.2 1214.2,-37.8\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(22.5 1123 0)\"><polygon points=\"1228.0,0.0 1197.2,30.8 1197.2,74.2 1153.8,74.2 1123.0,105.0 1092.2,74.2 1048.8,74.2 1048.8,30.8 1018.0,0.0 1048.8,-30.8 1048.8,-74.2 1092.2,-74.2 1123.0,-105.0 1153.8,-74.2 1197.2,-74.2 1197.2,-30.8\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(33.75 1123 0)\"><polygon points=\"1205.5,0.0 1181.3,24.2 1181.3,58.3 1147.2,58.3 1123.0,82.5 1098.8,58.3 1064.7,58.3 1064.7,24.2 1040.5,0.0 1064.7,-24.2 1064.7,-58.3 1098.8,-58.3 1123.0,-82.5 1147.2,-58.3 1181.3,-58.3 1181.3,-24.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(45.0 1123 0)\"><polygon points=\"1183.0,0.0 1165.4,17.6 1165.4,42.4 1140.6,42.4 1123.0,60.0 1105.4,42.4 1080.6,42.4 1080.6,17.6 1063.0,0.0 1080.6,-17.6 1080.6,-42.4 1105.4,-42.4 1123.0,-60.0 1140.6,-42.4 1165.4,-42.4 1165.4,-17.6\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(56.25 1123 0)\"><polygon points=\"1162.0,0.0 1150.6,11.4 1150.6,27.6 1134.4,27.6 1123.0,39.0 1111.6,27.6 1095.4,27.6 1095.4,11.4 1084.0,0.0 1095.4,-11.4 1095.4,-27.6 1111.6,-27.6 1123.0,-39.0 1134.4,-27.6 1150.6,-27.6 1150.6,-11.4\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(67.5 1123 0)\"><polygon points=\"1142.5,0.0 1136.8,5.7 1136.8,13.8 1128.7,13.8 1123.0,19.5 1117.3,13.8 1109.2,13.8 1109.2,5.7 1103.5,0.0 1109.2,-5.7 1109.2,-13.8 1117.3,-13.8 1123.0,-19.5 1128.7,-13.8 1136.8,-13.8 1136.8,-5.7\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1.3\"><\/polygon><\/g><circle cx=\"1123\" cy=\"0\" r=\"156.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/circle><polygon points=\"1298.5,0.0 1296.3,2.2 1296.3,5.3 1293.2,5.3 1291.0,7.5 1288.8,5.3 1285.7,5.3 1285.7,2.2 1283.5,0.0 1285.7,-2.2 1285.7,-5.3 1288.8,-5.3 1291.0,-7.5 1293.2,-5.3 1296.3,-5.3 1296.3,-2.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1295.3,32.8 1293.1,35.0 1293.1,38.1 1290.0,38.1 1287.8,40.3 1285.6,38.1 1282.5,38.1 1282.5,35.0 1280.3,32.8 1282.5,30.6 1282.5,27.5 1285.6,27.5 1287.8,25.3 1290.0,27.5 1293.1,27.5 1293.1,30.6\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1285.7,64.3 1283.5,66.5 1283.5,69.6 1280.4,69.6 1278.2,71.8 1276.0,69.6 1272.9,69.6 1272.9,66.5 1270.7,64.3 1272.9,62.1 1272.9,59.0 1276.0,59.0 1278.2,56.8 1280.4,59.0 1283.5,59.0 1283.5,62.1\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1270.2,93.3 1268.0,95.5 1268.0,98.6 1264.9,98.6 1262.7,100.8 1260.5,98.6 1257.4,98.6 1257.4,95.5 1255.2,93.3 1257.4,91.1 1257.4,88.0 1260.5,88.0 1262.7,85.8 1264.9,88.0 1268.0,88.0 1268.0,91.1\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1249.3,118.8 1247.1,121.0 1247.1,124.1 1244.0,124.1 1241.8,126.3 1239.6,124.1 1236.5,124.1 1236.5,121.0 1234.3,118.8 1236.5,116.6 1236.5,113.5 1239.6,113.5 1241.8,111.3 1244.0,113.5 1247.1,113.5 1247.1,116.6\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1223.8,139.7 1221.6,141.9 1221.6,145.0 1218.5,145.0 1216.3,147.2 1214.1,145.0 1211.0,145.0 1211.0,141.9 1208.8,139.7 1211.0,137.5 1211.0,134.4 1214.1,134.4 1216.3,132.2 1218.5,134.4 1221.6,134.4 1221.6,137.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1194.8,155.2 1192.6,157.4 1192.6,160.5 1189.5,160.5 1187.3,162.7 1185.1,160.5 1182.0,160.5 1182.0,157.4 1179.8,155.2 1182.0,153.0 1182.0,149.9 1185.1,149.9 1187.3,147.7 1189.5,149.9 1192.6,149.9 1192.6,153.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1163.3,164.8 1161.1,167.0 1161.1,170.1 1158.0,170.1 1155.8,172.3 1153.6,170.1 1150.5,170.1 1150.5,167.0 1148.3,164.8 1150.5,162.6 1150.5,159.5 1153.6,159.5 1155.8,157.3 1158.0,159.5 1161.1,159.5 1161.1,162.6\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1130.5,168.0 1128.3,170.2 1128.3,173.3 1125.2,173.3 1123.0,175.5 1120.8,173.3 1117.7,173.3 1117.7,170.2 1115.5,168.0 1117.7,165.8 1117.7,162.7 1120.8,162.7 1123.0,160.5 1125.2,162.7 1128.3,162.7 1128.3,165.8\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1097.7,164.8 1095.5,167.0 1095.5,170.1 1092.4,170.1 1090.2,172.3 1088.0,170.1 1084.9,170.1 1084.9,167.0 1082.7,164.8 1084.9,162.6 1084.9,159.5 1088.0,159.5 1090.2,157.3 1092.4,159.5 1095.5,159.5 1095.5,162.6\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1066.2,155.2 1064.0,157.4 1064.0,160.5 1060.9,160.5 1058.7,162.7 1056.5,160.5 1053.4,160.5 1053.4,157.4 1051.2,155.2 1053.4,153.0 1053.4,149.9 1056.5,149.9 1058.7,147.7 1060.9,149.9 1064.0,149.9 1064.0,153.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1037.2,139.7 1035.0,141.9 1035.0,145.0 1031.9,145.0 1029.7,147.2 1027.5,145.0 1024.4,145.0 1024.4,141.9 1022.2,139.7 1024.4,137.5 1024.4,134.4 1027.5,134.4 1029.7,132.2 1031.9,134.4 1035.0,134.4 1035.0,137.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1011.7,118.8 1009.5,121.0 1009.5,124.1 1006.4,124.1 1004.2,126.3 1002.0,124.1 998.9,124.1 998.9,121.0 996.7,118.8 998.9,116.6 998.9,113.5 1002.0,113.5 1004.2,111.3 1006.4,113.5 1009.5,113.5 1009.5,116.6\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"990.8,93.3 988.6,95.5 988.6,98.6 985.5,98.6 983.3,100.8 981.1,98.6 978.0,98.6 978.0,95.5 975.8,93.3 978.0,91.1 978.0,88.0 981.1,88.0 983.3,85.8 985.5,88.0 988.6,88.0 988.6,91.1\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"975.3,64.3 973.1,66.5 973.1,69.6 970.0,69.6 967.8,71.8 965.6,69.6 962.5,69.6 962.5,66.5 960.3,64.3 962.5,62.1 962.5,59.0 965.6,59.0 967.8,56.8 970.0,59.0 973.1,59.0 973.1,62.1\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"965.7,32.8 963.5,35.0 963.5,38.1 960.4,38.1 958.2,40.3 956.0,38.1 952.9,38.1 952.9,35.0 950.7,32.8 952.9,30.6 952.9,27.5 956.0,27.5 958.2,25.3 960.4,27.5 963.5,27.5 963.5,30.6\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"962.5,0.0 960.3,2.2 960.3,5.3 957.2,5.3 955.0,7.5 952.8,5.3 949.7,5.3 949.7,2.2 947.5,0.0 949.7,-2.2 949.7,-5.3 952.8,-5.3 955.0,-7.5 957.2,-5.3 960.3,-5.3 960.3,-2.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"965.7,-32.8 963.5,-30.6 963.5,-27.5 960.4,-27.5 958.2,-25.3 956.0,-27.5 952.9,-27.5 952.9,-30.6 950.7,-32.8 952.9,-35.0 952.9,-38.1 956.0,-38.1 958.2,-40.3 960.4,-38.1 963.5,-38.1 963.5,-35.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"975.3,-64.3 973.1,-62.1 973.1,-59.0 970.0,-59.0 967.8,-56.8 965.6,-59.0 962.5,-59.0 962.5,-62.1 960.3,-64.3 962.5,-66.5 962.5,-69.6 965.6,-69.6 967.8,-71.8 970.0,-69.6 973.1,-69.6 973.1,-66.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"990.8,-93.3 988.6,-91.1 988.6,-88.0 985.5,-88.0 983.3,-85.8 981.1,-88.0 978.0,-88.0 978.0,-91.1 975.8,-93.3 978.0,-95.5 978.0,-98.6 981.1,-98.6 983.3,-100.8 985.5,-98.6 988.6,-98.6 988.6,-95.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1011.7,-118.8 1009.5,-116.6 1009.5,-113.5 1006.4,-113.5 1004.2,-111.3 1002.0,-113.5 998.9,-113.5 998.9,-116.6 996.7,-118.8 998.9,-121.0 998.9,-124.1 1002.0,-124.1 1004.2,-126.3 1006.4,-124.1 1009.5,-124.1 1009.5,-121.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1037.2,-139.7 1035.0,-137.5 1035.0,-134.4 1031.9,-134.4 1029.7,-132.2 1027.5,-134.4 1024.4,-134.4 1024.4,-137.5 1022.2,-139.7 1024.4,-141.9 1024.4,-145.0 1027.5,-145.0 1029.7,-147.2 1031.9,-145.0 1035.0,-145.0 1035.0,-141.9\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1066.2,-155.2 1064.0,-153.0 1064.0,-149.9 1060.9,-149.9 1058.7,-147.7 1056.5,-149.9 1053.4,-149.9 1053.4,-153.0 1051.2,-155.2 1053.4,-157.4 1053.4,-160.5 1056.5,-160.5 1058.7,-162.7 1060.9,-160.5 1064.0,-160.5 1064.0,-157.4\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1097.7,-164.8 1095.5,-162.6 1095.5,-159.5 1092.4,-159.5 1090.2,-157.3 1088.0,-159.5 1084.9,-159.5 1084.9,-162.6 1082.7,-164.8 1084.9,-167.0 1084.9,-170.1 1088.0,-170.1 1090.2,-172.3 1092.4,-170.1 1095.5,-170.1 1095.5,-167.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1130.5,-168.0 1128.3,-165.8 1128.3,-162.7 1125.2,-162.7 1123.0,-160.5 1120.8,-162.7 1117.7,-162.7 1117.7,-165.8 1115.5,-168.0 1117.7,-170.2 1117.7,-173.3 1120.8,-173.3 1123.0,-175.5 1125.2,-173.3 1128.3,-173.3 1128.3,-170.2\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1163.3,-164.8 1161.1,-162.6 1161.1,-159.5 1158.0,-159.5 1155.8,-157.3 1153.6,-159.5 1150.5,-159.5 1150.5,-162.6 1148.3,-164.8 1150.5,-167.0 1150.5,-170.1 1153.6,-170.1 1155.8,-172.3 1158.0,-170.1 1161.1,-170.1 1161.1,-167.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1194.8,-155.2 1192.6,-153.0 1192.6,-149.9 1189.5,-149.9 1187.3,-147.7 1185.1,-149.9 1182.0,-149.9 1182.0,-153.0 1179.8,-155.2 1182.0,-157.4 1182.0,-160.5 1185.1,-160.5 1187.3,-162.7 1189.5,-160.5 1192.6,-160.5 1192.6,-157.4\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1223.8,-139.7 1221.6,-137.5 1221.6,-134.4 1218.5,-134.4 1216.3,-132.2 1214.1,-134.4 1211.0,-134.4 1211.0,-137.5 1208.8,-139.7 1211.0,-141.9 1211.0,-145.0 1214.1,-145.0 1216.3,-147.2 1218.5,-145.0 1221.6,-145.0 1221.6,-141.9\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1249.3,-118.8 1247.1,-116.6 1247.1,-113.5 1244.0,-113.5 1241.8,-111.3 1239.6,-113.5 1236.5,-113.5 1236.5,-116.6 1234.3,-118.8 1236.5,-121.0 1236.5,-124.1 1239.6,-124.1 1241.8,-126.3 1244.0,-124.1 1247.1,-124.1 1247.1,-121.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1270.2,-93.3 1268.0,-91.1 1268.0,-88.0 1264.9,-88.0 1262.7,-85.8 1260.5,-88.0 1257.4,-88.0 1257.4,-91.1 1255.2,-93.3 1257.4,-95.5 1257.4,-98.6 1260.5,-98.6 1262.7,-100.8 1264.9,-98.6 1268.0,-98.6 1268.0,-95.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1285.7,-64.3 1283.5,-62.1 1283.5,-59.0 1280.4,-59.0 1278.2,-56.8 1276.0,-59.0 1272.9,-59.0 1272.9,-62.1 1270.7,-64.3 1272.9,-66.5 1272.9,-69.6 1276.0,-69.6 1278.2,-71.8 1280.4,-69.6 1283.5,-69.6 1283.5,-66.5\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><polygon points=\"1295.3,-32.8 1293.1,-30.6 1293.1,-27.5 1290.0,-27.5 1287.8,-25.3 1285.6,-27.5 1282.5,-27.5 1282.5,-30.6 1280.3,-32.8 1282.5,-35.0 1282.5,-38.1 1285.6,-38.1 1287.8,-40.3 1290.0,-38.1 1293.1,-38.1 1293.1,-35.0\" fill=\"none\" stroke=\"#99E6DE\" stroke-width=\"1\"><\/polygon><\/g><\/g><g opacity=\"0.2\"><g transform=\"rotate(0.0 0 0)\"><polygon points=\"165.0,0.0 116.7,48.3 116.7,116.7 48.3,116.7 0.0,165.0 -48.3,116.7 -116.7,116.7 -116.7,48.3 -165.0,0.0 -116.7,-48.3 -116.7,-116.7 -48.3,-116.7 -0.0,-165.0 48.3,-116.7 116.7,-116.7 116.7,-48.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(11.25 0 0)\"><polygon points=\"141.9,0.0 100.3,41.6 100.3,100.3 41.6,100.3 0.0,141.9 -41.6,100.3 -100.3,100.3 -100.3,41.6 -141.9,0.0 -100.3,-41.6 -100.3,-100.3 -41.6,-100.3 -0.0,-141.9 41.6,-100.3 100.3,-100.3 100.3,-41.6\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(22.5 0 0)\"><polygon points=\"115.5,0.0 81.7,33.8 81.7,81.7 33.8,81.7 0.0,115.5 -33.8,81.7 -81.7,81.7 -81.7,33.8 -115.5,0.0 -81.7,-33.8 -81.7,-81.7 -33.8,-81.7 -0.0,-115.5 33.8,-81.7 81.7,-81.7 81.7,-33.8\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(33.75 0 0)\"><polygon points=\"90.8,0.0 64.2,26.6 64.2,64.2 26.6,64.2 0.0,90.8 -26.6,64.2 -64.2,64.2 -64.2,26.6 -90.8,0.0 -64.2,-26.6 -64.2,-64.2 -26.6,-64.2 -0.0,-90.8 26.6,-64.2 64.2,-64.2 64.2,-26.6\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(45.0 0 0)\"><polygon points=\"66.0,0.0 46.7,19.3 46.7,46.7 19.3,46.7 0.0,66.0 -19.3,46.7 -46.7,46.7 -46.7,19.3 -66.0,0.0 -46.7,-19.3 -46.7,-46.7 -19.3,-46.7 -0.0,-66.0 19.3,-46.7 46.7,-46.7 46.7,-19.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(56.25 0 0)\"><polygon points=\"42.9,0.0 30.3,12.6 30.3,30.3 12.6,30.3 0.0,42.9 -12.6,30.3 -30.3,30.3 -30.3,12.6 -42.9,0.0 -30.3,-12.6 -30.3,-30.3 -12.6,-30.3 -0.0,-42.9 12.6,-30.3 30.3,-30.3 30.3,-12.6\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(67.5 0 0)\"><polygon points=\"21.4,0.0 15.2,6.3 15.2,15.2 6.3,15.2 0.0,21.4 -6.3,15.2 -15.2,15.2 -15.2,6.3 -21.4,0.0 -15.2,-6.3 -15.2,-15.2 -6.3,-15.2 -0.0,-21.4 6.3,-15.2 15.2,-15.2 15.2,-6.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1.3\"><\/polygon><\/g><circle cx=\"0\" cy=\"0\" r=\"171.6\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/circle><polygon points=\"193.1,0.0 190.6,2.4 190.6,5.8 187.2,5.8 184.8,8.2 182.4,5.8 179.0,5.8 179.0,2.4 176.6,0.0 179.0,-2.4 179.0,-5.8 182.4,-5.8 184.8,-8.2 187.2,-5.8 190.6,-5.8 190.6,-2.4\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"189.5,36.1 187.1,38.5 187.1,41.9 183.7,41.9 181.2,44.3 178.8,41.9 175.4,41.9 175.4,38.5 173.0,36.1 175.4,33.6 175.4,30.2 178.8,30.2 181.2,27.8 183.7,30.2 187.1,30.2 187.1,33.6\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"179.0,70.7 176.6,73.1 176.6,76.6 173.1,76.6 170.7,79.0 168.3,76.6 164.9,76.6 164.9,73.1 162.5,70.7 164.9,68.3 164.9,64.9 168.3,64.9 170.7,62.5 173.1,64.9 176.6,64.9 176.6,68.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"161.9,102.7 159.5,105.1 159.5,108.5 156.1,108.5 153.7,110.9 151.2,108.5 147.8,108.5 147.8,105.1 145.4,102.7 147.8,100.3 147.8,96.8 151.2,96.8 153.7,94.4 156.1,96.8 159.5,96.8 159.5,100.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"138.9,130.7 136.5,133.1 136.5,136.5 133.1,136.5 130.7,138.9 128.3,136.5 124.8,136.5 124.8,133.1 122.4,130.7 124.8,128.3 124.8,124.8 128.3,124.8 130.7,122.4 133.1,124.8 136.5,124.8 136.5,128.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"110.9,153.7 108.5,156.1 108.5,159.5 105.1,159.5 102.7,161.9 100.3,159.5 96.8,159.5 96.8,156.1 94.4,153.7 96.8,151.2 96.8,147.8 100.3,147.8 102.7,145.4 105.1,147.8 108.5,147.8 108.5,151.2\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"79.0,170.7 76.6,173.1 76.6,176.6 73.1,176.6 70.7,179.0 68.3,176.6 64.9,176.6 64.9,173.1 62.5,170.7 64.9,168.3 64.9,164.9 68.3,164.9 70.7,162.5 73.1,164.9 76.6,164.9 76.6,168.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"44.3,181.2 41.9,183.7 41.9,187.1 38.5,187.1 36.1,189.5 33.6,187.1 30.2,187.1 30.2,183.7 27.8,181.2 30.2,178.8 30.2,175.4 33.6,175.4 36.1,173.0 38.5,175.4 41.9,175.4 41.9,178.8\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"8.3,184.8 5.8,187.2 5.8,190.6 2.4,190.6 0.0,193.1 -2.4,190.6 -5.8,190.6 -5.8,187.2 -8.2,184.8 -5.8,182.4 -5.8,179.0 -2.4,179.0 0.0,176.6 2.4,179.0 5.8,179.0 5.8,182.4\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-27.8,181.2 -30.2,183.7 -30.2,187.1 -33.6,187.1 -36.1,189.5 -38.5,187.1 -41.9,187.1 -41.9,183.7 -44.3,181.2 -41.9,178.8 -41.9,175.4 -38.5,175.4 -36.1,173.0 -33.6,175.4 -30.2,175.4 -30.2,178.8\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-62.5,170.7 -64.9,173.1 -64.9,176.6 -68.3,176.6 -70.7,179.0 -73.1,176.6 -76.6,176.6 -76.6,173.1 -79.0,170.7 -76.6,168.3 -76.6,164.9 -73.1,164.9 -70.7,162.5 -68.3,164.9 -64.9,164.9 -64.9,168.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-94.4,153.7 -96.8,156.1 -96.8,159.5 -100.3,159.5 -102.7,161.9 -105.1,159.5 -108.5,159.5 -108.5,156.1 -110.9,153.7 -108.5,151.2 -108.5,147.8 -105.1,147.8 -102.7,145.4 -100.3,147.8 -96.8,147.8 -96.8,151.2\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-122.4,130.7 -124.8,133.1 -124.8,136.5 -128.3,136.5 -130.7,138.9 -133.1,136.5 -136.5,136.5 -136.5,133.1 -138.9,130.7 -136.5,128.3 -136.5,124.8 -133.1,124.8 -130.7,122.4 -128.3,124.8 -124.8,124.8 -124.8,128.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-145.4,102.7 -147.8,105.1 -147.8,108.5 -151.2,108.5 -153.7,110.9 -156.1,108.5 -159.5,108.5 -159.5,105.1 -161.9,102.7 -159.5,100.3 -159.5,96.8 -156.1,96.8 -153.7,94.4 -151.2,96.8 -147.8,96.8 -147.8,100.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-162.5,70.7 -164.9,73.1 -164.9,76.6 -168.3,76.6 -170.7,79.0 -173.1,76.6 -176.6,76.6 -176.6,73.1 -179.0,70.7 -176.6,68.3 -176.6,64.9 -173.1,64.9 -170.7,62.5 -168.3,64.9 -164.9,64.9 -164.9,68.3\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-173.0,36.1 -175.4,38.5 -175.4,41.9 -178.8,41.9 -181.2,44.3 -183.7,41.9 -187.1,41.9 -187.1,38.5 -189.5,36.1 -187.1,33.6 -187.1,30.2 -183.7,30.2 -181.2,27.8 -178.8,30.2 -175.4,30.2 -175.4,33.6\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-176.6,0.0 -179.0,2.4 -179.0,5.8 -182.4,5.8 -184.8,8.3 -187.2,5.8 -190.6,5.8 -190.6,2.4 -193.1,0.0 -190.6,-2.4 -190.6,-5.8 -187.2,-5.8 -184.8,-8.2 -182.4,-5.8 -179.0,-5.8 -179.0,-2.4\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-173.0,-36.1 -175.4,-33.6 -175.4,-30.2 -178.8,-30.2 -181.2,-27.8 -183.7,-30.2 -187.1,-30.2 -187.1,-33.6 -189.5,-36.1 -187.1,-38.5 -187.1,-41.9 -183.7,-41.9 -181.2,-44.3 -178.8,-41.9 -175.4,-41.9 -175.4,-38.5\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-162.5,-70.7 -164.9,-68.3 -164.9,-64.9 -168.3,-64.9 -170.7,-62.5 -173.1,-64.9 -176.6,-64.9 -176.6,-68.3 -179.0,-70.7 -176.6,-73.1 -176.6,-76.6 -173.1,-76.6 -170.7,-79.0 -168.3,-76.6 -164.9,-76.6 -164.9,-73.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-145.4,-102.7 -147.8,-100.3 -147.8,-96.8 -151.2,-96.8 -153.7,-94.4 -156.1,-96.8 -159.5,-96.8 -159.5,-100.3 -161.9,-102.7 -159.5,-105.1 -159.5,-108.5 -156.1,-108.5 -153.7,-110.9 -151.2,-108.5 -147.8,-108.5 -147.8,-105.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-122.4,-130.7 -124.8,-128.3 -124.8,-124.8 -128.3,-124.8 -130.7,-122.4 -133.1,-124.8 -136.5,-124.8 -136.5,-128.3 -138.9,-130.7 -136.5,-133.1 -136.5,-136.5 -133.1,-136.5 -130.7,-138.9 -128.3,-136.5 -124.8,-136.5 -124.8,-133.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-94.4,-153.7 -96.8,-151.2 -96.8,-147.8 -100.3,-147.8 -102.7,-145.4 -105.1,-147.8 -108.5,-147.8 -108.5,-151.2 -110.9,-153.7 -108.5,-156.1 -108.5,-159.5 -105.1,-159.5 -102.7,-161.9 -100.3,-159.5 -96.8,-159.5 -96.8,-156.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-62.5,-170.7 -64.9,-168.3 -64.9,-164.9 -68.3,-164.9 -70.7,-162.5 -73.1,-164.9 -76.6,-164.9 -76.6,-168.3 -79.0,-170.7 -76.6,-173.1 -76.6,-176.6 -73.1,-176.6 -70.7,-179.0 -68.3,-176.6 -64.9,-176.6 -64.9,-173.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"-27.8,-181.2 -30.2,-178.8 -30.2,-175.4 -33.6,-175.4 -36.1,-173.0 -38.5,-175.4 -41.9,-175.4 -41.9,-178.8 -44.3,-181.2 -41.9,-183.7 -41.9,-187.1 -38.5,-187.1 -36.1,-189.5 -33.6,-187.1 -30.2,-187.1 -30.2,-183.7\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"8.2,-184.8 5.8,-182.4 5.8,-179.0 2.4,-179.0 -0.0,-176.6 -2.4,-179.0 -5.8,-179.0 -5.8,-182.4 -8.3,-184.8 -5.8,-187.2 -5.8,-190.6 -2.4,-190.6 -0.0,-193.1 2.4,-190.6 5.8,-190.6 5.8,-187.2\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"44.3,-181.2 41.9,-178.8 41.9,-175.4 38.5,-175.4 36.1,-173.0 33.6,-175.4 30.2,-175.4 30.2,-178.8 27.8,-181.2 30.2,-183.7 30.2,-187.1 33.6,-187.1 36.1,-189.5 38.5,-187.1 41.9,-187.1 41.9,-183.7\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"79.0,-170.7 76.6,-168.3 76.6,-164.9 73.1,-164.9 70.7,-162.5 68.3,-164.9 64.9,-164.9 64.9,-168.3 62.5,-170.7 64.9,-173.1 64.9,-176.6 68.3,-176.6 70.7,-179.0 73.1,-176.6 76.6,-176.6 76.6,-173.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"110.9,-153.7 108.5,-151.2 108.5,-147.8 105.1,-147.8 102.7,-145.4 100.3,-147.8 96.8,-147.8 96.8,-151.2 94.4,-153.7 96.8,-156.1 96.8,-159.5 100.3,-159.5 102.7,-161.9 105.1,-159.5 108.5,-159.5 108.5,-156.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"138.9,-130.7 136.5,-128.3 136.5,-124.8 133.1,-124.8 130.7,-122.4 128.3,-124.8 124.8,-124.8 124.8,-128.3 122.4,-130.7 124.8,-133.1 124.8,-136.5 128.3,-136.5 130.7,-138.9 133.1,-136.5 136.5,-136.5 136.5,-133.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"161.9,-102.7 159.5,-100.3 159.5,-96.8 156.1,-96.8 153.7,-94.4 151.2,-96.8 147.8,-96.8 147.8,-100.3 145.4,-102.7 147.8,-105.1 147.8,-108.5 151.2,-108.5 153.7,-110.9 156.1,-108.5 159.5,-108.5 159.5,-105.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"179.0,-70.7 176.6,-68.3 176.6,-64.9 173.1,-64.9 170.7,-62.5 168.3,-64.9 164.9,-64.9 164.9,-68.3 162.5,-70.7 164.9,-73.1 164.9,-76.6 168.3,-76.6 170.7,-79.0 173.1,-76.6 176.6,-76.6 176.6,-73.1\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><polygon points=\"189.5,-36.1 187.1,-33.6 187.1,-30.2 183.7,-30.2 181.2,-27.8 178.8,-30.2 175.4,-30.2 175.4,-33.6 173.0,-36.1 175.4,-38.5 175.4,-41.9 178.8,-41.9 181.2,-44.3 183.7,-41.9 187.1,-41.9 187.1,-38.5\" fill=\"none\" stroke=\"#20878D\" stroke-width=\"1\"><\/polygon><\/g><path d=\"M0,794 V700 C120,770 260,790 420,794 Z\" fill=\"url(#clg)\"><\/path><path d=\"M0,682 C130,760 280,788 470,794\" fill=\"none\" stroke=\"url(#clau)\" stroke-width=\"5\"><\/path><path d=\"M764,630 L746,715 L770,700 L786,722 L794,640 Z\" fill=\"#8F6E27\"><\/path><path d=\"M816,630 L834,715 L810,700 L794,722 L786,640 Z\" fill=\"#B8954A\"><\/path><polygon points=\"854.0,610.0 835.3,628.7 835.3,655.3 808.7,655.3 790.0,674.0 771.3,655.3 744.7,655.3 744.7,628.7 726.0,610.0 744.7,591.3 744.7,564.7 771.3,564.7 790.0,546.0 808.7,564.7 835.3,564.7 835.3,591.3\" fill=\"#D9BC72\" stroke=\"#B8954A\" stroke-width=\"2\"><\/polygon><circle cx=\"790\" cy=\"610\" r=\"44\" fill=\"#01544E\" stroke=\"#F3E3B0\" stroke-width=\"3\"><\/circle><polygon points=\"818.0,610.0 809.8,618.2 809.8,629.8 798.2,629.8 790.0,638.0 781.8,629.8 770.2,629.8 770.2,618.2 762.0,610.0 770.2,601.8 770.2,590.2 781.8,590.2 790.0,582.0 798.2,590.2 809.8,590.2 809.8,601.8\" fill=\"#F3E3B0\" stroke=\"#F3E3B0\" stroke-width=\"0\"><\/polygon><\/svg>";
var CX_BG_D = "<svg aria-hidden=\"true\" width=\"1123\" height=\"794\" viewBox=\"0 0 1123 794\" style=\"position:absolute;left:0;top:0\"><defs><radialGradient id=\"cdbg\" cx=\".35\" cy=\".4\" r=\".9\"><stop offset=\"0\" stop-color=\"#0B5C59\"><\/stop><stop offset=\"1\" stop-color=\"#02201F\"><\/stop><\/radialGradient><linearGradient id=\"cdau2\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#F6E7B6\"><\/stop><stop offset=\".5\" stop-color=\"#B8954A\"><\/stop><stop offset=\"1\" stop-color=\"#EBD592\"><\/stop><\/linearGradient><\/defs><rect width=\"1123\" height=\"794\" fill=\"url(#cdbg)\"><\/rect><g opacity=\"0.55\"><g transform=\"rotate(0.0 1123 397)\"><polygon points=\"1423.0,397.0 1335.1,484.9 1335.1,609.1 1210.9,609.1 1123.0,697.0 1035.1,609.1 910.9,609.1 910.9,484.9 823.0,397.0 910.9,309.1 910.9,184.9 1035.1,184.9 1123.0,97.0 1210.9,184.9 1335.1,184.9 1335.1,309.1\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(11.25 1123 397)\"><polygon points=\"1381.0,397.0 1305.4,472.6 1305.4,579.4 1198.6,579.4 1123.0,655.0 1047.4,579.4 940.6,579.4 940.6,472.6 865.0,397.0 940.6,321.4 940.6,214.6 1047.4,214.6 1123.0,139.0 1198.6,214.6 1305.4,214.6 1305.4,321.4\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(22.5 1123 397)\"><polygon points=\"1333.0,397.0 1271.5,458.5 1271.5,545.5 1184.5,545.5 1123.0,607.0 1061.5,545.5 974.5,545.5 974.5,458.5 913.0,397.0 974.5,335.5 974.5,248.5 1061.5,248.5 1123.0,187.0 1184.5,248.5 1271.5,248.5 1271.5,335.5\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(33.75 1123 397)\"><polygon points=\"1288.0,397.0 1239.7,445.3 1239.7,513.7 1171.3,513.7 1123.0,562.0 1074.7,513.7 1006.3,513.7 1006.3,445.3 958.0,397.0 1006.3,348.7 1006.3,280.3 1074.7,280.3 1123.0,232.0 1171.3,280.3 1239.7,280.3 1239.7,348.7\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(45.0 1123 397)\"><polygon points=\"1243.0,397.0 1207.9,432.1 1207.9,481.9 1158.1,481.9 1123.0,517.0 1087.9,481.9 1038.1,481.9 1038.1,432.1 1003.0,397.0 1038.1,361.9 1038.1,312.1 1087.9,312.1 1123.0,277.0 1158.1,312.1 1207.9,312.1 1207.9,361.9\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(56.25 1123 397)\"><polygon points=\"1201.0,397.0 1178.2,419.8 1178.2,452.2 1145.8,452.2 1123.0,475.0 1100.2,452.2 1067.8,452.2 1067.8,419.8 1045.0,397.0 1067.8,374.2 1067.8,341.8 1100.2,341.8 1123.0,319.0 1145.8,341.8 1178.2,341.8 1178.2,374.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1.3\"><\/polygon><\/g><g transform=\"rotate(67.5 1123 397)\"><polygon points=\"1162.0,397.0 1150.6,408.4 1150.6,424.6 1134.4,424.6 1123.0,436.0 1111.6,424.6 1095.4,424.6 1095.4,408.4 1084.0,397.0 1095.4,385.6 1095.4,369.4 1111.6,369.4 1123.0,358.0 1134.4,369.4 1150.6,369.4 1150.6,385.6\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1.3\"><\/polygon><\/g><circle cx=\"1123\" cy=\"397\" r=\"312.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/circle><polygon points=\"1474.0,397.0 1469.6,401.4 1469.6,407.6 1463.4,407.6 1459.0,412.0 1454.6,407.6 1448.4,407.6 1448.4,401.4 1444.0,397.0 1448.4,392.6 1448.4,386.4 1454.6,386.4 1459.0,382.0 1463.4,386.4 1469.6,386.4 1469.6,392.6\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1467.5,462.6 1463.2,466.9 1463.2,473.2 1456.9,473.2 1452.5,477.6 1448.2,473.2 1441.9,473.2 1441.9,466.9 1437.5,462.6 1441.9,458.2 1441.9,451.9 1448.2,451.9 1452.5,447.6 1456.9,451.9 1463.2,451.9 1463.2,458.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1448.4,525.6 1444.0,530.0 1444.0,536.2 1437.8,536.2 1433.4,540.6 1429.0,536.2 1422.8,536.2 1422.8,530.0 1418.4,525.6 1422.8,521.2 1422.8,515.0 1429.0,515.0 1433.4,510.6 1437.8,515.0 1444.0,515.0 1444.0,521.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1417.4,583.7 1413.0,588.1 1413.0,594.3 1406.8,594.3 1402.4,598.7 1398.0,594.3 1391.8,594.3 1391.8,588.1 1387.4,583.7 1391.8,579.3 1391.8,573.1 1398.0,573.1 1402.4,568.7 1406.8,573.1 1413.0,573.1 1413.0,579.3\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1375.6,634.6 1371.2,639.0 1371.2,645.2 1365.0,645.2 1360.6,649.6 1356.2,645.2 1350.0,645.2 1350.0,639.0 1345.6,634.6 1350.0,630.2 1350.0,624.0 1356.2,624.0 1360.6,619.6 1365.0,624.0 1371.2,624.0 1371.2,630.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1324.7,676.4 1320.3,680.8 1320.3,687.0 1314.1,687.0 1309.7,691.4 1305.3,687.0 1299.1,687.0 1299.1,680.8 1294.7,676.4 1299.1,672.0 1299.1,665.8 1305.3,665.8 1309.7,661.4 1314.1,665.8 1320.3,665.8 1320.3,672.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1266.6,707.4 1262.2,711.8 1262.2,718.0 1256.0,718.0 1251.6,722.4 1247.2,718.0 1241.0,718.0 1241.0,711.8 1236.6,707.4 1241.0,703.0 1241.0,696.8 1247.2,696.8 1251.6,692.4 1256.0,696.8 1262.2,696.8 1262.2,703.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1203.6,726.5 1199.2,730.9 1199.2,737.2 1192.9,737.2 1188.6,741.5 1184.2,737.2 1177.9,737.2 1177.9,730.9 1173.6,726.5 1177.9,722.2 1177.9,715.9 1184.2,715.9 1188.6,711.5 1192.9,715.9 1199.2,715.9 1199.2,722.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1138.0,733.0 1133.6,737.4 1133.6,743.6 1127.4,743.6 1123.0,748.0 1118.6,743.6 1112.4,743.6 1112.4,737.4 1108.0,733.0 1112.4,728.6 1112.4,722.4 1118.6,722.4 1123.0,718.0 1127.4,722.4 1133.6,722.4 1133.6,728.6\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1072.4,726.5 1068.1,730.9 1068.1,737.2 1061.8,737.2 1057.4,741.5 1053.1,737.2 1046.8,737.2 1046.8,730.9 1042.4,726.5 1046.8,722.2 1046.8,715.9 1053.1,715.9 1057.4,711.5 1061.8,715.9 1068.1,715.9 1068.1,722.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1009.4,707.4 1005.0,711.8 1005.0,718.0 998.8,718.0 994.4,722.4 990.0,718.0 983.8,718.0 983.8,711.8 979.4,707.4 983.8,703.0 983.8,696.8 990.0,696.8 994.4,692.4 998.8,696.8 1005.0,696.8 1005.0,703.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"951.3,676.4 946.9,680.8 946.9,687.0 940.7,687.0 936.3,691.4 931.9,687.0 925.7,687.0 925.7,680.8 921.3,676.4 925.7,672.0 925.7,665.8 931.9,665.8 936.3,661.4 940.7,665.8 946.9,665.8 946.9,672.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"900.4,634.6 896.0,639.0 896.0,645.2 889.8,645.2 885.4,649.6 881.0,645.2 874.8,645.2 874.8,639.0 870.4,634.6 874.8,630.2 874.8,624.0 881.0,624.0 885.4,619.6 889.8,624.0 896.0,624.0 896.0,630.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"858.6,583.7 854.2,588.1 854.2,594.3 848.0,594.3 843.6,598.7 839.2,594.3 833.0,594.3 833.0,588.1 828.6,583.7 833.0,579.3 833.0,573.1 839.2,573.1 843.6,568.7 848.0,573.1 854.2,573.1 854.2,579.3\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"827.6,525.6 823.2,530.0 823.2,536.2 817.0,536.2 812.6,540.6 808.2,536.2 802.0,536.2 802.0,530.0 797.6,525.6 802.0,521.2 802.0,515.0 808.2,515.0 812.6,510.6 817.0,515.0 823.2,515.0 823.2,521.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"808.5,462.6 804.1,466.9 804.1,473.2 797.8,473.2 793.5,477.6 789.1,473.2 782.8,473.2 782.8,466.9 778.5,462.6 782.8,458.2 782.8,451.9 789.1,451.9 793.5,447.6 797.8,451.9 804.1,451.9 804.1,458.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"802.0,397.0 797.6,401.4 797.6,407.6 791.4,407.6 787.0,412.0 782.6,407.6 776.4,407.6 776.4,401.4 772.0,397.0 776.4,392.6 776.4,386.4 782.6,386.4 787.0,382.0 791.4,386.4 797.6,386.4 797.6,392.6\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"808.5,331.4 804.1,335.8 804.1,342.1 797.8,342.1 793.5,346.4 789.1,342.1 782.8,342.1 782.8,335.8 778.5,331.4 782.8,327.1 782.8,320.8 789.1,320.8 793.5,316.4 797.8,320.8 804.1,320.8 804.1,327.1\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"827.6,268.4 823.2,272.8 823.2,279.0 817.0,279.0 812.6,283.4 808.2,279.0 802.0,279.0 802.0,272.8 797.6,268.4 802.0,264.0 802.0,257.8 808.2,257.8 812.6,253.4 817.0,257.8 823.2,257.8 823.2,264.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"858.6,210.3 854.2,214.7 854.2,220.9 848.0,220.9 843.6,225.3 839.2,220.9 833.0,220.9 833.0,214.7 828.6,210.3 833.0,205.9 833.0,199.7 839.2,199.7 843.6,195.3 848.0,199.7 854.2,199.7 854.2,205.9\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"900.4,159.4 896.0,163.8 896.0,170.0 889.8,170.0 885.4,174.4 881.0,170.0 874.8,170.0 874.8,163.8 870.4,159.4 874.8,155.0 874.8,148.8 881.0,148.8 885.4,144.4 889.8,148.8 896.0,148.8 896.0,155.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"951.3,117.6 946.9,122.0 946.9,128.2 940.7,128.2 936.3,132.6 931.9,128.2 925.7,128.2 925.7,122.0 921.3,117.6 925.7,113.2 925.7,107.0 931.9,107.0 936.3,102.6 940.7,107.0 946.9,107.0 946.9,113.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1009.4,86.6 1005.0,91.0 1005.0,97.2 998.8,97.2 994.4,101.6 990.0,97.2 983.8,97.2 983.8,91.0 979.4,86.6 983.8,82.2 983.8,76.0 990.0,76.0 994.4,71.6 998.8,76.0 1005.0,76.0 1005.0,82.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1072.4,67.5 1068.1,71.8 1068.1,78.1 1061.8,78.1 1057.4,82.5 1053.1,78.1 1046.8,78.1 1046.8,71.8 1042.4,67.5 1046.8,63.1 1046.8,56.8 1053.1,56.8 1057.4,52.5 1061.8,56.8 1068.1,56.8 1068.1,63.1\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1138.0,61.0 1133.6,65.4 1133.6,71.6 1127.4,71.6 1123.0,76.0 1118.6,71.6 1112.4,71.6 1112.4,65.4 1108.0,61.0 1112.4,56.6 1112.4,50.4 1118.6,50.4 1123.0,46.0 1127.4,50.4 1133.6,50.4 1133.6,56.6\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1203.6,67.5 1199.2,71.8 1199.2,78.1 1192.9,78.1 1188.6,82.5 1184.2,78.1 1177.9,78.1 1177.9,71.8 1173.6,67.5 1177.9,63.1 1177.9,56.8 1184.2,56.8 1188.6,52.5 1192.9,56.8 1199.2,56.8 1199.2,63.1\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1266.6,86.6 1262.2,91.0 1262.2,97.2 1256.0,97.2 1251.6,101.6 1247.2,97.2 1241.0,97.2 1241.0,91.0 1236.6,86.6 1241.0,82.2 1241.0,76.0 1247.2,76.0 1251.6,71.6 1256.0,76.0 1262.2,76.0 1262.2,82.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1324.7,117.6 1320.3,122.0 1320.3,128.2 1314.1,128.2 1309.7,132.6 1305.3,128.2 1299.1,128.2 1299.1,122.0 1294.7,117.6 1299.1,113.2 1299.1,107.0 1305.3,107.0 1309.7,102.6 1314.1,107.0 1320.3,107.0 1320.3,113.2\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1375.6,159.4 1371.2,163.8 1371.2,170.0 1365.0,170.0 1360.6,174.4 1356.2,170.0 1350.0,170.0 1350.0,163.8 1345.6,159.4 1350.0,155.0 1350.0,148.8 1356.2,148.8 1360.6,144.4 1365.0,148.8 1371.2,148.8 1371.2,155.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1417.4,210.3 1413.0,214.7 1413.0,220.9 1406.8,220.9 1402.4,225.3 1398.0,220.9 1391.8,220.9 1391.8,214.7 1387.4,210.3 1391.8,205.9 1391.8,199.7 1398.0,199.7 1402.4,195.3 1406.8,199.7 1413.0,199.7 1413.0,205.9\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1448.4,268.4 1444.0,272.8 1444.0,279.0 1437.8,279.0 1433.4,283.4 1429.0,279.0 1422.8,279.0 1422.8,272.8 1418.4,268.4 1422.8,264.0 1422.8,257.8 1429.0,257.8 1433.4,253.4 1437.8,257.8 1444.0,257.8 1444.0,264.0\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><polygon points=\"1467.5,331.4 1463.2,335.8 1463.2,342.1 1456.9,342.1 1452.5,346.4 1448.2,342.1 1441.9,342.1 1441.9,335.8 1437.5,331.4 1441.9,327.1 1441.9,320.8 1448.2,320.8 1452.5,316.4 1456.9,320.8 1463.2,320.8 1463.2,327.1\" fill=\"none\" stroke=\"#D9BC72\" stroke-width=\"1\"><\/polygon><\/g><path d=\"M0,0 H230 L0,230 Z\" fill=\"url(#cdau2)\"><\/path><path d=\"M0,0 H200 L0,200 Z\" fill=\"#02201F\"><\/path><path d=\"M0,0 H150 L0,150 Z\" fill=\"#20878D\"><\/path><path d=\"M0,794 H230 L0,564 Z\" fill=\"url(#cdau2)\"><\/path><path d=\"M0,794 H200 L0,594 Z\" fill=\"#02201F\"><\/path><path d=\"M0,794 H150 L0,644 Z\" fill=\"#20878D\"><\/path><rect x=\"24\" y=\"24\" width=\"1075\" height=\"746\" fill=\"none\" stroke=\"url(#cdau2)\" stroke-width=\"1.5\"><\/rect><\/svg>";
function cxLogo(){ try{ var l = brandImgOk(brandB().logo); if(l) return l; }catch(e){} return CX_LOGO; }
function cxRating(p){ p = Number(p); if(!isFinite(p)) return ''; return p >= 90 ? 'ممتاز' : p >= 80 ? 'جيد جدًا' : p >= 70 ? 'جيد' : p >= 60 ? 'مقبول' : ''; }
function cxNameSize(n, base){ var l = String(n || '').length; return l > 40 ? Math.round(base * 0.56) : l > 30 ? Math.round(base * 0.68) : l > 22 ? Math.round(base * 0.82) : base; }
function cxSign(name, role, dark){
  return '<div style="width:190px;text-align:center"><div style="font-size:16px;font-weight:600;color:' + (dark ? '#FFFFFF' : '#12222A') + ';border-bottom:1.5px solid #B8954A;padding-bottom:8px;min-height:24px">' +
    (name ? esc(name) : '&nbsp;') + '</div><div style="font-size:13px;color:' + (dark ? '#C9F5F6' : '#4B5E67') + ';padding-top:6px">' + esc(role) + '</div></div>';
}
var CX_ROOT = 'position:relative;overflow:hidden;width:1123px;height:794px;max-width:none;box-sizing:border-box;margin:0;padding:0;border:0;outline:0;border-radius:0;display:block;aspect-ratio:auto;' +
  "font-family:'Cairo',sans-serif;text-align:right;-webkit-print-color-adjust:exact;print-color-adjust:exact;";
function cxLightHtml(o){
  var big = !o.pill, nm = o.name || '—';
  return '<div class="cert cx" dir="rtl" style="' + CX_ROOT + 'background:#FFFFFF;color:#12222A">' + CX_BG_L +
    '<img src="' + cxLogo() + '" alt="" style="position:absolute;right:55px;top:225px;width:185px;height:auto">' +
    '<div style="position:absolute;left:62px;width:630px;top:' + (big ? 48 : 40) + 'px;bottom:56px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;color:#12222A">' +
      '<div style="font-family:Amiri,serif;font-size:22px;color:#01544E">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:6px">' +
        '<div style="margin:0;font-family:\'Aref Ruqaa\',Amiri,serif;font-size:' + (big ? 84 : 68) + 'px;line-height:1.3;color:#01544E;font-weight:400">' + esc(o.title) + '</div>' +
        '<div style="font-size:' + (big ? 20 : 22) + 'px;font-weight:700;color:#8A6A22">' + esc(o.sub) + '</div>' +
        (o.pill ? '<div style="background:' + (o.pillBg || '#01544E') + ';color:#FFFFFF;border-radius:30px;padding:2px 30px;font-size:18px;font-weight:700">' + esc(o.pill) + '</div>' : '') +
      '</div>' +
      '<div style="font-size:17px;color:#4B5E67">' + esc(o.intro || 'تُمنح هذه الشهادة بكل فخر إلى') + '</div>' +
      '<div style="font-family:Amiri,serif;font-weight:700;font-size:' + cxNameSize(nm, big ? 50 : 46) + 'px;color:#12222A;line-height:1.5">' + esc(nm) + '</div>' +
      '<div style="width:300px;height:3px;background:linear-gradient(90deg,transparent,#B8954A,transparent)"></div>' +
      '<div style="font-size:18px;line-height:1.9">' + o.lines + '</div>' +
      '<div style="width:100%;display:flex;justify-content:space-between">' + cxSign(o.teacher, 'المعلّم') + cxSign(o.signer, o.signerRole || 'المشرف العام') + '</div>' +
      '<div style="font-size:12px;color:#4B5E67">التاريخ: ' + esc(o.date) + ' &nbsp;•&nbsp; رقم الشهادة: ' + esc(o.no) + '</div>' +
    '</div></div>';
}
function cxDarkHtml(o){
  var nm = o.name || '—';
  return '<div class="cert cx" dir="rtl" style="' + CX_ROOT + 'background:#02201F;color:#FFFFFF">' + CX_BG_D +
    '<div style="position:absolute;left:175px;width:660px;top:52px;bottom:52px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;color:#FFFFFF">' +
      '<img src="' + cxLogo() + '" alt="" style="height:150px;width:auto">' +
      '<div style="margin:0;font-family:\'Aref Ruqaa\',Amiri,serif;font-size:' + (o.title.length > 14 ? 62 : 72) + 'px;line-height:1.3;color:#EBD592;font-weight:400">' + esc(o.title) + '</div>' +
      '<div style="font-size:18px;color:#C9F5F6">' + esc(o.intro) + '</div>' +
      '<div style="font-family:Amiri,serif;font-weight:700;font-size:' + cxNameSize(nm, 50) + 'px;line-height:1.5">' + esc(nm) + '</div>' +
      '<div style="width:340px;height:2px;background:linear-gradient(90deg,transparent,#EBD592,transparent)"></div>' +
      '<div style="font-size:18px;line-height:1.9;color:#E6F7F5">' + o.lines + '</div>' +
      '<div style="font-family:Amiri,serif;font-size:21px;color:#EBD592">' + o.verse + '</div>' +
      '<div style="width:100%;display:flex;justify-content:space-between">' + cxSign(o.signer, o.signerRole || 'المشرف العام', 1) + cxSign(o.date, 'التاريخ', 1) + cxSign(o.no, 'رقم الشهادة', 1) + '</div>' +
    '</div></div>';
}
function cxBuild(c){
  var k = c.kind, x = ed_ctx(c), h = x.fem ? 'ها' : 'ه', isT = c.recipientType === 'teacher';
  if(!cxIs(c)) return '';
  var mode = c.mode || '', no = certNo(c.certNo), date = c.date || '';
  var signRole = (c.signerRole === 'المختبر') ? 'المختبِر' : 'المشرف العام';
  var ct = (S.settings && S.settings.certTexts || {})[k], custom = (ct && String(ct).trim()) ? esc(ed_fill(ct, c)) : '';
  if(CX_DARK[k]){
    var why = String(c.note || '').trim();
    var o = {name: x.name, signer: c.signer || '', signerRole: signRole, date: date, no: no};
    if(k === 'شكر وتقدير'){
      o.title = 'شهادة شكر وتقدير'; o.intro = 'يسرّنا أن نتقدّم بخالص الشكر والامتنان إلى';
      o.lines = custom || ('تقديرًا لعطائ' + h + ' المبارك وتميّز' + h + ' في <b>' + esc(why || 'خدمة كتاب الله') + '</b>');
      o.verse = '﴿ هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ ﴾';
    } else {
      o.title = 'شهادة تفوّق وتميّز'; o.intro = 'تُمنح هذه الشهادة تقديرًا وفخرًا إلى';
      o.lines = custom || ('نظير تفوّق' + h + ' وتميّز' + h + ' في <b>' + esc(why || 'حفظ كتاب الله') + '</b>');
      o.verse = '﴿ وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ ﴾';
    }
    return cxDarkHtml(o);
  }
  var teacher = '';
  if(!isT){ try{ var tid = teacherOfStudent(c.recipientId); teacher = tid ? tName(tid) : ''; }catch(e){} }
  var score = '';
  if(c.score != null && String(c.score).trim() !== '') score = (c.max != null && String(c.score).indexOf('من') < 0 && !isNaN(Number(c.score))) ? (c.score + ' من ' + c.max) : String(c.score);
  var rating = c.rating || (c.pct != null ? cxRating(c.pct) : '');
  var res = [];
  if(score) res.push('بعلامة <b>' + esc(score) + '</b>');
  if(rating) res.push((score ? 'وتقدير' : 'بتقدير') + ' <b>' + esc(rating) + '</b>');
  var resHtml = res.length ? '<br>' + res.join(' ') : '';
  var juzB = c.juz ? '<b>الجزء ' + esc(c.juz) + '</b>' : '<b>جزء من القرآن الكريم</b>';
  var stg = String(c.stage || '').trim(), stgB = stg ? '<b>المرحلة ' + esc(stg) + '</b>' : '<b>مرحلة من القرآن الكريم</b>';
  var o2 = {name: x.name, teacher: teacher, signer: c.signer || '', signerRole: signRole, date: date, no: no, pill: mode, pillBg: mode === 'غيبًا' ? '#8A6A22' : '#01544E'};
  var md = mode ? ' ' + esc(mode) : '';
  if(k === 'إتمام جزء من القرآن'){
    o2.title = 'شهادة إتقان'; o2.sub = 'في حفظ القرآن الكريم';
    o2.lines = 'لإتمام' + h + ' حفظ ' + juzB + (rating ? ' بتقدير <b>' + esc(rating) + '</b>' : '') + '<br>سائلين الله أن يجعل القرآن ربيع قلب' + h + ' ونور صدر' + h;
  } else if(k === 'اجتياز اختبار جزء'){
    o2.title = 'شهادة اجتياز'; o2.sub = 'اختبار جزء من القرآن الكريم';
    o2.lines = 'لاجتياز' + h + ' اختبار ' + juzB + ' من القرآن الكريم' + md + resHtml;
  } else if(k === 'اجتياز اختبار مرحلة'){
    o2.title = 'شهادة اجتياز'; o2.sub = 'اختبار مرحلة من القرآن الكريم';
    o2.lines = 'لاجتياز' + h + ' اختبار ' + stgB + ' من القرآن الكريم' + md + resHtml;
  } else if(k === 'إتمام مرحلة تعليمية'){
    o2.title = 'شهادة إتمام'; o2.sub = 'مرحلة تعليمية'; o2.pill = '';
    o2.lines = 'لإتمام' + h + ' ' + (stg ? '<b>المرحلة ' + esc(stg) + '</b>' : '<b>المرحلة التعليمية</b>') + ' بنجاح' + resHtml;
  } else if(k === 'إتقان القرآن كاملًا'){
    o2.title = 'شهادة إتقان'; o2.sub = 'القرآن الكريم كاملًا';
    o2.lines = 'لاجتياز' + h + ' اختبار <b>القرآن الكريم كاملًا</b>' + md + resHtml;
  } else if(k === 'إتمام الكتاب الرشيدي'){
    o2.title = 'شهادة الرشيدي'; o2.sub = 'كتاب «الرشيدي المطوّر»'; o2.pill = '';
    o2.lines = 'لإتمام' + h + ' كتاب <b>«الرشيدي المطوّر»</b> كاملًا' + resHtml;
  } else if(k === 'اجتياز اختبار الرشيدي'){
    o2.title = 'شهادة الرشيدي'; o2.sub = 'كتاب «الرشيدي المطوّر»'; o2.pill = '';
    o2.lines = 'لاجتياز' + h + ' الاختبار النهائي لكتاب <b>«الرشيدي المطوّر»</b> بنجاح' + resHtml;
  } else {
    o2.title = 'شهادة اجتياز'; o2.sub = 'الاختبار القرآني';
    o2.lines = 'لاجتياز' + h + ' الاختبار القرآني' + (c.subject ? ' <b>' + esc(c.subject) + '</b>' : '') + md + resHtml;
  }
  if(custom) o2.lines = custom;
  if(c.note && !c.auto) o2.lines += '<div style="font-size:15px;color:#4B5E67;margin-top:2px">' + esc(c.note) + '</div>';
  return cxLightHtml(o2);
}
var __cx_prev = certMarkup;
certMarkup = function(c){
  try{ if(c && c.kind !== EXAM_KIND){ var m = cxBuild(c); if(m) return m; } }catch(e){ console.error('cx cert', e); }
  return __cx_prev(c);
};

function vcTxt(k){
  var ct=(S.settings&&S.settings.certTexts)||{},v=ct['video:'+k];
  return (v&&String(v).trim())||({title:'شهادة شكر وتقدير',closing:'بارك الله في علمكم وعملكم ونفع بكم'})[k];
}
function ed_certTextsCard(){
  var ct=S.settings.certTexts||{},kinds=CERT_KINDS.filter(function(k){return k!==EXAM_KIND;});
  var h='<div class="card" id="certTextsCard"><h2>نصوص الشهادات</h2>'+
    '<p class="note">عدّل النص الذي يظهر في كل شهادة تُرسل لطالب أو معلم. المتغيّرات: {الاسم} {المؤسسة} {الصفة} {أتمّ} {اجتاز} {أدّى} {الجزء} {الاختبار} {العلامة} {من} {النسبة} {التاريخ}. اترك الحقل فارغاً لاستخدام النص الافتراضي. متاحة للمشرف العام ومشرف المنطقة فقط.</p><div class="cfg">';
  kinds.forEach(function(k){
    h+='<div class="fld"><label>شهادة '+esc(CERT_SHORT[k]||k)+'</label>'+
      '<textarea rows="3" data-ck="'+esc(k)+'" placeholder="'+esc(ED_TPL[k]||'')+'">'+esc(ct[k]||'')+'</textarea>'+
      '<button type="button" class="btn sm" style="margin-top:6px" data-act="certTextDef" data-k="'+esc(k)+'">إدراج النص الافتراضي</button></div>';
  });
  h+='<div class="fld"><label>شهادة الفيديو — العنوان</label><input data-ck="video:title" maxlength="60" value="'+esc(ct['video:title']||'')+'" placeholder="شهادة شكر وتقدير"></div>'+
    '<div class="fld"><label>شهادة الفيديو — عبارة الختام</label><input data-ck="video:closing" maxlength="90" value="'+esc(ct['video:closing']||'')+'" placeholder="بارك الله في علمكم وعملكم ونفع بكم"></div>';
  return h+'</div><div class="mact" style="margin-top:14px"><button type="button" class="btn pri" data-act="saveCertTexts">حفظ نصوص الشهادات</button></div></div>';
}
var __ed_vs=VIEWS.set;
VIEWS.set=function(){
  var h=__ed_vs.apply(this,arguments);
  if(myLevel()>=4&&myRole()!=='teacher') h+=ed_certTextsCard();
  return h;
};
ACT.certTextDef=function(d){
  [].forEach.call(document.querySelectorAll('#certTextsCard textarea[data-ck]'),function(el){
    if(el.getAttribute('data-ck')===d.k) el.value=ED_TPL[d.k]||'';
  });
};
ACT.saveCertTexts=function(){
  if(myLevel()<4){ toast('هذه الإعدادات للمشرف العام ومشرف المنطقة فقط.'); return; }
  var o={};
  [].forEach.call(document.querySelectorAll('#certTextsCard [data-ck]'),function(el){
    var v=String(el.value||'').trim(); if(v) o[el.getAttribute('data-ck')]=v;
  });
  saveSettings({certTexts:o}).then(function(){ toast('حُفظت نصوص الشهادات'); render(); },function(e){ toast(errMsg(e)); });
};

/* ---------- صفحة المعلم لشهادة الفيديو: تشغيل العرض + حفظ الصورة/الفيديو فقط ---------- */
function ed_vcBtns1(){
  return '<button type="button" class="btn pri" data-act="vcPng">⬇ حفظ كصورة PNG</button>'+
    (myRole()==='teacher'?'':'<button type="button" class="btn" data-act="vcPrint">طباعة</button>');
}
function ed_vcBtns2(){
  return '<button type="button" class="btn" data-act="vcPlay">▶ تشغيل العرض</button>'+
    (myRole()==='teacher'
      ?'<button type="button" class="btn pri" data-act="vcRecord">⬇ حفظ الفيديو</button>'
      :'<button type="button" class="btn pri" data-act="vcRecord">● تسجيل وحفظ الفيديو</button>');
}
function vcClosing2(){
  var ct=(S.settings&&S.settings.certTexts)||{},v=ct['video:closing'];
  return (v&&String(v).trim())?[String(v).trim()]:['بارك الله في علمكم وعملكم','ونفع بكم الإسلام والمسلمين'];
}

/* ============================================================
   مكتبة فيديوهات الرشيدي (قائمة تشغيل يوتيوب) + إرفاق الفيديو بالواجب
   ============================================================ */
var ED_YT_LIST='PLpVC1sjbPNnCQnD91tR19Rzyp9a_CiDcv', ED_YT_N=39, ED_YT_PAGES=124;
var ed_yt=null, ed_ytApiTried=false;
function ed_vmap(){ var m=S.settings&&S.settings.rashVideos; return Array.isArray(m)?m:[]; }
function ed_after(n){
  var r=ed_vmap().filter(function(x){return num(x.n)===n;})[0];
  if(!r) return 0;
  var a=num(r.after!=null?r.after:r.from);
  return a>=1?a:0;
}
function ed_reached(sid){ try{ return num(rashOf(sid).reached)||0; }catch(e){ return 0; } }
function ed_vidUnlocked(sid,n){ var a=ed_after(n); return a>0&&ed_reached(sid)>=a; }
function ed_vidCurrent(sid){
  var best=0,bp=-1,r=ed_reached(sid);
  for(var i=1;i<=ED_YT_N;i++){ var a=ed_after(i); if(a>0&&a<=r&&a>=bp){ best=i; bp=a; } }
  return best;
}
function ed_vidNext(sid){
  var best=0,bp=1e9,r=ed_reached(sid);
  for(var i=1;i<=ED_YT_N;i++){ var a=ed_after(i); if(a>r&&a<bp){ best=i; bp=a; } }
  return best;
}
function ed_vidPages(n){ var a=ed_after(n); return a?'بعد صفحة '+a:''; }
function ed_isStudentRole(){ var r=myRole(); return r==='student'||r==='parent'; }
function ed_isR(sid){ var s=D.sMap[sid]; return !!s&&s.track==='الرشيدي'; }
function ed_hwOf(sid){ return (S.homework||[]).filter(function(x){return x.studentId===sid;})[0]; }
function ed_vidCard(sid){
  if(!ed_isR(sid)) return '';
  var cur=ed_vidCurrent(sid),nx=ed_vidNext(sid);
  var h='<div class="card ed-card"><h2>فيديو الرشيدي</h2>';
  if(cur) h+='<p>آخر فيديو وصله: <b>الفيديو رقم '+cur+'</b> <small>('+esc(ed_vidPages(cur))+')</small></p>'+
    '<div class="btns"><button type="button" class="btn pri" data-act="vidOpen" data-n="'+cur+'">▶ شاهد الفيديو</button>'+
    '<button type="button" class="btn" data-act="nav" data-v="rashVideos">كل الفيديوهات</button></div>';
  else h+='<p class="note">لم يُفتح له فيديو بعد.'+(nx?' الفيديو '+nx+' يُرسل بعد تسميع '+esc(ed_vidPages(nx).replace('بعد ',''))+'.':'')+'</p>'+
    '<div class="btns"><button type="button" class="btn" data-act="nav" data-v="rashVideos">'+ico('quranbook')+'مكتبة الفيديو</button></div>';
  if(cur&&nx) h+='<p class="note" style="margin-top:8px">التالي: الفيديو '+nx+' — '+esc(ed_vidPages(nx))+'.</p>';
  return h+'</div>';
}
VIEWS.rashVideos=function(){
  var n=Math.min(ED_YT_N,Math.max(1,Math.round(num(S.ui.vidN))||1));
  var stu=ed_isStudentRole(),sid=ed_sid();
  if(stu&&!ed_vidUnlocked(sid,n)){ var c0=ed_vidCurrent(sid); n=c0||n; }
  S.ui.vidN=n;
  var h=vh('فيديوهات الرشيدي','القراءة العربية السليمة — الجزء الرشيدي · '+ED_YT_N+' فيديو','');
  var locked=stu&&!ed_vidUnlocked(sid,n);
  h+='<div class="card">'+(locked?'<p class="note">لم يُفتح أي فيديو لك بعد. يُرسل الفيديو الأول بعد تسميع الصفحة المحددة له.</p>':'<div class="yt-wrap"><div id="ytBox"></div></div>')+
    '<p class="note" style="margin-top:8px">الفيديو '+n+' من '+ED_YT_N+(ed_vidPages(n)?' · '+ed_vidPages(n):'')+'</p>'+
    '<div class="btns" style="margin-top:8px">'+
    '<button type="button" class="btn" data-act="vidOpen" data-n="'+Math.max(1,n-1)+'"'+(n<=1?' disabled':'')+'>السابق</button>'+
    '<button type="button" class="btn" data-act="vidOpen" data-n="'+Math.min(ED_YT_N,n+1)+'"'+(n>=ED_YT_N?' disabled':'')+'>التالي</button></div></div>';
  h+='<div class="card"><h2>القائمة ('+ED_YT_N+')</h2><div class="vgrid">';
  for(var i=1;i<=ED_YT_N;i++){
    var pg=ed_vidPages(i),lk=stu&&!ed_vidUnlocked(sid,i);
    h+='<button type="button" class="vbtn" data-act="vidOpen" data-n="'+i+'"'+(i===n?' aria-current="true"':'')+(lk?' aria-disabled="true" style="opacity:.45"':'')+'><b>'+(lk?'🔒 ':'')+i+'</b>'+(pg?'<small>'+esc(pg)+'</small>':'')+'</button>';
  }
  return h+'</div></div>';
};
ACT.vidOpen=function(d){
  var nn=Math.min(ED_YT_N,Math.max(1,Math.round(num(d.n))||1));
  if(ed_isStudentRole()&&!ed_vidUnlocked(ed_sid(),nn)){ toast('هذا الفيديو يُفتح بعد تسميع '+(ed_vidPages(nn).replace('بعد ','')||'صفحته')+'.'); return; }
  S.ui.vidN=nn;
  if(S.modals.length){ S.modals=[]; M.draw(); }
  ed_yt=null; S.view='rashVideos'; render(); window.scrollTo(0,0);
};
function ed_ytFallback(box,n){
  box.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/videoseries?list='+ED_YT_LIST+'&index='+(n-1)+'&rel=0&hl=ar" title="فيديو الرشيدي" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>';
}
function ed_mountYT(resume){
  var box=document.getElementById('ytBox'); if(!box) return;
  var n=Math.min(ED_YT_N,Math.max(1,Math.round(num(S.ui.vidN))||1));
  function make(){
    var b=document.getElementById('ytBox'); if(!b) return;
    b.innerHTML='<div id="ytPlayer"></div>';
    try{
      ed_yt=new YT.Player('ytPlayer',{width:'100%',height:'100%',
        playerVars:{listType:'playlist',list:ED_YT_LIST,index:n-1,rel:0,playsinline:1,hl:'ar',autoplay:resume&&resume.playing?1:0},
        events:{
          onReady:function(){ if(resume&&resume.t>1&&resume.n===n){ try{ed_yt.seekTo(resume.t,true);}catch(e){} } },
          onStateChange:function(){
            try{
              var i=ed_yt.getPlaylistIndex();
              if(i>=0&&i+1!==S.ui.vidN){ S.ui.vidN=i+1; }
            }catch(e){}
          }
        }});
    }catch(e){ ed_ytFallback(b,n); }
  }
  if(window.YT&&YT.Player){ make(); return; }
  if(ed_ytApiTried){ ed_ytFallback(box,n); return; }
  ed_ytApiTried=true;
  window.onYouTubeIframeAPIReady=function(){ make(); };
  var sc=document.createElement('script'); sc.src='https://www.youtube.com/iframe_api'; sc.async=true;
  sc.onerror=function(){ ed_ytApiTried=false; var b=document.getElementById('ytBox'); if(b) ed_ytFallback(b,n); };
  document.head.appendChild(sc);
  setTimeout(function(){ var b=document.getElementById('ytBox'); if(b&&!b.querySelector('iframe')&&!(window.YT&&YT.Player)) ed_ytFallback(b,n); },4000);
}
var __ed_render=render;
render=function(){
  var resume=null;
  try{
    if(S.view==='rashVideos'&&ed_yt&&ed_yt.getCurrentTime){
      resume={t:ed_yt.getCurrentTime(),n:S.ui.vidN,playing:ed_yt.getPlayerState&&ed_yt.getPlayerState()===1};
    }
  }catch(e){}
  var r=__ed_render.apply(this,arguments);
  try{ if(S.view==='rashVideos'){ ed_yt=null; ed_mountYT(resume); } else { ed_yt=null; } }catch(e){ console.error('ed yt',e); }
  return r;
};
/* ربط الفيديو بالواجب: بطاقة في بوابة الطالب وملفه، وإشعار للطالب */
var __ed_vp2=VIEWS.portal;
VIEWS.portal=function(){
  var h=__ed_vp2.apply(this,arguments),sid=ed_sid();
  return sid?h+ed_vidCard(sid):h;
};
var __ed_se=ed_studentExtras;
ed_studentExtras=function(sid){
  var h=__ed_se(sid),k='<div class="card ed-card"><h2>التسجيلات الصوتية</h2>',ix=h.indexOf(k),v=ed_vidCard(sid);
  return (v&&ix>=0)?h.slice(0,ix)+v+h.slice(ix):h;
};
var __ed_cn2=computeNotifs;
computeNotifs=function(){
  var out=__ed_cn2.apply(this,arguments);
  try{
    var role=myRole(); if(role!=='student'&&role!=='parent') return out;
    var sid=ed_sid(); if(!sid||!ed_isR(sid)) return out;
    var n=ed_vidCurrent(sid);
    if(n){
      var id='vid_'+sid+'_'+n;
      out.unshift({id:id,kind:'فيديو',title:'فيديو جديد لك: الفيديو رقم '+n,desc:'فُتح '+ed_vidPages(n).replace('بعد','بعد تسميعك'),link:{act:'nav',v:'rashVideos'},date:today(),
        read:(S.notifications||[]).some(function(x){return x.id===id&&x.readAt;})});
    }
  }catch(e){ console.error('ed vid notif',e); }
  return out;
};
var __ed_nav2=ACT.nav;
ACT.nav=function(d){
  try{
    if(d&&d.v==='rashVideos'){
      var r=myRole(),sid=ed_sid();
      if((r==='student'||r==='parent')&&sid){ var n=ed_vidCurrent(sid); if(n) S.ui.vidN=n; }
    }
  }catch(e){}
  return __ed_nav2.apply(this,arguments);
};
/* جدول ربط الفيديوهات بالصفحات (الإعدادات) */
function ed_vidMapCard(){
  var h='<div class="card" id="vidMapCard"><h2>ربط فيديوهات الرشيدي بالصفحات</h2>'+
    '<p class="note">حدّد لكل فيديو الصفحة التي يُرسل بعد تسميعها (من 1 إلى '+ED_YT_PAGES+'). مثال: الفيديو 1 ← صفحة 50: عندما يُسمّع الطالب الرشيدي الصفحة 50 يُفتح له الفيديو 1 تلقائياً ويصله إشعار. اترك الحقل فارغاً لفيديو غير مربوط (لا يراه الطالب).</p><div class="vmap">';
  for(var i=1;i<=ED_YT_N;i++){
    var a=ed_after(i);
    h+='<div class="vrow2"><b>فيديو '+i+'</b><span class="note">بعد صفحة</span><input type="number" inputmode="numeric" min="1" max="'+ED_YT_PAGES+'" data-vm="'+i+'" value="'+(a||'')+'" placeholder="—" aria-label="فيديو '+i+' يُرسل بعد صفحة"></div>';
  }
  return h+'</div><div class="mact" style="margin-top:14px"><button type="button" class="btn pri" data-act="saveVidMap">حفظ الربط</button></div></div>';
}
var __ed_vs2=VIEWS.set;
VIEWS.set=function(){
  var h=__ed_vs2.apply(this,arguments);
  if(myLevel()>=3&&myRole()!=='teacher') h+=ed_vidMapCard();
  return h;
};
ACT.saveVidMap=function(){
  if(myLevel()<3){ toast('هذا الربط للمشرف فما فوق.'); return; }
  var out=[],bad=null;
  [].forEach.call(document.querySelectorAll('#vidMapCard [data-vm]'),function(el){
    if(el.value==='') return;
    var n=Number(el.getAttribute('data-vm')),a=Math.round(Number(el.value));
    if(!(a>=1&&a<=ED_YT_PAGES)){ bad=bad||n; return; }
    out.push({n:n,after:a});
  });
  if(bad){ toast('فيديو '+bad+': الصفحة بين 1 و'+ED_YT_PAGES+'.'); return; }
  out.sort(function(x,y){return x.n-y.n;});
  saveSettings({rashVideos:out}).then(function(){ toast('حُفظ ربط الفيديوهات ('+out.length+')'); render(); },function(e){
    toast(myLevel()<4?'تعذّر الحفظ: حفظ الإعدادات متاح حالياً للمشرف العام ومشرف المنطقة فقط.':errMsg(e));
  });
};

/* ============================================================
   تغيير كلمة المرور الخاصة بي (دون بريد): يتحقق من الحالية ثم يحدّث
   ============================================================ */
function ed_pwCard(){
  return '<div class="card" id="myPwCard"><h2>تغيير كلمة مروري</h2>'+
    '<p class="note">يتحقق التطبيق من كلمة المرور الحالية ثم يغيّرها مباشرة، دون إرسال أي رسالة بريد. الجديدة 8 أحرف على الأقل.</p>'+
    '<div class="cfg"><div class="fld"><label for="pw_old">كلمة المرور الحالية</label><input id="pw_old" type="password" autocomplete="current-password"></div>'+
    '<div class="fld"><label for="pw_new">كلمة المرور الجديدة</label><input id="pw_new" type="password" autocomplete="new-password" minlength="8"></div>'+
    '<div class="fld"><label for="pw_new2">تأكيد كلمة المرور الجديدة</label><input id="pw_new2" type="password" autocomplete="new-password" minlength="8"></div></div>'+
    '<div class="mact" style="margin-top:14px"><button type="button" class="btn pri" id="pw_go" data-act="changeMyPw">تغيير كلمة المرور</button></div></div>';
}
var __ed_vs3=VIEWS.set;
VIEWS.set=function(){
  var h=__ed_vs3.apply(this,arguments);
  if(S.mode==='shared'&&SB.client&&SB.user&&SB.user.email) h+=ed_pwCard();
  return h;
};
ACT.changeMyPw=function(){
  var o=document.getElementById('pw_old'),n1=document.getElementById('pw_new'),n2=document.getElementById('pw_new2'),go=document.getElementById('pw_go');
  if(!o||!n1||!n2||!SB.client||!SB.user||!SB.user.email) return;
  var old=o.value,p1=n1.value,p2=n2.value;
  if(!old){ toast('أدخل كلمة المرور الحالية.'); return; }
  if(p1.length<8){ toast('كلمة المرور الجديدة 8 أحرف على الأقل.'); return; }
  if(p1!==p2){ toast('تأكيد كلمة المرور غير مطابق.'); return; }
  if(p1===old){ toast('الجديدة يجب أن تختلف عن الحالية.'); return; }
  if(go) go.disabled=true;
  function done(){ o.value=n1.value=n2.value=''; toast('تم تغيير كلمة المرور.'); }
  function viaAuth(){
    return SB.client.auth.signInWithPassword({email:SB.user.email,password:old}).then(function(r){
      if(r.error){ toast('كلمة المرور الحالية غير صحيحة.'); return; }
      return SB.client.auth.updateUser({password:p1}).then(function(r2){
        if(r2.error){ toast('تعذّر التغيير: '+(r2.error.message||'')+' — نفّذ ملف database/source/04_change_my_password.sql في Supabase.'); return; }
        done();
      });
    });
  }
  SB.client.rpc('change_my_password',{p_old:old,p_new:p1}).then(function(r){
    if(!r.error){ done(); return; }
    var m=String(r.error.message||''),c=String(r.error.code||'');
    if(c==='28P01'||m.indexOf('الحالية غير صحيحة')>=0){ toast('كلمة المرور الحالية غير صحيحة.'); return; }
    if(c==='22023'){ toast('كلمة المرور الجديدة 8 أحرف على الأقل.'); return; }
    if(c==='PGRST202'||c==='42883'||/could not find|does not exist/i.test(m)) return viaAuth();
    toast('تعذّر التغيير: '+m);
  }).then(function(){ if(go) go.disabled=false; },function(e){ if(go) go.disabled=false; toast('تعذّر التغيير: '+((e&&e.message)||'')); });
};

/* ============================================================
   إحصاءات الحصص للمشرف العام: منطقة ← مركز ← حلقة
   ============================================================ */
function ed_inPeriod(d,p){
  if(!p||p==='all'||!d) return true;
  if(p==='week') return Date.now()-new Date(d).getTime()<=7*86400000;
  return String(d).slice(0,7)===today().slice(0,7);
}
function ed_placeOf(x){
  var h=S.halaqat.filter(function(o){return o.teacherId===x.teacherId;})[0]||null;
  var t=D.tMap[x.teacherId];
  var cid=(h&&h.centerId)||(t&&t.centerId)||'';
  var c=cid?S.centers.filter(function(o){return o.id===cid;})[0]:null;
  return {hid:h?h.id:'',cid:cid,rid:(c&&c.regionId)||''};
}
function ed_regName(id){ var r=id&&S.regions.filter(function(o){return o.id===id;})[0]; return r?r.name:'بدون منطقة'; }
function ed_cenName(id){ var c=id&&S.centers.filter(function(o){return o.id===id;})[0]; return c?c.name:'بدون مركز'; }
function ed_sessAgg(){
  var per=S.ui.ssP||'all',agg={r:{},c:{},h:{},total:0,done:0};
  function add(m,k,x){ var o=m[k]||(m[k]={n:0,done:0}); o.n++; if(x.status==='تمت') o.done++; }
  S.sessions.forEach(function(x){
    if(!ed_inPeriod(x.date,per)) return;
    var pl=ed_placeOf(x);
    add(agg.r,pl.rid||'_',x); add(agg.c,pl.cid||'_',x); add(agg.h,(pl.hid||'_')+'|'+(x.teacherId||''),x);
    agg.total++; if(x.status==='تمت') agg.done++;
    x.__pl=pl;
  });
  return agg;
}
VIEWS.sessStats=function(){
  var per=S.ui.ssP||'all',R=S.ui.ssR||'',C=S.ui.ssC||'';
  var agg=ed_sessAgg();
  var tabs='<div class="card"><div class="tabs" role="group">'+[['all','الكل'],['month','هذا الشهر'],['week','آخر أسبوع']].map(function(t){
    return '<button type="button" data-act="ssPeriod" data-k="'+t[0]+'" aria-pressed="'+(per===t[0])+'">'+t[1]+'</button>';}).join('')+'</div></div>';
  var h=vh('إحصاءات الحصص','عدد الحصص لكل منطقة، ثم مراكزها، ثم حلقاتها · الإجمالي '+agg.total+' (تمت '+agg.done+')','');
  h+=tabs;
  var crumb='<div class="btns" style="margin:0 0 10px"><button type="button" class="btn sm" data-act="ssGo" data-r="" data-c="">كل المناطق</button>'+
    (R?'<button type="button" class="btn sm" data-act="ssGo" data-r="'+esc(R)+'" data-c="">'+esc(ed_regName(R==='_'?'':R))+'</button>':'')+
    (C?'<span class="pill">'+esc(ed_cenName(C==='_'?'':C))+'</span>':'')+'</div>';
  function row(name,o,btn){ return {name:name,n:o.n,done:o.done,btn:btn}; }
  var cols=[{h:'الاسم',f:function(r){return r.btn||esc(r.name);}},{h:'الحصص',n:1,f:function(r){return '<b>'+r.n+'</b>';}},{h:'تمت',n:1,f:function(r){return r.done;}}];
  if(!R){
    var ids={}; S.regions.forEach(function(r){ids[r.id]=1;}); Object.keys(agg.r).forEach(function(k){ids[k]=1;});
    var rows=Object.keys(ids).map(function(k){
      var o=agg.r[k]||{n:0,done:0};
      return row(ed_regName(k==='_'?'':k),o,'<button type="button" class="linkb" data-act="ssGo" data-r="'+esc(k)+'" data-c="">'+esc(ed_regName(k==='_'?'':k))+'</button>');
    }).sort(function(a,b){return b.n-a.n;});
    return h+'<div class="card"><h2>الحصص لكل منطقة</h2>'+(rows.length?tbl(cols,rows):'<p class="note">لا توجد مناطق بعد.</p>')+'</div>';
  }
  if(!C){
    var cs=S.centers.filter(function(c){return (R==='_'?!c.regionId:c.regionId===R);}).map(function(c){return c.id;});
    var seen={}; cs.forEach(function(k){seen[k]=1;});
    S.sessions.forEach(function(x){ if(!ed_inPeriod(x.date,per)) return; var pl=ed_placeOf(x); if((pl.rid||'_')===R&&!seen[pl.cid||'_']){ seen[pl.cid||'_']=1; cs.push(pl.cid||'_'); } });
    var rows2=cs.map(function(k){
      var o=agg.c[k]||{n:0,done:0};
      return row(ed_cenName(k==='_'?'':k),o,'<button type="button" class="linkb" data-act="ssGo" data-r="'+esc(R)+'" data-c="'+esc(k)+'">'+esc(ed_cenName(k==='_'?'':k))+'</button>');
    }).sort(function(a,b){return b.n-a.n;});
    return h+crumb+'<div class="card"><h2>مراكز '+esc(ed_regName(R==='_'?'':R))+'</h2>'+(rows2.length?tbl(cols,rows2):'<p class="note">لا توجد مراكز.</p>')+'</div>';
  }
  var hs=S.halaqat.filter(function(x){return (C==='_'?!x.centerId:x.centerId===C);});
  var rows3=hs.map(function(x){
    var o=agg.h[x.id+'|'+x.teacherId]||{n:0,done:0},t=D.tMap[x.teacherId];
    return {name:x.name+(t?' — '+t.name:''),n:o.n,done:o.done};
  });
  Object.keys(agg.h).forEach(function(k){
    if(k.indexOf('_|')===0){ var tid=k.split('|')[1],t=D.tMap[tid],o=agg.h[k]; var pl=S.sessions.filter(function(x){return x.teacherId===tid;}).map(ed_placeOf)[0]||{};
      if((pl.cid||'_')===C) rows3.push({name:'بدون حلقة'+(t?' — '+t.name:''),n:o.n,done:o.done}); }
  });
  rows3.sort(function(a,b){return b.n-a.n;});
  return h+crumb+'<div class="card"><h2>حلقات '+esc(ed_cenName(C==='_'?'':C))+'</h2>'+(rows3.length?tbl(cols,rows3):'<p class="note">لا توجد حلقات.</p>')+'</div>';
};
ACT.ssPeriod=function(d){ S.ui.ssP=d.k; render(); };
ACT.ssGo=function(d){ S.ui.ssR=d.r||''; S.ui.ssC=d.c||''; render(); };
var __ed_vd2=VIEWS.dash;
VIEWS.dash=function(){
  var h=__ed_vd2.apply(this,arguments);
  if(myLevel()<5) return h;
  try{
    var agg=ed_sessAgg(),ids={};
    S.regions.forEach(function(r){ids[r.id]=1;}); Object.keys(agg.r).forEach(function(k){ids[k]=1;});
    var rows=Object.keys(ids).map(function(k){var o=agg.r[k]||{n:0,done:0};return '<div class="li"><div><b>'+esc(ed_regName(k==='_'?'':k))+'</b></div><span class="amt">'+o.n+' حصة</span></div>';});
    h+='<div class="card"><div class="mh2"><h2>الحصص لكل منطقة</h2><div class="btns"><button type="button" class="btn sm" data-act="ssGo" data-r="" data-c="" data-go="1">التفاصيل: المراكز والحلقات</button></div></div>'+
      (rows.length?'<div class="list">'+rows.join('')+'</div>':'<p class="note">لا توجد حصص بعد.</p>')+'</div>';
  }catch(e){ console.error('ed dash stats',e); }
  return h;
};
var __ed_ssGo=ACT.ssGo;
ACT.ssGo=function(d){ if(d&&d.go){ S.ui.ssR='';S.ui.ssC=''; S.view='sessStats'; render(); window.scrollTo(0,0); return; } __ed_ssGo(d); };

/* ============================================================
   تقييم المعلمين (للمشرفين) والزيارات الإشرافية
   ============================================================ */
var ED_RATE=['','ضعيف','مقبول','جيد','جيد جداً','ممتاز'];
var ED_CRIT=[['c1','الالتزام بالحضور والمواعيد'],['c2','الإعداد والتخطيط للدرس'],['c3','أسلوب التدريس والتفاعل'],['c4','الإدارة الصفية'],['c5','متابعة الطلاب وتقدمهم']];
function ed_me(){ return SB.user?SB.user.id:'local'; }
function ed_meName(){ return (S.profile&&S.profile.name)||(ROLES[myRole()]&&ROLES[myRole()].ar)||''; }
function ed_tName2(id){ var t=D.tMap[id]; return t?t.name:'—'; }
VIEWS.tEval=function(){
  var h=vh('تقييم المعلمين','قيّم معلميك دورياً · '+S.teachers.length+' معلم','');
  if(!S.teachers.length) return h+emptyBox('لا يوجد معلمون','سيظهر هنا معلموك لتقييمهم.','');
  var rows=S.teachers.slice().sort(function(a,b){return a.name<b.name?-1:1;});
  return h+'<div class="card">'+tbl([
    {h:'المعلم',f:function(t){return esc(t.name);}},
    {h:'آخر تقييم',f:function(t){
      var ev=S.tevals.filter(function(e){return e.teacherId===t.id&&e.kind==='eval';}).sort(function(a,b){return String(b.period)<String(a.period)?-1:1;})[0];
      return ev?esc(ev.period)+' · <b>'+esc(ev.pct)+'%</b>':'<span class="note">—</span>';}},
    {h:'',a:1,f:function(t){return '<button type="button" class="btn sm" data-act="tEvalNew" data-id="'+esc(t.id)+'">قيّم</button>';}}
  ],rows)+'</div>';
};
ACT.tEvalNew=function(d){
  if(myLevel()<3) return;
  var t=D.tMap[d.id]; if(!t) return;
  var rate=[['5','ممتاز'],['4','جيد جداً'],['3','جيد'],['2','مقبول'],['1','ضعيف']];
  var fields=[{k:'period',l:'الفترة (سنة-شهر)',req:1,hint:'مثال: '+today().slice(0,7)}];
  ED_CRIT.forEach(function(c){ fields.push({k:c[0],l:c[1],t:'select',req:1,o:rate}); });
  fields.push({k:'note',l:'ملاحظة (يراها المعلم)',t:'textarea',full:1});
  var vals={period:today().slice(0,7)}; ED_CRIT.forEach(function(c){vals[c[0]]='4';});
  M.push({title:'تقييم '+t.name,values:vals,fields:fields,submitLabel:'حفظ التقييم',submit:function(x){
    if(!/^\d{4}-\d{2}$/.test(String(x.period||'').trim())) return 'اكتب الفترة بالشكل 2026-10';
    var sum=0,sc={}; ED_CRIT.forEach(function(c){var v=Math.round(num(x[c[0]]))||0; sc[c[0]]=v; sum+=v;});
    var pct=Math.round(sum/(ED_CRIT.length*5)*100);
    return Data.put('tevals',uid(),{kind:'eval',teacherId:t.id,period:String(x.period).trim(),pct:pct,scores:sc,note:x.note||'',by:ed_me(),byName:ed_meName(),date:today(),ts:Date.now()})
      .then(function(){ toast('حُفظ تقييم '+t.name+' ('+pct+'%)'); });
  }});
};
function ed_privOf(id){ return (S.tevalsPriv||[]).filter(function(e){return e.visitId===id;})[0]; }
VIEWS.visits=function(){
  var isT=myRole()==='teacher',tid=isT?myTeacherId():'';
  var list=S.tevals.filter(function(e){return e.kind==='visit'&&(!isT||e.teacherId===tid);});
  var f=S.ui.vTeacher||''; if(f&&!isT) list=list.filter(function(e){return e.teacherId===f;});
  list.sort(function(a,b){return String((b.date||'')+(b.time||''))<String((a.date||'')+(a.time||''))?-1:1;});
  var h=vh(isT?'زياراتي الإشرافية':'الزيارات الاشرافية',isT?'زيارات المشرفين لك وملاحظاتهم':'زيارات المعلمين وتقييم الأداء',
    isT?'':'<button type="button" class="btn pri" data-act="visitNew">'+ico('plus')+'زيارة جديدة</button>');
  if(!isT){
    h+='<div class="filters"><select id="vTeacher" data-bind="vTeacher" aria-label="المعلم">'+
      selOpts([['','كل المعلمين']].concat(S.teachers.slice().sort(function(a,b){return a.name<b.name?-1:1;}).map(function(t){return [t.id,t.name];})),f)+'</select></div>';
  }
  if(!list.length) return h+emptyBox('لا توجد زيارات',isT?'ستظهر هنا الزيارات الإشرافية لك.':'سجّل أول زيارة إشرافية.','');
  list.forEach(function(v){
    var pv=isT?null:ed_privOf(v.id);
    h+='<div class="card"><div class="mh2"><div><h2>'+esc(ed_tName2(v.teacherId))+'</h2>'+
      '<p class="note">'+esc(v.date)+(v.time?' · '+esc(v.time):'')+(v.lesson?' · الدرس: '+esc(v.lesson):'')+'</p></div>'+
      '<span class="pill acc">'+esc(ED_RATE[Math.round(num(v.pct)/20)]||'')+' · '+esc(v.pct)+'%</span></div>'+
      (v.noteShared?'<p><b>ملاحظات للمعلم:</b> '+esc(v.noteShared)+'</p>':'')+
      (pv&&pv.notePriv?'<p style="background:var(--amber-soft);padding:8px;border-radius:8px"><b>ملاحظات خاصة (للمشرفين فقط — لا يراها المعلم):</b> '+esc(pv.notePriv)+'</p>':'')+
      '<p class="note">المشرف: '+esc(v.byName||'')+'</p>'+
      ((!isT&&(v.by===ed_me()||myLevel()>=4))?'<div class="btns"><button type="button" class="btn sm" data-act="visitDel" data-id="'+esc(v.id)+'">حذف</button></div>':'')+'</div>';
  });
  return h;
};
ACT.visitNew=function(){
  if(myLevel()<3) return;
  var tOpts=[['','اختر المعلم…']].concat(S.teachers.slice().sort(function(a,b){return a.name<b.name?-1:1;}).map(function(t){return [t.id,t.name];}));
  M.push({title:'زيارة إشرافية جديدة',values:{date:today(),rating:'4',teacherId:S.ui.vTeacher||''},fields:[
    {k:'teacherId',l:'المعلم',t:'select',req:1,o:tOpts,full:1},
    {k:'date',l:'تاريخ الزيارة',t:'date',req:1},
    {k:'time',l:'وقت الزيارة',hint:'مثال: 16:30'},
    {k:'lesson',l:'الدرس',full:1,hint:'عنوان الدرس الذي حضرته'},
    {k:'rating',l:'تقييم الأداء',t:'select',req:1,o:[['5','ممتاز'],['4','جيد جداً'],['3','جيد'],['2','مقبول'],['1','ضعيف']]},
    {k:'noteShared',l:'ملاحظات يراها المعلم',t:'textarea',full:1},
    {k:'notePriv',l:'ملاحظات خاصة — لا يراها المعلم (تُحفظ في ملفه للمشرفين)',t:'textarea',full:1}
  ],submitLabel:'حفظ الزيارة',submit:function(x){
    if(!x.teacherId) return 'اختر المعلم.';
    if(x.time&&!/^\d{1,2}:\d{2}$/.test(String(x.time).trim())) return 'اكتب الوقت بالشكل 16:30';
    var id=uid(),r=Math.min(5,Math.max(1,Math.round(num(x.rating))||3));
    var ps=[Data.put('tevals',id,{kind:'visit',teacherId:x.teacherId,period:String(x.date).slice(0,7),pct:r*20,date:x.date,time:String(x.time||'').trim(),lesson:x.lesson||'',noteShared:x.noteShared||'',by:ed_me(),byName:ed_meName(),ts:Date.now()})];
    if(String(x.notePriv||'').trim()) ps.push(Data.put('tevals','vp_'+id,{kind:'visitPriv',visitId:id,teacherId:x.teacherId,notePriv:String(x.notePriv).trim(),by:ed_me(),ts:Date.now()}));
    return Promise.all(ps).then(function(){ toast('حُفظت الزيارة'); });
  }});
};
ACT.visitDel=function(d){
  var v=S.tevals.filter(function(e){return e.id===d.id;})[0]; if(!v||myLevel()<3) return;
  if(v.by!==ed_me()&&myLevel()<4) return;
  confirmBox('حذف الزيارة','ستُحذف الزيارة وملاحظاتها نهائياً.','حذف',function(){
    var ps=[Data.del('tevals',v.id)]; var pv=ed_privOf(v.id); if(pv) ps.push(Data.del('tevals',pv.id));
    Promise.all(ps).then(function(){toast('تم الحذف');},function(e){toast(errMsg(e));});
  });
};
/* زيارات المعلم على لوحته */
var __ed_vd3=VIEWS.dash;
VIEWS.dash=function(){
  var h=__ed_vd3.apply(this,arguments);
  if(myRole()!=='teacher') return h;
  var tid=myTeacherId(),vs=S.tevals.filter(function(e){return e.kind==='visit'&&e.teacherId===tid;}).sort(function(a,b){return String(b.date)<String(a.date)?-1:1;}).slice(0,3);
  if(!vs.length) return h;
  var card='<div class="card"><div class="mh2"><h2>زياراتي الإشرافية</h2><div class="btns"><button type="button" class="btn sm" data-act="nav" data-v="visits">الكل</button></div></div><div class="list">'+
    vs.map(function(v){return '<div class="li"><div><b>'+esc(v.date)+(v.time?' · '+esc(v.time):'')+'</b><small>'+esc(v.lesson||'')+(v.noteShared?' — '+esc(v.noteShared):'')+'</small></div><span class="pill acc">'+esc(ED_RATE[Math.round(num(v.pct)/20)]||'')+'</span></div>';}).join('')+'</div></div>';
  var k='<div class="card"><h2>طلابي (حسب النقاط)</h2>',ix=h.indexOf(k);
  return ix<0?h+card:h.slice(0,ix)+card+h.slice(ix);
};

/* ============================================================
   اختبار طالب (المعلم) ← الاختبارات الترشيحية (مشرف المركز)
   ============================================================ */
function ed_subjOpts(){ var o=[['','اختر المختبَر…']]; for(var i=1;i<=30;i++) o.push(['j'+i,'الجزء '+i]); o.push(['rash','الرشيدي']); return o; }
function ed_subjLabel(v){ return v==='rash'?'الرشيدي':(/^j\d+$/.test(v)?'الجزء '+v.slice(1):(v||'')); }
function ed_myStudents(){
  var l=S.students.filter(function(s){return s.status==='مقبول';});
  if(myRole()==='teacher'){ var tid=myTeacherId(); l=l.filter(function(s){return teacherOfStudent(s.id)===tid;}); }
  return l.sort(function(a,b){return a.name<b.name?-1:1;});
}
function ed_exStatus(e){
  return e.status==='candidate'?'<span class="pill warn">مرشَّح للمشرف</span>':e.status==='passed'?'<span class="pill acc">معتمد</span>':e.status==='redo'?'<span class="pill warn">إعادة</span>':'<span class="pill">تم</span>';
}
VIEWS.tExam=function(){
  var isT=myRole()==='teacher',tid=isT?myTeacherId():'';
  var mine=(S.exams||[]).filter(function(e){return e.src==='teacher'&&(!isT||e.teacherId===tid);}).sort(function(a,b){return String(b.date)<String(a.date)?-1:1;});
  var redo=mine.filter(function(e){return e.status==='redo'&&!e.retaken;});
  var h=vh('اختبار طالب','سجّل الجزء أو الرشيدي وعلامة الطالب · فوق 85 يُرشَّح لاختبار المشرف','<button type="button" class="btn pri" data-act="tExamNew">'+ico('plus')+'اختبار طالب</button>');
  if(redo.length) h+='<div class="card"><h2>طلبات إعادة الاختبار الترشيحي</h2><div class="list">'+redo.map(function(e){
    var st=D.sMap[e.studentId];
    return '<div class="li" style="flex-wrap:wrap"><div><b>'+esc(st?st.name:'—')+'</b> · '+esc(ed_subjLabel(e.subjKey))+
      '<small>علامة المشرف: '+esc(e.nom&&e.nom.score)+' — ملاحظاته: '+esc((e.nom&&e.nom.note)||'')+'</small></div>'+
      '<button type="button" class="btn sm" data-act="tExamNew" data-sid="'+esc(e.studentId)+'" data-subj="'+esc(e.subjKey)+'">إعادة الاختبار</button></div>';
  }).join('')+'</div></div>';
  h+='<div class="card"><h2>اختباراتي</h2>'+(mine.length?tbl([
    {h:'التاريخ',f:function(e){return esc(e.date);}},
    {h:'الطالب',f:function(e){var s=D.sMap[e.studentId];return esc(s?s.name:'—');}},
    {h:'المختبَر',f:function(e){return esc(ed_subjLabel(e.subjKey));}},
    {h:'العلامة',n:1,f:function(e){return '<b>'+esc(e.score)+'</b>';}},
    {h:'الحالة',f:ed_exStatus}
  ],mine.slice(0,60)):'<p class="note">لا توجد اختبارات بعد.</p>')+'</div>';
  return h;
};
ACT.tExamNew=function(d){
  if(myLevel()<2) return;
  var studs=ed_myStudents();
  if(!studs.length){ toast('لا يوجد طلاب لاختبارهم.'); return; }
  var sOpts=[['','اختر الطالب…']].concat(studs.map(function(s){return [s.id,s.no+' — '+s.name];}));
  M.push({title:'اختبار طالب',values:{studentId:(d&&d.sid)||'',subjKey:(d&&d.subj)||'',date:today()},fields:[
    {k:'studentId',l:'الطالب',t:'select',req:1,o:sOpts,full:1},
    {k:'subjKey',l:'الجزء المختبَر أو الرشيدي',t:'select',req:1,o:ed_subjOpts(),full:1},
    {k:'score',l:'العلامة (من 100)',t:'number',req:1,min:0,max:100},
    {k:'date',l:'التاريخ',t:'date',req:1},
    {k:'note',l:'ملاحظات',t:'textarea',full:1}
  ],submitLabel:'حفظ',submit:function(x){
    var sc=Number(x.score);
    if(!x.studentId||!x.subjKey) return 'اختر الطالب والمختبَر.';
    if(!(sc>=0&&sc<=100)) return 'العلامة بين 0 و100.';
    var cand=sc>85,tid=teacherOfStudent(x.studentId)||myTeacherId();
    var doc={studentId:x.studentId,teacherId:tid,type:'اختبار المعلم',src:'teacher',subjKey:x.subjKey,kind:x.subjKey==='rash'?'rash':'juz',
      subject:ed_subjLabel(x.subjKey),score:sc,max:100,date:x.date,note:x.note||'',status:cand?'candidate':'done',by:ed_me(),ts:Date.now()};
    var ps=[Data.put('exams',uid(),doc)];
    (S.exams||[]).filter(function(e){return e.src==='teacher'&&e.studentId===x.studentId&&e.subjKey===x.subjKey&&e.status==='redo'&&!e.retaken;})
      .forEach(function(e){ ps.push(Data.put('exams',e.id,Object.assign({},e,{retaken:true}))); });
    return Promise.all(ps).then(function(){ toast(cand?'العلامة فوق 85 — رُشّح الطالب لاختبار '+exWho(x.studentId,tid)+'.':'حُفظ الاختبار.'); });
  }});
};
VIEWS.nomExams=function(){
  var all=(S.exams||[]).filter(function(e){return e.src==='teacher'&&(e.status==='candidate'||e.status==='passed'||e.status==='redo');});
  var pend=all.filter(function(e){return e.status==='candidate';}).sort(function(a,b){return String(a.date)<String(b.date)?-1:1;});
  var hist=all.filter(function(e){return e.status!=='candidate';}).sort(function(a,b){return String(b.date)<String(a.date)?-1:1;}).slice(0,40);
  var h=vh('الاختبارات الترشيحية','الطلاب المرشَّحون من معلميهم (علامة فوق 85) · بانتظارك '+pend.length,'');
  h+='<div class="card"><h2>بانتظار الاختبار</h2>'+(pend.length?tbl([
    {h:'الطالب',f:function(e){var s=D.sMap[e.studentId];return esc(s?s.name:'—');}},
    {h:'المعلم',f:function(e){return esc(ed_tName2(e.teacherId));}},
    {h:'المختبَر',f:function(e){return esc(ed_subjLabel(e.subjKey));}},
    {h:'علامة المعلم',n:1,f:function(e){return esc(e.score);}},
    {h:'',a:1,f:function(e){return '<button type="button" class="btn sm pri" data-act="nomOpen" data-id="'+esc(e.id)+'">اختبار</button>';}}
  ],pend)+'':'<p class="note">لا يوجد مرشَّحون حالياً.</p>')+'</div>';
  if(hist.length) h+='<div class="card"><h2>السجل</h2>'+tbl([
    {h:'الطالب',f:function(e){var s=D.sMap[e.studentId];return esc(s?s.name:'—');}},
    {h:'المختبَر',f:function(e){return esc((e.nom&&e.nom.info)||ed_subjLabel(e.subjKey));}},
    {h:'علامة المشرف',n:1,f:function(e){return esc(e.nom?e.nom.score:'—');}},
    {h:'النتيجة',f:function(e){return e.status==='redo'?'<span class="pill warn">إعادة</span>':'<span class="pill acc">ناجح</span>';}}
  ],hist)+'</div>';
  return h;
};
ACT.nomOpen=function(d){
  if(myLevel()<3) return;
  var e=(S.exams||[]).filter(function(x){return x.id===d.id;})[0]; if(!e) return;
  var st=D.sMap[e.studentId];
  M.push({title:'اختبار ترشيحي — '+(st?st.name:''),values:{info:ed_subjLabel(e.subjKey),date:today()},fields:[
    {k:'info',l:'معلومات الاختبار (المختبَر/اللجنة…)',req:1,full:1},
    {k:'date',l:'تاريخ الاختبار',t:'date',req:1},
    {k:'score',l:'علامة الاختبار (من 100)',t:'number',req:1,min:0,max:100,hint:'أقل من 80 = إعادة'},
    {k:'note',l:'ملاحظات (تصل للمعلم)',t:'textarea',full:1}
  ],submitLabel:'حفظ النتيجة',submit:function(x){
    var sc=Number(x.score);
    if(!(sc>=0&&sc<=100)) return 'العلامة بين 0 و100.';
    var redo=sc<80;
    if(redo&&!String(x.note||'').trim()) return 'اكتب ملاحظاتك للمعلم لإعادة الاختبار.';
    var nom={info:x.info,date:x.date,score:sc,note:String(x.note||'').trim(),by:ed_me(),byName:ed_meName(),ts:Date.now()};
    return Data.put('exams',e.id,Object.assign({},e,{status:redo?'redo':'passed',nom:nom,retaken:false}))
      .then(function(){
        if(redo){ toast('سُجّلت «إعادة» وأُرسلت ملاحظاتك للمعلم.'); return; }
        return ed_nomCert(e,nom).then(function(){ toast('نجح الطالب — أُنشئت له شهادة وأُرسلت إليه تلقائياً.'); },
          function(er){ toast('سُجّل النجاح لكن تعذّر إنشاء الشهادة: '+errMsg(er)); });
      });
  }});
};
var __ed_cn3=computeNotifs;
computeNotifs=function(){
  var out=__ed_cn3.apply(this,arguments);
  try{
    var role=myRole(),lvl=myLevel();
    function isRead(id){ return (S.notifications||[]).some(function(n){return n.id===id&&n.readAt;}); }
    if(role==='teacher'){
      var tid=myTeacherId();
      (S.exams||[]).filter(function(e){return e.src==='teacher'&&e.teacherId===tid&&e.status==='redo'&&!e.retaken;}).forEach(function(e){
        var id='nomr_'+e.id,st=D.sMap[e.studentId];
        out.unshift({id:id,kind:'إعادة',title:'إعادة الاختبار الترشيحي: '+(st?st.name:''),desc:(e.nom&&e.nom.note)||'',link:{act:'nav',v:'tExam'},date:today(),read:isRead(id)});
      });
    }else if(lvl>=3){
      (S.exams||[]).filter(function(e){return e.src==='teacher'&&e.status==='candidate';}).forEach(function(e){
        var id='nomc_'+e.id,st=D.sMap[e.studentId];
        out.unshift({id:id,kind:'ترشيح',title:'طالب مرشَّح للاختبار: '+(st?st.name:''),desc:ed_subjLabel(e.subjKey)+' · علامة المعلم '+e.score,link:{act:'nav',v:'nomExams'},date:today(),read:isRead(id)});
      });
    }
  }catch(e){ console.error('ed nom notifs',e); }
  return out;
};

/* ============================================================
   إخفاء عرض التقدم عن المعلمين والمشرفين (يبقى للطلاب)
   ============================================================ */
function ed_hideProgress(){
  if(ed_isStudentRole()) return;
  var main=document.getElementById('main'); if(!main) return;
  [].forEach.call(main.querySelectorAll('.card'),function(c){
    var pr=c.querySelector('.prow span');
    if(pr&&/التقدم العام/.test(pr.textContent)) c.remove();
  });
  [].forEach.call(main.querySelectorAll('table'),function(tb){
    var ths=[].slice.call(tb.querySelectorAll('thead th')),ix=-1;
    ths.forEach(function(th,i){ if(th.textContent.trim()==='التقدم') ix=i; });
    if(ix<0) return;
    [].forEach.call(tb.querySelectorAll('tr'),function(tr){ var cell=tr.children[ix]; if(cell) cell.remove(); });
  });
}
var __ed_render2=render;
render=function(){ var r=__ed_render2.apply(this,arguments); try{ ed_hideProgress(); }catch(e){ console.error('ed hide',e); } return r; };

/* ============================================================
   استيراد الدروس: أعمدة مرنة + اختيار الكتاب إن لم يوجد عمود له
   ============================================================ */
function ed_norm(h){
  return String(h==null?'':h).replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\s_\-:.]+/g,'').toLowerCase();
}
var ED_LH={
  book:['الكتاب','اسم الكتاب','book','bookname'],
  title:['عنوان الدرس','العنوان','الدرس','اسم الدرس','title','lesson','lesson title','عنوان'],
  order:['رقم الدرس','الترتيب','رقم','م','order','no','number','#'],
  from:['من صفحة','من','page from','pagefrom','from'],
  to:['إلى صفحة','الى صفحة','إلى','الى','page to','pageto','to'],
  obj:['الأهداف','أهداف','اهداف الدرس','أهداف الدرس','objectives','goals','الهدف']
};
function ed_col(keys,list){
  var want=list.map(ed_norm),hit='';
  keys.forEach(function(k){ if(!hit&&want.indexOf(ed_norm(k))>=0) hit=k; });
  return hit;
}
function ed_parseLessons(rows){
  var keys=Object.keys(rows[0]||{});
  var col={};
  Object.keys(ED_LH).forEach(function(k){col[k]=ed_col(keys,ED_LH[k]);});
  if(!col.title){ toast('لم أجد عمود عنوان الدرس. الأعمدة في ملفك: '+keys.join('، ')+'. سمِّ العمود «عنوان الدرس».'); return; }
  var items=[];
  rows.forEach(function(r,i){
    var title=String(r[col.title]==null?'':r[col.title]).trim(); if(!title) return;
    items.push({book:col.book?String(r[col.book]==null?'':r[col.book]).trim():'',order:col.order?num(r[col.order]):0,title:title,
      pageFrom:col.from?num(r[col.from]):0,pageTo:col.to?num(r[col.to]):0,objectives:col.obj?String(r[col.obj]==null?'':r[col.obj]):''});
  });
  if(!items.length){ toast('لا توجد صفوف فيها عنوان درس.'); return; }
  function finish(defBook){
    var byBook={};
    items.forEach(function(it,i){
      var bn=it.book||defBook; if(!bn) return;
      (byBook[bn]=byBook[bn]||[]).push({order:it.order||(byBook[bn].length+1),title:it.title,pageFrom:it.pageFrom,pageTo:it.pageTo,objectives:it.objectives});
    });
    var preview=Object.keys(byBook).map(function(bn){
      var book=S.books.filter(function(b){return b.name===bn;})[0];
      return {bookName:bn,matched:!!book,bookId:book?book.id:'',count:byBook[bn].length};
    });
    if(!preview.length){ toast('لم أستطع تحديد الكتاب لأي صف.'); return; }
    showLessonsPreview(byBook,preview);
  }
  if(col.book&&items.some(function(it){return it.book;})) { finish(''); return; }
  if(!S.books.length){ toast('أضف الكتاب أولاً ثم استورد دروسه.'); return; }
  if(S.books.length===1){ finish(S.books[0].name); return; }
  M.push({title:'لأي كتاب هذه الدروس؟ ('+items.length+' درساً)',values:{book:''},fields:[
    {k:'book',l:'الكتاب',t:'select',req:1,full:1,o:[['','اختر الكتاب…']].concat(S.books.map(function(b){return [b.name,b.name];}))}
  ],submitLabel:'متابعة',submit:function(x){ if(!x.book) return 'اختر الكتاب.'; setTimeout(function(){finish(x.book);},60); }});
}
parseLessonsExcel=function(rows){ ed_parseLessons(rows); };

/* فصل الملاحظات الخاصة للزيارات عن التقييمات العادية، وإخفاؤها عن المعلم والطالب */
var ed_lastTev=null;
var __ed_derive=derive;
derive=function(){
  try{
    if(S.tevals!==ed_lastTev){
      var all=S.tevals||[];
      var priv=all.filter(function(e){return e.kind==='visitPriv';});
      S.tevalsPriv=(myRole()==='teacher'||ed_isStudentRole())?[]:priv;
      S.tevals=all.filter(function(e){return e.kind!=='visitPriv';});
      ed_lastTev=S.tevals;
    }
  }catch(e){ console.error('ed derive',e); }
  return __ed_derive.apply(this,arguments);
};

/* رسائل الطالب عن اختبارات المعلم */
var __ed_cn4=computeNotifs;
computeNotifs=function(){
  var out=__ed_cn4.apply(this,arguments);
  try{
    if(!ed_isStudentRole()) return out;
    var sid=ed_sid(),now=Date.now();
    function isRead(id){ return (S.notifications||[]).some(function(n){return n.id===id&&n.readAt;}); }
    (S.exams||[]).filter(function(e){return e.src==='teacher'&&e.studentId===sid&&e.status!=='passed'&&(now-(e.ts||0))<14*86400000;}).forEach(function(e){
      var cand=e.status==='candidate',id=(cand?'cand_':'prep_')+e.id;
      out.unshift({id:id,kind:'اختبار',title:cand?'عليك الاختبار عند المشرف':'يرجى التحضير أكثر',desc:ed_subjLabel(e.subjKey),link:{act:'nav',v:'portal'},date:today(),read:isRead(id)});
    });
  }catch(e){ console.error('ed stu exam notifs',e); }
  return out;
};

/* ============================================================
   أنواع الحصص: اختيار أكثر من نوع، وتعديلها (مشرف المنطقة فما فوق)
   ============================================================ */
function ed_sessKeys(){ return Object.keys(SESS_TYPES).filter(function(k){return !SESS_TYPES[k].hidden;}); }
function ed_typesOf(x){ return (x&&x.types&&x.types.length)?x.types:[(x&&x.type)||'talqeen']; }
function ed_hasType(x,k){ return ed_typesOf(x).indexOf(k)>=0; }
function ed_hasBase(x,b){ return ed_typesOf(x).some(function(k){var t=SESS_TYPES[k]; return ((t&&t.base)||k)===b;}); }
function ed_sessNames(x){ return ed_typesOf(x).map(function(k){return (SESS_TYPES[k]&&SESS_TYPES[k].ar)||k;}).join(' + '); }
ACT.setSessionType=function(d){
  var st=S.ui.session; if(!st) return;
  var ts=ed_typesOf(st).slice(),i=ts.indexOf(d.t);
  if(i>=0){ if(ts.length>1) ts.splice(i,1); else { toast('يجب أن تبقى حصة واحدة على الأقل.'); return; } } else ts.push(d.t);
  st.types=ts; st.type=ts[0];
  if(!ed_hasBase(st,'fardi')){ st.recitations=[]; st.recStatus={}; }
  var hasBook=ed_hasBase(st,'manhaj')||ed_hasBase(st,'musahib');
  if(!hasBook){ st.bookId=''; st.lessonId=''; st.lessonOrder=0; }
  if(!hasBook&&!ed_hasBase(st,'talqeen')){ st.pageFrom=0; st.pageTo=0; st.creditToStudents=false; }
  render();
};
var ED_ST_ORIG=JSON.parse(JSON.stringify(SESS_TYPES));
function ed_applySessTypes(){
  var c=(S.settings&&S.settings.sessTypes)||{};
  Object.keys(SESS_TYPES).forEach(function(k){ if(!ED_ST_ORIG[k]) delete SESS_TYPES[k]; });
  Object.keys(ED_ST_ORIG).forEach(function(k){ SESS_TYPES[k]=Object.assign({},ED_ST_ORIG[k]); });
  var rn=c.rename||{};
  Object.keys(rn).forEach(function(k){ if(SESS_TYPES[k]){ if(rn[k].ar) SESS_TYPES[k].ar=rn[k].ar; if(rn[k].desc!=null) SESS_TYPES[k].desc=rn[k].desc; } });
  (c.custom||[]).forEach(function(t){ SESS_TYPES[t.key]={ar:t.ar,desc:t.desc||'',base:t.base||'talqeen'}; });
  (c.hidden||[]).forEach(function(k){ if(SESS_TYPES[k]) SESS_TYPES[k].hidden=true; });
}
var __ed_derive2=derive;
derive=function(){ try{ ed_applySessTypes(); }catch(e){ console.error('ed st',e); } return __ed_derive2.apply(this,arguments); };
var ED_BASES=[['talqeen','مثل التلقين (نطاق صفحات)'],['manhaj','مثل المنهج (كتاب + درس)'],['fardi','مثل المتابعة الفردية (تسميع لكل طالب)']];
function ed_sessTypesCard(){
  var h='<div class="card" id="sessTypesCard"><h2>أنواع الحصص</h2>'+
    '<p class="note">عدّل أسماء أنواع الحصص، أو أضف نوعاً جديداً، أو احذف نوعاً (يُخفى من الاختيار وتبقى الحصص القديمة كما هي). للمعلم أن يختار أكثر من نوع في الحصة الواحدة. متاحة لمشرف المنطقة فما فوق.</p><div class="cfg">';
  Object.keys(SESS_TYPES).forEach(function(k){
    var t=SESS_TYPES[k],hid=!!t.hidden;
    h+='<div class="fld" style="'+(hid?'opacity:.55':'')+'"><label>'+(t.base?'نوع مضاف':'نوع أساسي')+(hid?' — محذوف':'')+'</label>'+
      '<input data-st="'+esc(k)+':ar" maxlength="30" value="'+esc(t.ar)+'" aria-label="اسم النوع">'+
      '<input data-st="'+esc(k)+':desc" maxlength="60" value="'+esc(t.desc||'')+'" aria-label="وصف النوع" style="margin-top:6px">'+
      '<button type="button" class="btn sm" style="margin-top:6px" data-act="stToggle" data-k="'+esc(k)+'">'+(hid?'استعادة':'حذف')+'</button></div>';
  });
  h+='</div><h3 style="margin:14px 0 6px">إضافة نوع جديد</h3><div class="cfg">'+
    '<div class="fld"><label for="st_new_ar">الاسم</label><input id="st_new_ar" maxlength="30"></div>'+
    '<div class="fld"><label for="st_new_desc">الوصف</label><input id="st_new_desc" maxlength="60"></div>'+
    '<div class="fld"><label for="st_new_base">يعمل مثل</label><select id="st_new_base">'+ED_BASES.map(function(b){return '<option value="'+b[0]+'">'+b[1]+'</option>';}).join('')+'</select></div></div>'+
    '<div class="mact" style="margin-top:14px"><button type="button" class="btn" data-act="stAdd">إضافة النوع</button> <button type="button" class="btn pri" data-act="stSave">حفظ أنواع الحصص</button></div></div>';
  return h;
}
var __ed_vs4=VIEWS.set;
VIEWS.set=function(){
  var h=__ed_vs4.apply(this,arguments);
  if(myLevel()>=4&&myRole()!=='teacher') h+=ed_sessTypesCard();
  return h;
};
function ed_stCollect(){
  var cur=(S.settings&&S.settings.sessTypes)||{},rn={},custom=(cur.custom||[]).map(function(t){return Object.assign({},t);}),bad='';
  [].forEach.call(document.querySelectorAll('#sessTypesCard [data-st]'),function(el){
    var p=el.getAttribute('data-st').split(':'),k=p[0],f=p[1],v=String(el.value||'').trim();
    if(f==='ar'&&!v){ bad='اسم النوع لا يُترك فارغاً.'; return; }
    var cu=custom.filter(function(t){return t.key===k;})[0];
    if(cu){ if(f==='ar') cu.ar=v; else cu.desc=v; }
    else if(ED_ST_ORIG[k]){ rn[k]=rn[k]||{}; if(f==='ar') rn[k].ar=v; else rn[k].desc=v; }
  });
  return {err:bad,val:{rename:rn,hidden:(cur.hidden||[]).slice(),custom:custom}};
}
function ed_stSave(val,msg){
  return saveSettings({sessTypes:val}).then(function(){ ed_applySessTypes(); toast(msg); render(); },function(e){ toast(errMsg(e)); });
}
ACT.stSave=function(){ if(myLevel()<4){ toast('لمشرف المنطقة فما فوق.'); return; } var c=ed_stCollect(); if(c.err){ toast(c.err); return; } ed_stSave(c.val,'حُفظت أنواع الحصص'); };
ACT.stToggle=function(d){
  if(myLevel()<4){ toast('لمشرف المنطقة فما فوق.'); return; }
  var c=ed_stCollect(); if(c.err){ toast(c.err); return; }
  var h=c.val.hidden,i=h.indexOf(d.k);
  if(i>=0) h.splice(i,1);
  else{
    var left=Object.keys(SESS_TYPES).filter(function(k){return h.indexOf(k)<0&&k!==d.k;}).length;
    if(!left){ toast('يجب أن يبقى نوع واحد على الأقل.'); return; }
    h.push(d.k);
  }
  ed_stSave(c.val,i>=0?'استُعيد النوع':'حُذف النوع من الاختيار');
};
ACT.stAdd=function(){
  if(myLevel()<4){ toast('لمشرف المنطقة فما فوق.'); return; }
  var ar=String((document.getElementById('st_new_ar')||{}).value||'').trim();
  if(!ar){ toast('اكتب اسم النوع.'); return; }
  if(Object.keys(SESS_TYPES).some(function(k){return SESS_TYPES[k].ar===ar;})){ toast('يوجد نوع بهذا الاسم.'); return; }
  var c=ed_stCollect(); if(c.err){ toast(c.err); return; }
  c.val.custom.push({key:'c'+Date.now().toString(36),ar:ar,desc:String((document.getElementById('st_new_desc')||{}).value||'').trim(),base:(document.getElementById('st_new_base')||{}).value||'talqeen'});
  ed_stSave(c.val,'أُضيف النوع «'+ar+'»');
};

/* شهادة تلقائية عند نجاح الطالب في الاختبار الترشيحي عند المشرف */
function ed_nomCert(exam,nom){
  var key='nom_'+exam.id,old=S.certificates.filter(function(c){return c.kind===ED_QEXAM&&c.examKey===key;})[0];
  var id=old?old.id:'qn_'+exam.id,cn=old?old.certNo:nextCert();
  var doc=Object.assign({},old||{},{kind:ED_QEXAM,recipientType:'student',recipientId:exam.studentId,date:nom.date||today(),certNo:cn,
    examKey:key,subject:nom.info||exam.subject||'',examType:'ترشيحي',score:nom.score,max:100,pct:Math.round(nom.score),auto:true,
    signer:nom.byName||'',signerRole:(exIsMe()?'المختبر':'المشرف')});
  return Data.put('certificates',id,doc);
}


