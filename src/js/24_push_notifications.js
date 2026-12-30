/* ============================================================
   28_push_notifications.js — إشعارات النظام (نغمة + اهتزاز + عدّاد) + Web Push
   • محلياً: عند ورود إشعار جديد والتطبيق مفتوح أو في الخلفية.
   • عن بُعد: اشتراك Web Push يُسجَّل في الخادم (SQL 30 + دالة send-push) فيصل الإشعار والتطبيق مغلق.
   ============================================================ */
var PUSH_KEY='BCYaHSiTIGr303FmKixdgPtrCjapJNad9ohB6fnchRafVwaQWANBl_ACwrwKn_WmFm7JHIpaIu-z9wJYpQiruGE';
var PUSH_ST={busy:false,uid:'',tried:0,syncing:false,err:''};
function pushSupported(){return !!(navigator.serviceWorker&&window.Notification&&window.PushManager);}
function pushPerm(){return window.Notification?Notification.permission:'unsupported';}
function pushSoundOn(){try{return localStorage.getItem('pushSound')!=='0';}catch(e){return true;}}
function pushIsIOS(){return /iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.MSStream;}
function pushStandalone(){return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;}
/* ---------- النغمة (WebAudio، بلا ملفات) ---------- */
var _pa=null;
function pushAudio(){
  try{ if(!_pa){var C=window.AudioContext||window.webkitAudioContext; if(C)_pa=new C();} if(_pa&&_pa.state==='suspended')_pa.resume(); }catch(e){}
  return _pa;
}
['click','touchstart','keydown'].forEach(function(ev){document.addEventListener(ev,function(){pushAudio();},{passive:true});});
function pushChime(){
  if(!pushSoundOn())return;
  var a=pushAudio(); if(!a)return;
  var seq=[[880,0],[1175,0.16],[1568,0.32],[880,0.62],[1175,0.78],[1568,0.94]], t0=a.currentTime+0.02;
  seq.forEach(function(n){
    var o=a.createOscillator(), g=a.createGain();
    o.type='sine'; o.frequency.value=n[0];
    g.gain.setValueAtTime(0.0001,t0+n[1]); g.gain.exponentialRampToValueAtTime(0.35,t0+n[1]+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t0+n[1]+0.30);
    o.connect(g); g.connect(a.destination); o.start(t0+n[1]); o.stop(t0+n[1]+0.32);
  });
  try{ if(navigator.vibrate)navigator.vibrate([200,100,200,100,400]); }catch(e){}
}
/* ---------- إشعار النظام ---------- */
function pushLangTr(){try{return localStorage.getItem('lang')==='tr';}catch(e){return false;}}
function pushTr(x){return (pushLangTr()&&window.__i18n&&x)?window.__i18n.tr(String(x)):x;}
function pushShow(title,body,tag,url){
  /* يُرجع وعداً: true إن ظهر الإشعار فعلاً. لا ينتظر عامل الخدمة أكثر من 3 ثوانٍ ثم يجرّب Notification مباشرة */
  if(pushPerm()!=='granted')return Promise.resolve(false);
  title=pushTr(title); body=pushTr(body);
  var o={body:body||'',tag:tag||('n'+Date.now()),icon:'icon-app-192.png',badge:'icon-192.png',dir:'rtl',lang:'ar',vibrate:[200,100,200,100,400],renotify:true,data:{url:url||''}};
  var direct=function(){try{new Notification(title,o);return true;}catch(e){return false;}};
  if(!(navigator.serviceWorker&&navigator.serviceWorker.ready))return Promise.resolve(direct());
  var timeout=new Promise(function(res){setTimeout(function(){res(null);},3000);});
  return Promise.race([navigator.serviceWorker.ready,timeout]).then(function(r){
    if(!r||!r.showNotification)return direct();
    return r.showNotification(title,o).then(function(){return true;},function(){return direct();});
  },function(){return direct();});
}
function pushBadge(n){
  try{ if(navigator.setAppBadge){ if(n>0)navigator.setAppBadge(n); else navigator.clearAppBadge(); } }catch(e){}
}
/* ---------- الاشتراك في Web Push ---------- */
function pushB64(s){
  var p='='.repeat((4-s.length%4)%4), b=(s+p).replace(/-/g,'+').replace(/_/g,'/'), r=atob(b), u=new Uint8Array(r.length);
  for(var i=0;i<r.length;i++)u[i]=r.charCodeAt(i); return u;
}
/* المفتاح العام من دالة الإرسال نفسها، فيتطابق دائماً مع مفتاحها الخاص */
function pushServerKey(){
  if(!SB.client.functions)return Promise.resolve(PUSH_KEY);
  return SB.client.functions.invoke('send-push',{method:'GET'}).then(function(r){
    return (r&&r.data&&r.data.publicKey)||PUSH_KEY;
  },function(){return PUSH_KEY;});
}
/* عامل الخدمة قد لا يكون مسجّلاً بعد (أو فشل تسجيله): نسجّله ولا ننتظره إلى الأبد */
function pushReg(){
  var sw=navigator.serviceWorker;
  return sw.getRegistration().then(function(r){return r||sw.register('sw.js');}).then(function(){
    return Promise.race([sw.ready,new Promise(function(res,rej){setTimeout(function(){rej(new Error('service worker timeout'));},15000);})]);
  });
}
function pushSubscribe(){
  if(!pushSupported()||!SB.client||!SB.user)return Promise.resolve(false);
  var uid=SB.user.id;
  return Promise.all([pushReg(),pushServerKey()]).then(function(x){
    var reg=x[0],want=pushB64(x[1]);
    return reg.pushManager.getSubscription().then(function(sub){
      if(sub){ var cur=sub.options&&sub.options.applicationServerKey; var same=cur&&new Uint8Array(cur).join()===want.join(); if(same)return sub; return sub.unsubscribe().then(function(){return null;}); }
      return null;
    }).then(function(sub){ return sub||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:want}); });
  }).then(function(sub){
    var j=sub.toJSON(); if(!j.keys)return false;
    return SB.client.rpc('push_subscribe',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent}).then(function(r){
      if(r&&r.error){var er=new Error(r.error.message||r.error.code||'rpc');er.code=r.error.code;throw er;}
      if(r&&r.data===false)return false;           /* حساب لم تُفعَّل صلاحيته بعد */
      PUSH_ST.uid=uid; PUSH_ST.err=''; return true;
    });
  });
}
ACT.pushEnable=function(){
  if(!pushSupported()){toast(pushIsIOS()&&!pushStandalone()?'على الآيفون: أضف التطبيق إلى الشاشة الرئيسية أولاً ثم فعّل الإشعارات':'متصفحك لا يدعم الإشعارات');return;}
  if(PUSH_ST.busy)return; PUSH_ST.busy=true; pushAudio();
  Notification.requestPermission().then(function(p){
    if(p!=='granted'){toast('لم يُسمح بالإشعارات — فعّلها من إعدادات المتصفح للموقع');return false;}
    return pushSubscribe().then(function(ok){
      toast(ok?'فُعّلت الإشعارات على هذا الجهاز':'فُعّلت إشعارات النظام (الإرسال في الخلفية يحتاج تشغيل SQL 30 ودالة الإرسال)');
      pushChime(); pushShow(brandApp(),'تم تفعيل الإشعارات بنجاح ✅','push-on','');
    },function(e){
      /* الإذن ممنوح: إشعارات النظام والنغمة تعمل محلياً؛ الفشل هنا يخص إشعارات الخلفية فقط */
      var m=String((e&&(e.message||e.details||e.code))||e||''), missing=/PGRST202|42883|push_subscribe|schema cache|could not find/i.test(m);
      toast(missing?'فُعّلت إشعارات النظام والنغمة. إشعارات الخلفية تحتاج تشغيل ملف 30 (Push) في Supabase — راجع «فحص حالة الإرسال» أسفل الصفحة.'
                   :'فُعّلت إشعارات النظام والنغمة، لكن تعذّر تفعيل إشعارات الخلفية: '+m.slice(0,140));
      pushChime(); pushShow(brandApp(),'تم تفعيل الإشعارات على هذا الجهاز ✅','push-on','');
    });
  }).then(function(){PUSH_ST.busy=false;render();},function(){PUSH_ST.busy=false;render();});
};
ACT.pushDisable=function(){
  if(!pushSupported())return;
  navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription();}).then(function(sub){
    if(!sub)return; var ep=sub.endpoint;
    return sub.unsubscribe().then(function(){return SB.client&&SB.client.rpc('push_unsubscribe',{p_endpoint:ep});});
  }).then(function(){toast('أُوقف إرسال الإشعارات إلى هذا الجهاز');render();},function(e){toast(errMsg(e));});
};
ACT.pushTest=function(){
  pushAudio(); pushChime();
  if(pushPerm()==='granted')pushShow('إشعار تجريبي','هكذا ستظهر إشعارات التطبيق على جهازك','push-test','');
  else toast('فعّل الإشعارات أولاً');
};
ACT.pushSoundToggle=function(){
  try{localStorage.setItem('pushSound',pushSoundOn()?'0':'1');}catch(e){}
  if(pushSoundOn())pushChime(); render();
};
/* ---------- بطاقة الإعداد في صفحة الإشعارات ---------- */
/* ---------- حالة الإرسال الفعلية من الخادم (لا نعد المستخدم بشيء لا يعمل) ---------- */
function pushLoadStatus(force){
  if(!SB.client||!SB.user||S.mode!=='shared')return;
  var st=S.ui.pushSt; if(!force&&st&&Date.now()-st.ts<60000)return;
  if(S.ui.pushLoading)return; S.ui.pushLoading=true;
  SB.client.rpc('push_my_status').then(function(r){
    S.ui.pushLoading=false;
    S.ui.pushSt=r&&r.error?{ts:Date.now(),err:String(r.error.message||r.error.code||'')}:{ts:Date.now(),d:r.data||{}};
    if(S.view==='notifs')render();
  },function(e){S.ui.pushLoading=false;S.ui.pushSt={ts:Date.now(),err:String(e&&e.message||e)};if(S.view==='notifs')render();});
}
function pushServerLine(){
  if(S.mode!=='shared')return 'ℹ️ الوضع المحلي: تعمل إشعارات النظام والنغمة فقط.';
  pushLoadStatus();
  var st=S.ui.pushSt;
  if(!st)return '⏳ جارٍ فحص حالة الإرسال من الخادم…';
  if(st.err)return '⚠️ تعذّر فحص الخادم ('+esc(st.err.slice(0,90))+'). غالباً لم يُشغَّل ملف 38 (تشخيص الإشعارات) بعد؛ إشعارات الخلفية قد لا تصل.';
  var d=st.d||{};
  if(!d.server_ready)return '⚠️ الخادم غير مهيأ لإرسال إشعارات والتطبيق مغلق ('+[!d.pg_net?'pg_net غير مفعّل':'',!d.url_set?'رابط الدالة push_function_url غير مضبوط':'',!d.secret_set?'السر push_secret غير مضبوط':''].filter(Boolean).join('، ')+'). أبلغ المبرمج.';
  if(!d.my_devices)return '⚠️ إذن الإشعارات ممنوح لكن هذا الجهاز غير مسجّل في الخادم، فلن تصلك إشعارات والتطبيق مغلق. اضغط «إعادة تسجيل الجهاز».';
  return '✅ الجهاز مسجّل في الخادم ('+d.my_devices+'): تصلك الإشعارات حتى والتطبيق مغلق. جرّب «إشعار حقيقي من الخادم» ثم أغلق التطبيق.';
}
ACT.pushResub=function(){
  if(!pushSupported())return; toast('جارٍ إعادة تسجيل الجهاز…');
  pushSubscribe().then(function(ok){toast(ok?'سُجّل الجهاز في الخادم ✓':'تعذّر التسجيل: تأكد من إذن الإشعارات');S.ui.pushSt=null;render();},
    function(e){toast('تعذّر التسجيل: '+String((e&&(e.message||e.code))||e).slice(0,140));S.ui.pushSt=null;render();});
};
ACT.pushTestSrv=function(){
  if(!SB.client||S.mode!=='shared'){toast('متاح عند الاتصال بالخادم فقط');return;}
  SB.client.rpc('push_test_me').then(function(r){
    if(r&&r.error){toast('تعذّر: '+String(r.error.message||r.error.code).slice(0,120)+' — شغّل ملف 38 في Supabase');return;}
    toast('أُرسل إشعار من الخادم الآن. أغلق التطبيق وانتظر ثوانٍ؛ إن لم يصل افتح «تشخيص الإرسال».');
  });
};
ACT.pushDiag=function(){
  if(!isDev()||!SB.client)return;
  SB.client.rpc('push_status').then(function(r){
    if(r&&r.error){toast('تعذّر: '+String(r.error.message||r.error.code).slice(0,120));return;}
    var d=r.data||{}, rs=(d.responses_last||[]), last=rs[0]||{}, rows=[];
    function ok(c,t,f){rows.push((c?'✅ ':'❌ ')+(c?t:f));}
    ok(d.pg_net,'pg_net مفعّل','pg_net غير مفعّل: Database ← Extensions ← pg_net');
    ok(!!d.url,'رابط الدالة مضبوط','push_function_url غير مضبوط في app_config');
    ok(d.secret_len>=8,'السر مضبوط ('+d.secret_len+' محرفاً)','push_secret ناقص أو أقصر من 8 محارف في app_config');
    ok(d.trigger,'مشغّل الإشعارات docs_push_trg موجود','المشغّل docs_push_trg غير موجود: شغّل ملف 30');
    ok(d.devices_total>0,'أجهزة مسجّلة: '+d.devices_total+' '+JSON.stringify(d.devices_by_role||{}),'لا يوجد أي جهاز مسجّل في push_subscriptions');
    var sc=last.status_code, verdict=sc==null?'لا ردود بعد (أرسل «إشعار حقيقي من الخادم» ثم أعد الفحص)':sc===200?'✅ الدالة ردّت 200: وصلت إلى خدمة الدفع':sc===403?'❌ 403: السر في app_config لا يطابق PUSH_SECRET في أسرار الدالة (أو أقصر من 8)':sc===404?'❌ 404: دالة send-push غير منشورة أو الرابط خاطئ':sc===401?'❌ 401: انشر الدالة بالخيار --no-verify-jwt':sc>=500?'❌ '+sc+': خطأ داخل الدالة — غالباً مفاتيح VAPID مفقودة أو غير مطابقة؛ راجع سجلات الدالة':'⚠ '+sc+' '+(last.content||'');
    rows.push('آخر رد من الدالة: '+verdict);
    if(last.error_msg)rows.push('رسالة: '+last.error_msg);
    rows.push('آخر إشعارات في الصندوق: '+((d.outbox_last||[]).map(function(o){return o.title;}).join(' · ')||'—'));
    M.push({title:'تشخيص إشعارات الخلفية',wide:1,body:function(){return '<div class="card"><p style="white-space:pre-wrap;line-height:2">'+rows.map(esc).join('\n')+'</p><p class="note">لا تُعرض أي أسرار. التأكد من تطابق VAPID: المفتاح العام في التطبيق (PUSH_KEY في 28_push_notifications.js) يجب أن يطابق VAPID_PUBLIC_KEY في أسرار الدالة.</p></div>';}});
  });
};
function pushCard(){
  var p=pushPerm(), h='<div class="card" id="pushcard" style="margin-top:12px"><h2>إشعارات الهاتف والنظام</h2>';
  if(!pushSupported()){
    h+='<p class="note">'+(pushIsIOS()&&!pushStandalone()?'على الآيفون: افتح الموقع في Safari ← مشاركة ← «إضافة إلى الشاشة الرئيسية»، ثم افتح التطبيق من الأيقونة وفعّل الإشعارات.':'هذا المتصفح لا يدعم إشعارات النظام.')+'</p></div>';
    return h;
  }
  h+='<p class="note">'+(p==='granted'?pushServerLine():(p==='denied'?'⛔ محظورة من المتصفح — فعّلها من إعدادات الموقع ثم أعد المحاولة.':'فعّل الإشعارات لتصلك التنبيهات (طلبات التعديل والإجازات والإعلانات…) مع نغمة، مثل أي تطبيق آخر.'))+'</p>'+
    '<div class="btns">'+
    (p==='granted'?'<button type="button" class="btn" data-act="pushTest">تجربة الإشعار والنغمة</button><button type="button" class="btn pri" data-act="pushTestSrv">تجربة إشعار حقيقي من الخادم</button><button type="button" class="btn" data-act="pushResub">إعادة تسجيل الجهاز</button>'+(isDev()?'<button type="button" class="btn" data-act="pushDiag">تشخيص الإرسال (للمبرمج)</button>':'')+'<button type="button" class="btn" data-act="pushDisable">إيقاف على هذا الجهاز</button>':
                   '<button type="button" class="btn pri" data-act="pushEnable">تفعيل الإشعارات</button>')+
    '<button type="button" class="btn" data-act="pushSoundToggle">'+(pushSoundOn()?'🔔 النغمة: تعمل':'🔕 النغمة: صامتة')+'</button></div></div>';
  return h;
}
(function(){
  var _v=VIEWS.notifs; VIEWS.notifs=function(){return _v()+pushCard();};
  var _o=ACT.openNotifs; ACT.openNotifs=function(){
    if(pushPerm()==='default'||!computeNotifs().length){S.view='notifs';render();window.scrollTo(0,0);} else _o.apply(this,arguments);
  };
})();
/* ---------- مراقب الإشعارات الجديدة ---------- */
function pushSeenKey(){return 'pushSeen:'+(SB.user?SB.user.id:'local');}
function pushWatch(){
  if(typeof vaReal==='function'&&vaReal())return;   /* أثناء «الدخول كحساب» لا إشعارات نظام ولا تسجيل مُشاهَدة */
  try{
    var list=computeNotifs().filter(function(n){return !n.read;}), key=pushSeenKey(), seen, first=false;
    try{ var raw=localStorage.getItem(key); if(raw===null)first=true; seen=raw?JSON.parse(raw):[]; }catch(e){seen=[];first=true;}
    pushBadge(list.length);
    var fresh=list.filter(function(n){return seen.indexOf(n.id)<0;});
    if(!fresh.length)return;
    var remember=function(){ try{ localStorage.setItem(key,JSON.stringify(seen.concat(fresh.map(function(n){return n.id;})).slice(-400))); }catch(e){} };
    if(first){ remember(); return; }                    // أول تشغيل: لا نُغرق المستخدم بالقديم
    var t=fresh.length===1?fresh[0].title:(pushLangTr()?(fresh.length+' yeni bildirim'):('لديك '+fresh.length+' إشعارات جديدة'));
    var b=fresh.length===1?(fresh[0].desc||''):fresh.slice(0,3).map(function(n){return n.title;}).join(' · ');
    /* «غير ظاهر» = التبويب مخفي أو النافذة بلا تركيز (كان يُعدّ ظاهراً فيُكتفى بتنبيه داخلي ولا يصل إشعار النظام) */
    var away=document.hidden||(document.hasFocus&&!document.hasFocus());
    if(away&&pushPerm()==='granted'){
      /* لا نسجّله «مُشاهَداً» إلا بعد أن يظهر فعلاً؛ وإن فشل أعدنا المحاولة في الدورة التالية */
      pushShow(t,b,'watch-'+fresh[0].id,'').then(function(ok){ if(ok){ remember(); pushChime(); } });
    } else { remember(); pushChime(); if(away) return; toast('🔔 '+t); }
  }catch(e){}
}
var _origRender_p24=render;
render=function(){ _origRender_p24.apply(this,arguments); setTimeout(pushWatch,0); };
setInterval(pushWatch,30000);
document.addEventListener('visibilitychange',function(){ pushWatch(); });
['focus','pageshow','online'].forEach(function(ev){ window.addEventListener(ev,function(){ setTimeout(pushWatch,300); }); });
/* رسائل من عامل الخدمة: وصل Push (نغمة) أو نقر على إشعار (انتقال) */
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',function(ev){
  var m=ev.data||{};
  if(m.type==='push'){ pushChime(); }
  if(m.type==='nav'&&m.url){ var v=String(m.url).replace(/^#/,''); if(v&&VIEWS[v]){ if(S.modals&&S.modals.length){S.modals=[];M.draw();} S.view=v; render(); window.scrollTo(0,0); } }
});
/* مزامنة الاشتراك بصمت إن كان الإذن ممنوحاً. تُعاد حتى تنجح: كانت محاولة واحدة بعد 6 ثوانٍ فتفوت من يسجّل دخوله بعدها،
   وتُعاد عند تبديل الحساب على الجهاز نفسه كي لا تصل إشعارات الحساب السابق. */
function pushSync(){
  if(!pushSupported()||pushPerm()!=='granted'||S.mode!=='shared'||!SB.client||!SB.user)return;
  if(typeof vaReal==='function'&&vaReal())return;
  if(PUSH_ST.uid===SB.user.id||PUSH_ST.syncing||Date.now()-PUSH_ST.tried<60000)return;
  PUSH_ST.syncing=true; PUSH_ST.tried=Date.now();
  pushSubscribe().then(function(){PUSH_ST.syncing=false;},function(e){
    PUSH_ST.syncing=false; PUSH_ST.err=String((e&&(e.message||e.code))||e).slice(0,140); console.error('push sync',e); refresh();
  });
}
setInterval(pushSync,10000);
['focus','online'].forEach(function(ev){ window.addEventListener(ev,function(){ setTimeout(pushSync,500); }); });
