/* ============================================================
   34) حفظ ما يكتبه المستخدم عند أي إعادة رسم
       (تحديث بيانات في الخلفية / مزامنة لحظية / إعادة رسم نافذة) كان يمسح النص من الحقول غير المربوطة
       فيظهر أن الكتابة لا تعمل أول مرة. تُحفظ مسودة الحقول النصية وتُعاد بعد الرسم، وتُمسح عند أي ضغط على زر
       (فالإجراءات تقرأ الحقول بنفسها) وعند تغيير الصفحة أو النافذة.
   ============================================================ */
var FK = {v:{}, m:{}, view:null, top:null};
function fkKey(el){
  if(el.id) return '#'+el.id;
  var n = el.getAttribute && el.getAttribute('name');
  return n ? ((el.form && el.form.id) || '') + '|' + n : '';
}
function fkText(el){
  if(!el || !el.tagName) return false;
  if(el.tagName === 'TEXTAREA') return true;
  if(el.tagName !== 'INPUT') return false;
  return /^(text|search|tel|email|url|number|date|time)?$/i.test(el.getAttribute('type') || '');
}
function fkClear(){ FK.v = {}; FK.m = {}; }
document.addEventListener('input', function(ev){
  var el = ev.target; if(!fkText(el) || el.id === 'gq' || el.getAttribute('data-bind')) return;
  var k = fkKey(el); if(!k) return;
  var inModal = !!(el.closest && el.closest('#mroot')), inMain = !!(el.closest && el.closest('#main'));
  if(!inModal && !inMain) return;
  (inModal ? FK.m : FK.v)[k] = {val:el.value, s:el.selectionStart, e:el.selectionEnd};
  if(!inModal) FK.view = S.view;
}, true);
document.addEventListener('click', function(ev){
  var t = ev.target; if(t && t.closest && t.closest('[data-act]')) fkClear();
}, true);
document.addEventListener('submit', fkClear, true);
function fkRestore(root, store){
  if(!root) return;
  Object.keys(store).forEach(function(k){
    var d = store[k], el = null;
    if(k.charAt(0) === '#') el = document.getElementById(k.slice(1));
    else { var p = k.split('|'); var f = p[0] ? document.getElementById(p[0]) : root; if(f) el = f.querySelector('[name="'+p[1]+'"]'); }
    if(!el || !root.contains(el) || !fkText(el) || el.value === d.val) return;
    el.value = d.val;
    if(document.activeElement === el){ try{ el.setSelectionRange(d.s, d.e); }catch(e){} }
  });
}
var _fk_render = render;
render = function(){
  _fk_render.apply(this, arguments);
  if(FK.view !== S.view){ FK.v = {}; FK.view = S.view; return; }
  fkRestore(document.getElementById('main'), FK.v);
};
var _fk_draw = M.draw;
M.draw = function(){
  var top = S.modals[S.modals.length - 1];
  if(top !== FK.top){ FK.m = {}; FK.top = top; }
  _fk_draw.apply(this, arguments);
  fkRestore(document.getElementById('mroot'), FK.m);
};
