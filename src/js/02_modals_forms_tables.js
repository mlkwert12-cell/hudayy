/* ============================================================
   field() — بناء حقل واحد داخل نموذج
   ============================================================ */
function field(f, v){
  var id='f_'+f.k;
  var val=(v && v[f.k]!=null) ? v[f.k] : (f.def!=null ? f.def : '');
  var req=f.req ? ' required' : '';
  var c;
  if(f.t==='select'){
    c='<select id="'+id+'" name="'+f.k+'"'+req+'>'+
      (f.o||[]).map(function(o){
        var ov=Array.isArray(o)?o[0]:o;
        var ol=Array.isArray(o)?o[1]:o;
        return '<option value="'+esc(ov)+'"'+(String(ov)===String(val)?' selected':'')+'>'+esc(ol)+'</option>';
      }).join('')+'</select>';
  }else if(f.t==='chk'){
    c='<label class="chk" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="'+id+'" name="'+f.k+'" value="1"'+(val?' checked':'')+'> '+esc(f.l)+'</label>';
  }else if(f.t==='textarea'){
    c='<textarea id="'+id+'" name="'+f.k+'"'+req+'>'+esc(val)+'</textarea>';
  }else{
    c='<input id="'+id+'" name="'+f.k+'" type="'+(f.t||'text')+'" value="'+esc(val)+'"'+req+
      (f.ro?' readonly':'')+
      (f.t==='number'
        ? ' min="'+(f.min!=null?f.min:0)+'"'+(f.max!=null?' max="'+f.max+'"':'')+' step="any" inputmode="decimal"'
        : '')+
      (f.list?' list="dl_'+f.k+'"':'')+'>';
    if(f.list){
      c+='<datalist id="dl_'+f.k+'">'+
        f.list.map(function(x){return '<option value="'+esc(x)+'">';}).join('')+
        '</datalist>';
    }
  }
  return '<div class="fld'+(f.full?' full':'')+'"'+(f.showIf?' data-showif="'+f.showIf+'"':'')+(f.hideIf?' data-hideif="'+f.hideIf+'"':'')+'>'+
    (f.t==='chk'?'':'<label for="'+id+'">'+esc(f.l)+(f.req?' *':'')+'</label>')+
    c+
    (f.hint?'<span class="hint" id="h_'+f.k+'">'+esc(f.hint)+'</span>':'')+
    '</div>';
}
/* ============================================================
   formBody() — بناء النموذج الكامل
   ============================================================ */
function formBody(def){
  return '<form id="mform" novalidate>'+
    '<div class="ff">'+def.fields.map(function(f){return field(f, def.values);}).join('')+'</div>'+
    '<div class="ferr" id="ferr" role="alert"></div>'+
    '<div class="mact" style="margin-top:14px">'+
      '<button type="submit" class="btn pri" id="msave">'+esc(def.submitLabel||'حفظ')+'</button>'+
      '<button type="button" class="btn" data-act="close">إلغاء</button>'+
    '</div></form>';
}
/* إظهار/إخفاء الحقول المرتبطة بخانة اختيار داخل النماذج (showIf / hideIf) */
function syncCond(form){
  [].forEach.call(form.querySelectorAll('[data-showif],[data-hideif]'),function(el){
    var k=el.getAttribute('data-showif')||el.getAttribute('data-hideif');
    var chk=form.elements[k];
    var on=!!(chk&&chk.checked);
    var show=el.hasAttribute('data-showif')?on:!on;
    el.style.display=show?'':'none';
    [].forEach.call(el.querySelectorAll('input,select,textarea'),function(i){i.disabled=!show;});
  });
}
document.addEventListener('change',function(ev){
  var t=ev.target;
  if(t&&t.type==='checkbox'&&t.form&&t.form.id==='mform')syncCond(t.form);
});
/* ============================================================
   M.draw() — النسخة الكاملة (تستبدل الـ placeholder)
   ============================================================ */
M.draw=function(focus){
  var root=$('#mroot');
  if(!root)return;
  var top=S.modals[S.modals.length-1];
  if(!top){
    root.innerHTML='';
    document.documentElement.classList.remove('lock');
    return;
  }
  var title=typeof top.title==='function'?top.title():top.title;
  var body;
  if(top.fields){
    body=(top.intro||"")+formBody(top);
  }else if(typeof top.body==='function'){
    body=top.body();
  }else{
    body=String(top.body||'');
  }
  root.innerHTML='<div class="ov" id="ov">'+
    '<div class="md'+(top.wide?' wide':'')+'" role="dialog" aria-modal="true" aria-labelledby="mt">'+
      '<div class="mh">'+
        '<h2 id="mt">'+esc(title)+'</h2>'+
        '<button type="button" class="ibtn" data-act="close" aria-label="إغلاق">'+ico('x')+'</button>'+
      '</div>'+
      '<div class="mb">'+body+'</div>'+
    '</div></div>';
  document.documentElement.classList.add('lock');
  var _mf=$('#mform'); if(_mf) syncCond(_mf);
  if(focus && top.fields){
    var firstInput=$('#mroot input:not([readonly]),#mroot select');
    if(firstInput)try{firstInput.focus();}catch(e){}
  }
};
/* ============================================================
   confirmBox() — نافذة تأكيد قابلة لإعادة الاستخدام
   ============================================================ */
function confirmBox(title, text, label, fn){
  M.push({
    title:title,
    body:function(){
      return '<p>'+esc(text)+'</p>'+
        '<div class="mact">'+
          '<button type="button" class="btn pri danger" data-act="confirmYes" style="color:var(--accent-ink)">'+esc(label)+'</button>'+
          '<button type="button" class="btn" data-act="close">إلغاء</button>'+
        '</div>';
    },
    yes:fn
  });
}
/* ============================================================
   سؤال التأكيد داخل التطبيق بدل نافذة المتصفح (التي تعرض رابط الموقع)
   ============================================================ */
var HB_PASS={};
function hbAsk(text,yes){
  if(document.getElementById('hbask'))return;
  var tr=function(x){return (window.__i18n&&localStorage.getItem('lang')==='tr')?window.__i18n.tr(x):x;};
  var o=document.createElement('div'); o.id='hbask'; o.setAttribute('role','alertdialog'); o.setAttribute('aria-modal','true');
  o.innerHTML='<div class="card"><h2>'+esc(tr('فرسان الأمة'))+'</h2><p style="white-space:pre-line">'+esc(tr(text))+'</p><div class="btns">'+
    '<button type="button" class="btn pri" data-y="1">'+esc(tr('نعم'))+'</button><button type="button" class="btn" data-n="1">'+esc(tr('إلغاء'))+'</button></div></div>';
  o.addEventListener('click',function(ev){
    ev.stopPropagation();
    var y=ev.target.closest('[data-y]');
    if(y||ev.target.closest('[data-n]')||ev.target===o){ o.remove(); if(y)yes(); }
  });
  document.body.appendChild(o);
}
/* للدوال المتزامنة: يسأل أول مرة ويعيد تنفيذ الإجراء عند «نعم» */
function hbOk(text,rerun){
  if(HB_PASS[text])return true;
  hbAsk(text,function(){ HB_PASS[text]=1; try{rerun();}finally{delete HB_PASS[text];} });
  return false;
}

/* ============================================================
   tbl() — مولّد الجداول
   ============================================================ */
function tbl(cols, rows, foot){
  if(!rows.length)return '';
  return '<div class="tw"><table>'+
    '<thead><tr>'+
      cols.map(function(c){return '<th class="'+(c.n?'n':'')+'">'+c.h+'</th>';}).join('')+
    '</tr></thead>'+
    '<tbody>'+
      rows.map(function(r){
        return '<tr>'+cols.map(function(c){
          return '<td class="'+(c.n?'n':'')+(c.a?' act':'')+'">'+c.f(r)+'</td>';
        }).join('')+'</tr>';
      }).join('')+
    '</tbody>'+
    (foot||'')+
  '</table></div>';
}
/* ============================================================
   emptyBox() — صندوق "لا بيانات"
   ============================================================ */
function emptyBox(t, sub, btn){
  return '<div class="empty">'+
    '<b>'+esc(t)+'</b>'+
    (sub?'<span>'+esc(sub)+'</span>':'')+
    (btn||'')+
  '</div>';
}
/* ============================================================
   vh() — عنوان الصفحة مع أزرار
   ============================================================ */
function vh(title, sub, btns){
  return '<header class="vh">'+
    '<div><h1>'+title+'</h1><p>'+(sub||'')+'</p></div>'+
    '<div class="btns noprint">'+(btns||'')+'</div>'+
  '</header>';
}
/* ============================================================
   bindAttr() — سهولة ربط data-bind
   ============================================================ */
function bindAttr(k){return 'data-bind="'+k+'"';}
/* ============================================================
   selOpts() — خيارات select
   ============================================================ */
function selOpts(list, cur, allLabel){
  var html=allLabel?'<option value="">'+esc(allLabel)+'</option>':'';
  html+=(list||[]).map(function(o){
    var v=Array.isArray(o)?o[0]:o;
    var l=Array.isArray(o)?o[1]:o;
    return '<option value="'+esc(v)+'"'+(String(v)===String(cur)?' selected':'')+'>'+esc(l)+'</option>';
  }).join('');
  return html;
}
/* ============================================================
   stackBars() — مخطط أعمدة مكدسة
   ============================================================ */
function stackBars(rows, series){
  var max=Math.max.apply(null, [1].concat(rows.map(function(r){
    return r.vals.reduce(function(a,b){return a+b;}, 0);
  })));
  return '<div class="legend">'+
    series.map(function(s){return '<span><i class="sw '+s.c+'"></i>'+s.n+'</span>';}).join('')+
  '</div>'+
  rows.map(function(r){
    return '<div class="brow">'+
      '<div class="blabel">'+esc(r.label)+'</div>'+
      '<div class="btrack">'+
        r.vals.map(function(v,i){
          return v>0?'<span class="seg '+series[i].c+'" style="width:'+(v/max*100).toFixed(2)+'%"></span>':'';
        }).join('')+
      '</div>'+
      '<div class="bval"><b>'+r.total+'</b><small>'+r.detail+'</small></div>'+
    '</div>';
  }).join('');
}
/* ============================================================
   معالجة إرسال النماذج
   ============================================================ */
(function(){
  var _push=M.push, _pop=M.pop;
  M.push=function(def){S.modalDirty=false;if(def&&typeof def==='object')def.openedAt=Date.now();return _push.apply(M,arguments);};
  M.pop=function(){
    var top=S.modals[S.modals.length-1];
    if(S.modalDirty&&top&&top.fields){
      hbAsk('توجد بيانات غير محفوظة. هل تريد الإغلاق دون حفظ؟',function(){ if(S.modals[S.modals.length-1]===top){S.modalDirty=false;M.pop();} });
      return;
    }
    S.modalDirty=false;
    return _pop.apply(M,arguments);
  };
  ['input','change'].forEach(function(n){
    document.addEventListener(n,function(ev){
      if(ev.target&&ev.target.closest&&ev.target.closest('#mform'))S.modalDirty=true;
    });
  });
})();
document.addEventListener('submit',function(ev){
  if(!ev.target||ev.target.id!=='supportform')return;
  ev.preventDefault();
  if(!(canAdmin()||myRole()==='rm'))return;
  var o={}; new FormData(ev.target).forEach(function(v,k){o[k]=String(v||'').replace(/[^\d+]/g,'');});
  var ps=[];
  if(canAdmin()&&('sp_global' in o)){var full=Object.assign({},S.settings,{supportPhone:o.sp_global});delete full.id;ps.push(Data.put('settings','main',full));}
  S.regions.forEach(function(r){var k='rg_'+r.id;if((k in o)&&o[k]!==String(r.supportPhone||''))ps.push(Data.put('regions',r.id,Object.assign({},r,{supportPhone:o[k]})));});
  Promise.all(ps).then(function(){toast('حُفظت أرقام الدعم');render();},function(e){toast('فشل الحفظ: '+errMsg(e));});
});
document.addEventListener('submit',function(ev){
  if(!ev.target||ev.target.id!=='lockform')return;
  ev.preventDefault();
  if(!canLockCfg())return;
  var v=Math.max(0,Math.round(num(new FormData(ev.target).get('sessionLockMin'))));
  var full=Object.assign({},S.settings,{sessionLockMin:v}); delete full.id;
  Data.put('settings','main',full).then(function(){toast('حُفظت مدة الإغلاق التلقائي');render();},function(e){toast('فشل الحفظ: '+errMsg(e));});
});
/* حفظ حقل في وثيقة إعداد المركز (mgrades/sesscfg|id) مع إبقاء بقية الحقول؛ قيمة null تحذف الحقل، وإن فرغت الوثيقة تُحذف */
function cfgPatch(cid,patch){
  var g=(S.mgrades||[]).filter(function(x){return x.id==='sesscfg|'+cid;})[0],d={kind:'cfg',centerId:cid};
  ['sessionEditHours','hijriAdjust'].forEach(function(k){if(g&&g[k]!==undefined&&g[k]!==null&&g[k]!=='')d[k]=g[k];});
  Object.keys(patch).forEach(function(k){if(patch[k]===null)delete d[k];else d[k]=patch[k];});
  if(d.sessionEditHours===undefined&&d.hijriAdjust===undefined)return g?Data.del('mgrades','sesscfg|'+cid):null;
  return Data.put('mgrades','sesscfg|'+cid,d);
}
document.addEventListener('submit',function(ev){
  if(!ev.target||ev.target.id!=='editwinform')return;
  ev.preventDefault();
  if(myLevel()<3||!canWrite())return;
  var o={}; new FormData(ev.target).forEach(function(v,k){o[k]=String(v==null?'':v).trim();});
  function hrs(x){return Math.max(0,Math.min(24*60,Math.round(num(x)*100)/100));}
  var ps=[];
  if(canAdmin()&&('ew_global' in o)){
    var full=Object.assign({},S.settings); delete full.id;
    if(o.ew_global==='') delete full.sessionEditHours; else full.sessionEditHours=hrs(o.ew_global);
    ps.push(Data.put('settings','main',full));
  }
  var allV=(myLevel()>=4&&o.ew_all!==undefined&&o.ew_all!=='')?hrs(o.ew_all):null;
  (S.centers||[]).forEach(function(c){
    var k='ew_'+c.id,g=(S.mgrades||[]).filter(function(x){return x.id==='sesscfg|'+c.id;})[0];
    var had=g&&g.sessionEditHours!==undefined&&g.sessionEditHours!==null&&g.sessionEditHours!=='';
    if(allV!==null){ps.push(cfgPatch(c.id,{sessionEditHours:allV}));return;}
    if(!(k in o))return;
    if(o[k]===''){ if(had)ps.push(cfgPatch(c.id,{sessionEditHours:null})); return; }
    var v=hrs(o[k]); if(had&&num(g.sessionEditHours)===v)return;
    ps.push(cfgPatch(c.id,{sessionEditHours:v}));
  });
  Promise.all(ps.filter(Boolean)).then(function(){toast('حُفظت مدة تعديل الحصص');render();},function(e){toast('فشل الحفظ: '+errMsg(e));});
});
document.addEventListener('submit',function(ev){
  if(!ev.target||ev.target.id!=='hijriform')return;
  ev.preventDefault();
  if(myLevel()<3||!canWrite())return;
  var o={}; new FormData(ev.target).forEach(function(v,k){o[k]=String(v==null?'':v).trim();});
  var ps=[];
  if(canAdmin()&&('hj_global' in o)){
    var full=Object.assign({},S.settings); delete full.id;
    if(o.hj_global==='') delete full.hijriAdjust; else full.hijriAdjust=hijriAdjClamp(o.hj_global);
    ps.push(Data.put('settings','main',full));
  }
  var allV=(myLevel()>=4&&o.hj_all!==undefined&&o.hj_all!=='')?hijriAdjClamp(o.hj_all):null;
  (S.centers||[]).forEach(function(c){
    var k='hj_'+c.id,g=(S.mgrades||[]).filter(function(x){return x.id==='sesscfg|'+c.id;})[0];
    var had=g&&g.hijriAdjust!==undefined&&g.hijriAdjust!==null&&g.hijriAdjust!=='';
    if(allV!==null){ps.push(cfgPatch(c.id,{hijriAdjust:allV}));return;}
    if(!(k in o))return;
    if(o[k]===''){ if(had)ps.push(cfgPatch(c.id,{hijriAdjust:null})); return; }
    var v=hijriAdjClamp(o[k]); if(had&&hijriAdjClamp(g.hijriAdjust)===v)return;
    ps.push(cfgPatch(c.id,{hijriAdjust:v}));
  });
  Promise.all(ps.filter(Boolean)).then(function(){toast('حُفظ تصحيح التاريخ الهجري');render();},function(e){toast('فشل الحفظ: '+errMsg(e));});
});
document.addEventListener('submit',function(ev){
  var f=ev.target;
  if(!f||f.id!=='mform')return;
  ev.preventDefault();
  var top=S.modals[S.modals.length-1];
  if(!top||!top.submit)return;
  if(!f.checkValidity()){
    f.reportValidity();
    return;
  }
  var vals={};
  new FormData(f).forEach(function(v,k){vals[k]=v;});
  var btn=$('#msave');
  if(btn)btn.disabled=true;
  var out, n0=toast.n||0;
  S.modalDirty=false;
  try{out=top.submit(vals);}
  catch(e){out=errMsg(e);}
  Promise.resolve(out).then(function(msg){
    if(typeof msg==='string'&&msg){
      var er=$('#ferr');
      if(er)er.textContent=msg;
      if(btn)btn.disabled=false;
      S.modalDirty=true;
      toast('لم يتم الحفظ: '+msg);
    }else{
      S.modalDirty=false;
      M.pop();
      if((toast.n||0)===n0)toast('تم الحفظ بنجاح');
    }
  },function(e){
    var er=$('#ferr');
    if(er)er.textContent=errMsg(e);
    if(btn)btn.disabled=false;
    S.modalDirty=true;
    toast('فشل الحفظ: '+errMsg(e));
  });
});
