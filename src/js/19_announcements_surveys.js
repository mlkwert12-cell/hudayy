/* ============================================================
   الإعلانات (نص + صور/فيديو + مشاركة) والاستبيانات (أسئلة إلزامية عند فتح التطبيق)
   - الإعلان: من مشرف المركز فما فوق.   - الاستبيان: من مدير المنطقة فما فوق.
   - المرسل يحدد: النطاق + الفئات + المدة.
   ============================================================ */
(function(){
  var AUD=[['student','الطلاب'],['parent','أولياء الأمور'],['teacher','المعلمون'],['sup','المشرفون والمدراء']];
  var UNITS=[['d','يوم',1],['w','أسبوع',7],['m','شهر',30]];
  var BUCKET='ann-media', MAX_VIDEO=30*1024*1024, MAX_IMG_IN=25*1024*1024, MAX_FILES=4;
  function audLabel(k){var r=AUD.filter(function(a){return a[0]===k;})[0];return r?r[1]:k;}
  function myUid(){return SB.user?SB.user.id:'local';}
  function audKeyOf(role){
    if(role==='student')return 'student';
    if(role==='parent')return 'parent';
    if(role==='teacher'||role==='staff')return 'teacher';
    if(role==='am'||role==='rm'||role==='cs')return 'sup';
    return '';
  }
  function safeUrl(u){u=String(u||'').trim();return /^https?:\/\/[^\s]+$/i.test(u)?u:'';}
  function listOf(c){return (RAW&&RAW[c]&&RAW[c].length)?RAW[c]:(S[c]||[]);}
  function homeFor(role,me,enr){
    var C={},Rg={},D={},cm={},rm={};
    listOf('centers').forEach(function(c){cm[c.id]=c;});
    listOf('regions').forEach(function(r){rm[r.id]=r;});
    function upReg(rid){ if(!rid)return; Rg[rid]=1; var r=rm[rid]; if(r&&r.deptId)D[r.deptId]=1; }
    function upCen(cid){ if(!cid)return; C[cid]=1; var c=cm[cid]; if(c)upReg(c.regionId); }
    me=me||{};
    if(role==='student'||role==='parent'){ (enr||[]).forEach(function(e){upCen(e.centerId);}); }
    else if(role==='teacher'||role==='staff'||role==='cs'){ upCen(me.centerId); }
    else if(role==='rm'){ upReg(me.regionId); if(me.deptId)D[me.deptId]=1; }
    else if(role==='am'){ if(me.deptId)D[me.deptId]=1; }
    return {C:C,Rg:Rg,D:D};
  }
  function visibleTo(a,role,home){
    var k=audKeyOf(role); if(!k)return false;
    if(!a||!a.aud||a.aud.indexOf(k)<0)return false;
    var sc=a.scope||{level:'all'};
    if(sc.level==='all')return true;
    if(sc.level==='dept')return !!home.D[sc.id];
    if(sc.level==='region')return !!home.Rg[sc.id];
    if(sc.level==='center')return !!home.C[sc.id];
    return false;
  }
  window.__annHomeFor=homeFor; window.__annVisible=visibleTo;
  function myHome(){return homeFor(myRole(),S.me,S.enrollments);}
  function isActive(a){return (a.expiresAt||0)>Date.now();}
  function isPoll(a){return a&&a.kind==='poll';}
  function received(){
    var role=myRole(),h=myHome(),me=myUid();
    return (S.announcements||[]).filter(function(a){return !isPoll(a)&&isActive(a)&&a.createdBy!==me&&visibleTo(a,role,h);})
      .sort(function(a,b){return (b.pinned?1:0)-(a.pinned?1:0)||(b.createdAt||0)-(a.createdAt||0);});
  }
  function leftText(ms){
    var t=(ms||0)-Date.now(); if(t<=0)return 'منتهٍ';
    var h=Math.floor(t/3600000); if(h<1)return 'ينتهي خلال أقل من ساعة';
    if(h<24)return 'ينتهي بعد '+h+' ساعة';
    var d=Math.ceil(t/86400000); return 'ينتهي بعد '+d+' '+(d===1?'يوم':d===2?'يومين':d<=10?'أيام':'يوماً');
  }
  function dateText(ts){try{return new Date(ts||0).toISOString().slice(0,10);}catch(e){return '';}}
  function dismissed(){try{return JSON.parse(localStorage.getItem('hb_ann_dis')||'[]');}catch(e){return [];}}
  function dismiss(id){try{var l=dismissed();if(l.indexOf(id)<0)l.push(id);localStorage.setItem('hb_ann_dis',JSON.stringify(l.slice(-200)));}catch(e){}}
  function canManage(a){return a.createdBy===myUid()||myLevel()>=6;}
  function storageOk(){return S.mode==='shared'&&SB.client&&SB.client.storage;}
  function el(id){return document.getElementById(id);}
  function val(id){var e=el(id);return e?e.value:'';}
  function pluralDays(n){return n===1?'يوم':n===2?'يومان':n<=10?n+' أيام':n+' يوماً';}

  /* ---------- الوسائط (صور/فيديو) على Supabase Storage ---------- */
  function shrinkImage(file){
    return new Promise(function(res){
      if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||!window.URL||!document.createElement('canvas').getContext){res(file);return;}
      var img=new Image(),u=URL.createObjectURL(file);
      img.onload=function(){
        try{
          var w=img.naturalWidth,h=img.naturalHeight,m=1600,k=Math.min(1,m/Math.max(w,h));
          var c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
          c.getContext('2d').drawImage(img,0,0,c.width,c.height);
          c.toBlob(function(b){URL.revokeObjectURL(u);res(b&&b.size<file.size?b:file);},'image/jpeg',0.82);
        }catch(e){URL.revokeObjectURL(u);res(file);}
      };
      img.onerror=function(){URL.revokeObjectURL(u);res(file);};
      img.src=u;
    });
  }
  function extOf(f,blob){
    var t=(blob&&blob.type)||f.type||'';
    if(/jpeg/.test(t))return 'jpg'; if(/png/.test(t))return 'png'; if(/webp/.test(t))return 'webp'; if(/gif/.test(t))return 'gif';
    if(/mp4/.test(t))return 'mp4'; if(/webm/.test(t))return 'webm'; if(/quicktime/.test(t))return 'mov';
    var m=/\.([a-z0-9]{2,4})$/i.exec(f.name||''); return m?m[1].toLowerCase():'bin';
  }
  function uploadAll(files,progress){
    var out=[],i=0;
    function next(){
      if(i>=files.length)return Promise.resolve(out);
      var f=files[i++],isVid=/^video\//i.test(f.type),isImg=/^image\//i.test(f.type);
      if(!isVid&&!isImg)return Promise.reject(new Error('نوع غير مدعوم: '+f.name));
      if(isVid&&f.size>MAX_VIDEO)return Promise.reject(new Error('الفيديو «'+f.name+'» أكبر من '+Math.round(MAX_VIDEO/1048576)+' ميغابايت. اختصره أو ضع رابط يوتيوب في خانة الرابط.'));
      if(isImg&&f.size>MAX_IMG_IN)return Promise.reject(new Error('الصورة «'+f.name+'» كبيرة جداً.'));
      if(progress)progress('جارٍ رفع '+i+' من '+files.length+'…');
      return Promise.resolve(f).then(function(b){  /* الصورة تُرفع كما هي دون أي تصغير أو إعادة ضغط */
        var path=myUid()+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)+'.'+extOf(f,b);
        return SB.client.storage.from(BUCKET).upload(path,b,{contentType:b.type||f.type,cacheControl:'31536000',upsert:false}).then(function(r){
          if(r.error)throw new Error('تعذّر الرفع: '+(r.error.message||r.error));
          var u=SB.client.storage.from(BUCKET).getPublicUrl(path);
          out.push({type:isImg?'image':'video',path:path,url:u.data.publicUrl,size:b.size||f.size,name:String(f.name||'').slice(0,80)});
        });
      }).then(next);
    }
    return next();
  }
  function removeMedia(list){
    var paths=(list||[]).map(function(m){return m.path;}).filter(Boolean);
    if(!paths.length||!storageOk())return Promise.resolve();
    return SB.client.storage.from(BUCKET).remove(paths).then(function(){},function(){});
  }
  function seenList(){try{return JSON.parse(localStorage.getItem('hb_ann_seen')||'[]');}catch(e){return [];}}
  function markSeen(id){try{var l=seenList();if(l.indexOf(id)<0){l.push(id);localStorage.setItem('hb_ann_seen',JSON.stringify(l.slice(-300)));}}catch(e){}}
  function isNew(a){return seenList().indexOf(a.id)<0;}
  function mediaOf(a){return (a.media||[]).filter(function(m){return safeUrl(m.url);});}
  function liveList(){var dis=dismissed();return received().filter(function(a){return dis.indexOf(a.id)<0;});}
  function initial(n){n=String(n||'').trim();return n?n.charAt(0):'؟';}
  /* الصورة تُعرض كاملة بنسبتها الأصلية دون قصّ ولا تعديل (contain) فوق خلفية ضبابية من الصورة نفسها */
  function heroHtml(a,m,i){
    if(m.type==='video')return '<div class="ann-hero ann-vid"><video controls preload="metadata" playsinline src="'+esc(m.url)+'"></video></div>';
    return '<button type="button" class="ann-hero" data-act="annView" data-id="'+esc(a.id)+'" data-i="'+i+'" aria-label="عرض الصورة كاملة">'+
      '<img class="ann-bgimg" alt="" aria-hidden="true" loading="lazy" src="'+esc(m.url)+'">'+
      '<img class="ann-img" alt="'+esc(a.title||'')+'" loading="lazy" src="'+esc(m.url)+'"></button>';
  }
  function mediaHtml(a){
    var ms=mediaOf(a); if(!ms.length)return '';
    return '<div class="ann-gal'+(ms.length>1?' multi':'')+'">'+ms.map(function(m,i){
      return '<div class="ann-slide">'+heroHtml(a,m,i)+(ms.length>1?'<span class="ann-cnt">'+(i+1)+' / '+ms.length+'</span>':'')+'</div>';
    }).join('')+'</div>';
  }


  /* ---------- المشاركة ---------- */
  function appUrl(){return String(location.href).split('#')[0].split('?')[0];}
  function shareText(a){
    var p=[a.title||''];
    if(a.body)p.push(a.body);
    var lk=safeUrl(a.link); if(lk)p.push(lk);
    (a.media||[]).forEach(function(m){if(safeUrl(m.url))p.push(m.url);});
    p.push('— '+((S.settings&&S.settings.institution)||brandApp()));
    if(/^https?:/i.test(appUrl()))p.push(appUrl());
    return p.join('\n');
  }
  ACT.annShare=function(d){
    var a=(S.announcements||[]).filter(function(x){return x.id===d.id;})[0]; if(!a)return;
    var txt=shareText(a);
    if(navigator.share){ navigator.share({title:a.title||'',text:txt}).catch(function(){}); return; }
    M.push({title:'مشاركة الإعلان',body:function(){
      return '<div class="mact" style="flex-wrap:wrap">'+
        '<a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(txt)+'">واتساب</a>'+
        '<a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url='+encodeURIComponent(appUrl())+'&text='+encodeURIComponent(txt)+'">تيليجرام</a>'+
        '<button type="button" class="btn" data-act="annCopy" data-id="'+esc(a.id)+'">نسخ النص</button></div>';
    }});
  };
  ACT.annCopy=function(d){
    var a=(S.announcements||[]).filter(function(x){return x.id===d.id;})[0]; if(!a)return;
    var t=shareText(a);
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('تم النسخ');},function(){
      var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();
      try{document.execCommand('copy');toast('تم النسخ');}catch(e){toast('تعذّر النسخ');}ta.remove();
    });
  };

  /* ---------- عرض إعلان (بطاقة احترافية) ---------- */
  function itemHtml(a,opts){
    opts=opts||{};
    var sv=a.kind==='survey',lk=safeUrl(a.link),nw=isNew(a)&&opts.dismiss!==2;
    return '<article class="ann-item ann-pro'+(sv?' ann-sv':'')+(a.pinned?' ann-pin':'')+'">'+
      mediaHtml(a)+
      '<div class="ann-main">'+
        '<div class="ann-chips">'+
          (nw?'<span class="ann-chip new">جديد</span>':'')+
          (a.pinned?'<span class="ann-chip pin">مثبّت</span>':'')+
          '<span class="ann-chip">'+(sv?'استبيان':'إعلان')+'</span>'+
          '<span class="ann-left">'+esc(leftText(a.expiresAt))+'</span>'+
          (opts.dismiss?'<button type="button" class="ann-x" data-act="annDismiss" data-id="'+esc(a.id)+'" aria-label="إخفاء">×</button>':'')+
        '</div>'+
        '<h3 class="ann-title"><button type="button" data-act="annView" data-id="'+esc(a.id)+'" data-i="0">'+esc(a.title||'')+'</button></h3>'+
        (a.body?'<div class="ann-body ann-clamp">'+esc(a.body)+'</div>':'')+
        '<div class="btns ann-act">'+
          '<button type="button" class="btn sm pri" data-act="annView" data-id="'+esc(a.id)+'" data-i="0">عرض كامل</button>'+
          (lk?'<a class="btn sm" href="'+esc(lk)+'" target="_blank" rel="noopener noreferrer">'+(sv?'فتح الاستبيان':'فتح الرابط')+'</a>':'')+
          '<button type="button" class="btn sm" data-act="annShare" data-id="'+esc(a.id)+'">مشاركة</button>'+
        '</div>'+
        '<div class="ann-by"><span class="ann-av">'+esc(initial(a.byName))+'</span><small class="ann-meta">'+esc(a.byName||'')+(a.byRole?' · '+esc(a.byRole):'')+' · '+esc(dateText(a.createdAt))+'</small></div>'+
      '</div></article>';
  }
  /* شريط أفقي على الصفحة الرئيسية: بطاقات تُمرَّر جانبياً، الصورة كاملة */
  function banner(isStu){
    var l=liveList();
    if(!l.length)return '';
    var more=l.length>6;
    return '<div class="card ann-card ann-home"><div class="mh2"><h2>الإعلانات <span class="pill acc">'+l.length+'</span></h2>'+
      (isStu?'':'<div class="btns"><button type="button" class="btn sm" data-act="nav" data-v="ann">لوحة الإعلانات</button></div>')+'</div>'+
      '<div class="ann-rail">'+l.slice(0,6).map(function(a){return itemHtml(a,{dismiss:1});}).join('')+'</div>'+
      (more&&!isStu?'<p class="note">و'+(l.length-6)+' إعلانات أخرى في لوحة الإعلانات.</p>':'')+'</div>';
  }

  /* ---------- لوحة الإعلانات ---------- */
  function statTile(n,l,k){return '<div class="ann-stat'+(k?' '+k:'')+'"><b>'+n+'</b><span>'+esc(l)+'</span></div>';}
  VIEWS.ann=function(){
    var lvl=myLevel(),canSend=lvl>=3,tab=S.ui.annTab||'in';
    if(tab==='out'&&!canSend)tab='in';
    var btns=canSend?'<button type="button" class="btn pri" data-act="annNew">إعلان جديد</button>':'';
    var h=vh('لوحة الإعلانات',canSend?'أرسل إعلاناً (نص أو صورة أو فيديو) وحدّد من يصله ومدة ظهوره':'الإعلانات الموجّهة إليك',btns);
    var inb=received(), me=myUid(), now=Date.now();
    var outAll=(S.announcements||[]).filter(function(a){return !isPoll(a)&&(lvl>=6||a.createdBy===me);});
    if(canSend){
      h+='<div class="ann-tabs"><button type="button" class="btn'+(tab==='in'?' pri':'')+'" data-act="annTab" data-k="in">الواردة <span class="pill">'+inb.length+'</span></button>'+
        '<button type="button" class="btn'+(tab==='out'?' pri':'')+'" data-act="annTab" data-k="out">'+(lvl>=6?'كل الإعلانات':'ما أرسلته')+' <span class="pill">'+outAll.length+'</span></button></div>';
    }
    if(tab==='in'){
      var q=String(S.ui.annQ||'').trim().toLowerCase(), f=S.ui.annF||'all';
      var l=inb.filter(function(a){
        if(f==='new'&&!isNew(a))return false;
        if(f==='media'&&!mediaOf(a).length)return false;
        if(q&&((a.title||'')+' '+(a.body||'')+' '+(a.byName||'')).toLowerCase().indexOf(q)<0)return false;
        return true;
      });
      var nNew=inb.filter(isNew).length;
      h+='<div class="ann-stats">'+statTile(inb.length,'إعلان نشط')+statTile(nNew,'غير مقروء',nNew?'hot':'')+statTile(inb.filter(function(a){return mediaOf(a).length;}).length,'بصور أو فيديو')+'</div>';
      h+='<div class="ann-tools"><input id="annQ" type="search" placeholder="ابحث في الإعلانات…" value="'+esc(S.ui.annQ||'')+'" aria-label="بحث">'+
        [['all','الكل'],['new','الجديد'],['media','بوسائط']].map(function(x){return '<button type="button" class="btn sm'+(f===x[0]?' pri':'')+'" data-act="annF" data-k="'+x[0]+'">'+x[1]+'</button>';}).join('')+'</div>';
      return h+(l.length?'<div class="ann-grid">'+l.map(function(a){return itemHtml(a);}).join('')+'</div>':'<div class="card">'+emptyBox(inb.length?'لا نتائج مطابقة':'لا توجد إعلانات حالياً')+'</div>');
    }
    var rows=outAll.sort(function(a,b){return (b.pinned?1:0)-(a.pinned?1:0)||(b.createdAt||0)-(a.createdAt||0);});
    var act=rows.filter(isActive), soon=act.filter(function(a){return (a.expiresAt||0)-now<86400000;});
    var expired=rows.filter(function(a){return !isActive(a)&&canManage(a);}).length;
    h+='<div class="ann-stats">'+statTile(act.length,'نشط')+statTile(soon.length,'ينتهي خلال 24 ساعة',soon.length?'hot':'')+statTile(rows.length-act.length,'منتهٍ')+'</div>';
    return h+(expired?'<div class="btns" style="margin-bottom:8px"><button type="button" class="btn sm" data-act="annPurge">حذف المنتهية ('+expired+') وملفاتها</button></div>':'')+
    '<div class="card">'+(rows.length?tbl([
      {h:'الإعلان',f:function(a){
        var im=mediaOf(a).filter(function(m){return m.type!=='video';})[0];
        return '<div class="ann-row">'+(im?'<img class="ann-th" alt="" loading="lazy" src="'+esc(im.url)+'">':'<span class="ann-th ann-th0">'+ico('bell')+'</span>')+
          '<div><b>'+(a.pinned?'📌 ':'')+esc(a.title||'')+'</b>'+((a.media||[]).length?' <small>📎'+a.media.length+'</small>':'')+(lvl>=6?'<small style="display:block;color:var(--ink-2)">'+esc(a.byName||'')+'</small>':'')+'</div></div>';}},
      {h:'المستلمون',f:function(a){return esc((a.aud||[]).map(audLabel).join('، '));}},
      {h:'النطاق',f:function(a){return esc((a.scope&&a.scope.label)||'');}},
      {h:'المدة',f:function(a){return isActive(a)?'<span class="pill acc">'+esc(leftText(a.expiresAt))+'</span>':'<span class="pill">منتهٍ</span>';}},
      {h:'',a:1,f:function(a){
        var v='<button type="button" class="btn sm" data-act="annView" data-id="'+esc(a.id)+'" data-i="0">عرض</button>';
        if(!canManage(a))return '<div class="btns">'+v+'</div>';
        return '<div class="btns">'+v+
          '<button type="button" class="btn sm" data-act="annPin" data-id="'+esc(a.id)+'">'+(a.pinned?'إلغاء التثبيت':'تثبيت')+'</button>'+
          (isActive(a)?'<button type="button" class="btn sm" data-act="annEnd" data-id="'+esc(a.id)+'">إنهاء الآن</button>':'')+
          '<button type="button" class="btn sm" data-act="annExtend" data-id="'+esc(a.id)+'">تمديد أسبوع</button>'+
          '<button type="button" class="btn sm" data-act="annDel" data-id="'+esc(a.id)+'">حذف</button></div>';}}
    ],rows):emptyBox('لم ترسل أي إعلان بعد','اضغط «إعلان جديد» للبدء.'))+'</div>';
  };
  ACT.annF=function(d){S.ui.annF=d.k;render();};
  ACT.annPin=function(d){var a=find('announcements',d.id); if(!a)return; put(a,{pinned:!a.pinned},a.pinned?'أُلغي التثبيت':'تم التثبيت');};
  document.addEventListener('input',function(ev){
    if(ev.target&&ev.target.id==='annQ'){S.ui.annQ=ev.target.value;render();}
  });
  /* معاينة الملفات المختارة قبل الإرسال (الصورة تُرفع كما هي دون تغيير) */
  document.addEventListener('change',function(ev){
    var t=ev.target; if(!t||t.id!=='ann_files')return;
    var box=el('ann_prev'); if(!box)return;
    var fs=Array.prototype.slice.call(t.files||[]);
    box.innerHTML=fs.map(function(f){
      var img=/^image\//i.test(f.type);
      var u=img&&window.URL?URL.createObjectURL(f):'';
      return '<div class="ann-pv">'+(u?'<img alt="" src="'+u+'">':'<span class="ann-pv0">▶</span>')+'<small>'+esc(String(f.name||'').slice(0,26))+' · '+Math.max(1,Math.round(f.size/1024))+' ك.ب</small></div>';
    }).join('');
  });

  /* ---------- عارض ملء الشاشة: الصورة بحجم الشاشة كاملة بنسبتها دون قصّ، تكبير بنقرتين، تنقّل بين الصور والإعلانات ---------- */
  var VW=null;
  function dirSign(){try{return getComputedStyle(document.documentElement).direction==='rtl'?-1:1;}catch(e){return -1;}}
  function annById(id){return (S.announcements||[]).filter(function(x){return x.id===id;})[0];}
  function openViewer(id,mi){
    var a=annById(id); if(!a)return;
    closeViewer(true);
    var L=liveList(),ai=-1,i;
    for(i=0;i<L.length;i++)if(L[i].id===id)ai=i;
    if(ai<0){L=[a];ai=0;}
    VW={L:L,ai:ai,mi:mi||0,opener:document.activeElement,tap:0,tt:0};
    var o=document.createElement('div'); o.id='annViewer'; o.className='av'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label','عرض الإعلان');
    document.body.appendChild(o); document.documentElement.classList.add('av-lock');
    document.addEventListener('keydown',vKey,true);
    drawViewer();
  }
  function closeViewer(silent){
    var o=el('annViewer'); if(o)o.remove();
    document.documentElement.classList.remove('av-lock');
    document.removeEventListener('keydown',vKey,true);
    var op=VW&&VW.opener; VW=null;
    if(!silent&&op&&op.focus)try{op.focus();}catch(e){}
  }
  function vKey(ev){
    if(!VW)return;
    if(ev.key==='Escape'){ev.preventDefault();closeViewer();}
    else if(ev.key==='ArrowLeft'){ev.preventDefault();vMedia(dirSign());}
    else if(ev.key==='ArrowRight'){ev.preventDefault();vMedia(-dirSign());}
  }
  function vMedia(step){
    var t=el('av_track'); if(!t)return;
    t.scrollBy({left:step*t.clientWidth*(-dirSign()),behavior:'smooth'});
  }
  function drawViewer(){
    var o=el('annViewer'); if(!o||!VW)return;
    var a=VW.L[VW.ai],ms=mediaOf(a),lk=safeUrl(a.link),sv=a.kind==='survey';
    markSeen(a.id);
    var slides=ms.length?ms.map(function(m){
      return m.type==='video'
        ?'<div class="av-slide"><video controls playsinline preload="metadata" src="'+esc(m.url)+'"></video></div>'
        :'<div class="av-slide"><div class="av-pan"><img class="av-img" alt="'+esc(a.title||'')+'" draggable="false" src="'+esc(m.url)+'"></div></div>';
    }).join(''):'<div class="av-slide av-textonly"><div class="av-textcard"><h2>'+esc(a.title||'')+'</h2>'+(a.body?'<div class="ann-body">'+esc(a.body)+'</div>':'')+'</div></div>';
    o.innerHTML=
      '<div class="av-top"><button type="button" class="av-btn" data-act="annVClose" aria-label="إغلاق">×</button>'+
        '<span class="av-count" id="av_cnt"></span><span class="av-sp"></span>'+
        '<button type="button" class="av-btn" data-act="annVZoom" aria-label="تكبير">🔍</button>'+
        '<button type="button" class="av-btn txt" data-act="annShare" data-id="'+esc(a.id)+'">مشاركة</button></div>'+
      '<div class="av-track" id="av_track">'+slides+'</div>'+
      (ms.length>1?'<button type="button" class="av-nav r" data-act="annVMedia" data-s="1" aria-label="السابق">›</button><button type="button" class="av-nav l" data-act="annVMedia" data-s="-1" aria-label="التالي">‹</button>':'')+
      '<div class="av-cap" id="av_cap">'+
        (ms.length?'<h2 class="av-title">'+esc(a.title||'')+'</h2>'+(a.body?'<div class="ann-body av-body" id="av_body">'+esc(a.body)+'</div><button type="button" class="av-more" id="av_more" data-act="annVMore">المزيد</button>':''):'')+
        (lk?'<a class="btn pri sm" href="'+esc(lk)+'" target="_blank" rel="noopener noreferrer">'+(sv?'فتح الاستبيان':'فتح الرابط')+'</a>':'')+
        '<div class="av-meta">'+esc(a.byName||'')+(a.byRole?' · '+esc(a.byRole):'')+' · '+esc(dateText(a.createdAt))+' · '+esc(leftText(a.expiresAt))+'</div>'+
        (VW.L.length>1?'<div class="av-ann"><button type="button" data-act="annVAnn" data-s="-1">› السابق</button><span>إعلان '+(VW.ai+1)+' من '+VW.L.length+'</span><button type="button" data-act="annVAnn" data-s="1">التالي ‹</button></div>':'')+
      '</div>';
    var t=el('av_track'),cnt=el('av_cnt');
    function upd(){
      if(!t||!cnt)return;
      var n=ms.length||1,i=Math.min(n-1,Math.round(Math.abs(t.scrollLeft)/Math.max(1,t.clientWidth)));
      cnt.textContent=n>1?('صورة '+(i+1)+' من '+n):'';
      VW.mi=i;
    }
    if(t){
      t.addEventListener('scroll',upd,{passive:true});
      var sl=t.children[Math.min(VW.mi||0,t.children.length-1)];
      if(sl)requestAnimationFrame(function(){try{sl.scrollIntoView({inline:'center',block:'nearest'});}catch(e){} upd();});
      t.addEventListener('click',function(ev){
        var im=ev.target.closest&&ev.target.closest('.av-img'); if(!im)return;
        var now=Date.now();
        if(now-VW.tap<300){clearTimeout(VW.tt);var p=im.closest('.av-pan');p.classList.toggle('zoom');VW.tap=0;return;}
        VW.tap=now; VW.tt=setTimeout(function(){o.classList.toggle('av-hide');},300);
      });
    }
    var sy=0,sx=0,dy=0,drag=false;
    o.addEventListener('touchstart',function(ev){
      var tg=ev.target; drag=false;
      if(ev.touches.length!==1||(tg.closest&&(tg.closest('.av-pan.zoom')||tg.closest('.av-cap')||tg.closest('video'))))return;
      sy=ev.touches[0].clientY; sx=ev.touches[0].clientX; dy=0; drag=true;
    },{passive:true});
    o.addEventListener('touchmove',function(ev){
      if(!drag)return;
      var y=ev.touches[0].clientY-sy,x=ev.touches[0].clientX-sx;
      if(Math.abs(y)<Math.abs(x)&&dy===0){drag=false;return;}
      dy=Math.max(0,y); o.style.transform='translateY('+dy+'px)'; o.style.opacity=String(Math.max(.3,1-dy/500));
    },{passive:true});
    o.addEventListener('touchend',function(){
      if(!drag)return; drag=false;
      if(dy>110){closeViewer();return;}
      o.style.transform=''; o.style.opacity='';
    });
    var cb=o.querySelector('.av-btn'); if(cb)try{cb.focus();}catch(e){}
    var bd=el('av_body'),mr=el('av_more'); if(bd&&mr&&bd.scrollHeight<=bd.clientHeight+2)mr.hidden=true;
  }
  ACT.annView=function(d){openViewer(d.id,Number(d.i)||0);};
  ACT.annVClose=function(){closeViewer();};
  ACT.annVZoom=function(){
    var t=el('av_track'); if(!t||!VW)return;
    var sl=t.children[Math.min(VW.mi||0,t.children.length-1)], pan=sl&&sl.querySelector('.av-pan');
    if(pan)pan.classList.toggle('zoom');
  };
  ACT.annVMedia=function(d){vMedia(Number(d.s)||1);};
  ACT.annVMore=function(){var b=el('av_body'),m=el('av_more');if(!b)return;var ex=b.classList.toggle('open');if(m)m.textContent=ex?'أقل':'المزيد';};
  ACT.annVAnn=function(d){
    if(!VW)return; var n=VW.L.length;
    VW.ai=(VW.ai+(Number(d.s)||1)+n)%n; VW.mi=0; drawViewer();
  };

  /* ---------- شريط الإعلانات داخل القائمة السفلية ---------- */
  var STRIP_I=0;
  function stripInner(a,n){
    var im=mediaOf(a).filter(function(m){return m.type!=='video';})[0];
    return '<button type="button" class="tb-ann-main" data-act="annStrip" aria-label="عرض الإعلان">'+
      (im?'<img class="tb-ann-th" alt="" src="'+esc(im.url)+'">':'<span class="tb-ann-ic">'+ico('bell')+'</span>')+
      '<span class="tb-ann-t">'+esc(a.title||'')+'</span>'+(isNew(a)?'<i class="tb-ann-dot" aria-label="جديد"></i>':'')+
      (n>1?'<span class="tb-ann-n">'+(STRIP_I+1)+'/'+n+'</span>':'')+'</button>'+(n>1?'<i class="tb-ann-bar"></i>':'')+
      (myLevel()>=2?'<button type="button" class="tb-ann-all" data-act="nav" data-v="ann" aria-label="لوحة الإعلانات">›</button>':'');
  }
  window.__annStrip=function(){
    var L; try{L=liveList();}catch(e){return '';}
    if(!L.length)return '';
    STRIP_I=STRIP_I%L.length;
    return '<div class="tb-ann" id="tbAnn">'+stripInner(L[STRIP_I],L.length)+'</div>';
  };
  /* renderNav يُعاد تعريفه في أجزاء لاحقة، لذا يُركَّب الشريط بعد آخر تعريف */
  var __ann_rn=renderNav;
  renderNav=function(){
    __ann_rn.apply(this,arguments);
    try{
      var tb=el('tabbar'); if(!tb)return;
      var old=el('tbAnn'); if(old)old.remove();
      var s=window.__annStrip(); tb.classList.toggle('has-ann',!!s); document.body.classList.toggle('tab-ann',!!s);
      if(s)tb.insertAdjacentHTML('afterbegin',s);
    }catch(e){ console.error('ann strip',e); }
  };
  ACT.annStrip=function(){var L=liveList(); if(L.length)openViewer(L[STRIP_I%L.length].id,0);};
  setInterval(function(){
    try{
      if(document.hidden||VW)return;
      var s=el('tbAnn'); if(!s)return;
      var L=liveList(); if(L.length<2)return;
      STRIP_I=(STRIP_I+1)%L.length;
      s.classList.add('swap');
      setTimeout(function(){var s2=el('tbAnn'); if(s2){s2.innerHTML=stripInner(L[STRIP_I],L.length);s2.classList.remove('swap');}},200);
    }catch(e){}
  },6000);

  /* ---------- النطاقات المسموحة للمرسل ---------- */
  function scopeOptions(){
    var role=myRole(),me=S.me||{},g=[];
    function nm(x){return (x&&x.name)||'—';}
    var depts=S.depts||[],regions=S.regions||[],centers=S.centers||[];
    if(role==='gm'||role==='admin'){
      g.push({h:'الجميع',o:[['all|','جميع المستخدمين في كل الإدارات']]});
      if(depts.length)g.push({h:'إدارة كاملة',o:depts.map(function(d){return ['dept|'+d.id,'إدارة: '+nm(d)];})});
    }else if(role==='am'){
      var dl=depts.filter(function(d){return !me.deptId||d.id===me.deptId;});
      if(dl.length)g.push({h:'إدارة كاملة',o:dl.map(function(d){return ['dept|'+d.id,'كل الإدارة: '+nm(d)];})});
    }
    if(role==='gm'||role==='admin'||role==='am'||role==='rm'){
      var rl=regions.filter(function(r){return role!=='rm'||r.id===me.regionId;});
      if(rl.length)g.push({h:'منطقة (كل مراكزها)',o:rl.map(function(r){return ['region|'+r.id,(role==='rm'?'كل المنطقة: ':'منطقة: ')+nm(r)];})});
    }
    var cl=centers.filter(function(c){return role!=='cs'||c.id===me.centerId;});
    if(cl.length)g.push({h:'مركز واحد',o:cl.map(function(c){return ['center|'+c.id,'مركز: '+nm(c)];})});
    return g;
  }
  function scopeSelect(cur){
    var g=scopeOptions(); if(!g.length)return '';
    return '<select id="ann_scope">'+g.map(function(x){
      return '<optgroup label="'+esc(x.h)+'">'+x.o.map(function(o){return '<option value="'+esc(o[0])+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</optgroup>';
    }).join('')+'</select>';
  }
  function scopeLabel(v){var lab='';scopeOptions().forEach(function(g){g.o.forEach(function(o){if(o[0]===v)lab=o[1];});});return lab;}
  function audBoxes(sel){
    return AUD.map(function(a){
      return '<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="ann_a_'+a[0]+'"'+(sel.indexOf(a[0])>=0?' checked':'')+'> '+esc(a[1])+'</label>';
    }).join('');
  }
  function durBox(n,u){
    return '<div class="btns" style="align-items:center"><input id="ann_n" type="number" min="1" max="365" value="'+n+'" style="width:90px" inputmode="numeric">'+
      '<select id="ann_u">'+UNITS.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===u?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select></div>'+
      '<div class="btns" style="margin-top:6px">'+
      [[1,'d','يوم'],[2,'d','يومان'],[3,'d','3 أيام'],[1,'w','أسبوع'],[2,'w','أسبوعان'],[1,'m','شهر']].map(function(p){
        return '<button type="button" class="btn sm" data-act="annDur" data-n="'+p[0]+'" data-u="'+p[1]+'">'+p[2]+'</button>';}).join('')+
      '</div><span class="hint">بعد انتهاء المدة يختفي تلقائياً عن المستلمين.</span>';
  }
  function readCommon(fail){
    var aud=AUD.map(function(a){return a[0];}).filter(function(k){var e=el('ann_a_'+k);return e&&e.checked;});
    if(!aud.length){fail('اختر فئة واحدة على الأقل.');return null;}
    var raw=val('ann_scope'),sv=raw.split('|'),level=sv[0],sid=sv[1]||'';
    if(['all','dept','region','center'].indexOf(level)<0||(level!=='all'&&!sid)){fail('اختر النطاق.');return null;}
    var lab=scopeLabel(raw); if(!lab){fail('هذا النطاق خارج صلاحيتك.');return null;}
    var n=Math.floor(Number(val('ann_n'))),un=UNITS.filter(function(u){return u[0]===val('ann_u');})[0];
    if(!un||!(n>=1)||n*un[2]>365){fail('المدة من يوم إلى سنة.');return null;}
    var now=Date.now();
    return {aud:aud,scope:{level:level,id:sid,label:lab},createdAt:now,expiresAt:now+n*un[2]*86400000,
      createdBy:myUid(),byName:(S.profile&&S.profile.name)||roleName(myRole()),byRole:roleName(myRole())};
  }
  function errSetter(id){return function(m){var e=el(id);if(e)e.textContent=m;};}

  ACT.annTab=function(d){S.ui.annTab=d.k;render();};
  ACT.annDur=function(d){var n=el('ann_n'),u=el('ann_u');if(n)n.value=d.n;if(u)u.value=d.u;};
  ACT.annNew=function(){
    if(myLevel()<3){toast('إرسال الإعلانات للمشرف فما فوق.');return;}
    var sel=scopeSelect(); if(!sel){toast('لا يوجد نطاق مرتبط بحسابك. اطلب من المدير ربط حسابك بمركز/منطقة/إدارة.');return;}
    var da=myRole()==='cs'?['student','parent','teacher']:['student','parent','teacher','sup'];
    M.push({title:'إعلان جديد',wide:true,body:function(){
      return '<div class="ff">'+
        '<div class="fld full"><label for="ann_title">العنوان *</label><input id="ann_title" type="text" maxlength="120"></div>'+
        '<div class="fld full"><label for="ann_body">نص الإعلان</label><textarea id="ann_body" maxlength="2000" rows="4"></textarea></div>'+
        '<div class="fld full"><label for="ann_files">صور / فيديو (اختياري، حتى '+MAX_FILES+' ملفات)</label>'+
          (storageOk()?'<input id="ann_files" type="file" accept="image/*,video/*" multiple>'+
            '<span class="hint">الصور تُرفع وتُعرض كما هي دون تعديل أو قصّ. الفيديو حتى '+Math.round(MAX_VIDEO/1048576)+' ميغابايت؛ للفيديو الأطول ضع رابط يوتيوب في الخانة التالية.</span>'
          :'<span class="hint">رفع الملفات يحتاج الاتصال بقاعدة البيانات ويتطلب تشغيل ملف 07 (انظر الشرح).</span>')+'</div>'+
        '<div class="fld full"><label for="ann_link">رابط (اختياري)</label><input id="ann_link" type="url" inputmode="url" dir="ltr" placeholder="https://..."></div>'+
        '<div class="ann-prevbox" id="ann_prev"></div>'+
        '<div class="fld full"><label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="ann_pin"> تثبيت الإعلان في أول القائمة</label></div>'+
        '<div class="fld full"><label>يصل إلى</label><div class="btns">'+audBoxes(da)+'</div></div>'+
        '<div class="fld full"><label for="ann_scope">النطاق</label>'+sel+'<span class="hint">يصل فقط لمن يتبع هذا المركز/المنطقة/الإدارة ضمن الفئات المحددة.</span></div>'+
        '<div class="fld full"><label>مدة الظهور</label>'+durBox(7,'d')+'</div>'+
      '</div><div class="ferr" id="ann_err" role="alert"></div>'+
      '<div class="mact" style="margin-top:14px"><button type="button" class="btn pri" id="ann_send" data-act="annSave">إرسال</button>'+
      '<button type="button" class="btn" data-act="close">إلغاء</button></div>';
    }});
  };
  ACT.annSave=function(){
    var fail=errSetter('ann_err');
    if(myLevel()<3)return fail('غير مسموح.');
    var title=val('ann_title').trim(),body=val('ann_body').trim(),link=val('ann_link').trim();
    if(!title)return fail('اكتب عنوان الإعلان.');
    var fi=el('ann_files'),files=fi&&fi.files?Array.prototype.slice.call(fi.files):[];
    if(files.length>MAX_FILES)return fail('الحد الأقصى '+MAX_FILES+' ملفات.');
    if(!body&&!link&&!files.length)return fail('اكتب نصاً أو أرفق صورة/فيديو أو ضع رابطاً.');
    if(link&&!safeUrl(link))return fail('الرابط غير صالح: يجب أن يبدأ بـ http:// أو https://');
    var c=readCommon(fail); if(!c)return;
    var btn=el('ann_send'); if(btn)btn.disabled=true; fail('');
    var up=files.length?(storageOk()?uploadAll(files,fail):Promise.reject(new Error('رفع الملفات غير متاح الآن.'))):Promise.resolve([]);
    up.then(function(media){
      var pe=el('ann_pin'),doc=Object.assign({kind:'ann',title:title,body:body,link:link,media:media},pe&&pe.checked?{pinned:true}:{},c);
      return Data.put('announcements',uid(),doc).then(function(){
        M.pop(); toast('تم إرسال الإعلان'); S.ui.annTab='out'; render();
      },function(e){ return removeMedia(media).then(function(){throw e;}); });
    }).then(null,function(e){ if(btn)btn.disabled=false; fail((e&&e.message&&e.code!=='sb')?e.message:'تعذّر الإرسال: '+errMsg(e)); });
  };
  function put(a,patch,msg){
    if(!a||!canManage(a))return;
    Data.put('announcements',a.id,Object.assign({},a,patch)).then(function(){toast(msg);},function(e){toast('فشل الحفظ: '+errMsg(e));});
  }
  ACT.annEnd=function(d){put(find('announcements',d.id),{expiresAt:Date.now()},'أُنهي');};
  ACT.annExtend=function(d){
    var a=find('announcements',d.id); if(!a)return;
    put(a,{expiresAt:Math.max(a.expiresAt||0,Date.now())+7*86400000},'تم التمديد أسبوعاً');
  };
  function delOne(a){
    var p=[removeMedia(a.media)];
    if(isPoll(a))(S.surveyAnswers||[]).filter(function(x){return x.surveyId===a.id;}).forEach(function(x){p.push(Promise.resolve(Data.del('surveyAnswers',x.id)).then(null,function(){}));});
    return Promise.all(p).then(function(){return Data.del('announcements',a.id);});
  }
  ACT.annDel=function(d){
    var a=find('announcements',d.id); if(!a||!canManage(a))return;
    confirmBox(isPoll(a)?'حذف الاستبيان':'حذف الإعلان','سيُحذف «'+(a.title||'')+'» '+(isPoll(a)?'مع كل إجاباته ':'')+'نهائياً.','حذف',function(){
      Promise.resolve(delOne(a)).then(function(){toast('تم الحذف');},function(e){toast('فشل الحذف: '+errMsg(e));});
    });
  };
  ACT.annPurge=function(){
    var l=(S.announcements||[]).filter(function(a){return !isPoll(a)&&!isActive(a)&&canManage(a);});
    if(!l.length)return;
    confirmBox('حذف المنتهية','سيُحذف '+l.length+' إعلان منتهٍ مع صوره وفيديوهاته نهائياً.','حذف',function(){
      Promise.all(l.map(delOne)).then(function(){toast('تم الحذف');},function(e){toast('فشل الحذف: '+errMsg(e));});
    });
  };
  ACT.annDismiss=function(d){dismiss(d.id);render();};

  /* ============================================================
     الاستبيانات (مدير منطقة فما فوق) — تظهر عند فتح التطبيق ولا يُكمل المستلم دون الإجابة
     ============================================================ */
  var QT=[['choice','اختيار واحد'],['multi','اختيار متعدد'],['rating','تقييم من 1 إلى 5'],['text','إجابة نصية']];
  var SVB=null;
  function newQ(){return {t:'choice',q:'',opts:'',req:true};}
  function svCollect(){
    if(!SVB)return;
    var e=el('sv_title'); if(!e)return;
    SVB.title=val('sv_title'); SVB.body=val('sv_body');
    SVB.aud=AUD.map(function(a){return a[0];}).filter(function(k){var x=el('ann_a_'+k);return x&&x.checked;});
    SVB.scope=val('ann_scope'); SVB.n=val('ann_n'); SVB.u=val('ann_u');
    SVB.qs.forEach(function(q,i){
      var t=el('sv_t_'+i); if(!t)return;
      q.t=t.value; q.q=val('sv_q_'+i); q.opts=val('sv_o_'+i); var r=el('sv_r_'+i); q.req=!!(r&&r.checked);
    });
  }
  function svRedraw(){
    var mb=document.querySelector('#mroot .mb'),st=mb?mb.scrollTop:0;
    M.draw(); mb=document.querySelector('#mroot .mb'); if(mb)mb.scrollTop=st;
  }
  function svForm(){
    return '<div class="ff">'+
      '<div class="fld full"><label for="sv_title">عنوان الاستبيان *</label><input id="sv_title" type="text" maxlength="120" value="'+esc(SVB.title)+'"></div>'+
      '<div class="fld full"><label for="sv_body">مقدمة (اختياري)</label><textarea id="sv_body" rows="2" maxlength="600">'+esc(SVB.body)+'</textarea></div>'+
      '<div class="fld full"><label>يصل إلى</label><div class="btns">'+audBoxes(SVB.aud)+'</div></div>'+
      '<div class="fld full"><label for="ann_scope">النطاق</label>'+scopeSelect(SVB.scope)+'</div>'+
      '<div class="fld full"><label>مدة الاستبيان</label>'+durBox(SVB.n,SVB.u)+'</div>'+
      '<div class="fld full"><label>الأسئلة</label><div id="sv_qs">'+SVB.qs.map(function(q,i){
        var ch=(q.t==='choice'||q.t==='multi');
        return '<div class="sv-q"><div class="btns" style="align-items:center"><b>سؤال '+(i+1)+'</b>'+
          '<select id="sv_t_'+i+'" data-svt="1">'+QT.map(function(t){return '<option value="'+t[0]+'"'+(t[0]===q.t?' selected':'')+'>'+t[1]+'</option>';}).join('')+'</select>'+
          '<label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" id="sv_r_'+i+'"'+(q.req?' checked':'')+'> إلزامي</label>'+
          (SVB.qs.length>1?'<button type="button" class="btn sm" data-act="svDelQ" data-i="'+i+'">حذف</button>':'')+'</div>'+
          '<input id="sv_q_'+i+'" type="text" maxlength="200" placeholder="نص السؤال" value="'+esc(q.q)+'">'+
          (ch?'<textarea id="sv_o_'+i+'" rows="3" placeholder="الخيارات: كل خيار في سطر">'+esc(q.opts)+'</textarea>':'')+
        '</div>';}).join('')+'</div>'+
        (SVB.qs.length<20?'<button type="button" class="btn sm" data-act="svAddQ" style="margin-top:6px">+ إضافة سؤال</button>':'')+'</div>'+
    '</div><div class="ferr" id="ann_err" role="alert"></div>'+
    '<div class="mact" style="margin-top:14px"><button type="button" class="btn pri" id="ann_send" data-act="svSave">إرسال الاستبيان</button>'+
    '<button type="button" class="btn" data-act="close">إلغاء</button></div>';
  }
  document.addEventListener('change',function(ev){
    var t=ev.target; if(t&&t.getAttribute&&t.getAttribute('data-svt')&&SVB){svCollect();svRedraw();}
  });
  ACT.svNew=function(){
    if(myLevel()<4){toast('الاستبيانات لمدير المنطقة فما فوق.');return;}
    if(!scopeSelect()){toast('لا يوجد نطاق مرتبط بحسابك.');return;}
    SVB={title:'',body:'',aud:['student','parent','teacher'],scope:'',n:'3',u:'d',qs:[newQ()]};
    M.push({title:'استبيان جديد',wide:true,body:function(){return svForm();}});
  };
  ACT.svAddQ=function(){svCollect();if(SVB.qs.length<20)SVB.qs.push(newQ());svRedraw();};
  ACT.svDelQ=function(d){svCollect();SVB.qs.splice(Number(d.i),1);svRedraw();};
  ACT.svSave=function(){
    var fail=errSetter('ann_err');
    if(myLevel()<4)return fail('غير مسموح.');
    svCollect();
    var title=SVB.title.trim(); if(!title)return fail('اكتب عنوان الاستبيان.');
    var qs=[],i;
    for(i=0;i<SVB.qs.length;i++){
      var q=SVB.qs[i],tx=String(q.q||'').trim();
      if(!tx)return fail('اكتب نص السؤال '+(i+1)+'.');
      var o={id:'q'+(i+1),t:q.t,q:tx,req:!!q.req};
      if(q.t==='choice'||q.t==='multi'){
        var opts=String(q.opts||'').split('\n').map(function(x){return x.trim();}).filter(Boolean);
        if(opts.length<2)return fail('السؤال '+(i+1)+' يحتاج خيارين على الأقل.');
        if(opts.length>12)return fail('السؤال '+(i+1)+': الحد الأقصى 12 خياراً.');
        o.opts=opts.map(function(x){return x.slice(0,100);});
      }
      qs.push(o);
    }
    var c=readCommon(fail); if(!c)return;
    var btn=el('ann_send'); if(btn)btn.disabled=true;
    Data.put('announcements',uid(),Object.assign({kind:'poll',title:title,body:SVB.body.trim(),questions:qs},c)).then(function(){
      M.pop(); toast('تم إرسال الاستبيان؛ سيظهر للمستلمين عند فتح التطبيق'); SVB=null; render();
    },function(e){ if(btn)btn.disabled=false; fail('تعذّر الإرسال: '+errMsg(e)); });
  };
  function answersOf(id){return (S.surveyAnswers||[]).filter(function(x){return x.surveyId===id;});}
  VIEWS.surveys=function(){
    var lvl=myLevel(),me=myUid();
    var rows=(S.announcements||[]).filter(function(a){return isPoll(a)&&(lvl>=6||a.createdBy===me);})
      .sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0);});
    return vh('الاستبيانات','استبيان بأسئلة يظهر للمستلمين عند فتح التطبيق ولا يُكمل المستلم دون الإجابة','<button type="button" class="btn pri" data-act="svNew">استبيان جديد</button>')+
      '<div class="card">'+(rows.length?tbl([
        {h:'الاستبيان',f:function(a){return '<b>'+esc(a.title||'')+'</b><small style="display:block;color:var(--ink-2)">'+(a.questions||[]).length+' سؤال'+(lvl>=6?' · '+esc(a.byName||''):'')+'</small>';}},
        {h:'المستلمون',f:function(a){return esc((a.aud||[]).map(audLabel).join('، '));}},
        {h:'النطاق',f:function(a){return esc((a.scope&&a.scope.label)||'');}},
        {h:'الإجابات',n:1,f:function(a){return String(answersOf(a.id).length);}},
        {h:'المدة',f:function(a){return isActive(a)?'<span class="pill acc">'+esc(leftText(a.expiresAt))+'</span>':'<span class="pill">منتهٍ</span>';}},
        {h:'',a:1,f:function(a){
          if(!canManage(a))return '';
          return '<div class="btns"><button type="button" class="btn sm pri" data-act="svResults" data-id="'+esc(a.id)+'">النتائج</button>'+
            (isActive(a)?'<button type="button" class="btn sm" data-act="annEnd" data-id="'+esc(a.id)+'">إنهاء</button>':'<button type="button" class="btn sm" data-act="annExtend" data-id="'+esc(a.id)+'">تمديد أسبوع</button>')+
            '<button type="button" class="btn sm" data-act="annDel" data-id="'+esc(a.id)+'">حذف</button></div>';}}
      ],rows):emptyBox('لا توجد استبيانات','اضغط «استبيان جديد» لإنشاء أول استبيان.'))+'</div>';
  };
  function ansText(q,v){
    if(v==null||v==='')return '';
    return Array.isArray(v)?v.join(' | '):String(v);
  }
  ACT.svResults=function(d){
    var a=find('announcements',d.id); if(!a||!canManage(a))return;
    var ans=answersOf(a.id);
    M.push({title:'نتائج: '+(a.title||''),wide:true,body:function(){
      var h='<p><b>'+ans.length+'</b> إجابة</p>';
      (a.questions||[]).forEach(function(q,i){
        h+='<div class="sv-q"><b>'+(i+1)+'. '+esc(q.q)+'</b>';
        var vals=ans.map(function(x){var r=(x.answers||[]).filter(function(y){return y.qid===q.id;})[0];return r?r.v:null;}).filter(function(v){return v!=null&&v!==''&&!(Array.isArray(v)&&!v.length);});
        if(q.t==='choice'||q.t==='multi'||q.t==='rating'){
          var keys=q.t==='rating'?['1','2','3','4','5']:q.opts,cnt={};
          keys.forEach(function(k){cnt[k]=0;});
          vals.forEach(function(v){(Array.isArray(v)?v:[v]).forEach(function(x){x=String(x);if(cnt[x]!=null)cnt[x]++;});});
          var tot=vals.length||1,avg='';
          if(q.t==='rating'&&vals.length){avg=' <small>(المتوسط '+(vals.reduce(function(s,v){return s+Number(v);},0)/vals.length).toFixed(2)+')</small>';}
          h+=avg+keys.map(function(k){var p=Math.round(cnt[k]*100/tot);
            return '<div class="sv-bar"><span>'+esc(k)+'</span><div><i style="width:'+p+'%"></i></div><b>'+cnt[k]+' ('+p+'%)</b></div>';}).join('');
        }else{
          h+=vals.length?'<ul class="sv-txt">'+vals.slice(0,200).map(function(v){return '<li>'+esc(String(v))+'</li>';}).join('')+'</ul>':'<p class="note">لا إجابات.</p>';
        }
        h+='</div>';
      });
      return h+'<div class="mact"><button type="button" class="btn" data-act="svCsv" data-id="'+esc(a.id)+'">تنزيل الإجابات (Excel/CSV)</button></div>';
    }});
  };
  ACT.svCsv=function(d){
    var a=find('announcements',d.id); if(!a||!canManage(a))return;
    function q(s){return '"'+String(s==null?'':s).replace(/"/g,'""')+'"';}
    var head=['الاسم','الصفة','التاريخ'].concat((a.questions||[]).map(function(x){return x.q;}));
    var lines=[head.map(q).join(',')];
    answersOf(a.id).forEach(function(x){
      lines.push([x.byName||'',x.byRole||'',dateText(x.ts)].concat((a.questions||[]).map(function(qq){
        var r=(x.answers||[]).filter(function(y){return y.qid===qq.id;})[0]; return r?ansText(qq,r.v):'';
      })).map(q).join(','));
    });
    downloadBlob('survey-'+dateText(Date.now())+'.csv','﻿'+lines.join('\r\n'),'text/csv;charset=utf-8');
  };

  /* ---------- بوابة الإجابة عند فتح التطبيق ---------- */
  var done={},skipped={};
  function answered(id){var me=myUid();return !!done[id]||(S.surveyAnswers||[]).some(function(x){return x.surveyId===id&&x.createdBy===me;});}
  function pendingPolls(){
    var role=myRole(),h=myHome(),me=myUid();
    return (S.announcements||[]).filter(function(a){
      return isPoll(a)&&isActive(a)&&a.createdBy!==me&&!skipped[a.id]&&visibleTo(a,role,h)&&!answered(a.id);
    }).sort(function(a,b){return (a.createdAt||0)-(b.createdAt||0);});
  }
  var gateId='';
  function removeGate(){var g=el('svGate');if(g)g.remove();gateId='';document.documentElement.classList.remove('sv-lock');}
  function gate(){
    if(S.mode==='shared'){ if(!SB.user||!S.loaded||!S.loaded.announcements||!S.loaded.surveyAnswers){return;} }
    else if(S.mode!=='local')return;
    var p=pendingPolls();
    if(!p.length){ if(gateId)removeGate(); return; }
    var a=p[0];
    if(gateId===a.id&&el('svGate'))return;
    removeGate(); gateId=a.id;
    var g=document.createElement('div'); g.id='svGate'; g.setAttribute('role','dialog'); g.setAttribute('aria-modal','true'); g.setAttribute('dir','rtl');
    g.innerHTML='<div class="sv-card"><h2>'+esc(a.title||'استبيان')+'</h2>'+
      '<p class="note">من '+esc(a.byName||'الإدارة')+(p.length>1?' · استبيان 1 من '+p.length:'')+' — يلزم الإجابة للمتابعة إلى التطبيق.</p>'+
      (a.body?'<div class="ann-body" style="margin:8px 0">'+esc(a.body)+'</div>':'')+
      (a.questions||[]).map(function(q,i){
        var name='gq_'+i,h='<div class="sv-q"><b>'+(i+1)+'. '+esc(q.q)+(q.req?' <span style="color:var(--bad)">*</span>':'')+'</b>';
        if(q.t==='choice')h+=q.opts.map(function(o){return '<label class="sv-o"><input type="radio" name="'+name+'" value="'+esc(o)+'"> '+esc(o)+'</label>';}).join('');
        else if(q.t==='multi')h+=q.opts.map(function(o){return '<label class="sv-o"><input type="checkbox" name="'+name+'" value="'+esc(o)+'"> '+esc(o)+'</label>';}).join('');
        else if(q.t==='rating')h+='<div class="btns">'+[1,2,3,4,5].map(function(n){return '<label class="sv-o"><input type="radio" name="'+name+'" value="'+n+'"> '+n+'</label>';}).join('')+'</div>';
        else h+='<textarea name="'+name+'" rows="3" maxlength="1000"></textarea>';
        return h+'</div>';
      }).join('')+
      '<div class="ferr" id="sv_gerr" role="alert"></div>'+
      '<div class="mact"><button type="button" class="btn pri" id="sv_gsend" data-act="svSubmit">إرسال الإجابات</button>'+
      '<button type="button" class="btn" id="sv_gskip" data-act="svSkip" hidden>تخطي مؤقتاً</button></div></div>';
    document.body.appendChild(g);
    document.documentElement.classList.add('sv-lock');
  }
  ACT.svSubmit=function(){
    var g=el('svGate'); if(!g)return;
    var a=find('announcements',gateId); if(!a)return;
    var err=el('sv_gerr'),answers=[],bad='';
    (a.questions||[]).forEach(function(q,i){
      var name='gq_'+i,v=null;
      if(q.t==='multi'){var c=g.querySelectorAll('input[name="'+name+'"]:checked');v=Array.prototype.map.call(c,function(x){return x.value;});}
      else if(q.t==='choice'||q.t==='rating'){var r=g.querySelector('input[name="'+name+'"]:checked');v=r?(q.t==='rating'?Number(r.value):r.value):null;}
      else{var t=g.querySelector('[name="'+name+'"]');v=t?t.value.trim():'';}
      var empty=v==null||v===''||(Array.isArray(v)&&!v.length);
      if(empty&&q.req&&!bad)bad='أجب عن السؤال '+(i+1)+'.';
      answers.push({qid:q.id,v:empty?null:v});
    });
    if(bad){err.textContent=bad;return;}
    var btn=el('sv_gsend'); btn.disabled=true; err.textContent='';
    var me=myUid(),id=a.id+'_'+me;
    Promise.resolve(Data.put('surveyAnswers',id,{surveyId:a.id,surveyTitle:a.title||'',answers:answers,
      byName:(S.profile&&S.profile.name)||'',byRole:roleName(myRole()),role:myRole(),ts:Date.now(),createdBy:me})).then(function(){
      done[a.id]=1; removeGate(); toast('شكراً، تم إرسال إجاباتك'); render();
    },function(e){
      btn.disabled=false; err.textContent='تعذّر إرسال الإجابات: '+errMsg(e)+' — حاول مرة أخرى.';
      var s=el('sv_gskip'); if(s)s.hidden=false;
    });
  };
  ACT.svSkip=function(){ if(gateId)skipped[gateId]=1; removeGate(); render(); };
  var __ann_render=render;
  render=function(){ __ann_render.apply(this,arguments); try{gate();}catch(e){console.error('survey gate',e);} };

  /* ---------- القائمة والأيقونة ---------- */
  IC.survey='<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 13l2 2 4-4"/>';
  ED_MENU.splice(1,0,{h:'الإعلانات والاستبيانات',items:[['ann','الإعلانات'],['surveys','الاستبيانات']]});
  var __ann_ea=ed_allowed;
  ed_allowed=function(x){ return x==='ann'?myLevel()>=2:x==='surveys'?myLevel()>=4:__ann_ea(x); };
  var __ann_ic=ed_icoOf;
  ed_icoOf=function(x){ return x==='ann'?'bell':x==='surveys'?'survey':__ann_ic(x); };

  /* ---------- الصفحة الرئيسية ---------- */
  function pollTile(){
    if(myLevel()<4)return '';
    var me=myUid(),mine=(S.announcements||[]).filter(function(a){return isPoll(a)&&(myLevel()>=6||a.createdBy===me)&&isActive(a);});
    return '<div class="card ann-card"><div class="mh2"><h2>'+ico('survey')+' الاستبيانات</h2><div class="btns">'+
      '<button type="button" class="btn sm pri" data-act="svNew">استبيان جديد</button>'+
      '<button type="button" class="btn sm" data-act="nav" data-v="surveys">إدارة الاستبيانات</button></div></div>'+
      '<p class="note">'+(mine.length?'لديك '+mine.length+' استبيان نشط.':'لا توجد استبيانات نشطة.')+'</p></div>';
  }
  var __ann_vd=VIEWS.dash;
  VIEWS.dash=function(){
    var h=__ann_vd.apply(this,arguments),b='';
    try{ b=banner(false)+pollTile(); }catch(e){ console.error('ann banner',e); }
    if(!b)return h;
    var k='</p></div>',ix=h.indexOf('class="welcome"')>=0?h.indexOf(k):-1;
    return ix<0?b+h:h.slice(0,ix+k.length)+b+h.slice(ix+k.length);
  };
  var __ann_vp=VIEWS.portal;
  VIEWS.portal=function(){
    var h=__ann_vp.apply(this,arguments),b='';
    try{ b=banner(true); }catch(e){ console.error('ann banner',e); }
    return b+h;
  };

  /* ---------- الإشعارات (الجرس) ---------- */
  var __ann_cn=computeNotifs;
  computeNotifs=function(){
    var out=__ann_cn.apply(this,arguments);
    try{
      received().slice(0,10).forEach(function(a){
        var id='ann_'+a.id;
        out.unshift({id:id,kind:a.kind==='survey'?'استبيان':'إعلان',title:a.title||'',desc:(a.body||'').slice(0,90),
          link:{act:'nav',v:'ann'},date:dateText(a.createdAt),
          read:(S.notifications||[]).some(function(x){return x.id===id&&x.readAt;})});
      });
    }catch(e){ console.error('ann notif',e); }
    return out;
  };

  /* ---------- تنسيق ---------- */
  var st=document.createElement('style');
  st.textContent=[
  '.ann-item{padding:10px 0;border-top:1px solid var(--line);display:grid;gap:8px}.ann-item:first-of-type{border-top:0}',
  '.ann-body{white-space:pre-wrap;line-height:1.75;overflow-wrap:anywhere}.ann-meta{color:var(--ink-2)}',
  '.ann-card{border-inline-start:4px solid var(--accent)}',
  '.ann-x{border:0;background:none;color:var(--ink-2);font-size:20px;line-height:1;cursor:pointer;padding:0 6px}',
  /* بطاقة احترافية */
  '.ann-pro{padding:0;border:1px solid var(--line);border-radius:18px;background:var(--surface);overflow:hidden;gap:0;box-shadow:0 1px 2px rgba(0,0,0,.04),0 6px 18px rgba(20,60,58,.06)}',
  '.ann-pro.ann-pin{border-color:color-mix(in srgb,var(--amber) 55%,var(--line))}',
  '.ann-pro.ann-sv .ann-title button{color:var(--amber)}',
  '.ann-main{padding:12px 14px 14px;display:grid;gap:8px}',
  '.ann-chips{display:flex;gap:6px;align-items:center;flex-wrap:wrap}',
  '.ann-chip{font-size:12px;padding:2px 9px;border-radius:99px;background:var(--surface-2);color:var(--ink-2);font-weight:600}',
  '.ann-chip.new{background:var(--accent);color:var(--accent-ink,#fff)}.ann-chip.pin{background:var(--amber-soft);color:var(--amber)}',
  '.ann-left{margin-inline-start:auto;font-size:12px;color:var(--ink-2)}.ann-chips .ann-x{margin-inline-start:0}',
  '.ann-title{margin:0;font-size:calc(18px*var(--fs,1));line-height:1.5}.ann-title button{all:unset;cursor:pointer;color:var(--ink);font-weight:800}',
  '.ann-clamp{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}',
  '.ann-act{margin:2px 0 0}.ann-by{display:flex;gap:8px;align-items:center;border-top:1px dashed var(--line);padding-top:8px}',
  '.ann-av{width:26px;height:26px;border-radius:50%;background:var(--accent);color:var(--accent-ink,#fff);display:grid;place-items:center;font-size:13px;font-weight:700;flex:none}',
  /* الوسائط: الصورة كاملة بنسبتها دون قصّ فوق خلفية ضبابية منها */
  '.ann-gal{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}.ann-gal::-webkit-scrollbar{display:none}',
  '.ann-slide{position:relative;flex:0 0 100%;scroll-snap-align:center;min-width:0}',
  '.ann-hero{all:unset;box-sizing:border-box;position:relative;display:grid;place-items:center;width:100%;overflow:hidden;background:#101c1b;cursor:zoom-in;isolation:isolate;min-height:140px}',
  '.ann-bgimg{position:absolute;inset:-24px;width:calc(100% + 48px);height:calc(100% + 48px);object-fit:cover;filter:blur(24px) saturate(1.25) brightness(.85);z-index:0}',
  '.ann-img{position:relative;z-index:1;display:block;width:100%;height:auto;max-height:min(78vh,720px);object-fit:contain}',
  '.ann-gal.multi .ann-hero{height:min(66vh,440px)}.ann-gal.multi .ann-img{height:100%;width:100%}',
  '.ann-vid video{width:100%;max-height:min(78vh,720px);background:#000;display:block;cursor:default}',
  '.ann-cnt{position:absolute;top:10px;inset-inline-start:10px;z-index:2;background:rgba(0,0,0,.55);color:#fff;font-size:12px;padding:2px 9px;border-radius:99px}',
  '.ann-rail{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x proximity;padding:4px 2px 8px;-webkit-overflow-scrolling:touch}',
  '.ann-rail>.ann-item{flex:0 0 min(92%,460px);scroll-snap-align:start;align-self:flex-start}',
  '.ann-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:14px;align-items:start}',
  '.ann-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 12px}',
  '.ann-stat{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px;display:grid;gap:2px}',
  '.ann-stat b{font-size:calc(22px*var(--fs,1));line-height:1.2}.ann-stat span{font-size:12px;color:var(--ink-2)}.ann-stat.hot b{color:var(--amber)}',
  '.ann-tabs{display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap}',
  '.ann-tools{display:flex;gap:8px;align-items:center;margin:0 0 12px;flex-wrap:wrap}.ann-tools input{flex:1 1 200px;min-width:0}',
  '.ann-row{display:flex;gap:10px;align-items:center}.ann-th{width:46px;height:46px;border-radius:10px;object-fit:contain;background:var(--surface-2);flex:none}',
  '.ann-th0{display:grid;place-items:center;color:var(--ink-2)}.ann-th0 svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.7}',
  '.ann-pv{display:inline-grid;gap:2px;width:96px;margin:6px 6px 0 0;vertical-align:top}.ann-pv img,.ann-pv0{width:96px;height:72px;object-fit:contain;background:var(--surface-2);border-radius:8px;display:grid;place-items:center}',
  '.ann-pv small{font-size:11px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* العارض */
  'html.av-lock{overflow:hidden}',
  '.av{position:fixed;inset:0;z-index:45;background:#05100f;color:#fff;display:flex;flex-direction:column;animation:avIn .18s ease both}',
  '@keyframes avIn{from{opacity:0}to{opacity:1}}',
  '.av-top{position:absolute;top:0;inset-inline:0;z-index:3;display:flex;gap:8px;align-items:center;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 14px;background:linear-gradient(#000b,#0000);transition:opacity .2s}',
  '.av-sp{flex:1}.av-count{font-size:13px;opacity:.9}',
  '.av-btn{border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:99px;min-width:40px;height:40px;font-size:24px;line-height:1;cursor:pointer;padding:0 12px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.av-btn.txt{font-size:14px}',
  '.av-track{flex:1;min-height:0;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior:contain}.av-track::-webkit-scrollbar{display:none}',
  '.av-slide{flex:0 0 100%;scroll-snap-align:center;height:100%;display:grid;place-items:center;min-width:0}',
  '.av-pan{width:100%;height:100%;display:grid;place-items:center;overflow:auto;-webkit-overflow-scrolling:touch}',
  '.av-img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;user-select:none;-webkit-user-drag:none;cursor:zoom-in}',
  '.av-pan.zoom{place-items:start center}.av-pan.zoom .av-img{max-width:none;max-height:none;width:250%;cursor:zoom-out}',
  '.av-slide video{width:100%;max-height:100%;background:#000}',
  '.av-textonly{padding:70px 16px 120px;overflow:auto;align-items:start}.av-textcard{max-width:640px;margin:auto;display:grid;gap:12px}.av-textcard h2{margin:0;font-size:calc(24px*var(--fs,1));line-height:1.5}',
  '.av-nav{position:absolute;top:50%;z-index:3;transform:translateY(-50%);width:44px;height:64px;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:30px;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:opacity .2s}',
  '.av-nav.r{right:0;border-radius:14px 0 0 14px}.av-nav.l{left:0;border-radius:0 14px 14px 0}',
  '.av-cap{position:relative;z-index:3;padding:14px 16px calc(14px + env(safe-area-inset-bottom,0px));background:linear-gradient(#0000,#000d 28%);display:grid;gap:8px;max-height:46vh;overflow:auto;transition:opacity .2s,transform .2s}',
  '.av-title{margin:0;font-size:calc(19px*var(--fs,1));line-height:1.5}',
  '.av-body{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;opacity:.95}.av-body.open{display:block;-webkit-line-clamp:unset}',
  '.av-more{all:unset;cursor:pointer;color:#9fe3dc;font-size:13px}.av-meta{font-size:12px;opacity:.75}',
  '.av-ann{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #fff2;padding-top:8px;font-size:13px}',
  '.av-ann button{all:unset;cursor:pointer;padding:6px 10px;border-radius:99px;background:#fff2}',
  '.av.av-hide .av-top,.av.av-hide .av-nav{opacity:0;pointer-events:none}.av.av-hide .av-cap{opacity:0;transform:translateY(20px);pointer-events:none}',
  /* شريط الإعلانات داخل القائمة السفلية */
  '.tb-ann{display:none}',
  '@media (max-width:860px){',
  '.tb-ann{flex:0 0 100%;display:flex;align-items:center;gap:4px;height:28px;margin:0 0 2px;padding:0 2px 2px;border-bottom:1px solid color-mix(in srgb,var(--side-ink) 14%,transparent);transition:opacity .2s,transform .2s}',
  '.tb-ann{position:relative}.tb-ann.swap{opacity:0;transform:translateY(4px)}',
  '.tb-ann-bar{position:absolute;bottom:-1px;inset-inline-start:0;height:2px;width:100%;background:var(--accent);transform-origin:right center;animation:tbAnnP 6s linear forwards;border-radius:2px}',
  '@keyframes tbAnnP{from{transform:scaleX(0)}to{transform:scaleX(1)}}',
  '.tabbar .tb-ann button{all:unset;cursor:pointer;-webkit-tap-highlight-color:transparent}',
  '.tb-ann-main{flex:1;min-width:0;display:flex!important;align-items:center;gap:7px;height:26px;color:var(--side-ink);font-size:calc(12px*var(--fs,1))!important;font-weight:600}',
  '.tb-ann-th{width:22px;height:22px;border-radius:6px;object-fit:contain;background:#fff;flex:none}',
  '.tb-ann-ic{width:22px;height:22px;display:grid;place-items:center;border-radius:6px;background:var(--accent);color:var(--accent-ink,#fff);flex:none}.tb-ann-ic svg{width:14px!important;height:14px!important}',
  '.tb-ann-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:start}',
  '.tb-ann-dot{width:8px;height:8px;border-radius:50%;background:var(--bad,#c9473e);flex:none}',
  '.tb-ann-n{font-size:11px;opacity:.7;flex:none;font-variant-numeric:tabular-nums}',
  '.tb-ann-all{display:grid!important;place-items:center;width:26px;height:26px;border-radius:50%;background:color-mix(in srgb,var(--side-ink) 10%,transparent);color:var(--side-ink);font-size:18px;line-height:1;flex:none}',
  'body.tab-collapsed .tb-ann{display:none}',
  '}'
  ,
  '.sv-q{border:1px solid var(--line);border-radius:12px;padding:10px;margin:8px 0;display:grid;gap:8px;background:var(--surface)}',
  '.sv-o{display:flex;gap:8px;align-items:center;padding:4px 0}',
  '.sv-bar{display:grid;grid-template-columns:minmax(70px,1fr) 2fr auto;gap:8px;align-items:center;font-size:13px}',
  '.sv-bar div{height:10px;background:var(--surface-2);border-radius:99px;overflow:hidden}.sv-bar i{display:block;height:100%;background:var(--accent)}',
  '.sv-txt{margin:0;padding-inline-start:18px;display:grid;gap:4px}',
  '#svGate{position:fixed;inset:0;z-index:100000;background:var(--bg);overflow:auto;display:flex;justify-content:center;padding:16px}',
  '#svGate .sv-card{width:100%;max-width:640px;align-self:flex-start;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;margin:auto 0}',
  'html.sv-lock{overflow:hidden}'].join('');
  document.head.appendChild(st);
})();



