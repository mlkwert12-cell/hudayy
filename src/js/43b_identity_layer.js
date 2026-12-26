/* ============================================================
   طبقة هوية «فرسان الأمة» — عرض فقط: لا تلمس الصلاحيات ولا البيانات ولا منطق الحصص/الحضور/التسميع.
   1) ترحيل الأسماء القديمة عند القراءة (في الذاكرة فقط، دون كتابة في قاعدة البيانات):
      إن كان اسم المؤسسة المخزَّن في الإعدادات أحد الأسماء التاريخية الافتراضية يُعرض «فرسان الأمة»؛
      وإن كان اسماً مخصصاً كتبه المدير فيُترك كما هو.
   2) شريط ملخص الحصة (يُستخرج من HTML الشاشة نفسه).
   ============================================================ */
(function(){
  var APP='فرسان الأمة', SUB='للقرآن الكريم وعلومه';
  function T(s){ try{ return (typeof window.tr==='function')?window.tr(s):s; }catch(e){ return s; } }
  var LEG_INST=/^\s*(حلقات\s+أنوار\s+الهداية|أنوار\s+الهداية|مؤسسة\s+هدائي\s+بركة|هدائي\s+بركة|الحلقات\s+التربوية)\s*$/;
  var LEG_ORG=/^\s*(مؤسسة\s+هدائي\s+بركة|هدائي\s+بركة|حلقات\s+أنوار\s+الهداية|الحلقات\s+التربوية)\s*$/;
  function legacy(){
    try{
      var st=S&&S.settings; if(!st) return;
      if(typeof st.institution==='string' && LEG_INST.test(st.institution)) st.institution=APP;
      var b=st.dev&&st.dev.brand; if(b&&typeof b.org2==='string'&&LEG_ORG.test(b.org2)) b.org2=SUB;
    }catch(e){}
  }
  if(typeof render==='function'){ var __r=render; render=function(){ legacy(); return __r.apply(this,arguments); }; }
  legacy();

  /* شريط ملخص الحصة */
  if(VIEWS&&typeof VIEWS.sessions==='function'){
    var __vs=VIEWS.sessions;
    VIEWS.sessions=function(){
      var h=__vs.apply(this,arguments);
      try{
        if(!S.ui||!S.ui.session||typeof h!=='string') return h;
        var k=h.indexOf('</header>'); if(k<0) return h;
        function cnt(c){ var m=h.match(new RegExp('class="'+c+'"[^>]*aria-pressed="true"','g')); return m?m.length:0; }
        var p=cnt('s-p'), l=cnt('s-l'), a=cnt('s-a');
        var tt=(h.match(/<h1>(.*?)<\/h1>/)||[])[1]||'', sub=(h.match(/<h1>.*?<\/h1><p>(.*?)<\/p>/)||[])[1]||'';
        var bar='<div class="sess-hero" role="status"><div><b>'+(sub||tt)+'</b></div><div class="st">'
          +'<span class="p"><i></i>'+T('حاضر')+' '+p+'</span><span class="l"><i></i>'+T('متأخر')+' '+l+'</span><span class="a"><i></i>'+T('غائب')+' '+a+'</span></div></div>';
        return h.slice(0,k+9)+bar+h.slice(k+9);
      }catch(e){ return h; }
    };
  }
})();
