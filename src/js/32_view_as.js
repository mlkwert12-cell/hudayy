/* ============================================================
   37_view_as.js — «الدخول كحساب» لحساب المبرمج وحده (بلا كلمة مرور)
   • من «الحسابات» يضغط المبرمج على حساب فيرى التطبيق كما يراه صاحبه تماماً (الدور والنطاق والقوائم والشاشات).
   • هذا «عرض بهوية صاحب الحساب» على جلسة المبرمج: لا جلسة دخول حقيقية للحساب الآخر، ولا يُغيَّر شيء في كلمة مرور أحد.
     البيانات تُقرأ بصلاحيات المبرمج ثم تُفلتَر في الواجهة بنطاق الحساب (applyScope) — فلا يُختبر RLS الخادم لذلك المستخدم.
   • وضعان: «مشاهدة» (للقراءة فقط: يُحظر أي حفظ في الواجهة وعلى مستوى الشبكة) و«تجربة» (الحفظ يعمل فعلاً على البيانات الحقيقية).
   • لا يعمل إلا إذا كان دور الجلسة الحقيقي admin؛ والدخول لا يبقى بعد إعادة تحميل الصفحة.
   ============================================================ */
var VA_READ_RPC = /\/rest\/v1\/rpc\/(attendance_scoped|docs_scoped_page|docs_changed_since|points_many|halaqa_rank|verify_certificate|get_certificate_public|points_server_enabled|admin_users_activity|security_check_now)(\?|$)/;
function vaReal(){ return S._vaReal || null; }
function vaIsDev(){ var r = vaReal(); return S.mode==='shared' && !!SB.client && (r ? r.role : myRole())==='admin'; }
function dataRole(){ var r = vaReal(); return r ? r.role : myRole(); }          // يُستعمل في طبقة جلب البيانات: تبقى بصلاحيات المبرمج
function vaViewOnly(){ return !!(S.va && S.va.mode==='view'); }
/* fetch المخصّص لعميل Supabase: في وضع المشاهدة يرفض أي كتابة (REST/RPC/تخزين/دوال) عدا قراءات مسمّاة */
function vaFetch(input, init){
  try{
    if(vaViewOnly()){
      var m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var u = String((input && input.url) || input);
      if(m!=='GET' && m!=='HEAD' && m!=='OPTIONS' && u.indexOf('/auth/v1/')<0 && !VA_READ_RPC.test(u)){
        return Promise.resolve(new Response(JSON.stringify({code:'va_readonly', message:'وضع المشاهدة: الحفظ معطّل'}), {status:403, headers:{'Content-Type':'application/json'}}));
      }
    }
  }catch(e){}
  return fetch(input, init);
}
/* ---------- حظر الكتابة من الواجهة في وضع المشاهدة ---------- */
var _va_canWrite = canWrite;
canWrite = function(){ return vaViewOnly() ? false : _va_canWrite.apply(this, arguments); };
['put','del','mergeMarks'].forEach(function(k){
  var o = Data[k];
  if(typeof o !== 'function') return;
  Data[k] = function(){
    if(vaViewOnly()){ toast('وضع المشاهدة: لا يمكن الحفظ. اختر «تجربة» من «الحسابات» إن أردت تجربة العمليات.'); return Promise.reject(new Error('view-only')); }
    return o.apply(this, arguments);
  };
});
/* لا نحفظ لقطة العمل دون اتصال ولا نُشعر النظام بإشعارات الحساب المعروض */
var _va_snap = (typeof ed_snapSoon==='function') ? ed_snapSoon : null;
if(_va_snap) ed_snapSoon = function(){ if(vaReal()) return; return _va_snap.apply(this, arguments); };

/* ---------- الشريط العلوي الثابت ---------- */
function vaBar(){
  var el = document.getElementById('vaBar');
  if(!S.va){ if(el) el.remove(); document.body.style.paddingTop=''; return; }
  if(!el){ el = document.createElement('div'); el.id = 'vaBar'; document.body.appendChild(el); }
  var view = S.va.mode==='view';
  el.setAttribute('style','position:fixed;top:0;left:0;right:0;z-index:99999;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:6px 12px;font-size:14px;font-weight:700;color:#fff;background:'+(view?'#1f6f8b':'#b3541e')+';box-shadow:0 2px 8px rgba(0,0,0,.25)');
  el.innerHTML = '<span>'+(view?'👁 وضع المشاهدة (قراءة فقط)':'🧪 وضع التجربة (الحفظ فعلي)')+' — أنت ترى التطبيق كما يراه «'+esc(S.va.name)+'» ('+esc(roleName(S.va.role))+')</span>'+
    '<button type="button" data-act="vaExit" style="border:0;border-radius:8px;padding:4px 12px;font-weight:700;cursor:pointer">رجوع إلى حسابي</button>';
  document.body.style.paddingTop = '44px';
}
ACT.vaStart = function(d){
  if(!vaIsDev() || vaReal()) return;
  var u = (SB.users||[]).filter(function(x){ return x.id===d.id; })[0]; if(!u || u.id===(SB.user&&SB.user.id)) return;
  var mode = d.mode==='user' ? 'user' : 'view';
  function go(){
    toast('… يُفتح الحساب');
    SB.client.from('profiles').select('*').eq('id', u.id).maybeSingle().then(function(r){
      var p = r && r.data; if(!p){ toast('تعذّر قراءة الحساب'); return; }
      S._vaReal = {role:S.role, profile:S.profile, user:SB.user, view:S.view};
      S.va = {id:p.id, name:p.name||p.email||'', email:p.email||'', role:p.role||'pending', mode:mode};
      S.profile = p; S.role = p.role || 'pending'; SB.user = Object.assign({}, S._vaReal.user, {id:p.id, email:p.email});
      S.modals = []; try{ M.draw(); }catch(e){}
      S.view = 'dash'; vaBar(); render(); window.scrollTo(0,0);
    }, function(){ toast('تعذّر الاتصال'); });
  }
  if(mode==='user') confirmBox('تجربة كمستخدم', 'ستعمل بصلاحيات «'+(u.name||u.email)+'» وأي تغيير تجريه يُحفظ فعلاً في البيانات الحقيقية. للتصفح الآمن اختر «مشاهدة».', 'متابعة', go);
  else go();
};
ACT.vaExit = function(){
  var r = vaReal(); if(!r) return;
  S.role = r.role; S.profile = r.profile; SB.user = r.user; S._vaReal = null; S.va = null;
  S.modals = []; try{ M.draw(); }catch(e){}
  S.view = 'acc'; vaBar(); render(); window.scrollTo(0,0);
  toast('عدتَ إلى حسابك');
};
/* ---------- أزرار القائمة والبحث (تستدعيها sbUsersCard) ---------- */
function vaBtns(u){
  if(!vaIsDev() || vaReal() || !u || u.id===(SB.user&&SB.user.id)) return '';
  return ' <button type="button" class="btn" data-act="vaStart" data-id="'+esc(u.id)+'" data-mode="view">👁 مشاهدة</button>'+
         ' <button type="button" class="btn" data-act="vaStart" data-id="'+esc(u.id)+'" data-mode="user">🧪 تجربة</button>';
}
function vaSearchBox(){
  if(!vaIsDev()) return '';
  return '<div class="filters"><input id="vaq" type="search" '+bindAttr('vaq')+' value="'+esc(S.ui.vaq||'')+'" placeholder="ابحث بالاسم أو البريد أو الصلاحية للدخول كحساب" aria-label="بحث"></div>';
}
function vaFilterUsers(list){
  if(!Array.isArray(list)) return list;   /* قبل اكتمال تحميل قائمة المستخدمين */
  if(!vaIsDev()) return list;
  var q = String(S.ui.vaq||'').trim().toLowerCase();
  var out = !q ? list : list.filter(function(u){ return [u.name,u.email,roleName(u.role)].some(function(x){ return String(x||'').toLowerCase().indexOf(q)>=0; }); });
  return out.slice(0, 150);
}
