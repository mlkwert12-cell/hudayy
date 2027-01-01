/* ===== 48: جدول المراجعة الذكي · شريط التحديث · قفل التطبيق بالبصمة ===== */

/* ---------- 2) المراجعة الذكية ----------
   لكل صفحة محفوظة مسجلة في التطبيق: موعد مراجعتها حسب آخر تقدير (بالأيام)،
   والصفحة الجديدة (أول 7 أيام) تُراجع يومياً. المستحق الأكثر تأخراً أولاً. */
var SR_EVERY={redo:1,good:4,vgood:7,excellent:12};
function srPlan(sid){
  var td=today(), first={}, pages=memoOf(sid).pages, due=[], total=0;
  ((D.pg[sid]&&D.pg[sid].rec)||[]).forEach(function(e){
    if(e.t==='review'||e.t==='tilawa'||e.g==='redo'||e.part||!e.d)return;
    var k=absPage(e.juz,e.page); if(!first[k]||e.d<first[k])first[k]=e.d;
  });
  Object.keys(pages).forEach(function(k){
    var e=pages[k];
    /* «إعادة» على صفحة لم تُحفظ قط ليست مراجعة بل حفظ لم يكتمل */
    if(!e.d||(e.g==='redo'&&!first[k]&&e.t!=='review'))return;
    total++;
    var days=Math.round((new Date(td+'T00:00:00')-new Date(e.d+'T00:00:00'))/864e5);
    var fresh=first[k]&&first[k]>=addDays(td,-6);
    var every=fresh?1:(SR_EVERY[e.g]||7);
    if(days>=every)due.push({a:+k,days:days,score:days/every+(e.g==='redo'?2:0),weak:e.g==='redo'||e.g==='good'});
  });
  due.sort(function(x,y){return y.score-x.score||x.a-y.a;});
  /* ورد اليوم: ختم المحفوظ خلال أسبوعين تقريباً، بين صفحتين و20 صفحة */
  var quota=Math.max(2,Math.min(20,Math.ceil(total/14)));
  var pick=due.slice(0,quota).sort(function(x,y){return x.a-y.a;}), ranges=[];
  pick.forEach(function(p){
    var jp=absToJP(p.a), r=ranges[ranges.length-1];
    if(r&&r.juz===jp.juz&&r.last===p.a-1){r.to=jp.page;r.last=p.a;r.days=Math.max(r.days,p.days);r.weak=r.weak||p.weak;}
    else ranges.push({juz:jp.juz,from:jp.page,to:jp.page,last:p.a,days:p.days,weak:p.weak});
  });
  return {total:total,due:due.length,pick:pick.length,ranges:ranges};
}
function srCard(sid){
  var x=srPlan(sid); if(!x.total)return '';
  var body=x.ranges.length
    ? '<div class="list">'+x.ranges.map(function(r){
        return '<div class="li"><div><b><span>الجزء</span> '+r.juz+' · <span>'+(r.from===r.to?'الصفحة':'الصفحات')+'</span> '+
          (r.from===r.to?r.from:'<bdi dir="ltr">'+r.from+'–'+r.to+'</bdi>')+'</b>'+
          '<small><span>آخر تسميع قبل</span> '+r.days+' <span>يوماً</span></small></div>'+
          (r.weak?'<span class="pill">تحتاج تثبيتاً</span>':'')+'</div>';
      }).join('')+'</div>'+
      (x.due>x.pick?'<p class="note"><span>صفحات أخرى تنتظر المراجعة:</span> '+(x.due-x.pick)+'</p>':'')
    : '<p class="note">لا توجد مراجعة مستحقة اليوم، بارك الله فيك.</p>';
  return '<div class="card sr-card"><h2>مراجعة اليوم المقترحة</h2>'+body+'</div>';
}
var __sr_portal=VIEWS.portal;
VIEWS.portal=function(){
  var h=__sr_portal.apply(this,arguments);
  var r=myRole(), sid=S.me&&S.me.studentId;
  if((r!=='student'&&r!=='parent')||!sid||!D.sMap[sid])return h;
  var c=srCard(sid), i=h.indexOf('<section class="kpis">');
  return i<0?h+c:h.slice(0,i)+c+h.slice(i);
};

/* ---------- 6) شريط «تحديث جديد» ---------- */
(function(){
  if(!('serviceWorker' in navigator))return;
  var had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(!had){had=true;return;}           /* أول تثبيت ليس تحديثاً */
    upShow();
  });
  function check(){
    if(!navigator.onLine)return;
    navigator.serviceWorker.getRegistration().then(function(r){return r&&r.update();}).catch(function(){});
  }
  window.addEventListener('focus',check);
  setInterval(check,15*60*1000);
})();
function upShow(){
  if(document.getElementById('upbar'))return;
  var b=document.createElement('div'); b.id='upbar'; b.setAttribute('role','status');
  b.innerHTML='<span>يوجد تحديث جديد للتطبيق</span><button type="button" class="btn pri">تحديث الآن</button>';
  b.lastChild.onclick=function(){
    var open=S.ui&&S.ui.session&&Object.keys(S.ui.session.attendance||{}).length;
    if(open)hbAsk('لديك حصة مفتوحة لم تُحفظ. هل تريد التحديث دون حفظها؟',function(){location.reload();});
    else location.reload();
  };
  document.body.appendChild(b);
}

/* ---------- 7) قفل التطبيق بالبصمة (قفل لهذا الجهاز فوق جلسة الدخول؛ لا تُحفظ كلمة المرور) ---------- */
var LK_KEY='hbLock', LK_OK=false, LK_HIDDEN=0;
function lkGet(){try{return JSON.parse(localStorage.getItem(LK_KEY))||null;}catch(e){return null;}}
function lkSet(v){try{if(v)localStorage.setItem(LK_KEY,JSON.stringify(v));else localStorage.removeItem(LK_KEY);return true;}catch(e){return false;}}
function lkB64(buf){return btoa(String.fromCharCode.apply(null,new Uint8Array(buf)));}
function lkBuf(s){var t=atob(s),a=new Uint8Array(t.length),i;for(i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a;}
function lkRand(n){return crypto.getRandomValues(new Uint8Array(n));}
var LK_CAN=false;
if(window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable){
  PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function(v){LK_CAN=!!v;if(v&&(S.view==='set'||S.view==='portal'))render();},function(){});
}
function lkHide(){var o=document.getElementById('lkov');if(o)o.remove();}
function lkShow(){
  if(!lkGet()||document.getElementById('lkov'))return;
  LK_OK=false;
  var o=document.createElement('div'); o.id='lkov'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true');
  o.innerHTML='<div class="card"><img src="icon-app-192.png" alt=""><h2>التطبيق مقفل</h2><p class="note" id="lkmsg">افتحه ببصمتك أو بقفل الهاتف.</p>'+
    '<div class="btns"><button type="button" class="btn pri" id="lkopen">فتح بالبصمة</button>'+
    '<button type="button" class="btn" id="lkpw">الدخول بكلمة المرور</button></div></div>';
  document.body.appendChild(o);
  var main=document.activeElement; if(main&&main.blur)main.blur();
  document.getElementById('lkopen').onclick=lkUnlock;
  document.getElementById('lkpw').onclick=function(){
    if(!SB.client){document.getElementById('lkmsg').textContent='انتظر لحظة ثم أعد المحاولة.';return;}
    ACT.logout();   /* الخروج يمسح الجلسة ويطلب كلمة المرور؛ القفل يُلغى عند ظهور شاشة الدخول */
  };
}
function lkUnlock(){
  var c=lkGet(); if(!c){lkHide();return;}
  navigator.credentials.get({publicKey:{challenge:lkRand(32),allowCredentials:[{type:'public-key',id:lkBuf(c.id)}],userVerification:'required',timeout:60000}})
    .then(function(a){ if(a){LK_OK=true;lkHide();} },
      function(){ var m=document.getElementById('lkmsg'); if(m)m.textContent='لم تتم المطابقة. أعد المحاولة.'; });
}
ACT.lkOn=function(){
  if(!SB.user||S.va)return;
  var u=SB.user, name=(S.profile&&S.profile.name)||u.email||'fursan';
  navigator.credentials.create({publicKey:{
    challenge:lkRand(32), rp:{name:'فرسان الأمة'}, user:{id:lkRand(16),name:name,displayName:name},
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:60000
  }}).then(function(cr){
    if(!cr||!lkSet({uid:u.id,id:lkB64(cr.rawId)})){toast('تعذّر تفعيل القفل على هذا الجهاز');return;}
    LK_OK=true; toast('فُعّل الدخول بالبصمة'); render();
  },function(){toast('لم يُفعّل القفل');});
};
ACT.lkOff=function(){
  var c=lkGet(); if(!c)return;
  navigator.credentials.get({publicKey:{challenge:lkRand(32),allowCredentials:[{type:'public-key',id:lkBuf(c.id)}],userVerification:'required',timeout:60000}})
    .then(function(){lkSet(null);toast('أُلغي الدخول بالبصمة');render();},function(){toast('لم تتم المطابقة. أعد المحاولة.');});
};
function lkCard(){
  if(S.mode!=='shared'||!SB.user||S.va)return '';
  var on=!!lkGet();
  if(!on&&!LK_CAN)return '';
  return '<div class="card lk-card"><h2>الدخول بالبصمة</h2><p class="note">يطلب بصمتك أو قفل الهاتف عند فتح التطبيق على هذا الجهاز.</p>'+
    '<div class="btns">'+(on?'<button type="button" class="btn" data-act="lkOff">إيقاف</button>':'<button type="button" class="btn pri" data-act="lkOn">تفعيل</button>')+'</div></div>';
}
['set','portal'].forEach(function(v){
  var prev=VIEWS[v];
  VIEWS[v]=function(){
    var h=prev.apply(this,arguments);
    return h.indexOf('lk-card')>=0?h:h+lkCard();
  };
});
var __lk_login=showLogin;
/* شاشة الدخول تحتاج كلمة المرور أصلاً؛ ويُلغى القفل فقط إن لم تبقَ جلسة محفوظة (خروج فعلي) */
function lkHasSes(){
  try{return [localStorage,sessionStorage].some(function(a){return Object.keys(a).some(function(k){return k.indexOf('sb-')===0;});});}catch(e){return true;}
}
showLogin=function(){ if(!lkHasSes())lkSet(null); lkHide(); return __lk_login.apply(this,arguments); };
setInterval(function(){ var c=lkGet(); if(c&&SB.user&&c.uid!==SB.user.id){lkSet(null);lkHide();} },2000);
document.addEventListener('visibilitychange',function(){
  if(document.hidden){LK_HIDDEN=Date.now();return;}
  if(LK_OK&&LK_HIDDEN&&Date.now()-LK_HIDDEN>5*60*1000)lkShow();
});
if(window.PublicKeyCredential){ if(lkHasSes())lkShow(); else lkSet(null); }
