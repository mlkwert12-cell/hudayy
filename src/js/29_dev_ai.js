/* ============================================================
   34_dev_ai.js — «مساعد المبرمج» (ذكاء صنعي) داخل لوحة المبرمج
   • تكتب ما تريده بالعربية فيقترح المساعد تعديلاً جاهزاً (حقول إجبارية، نصوص، ألوان، أقسام، أزرار، باركود، قواعد...).
   • لا يُطبَّق شيء تلقائياً: ترى قائمة بما سيتغيّر ثم تضغط «تطبيق». كل اقتراح يُنقّى هنا بقوائم بيضاء قبل أي حفظ.
   • يعرف كل قواعد التطبيق وتفاصيله، لكنها محفوظة في الخادم فقط (جدول dev_kb + دالة dev_ai_kb() لا يقرؤها إلا role=admin) ولا تُضمَّن في index.html؛ تُولَّد من ملف المعرفة في deploy بـ gen_ai_knowledge.py.
   • إن احتاج الطلب تغيير كود التطبيق كتب مهمة جاهزة لـ Claude Code (حقل code).
   • إن احتاج الطلب تغييراً في قاعدة البيانات يكتب لك SQL جاهزاً تنسخه وتشغّله بنفسك في Supabase ← SQL Editor (لا يُنفَّذ من التطبيق).
   • الاتصال عبر دالة Supabase «dev-assistant» (مفتاح الذكاء الصنعي على الخادم فقط، ومقصورة على حساب المبرمج). الإعداد: docs/setup/DEV_AI_SETUP_ar.md
   • يُرسل للمساعد: إعدادات المبرمج الحالية + كتالوج النوافذ والأقسام وأسماء الإجراءات. لا تُرسل أي بيانات طلاب أو معلمين.
   ============================================================ */
var AI = {busy:false};
/* تعليمات المساعد ومعرفة التطبيق لا تُضمَّن في هذا الملف (يراه كل المستخدمين): تُقرأ من الخادم عبر الدالة dev_ai_kb() المقصورة على حساب المبرمج (database/generated/36_dev_knowledge.sql). */
function aiChat(){ S.ui.aiChat = S.ui.aiChat || []; return S.ui.aiChat; }
function aiClone(o){ return JSON.parse(JSON.stringify(o===undefined ? null : o)); }

/* ---------- السياق المرسل ---------- */
function aiContext(){
  var d = aiClone(DV()) || {};
  if(d.brand){ delete d.brand.logo; delete d.brand.qrLogo; delete d.brand.logo2; delete d.brand.wm; delete d.brand.icon; }
  delete d.log;
  var forms = Object.keys(FRM.cat).map(function(sig){
    var e = FRM.cat[sig], ov = frmReq()[sig] || {};
    return {sig:sig, title:e.t, group:e.g, fields:e.f.map(function(f){ var o = {k:f.k, l:f.l, req:((f.k in ov) ? ov[f.k] : f.r) ? 1 : 0}; if(f.r && f.h) o.lock = 1; return o; })};
  });
  var acts = Object.keys(ACT).filter(function(k){ return /^[A-Za-z0-9_]+$/.test(k) && k.indexOf('dev')!==0 && k.indexOf('ai')!==0; }).slice(0,400);
  return {
    app: 'فرسان الأمة — إدارة الحلقات (نسخة ثابتة HTML على Vercel + قاعدة Supabase؛ جدول docs(col,id,data jsonb) لكل البيانات، وprofiles(id,email,name,role,disabled)، والإعدادات في docs col=settings id=main)',
    dev: d,
    institution: (S.settings && S.settings.institution) || '',
    forms: forms,
    nav: NAV_ALL.filter(function(n){ return n[0]!=='dev'; }).map(function(n){ return [n[0], n[1]]; }),
    roles: DB_ROLES.map(function(r){ return r[0]; }),
    colors: DEV_COLORS.map(function(c){ return [c[0], c[1], c[2]]; }),
    acts: acts
  };
}

/* ---------- تنقية اقتراح المساعد (قوائم بيضاء) ---------- */
function aiNormQr(o){
  var r = {};
  if(o.on===false) r.on = false; if(o.logo===false) r.logo = false; if(o.caption===false) r.caption = false;
  if(o.pos==='br') r.pos = 'br'; if(o.shape==='round') r.shape = 'round';
  var sz = parseFloat(o.size); if(isFinite(sz) && sz>=70 && sz<=130 && Math.round(sz)!==92) r.size = Math.round(sz);
  if(/^#[0-9A-Fa-f]{6}$/.test(String(o.color||'')) && String(o.color).toUpperCase()!=='#8C6D31') r.color = QR.safeDark(String(o.color).toUpperCase());
  if(/^https:\/\/[^\s"'<>#]+$/.test(String(o.base||''))) r.base = String(o.base);
  return r;
}
function aiTxt(x, n){ return String(x==null?'':x).replace(/[\u0000-\u001f]/g,' ').trim().slice(0, n); }
function aiClean(patch){
  var out = {}, sum = [], drop = [];
  if(!patch || typeof patch!=='object' || Array.isArray(patch)) return {clean:out, sum:sum, drop:drop};
  var keys = ['req','labels','hiddenNav','navRole','rules','certQr','layout','brand','custom','btn'];
  Object.keys(patch).forEach(function(k){ if(keys.indexOf(k)<0) drop.push('إعداد غير مدعوم: '+aiTxt(k,30)); });
  keys.forEach(function(k){
    if(!(k in patch)) return;
    var v = patch[k];
    if(v===null){ out[k] = null; sum.push('إرجاع «'+(DEV_KEY_AR[k]||k)+'» للافتراضي'); return; }
    if(k==='req'){
      var rq = {};
      Object.keys(v||{}).forEach(function(sig){
        var e = FRM.cat[sig]; if(!e){ drop.push('نافذة غير معروفة: '+aiTxt(sig,20)); return; }
        Object.keys(v[sig]||{}).forEach(function(fk){
          var f = e.f.filter(function(x){return x.k===fk;})[0]; if(!f){ drop.push('حقل غير معروف: '+aiTxt(fk,20)); return; }
          var raw = v[sig][fk], val = (raw===true||raw===1) ? 1 : ((raw===false||raw===0) ? 0 : null); if(val===null) return;
          if(!val && f.r && f.h){ drop.push('«'+f.l+'» يفرضه كود الحفظ فلا يصير اختيارياً'); return; }
          (rq[sig] = rq[sig] || {})[fk] = (val === (f.r?1:0)) ? null : val;
          sum.push('«'+e.t+'» ← «'+f.l+'»: '+(val?'إجباري':'اختياري'));
        });
      });
      if(Object.keys(rq).length) out.req = rq;
    } else if(k==='labels'){
      var lb = {}, n = 0;
      Object.keys(v||{}).forEach(function(a){
        if(n++ >= 100) return; var from = aiTxt(a,80); if(!from) return;
        if(v[a]===null){ lb[from] = null; sum.push('إلغاء استبدال «'+from+'»'); return; }
        var to = aiTxt(v[a],80); if(!to) return; lb[from] = to; sum.push('استبدال «'+from+'» بـ «'+to+'»');
      });
      if(Object.keys(lb).length) out.labels = lb;
    } else if(k==='hiddenNav'){
      var ids = (Array.isArray(v)?v:[]).filter(function(i){ return NAV_ALL.some(function(n){ return n[0]===i && i!=='dash' && i!=='dev'; }); });
      out.hiddenNav = ids.filter(function(i,x){ return ids.indexOf(i)===x; });
      sum.push('إخفاء عن الجميع: '+(out.hiddenNav.map(aiNavName).join('، ') || 'لا شيء'));
    } else if(k==='navRole'){
      var nr = {};
      Object.keys(v||{}).forEach(function(r){
        if(!DB_ROLES.some(function(x){return x[0]===r;})) { drop.push('دور غير معروف: '+aiTxt(r,15)); return; }
        var l = (Array.isArray(v[r])?v[r]:[]).filter(function(i){ return NAV_ALL.some(function(n){ return n[0]===i && i!=='dash' && i!=='dev'; }); });
        nr[r] = l.filter(function(i,x){ return l.indexOf(i)===x; });
        sum.push('إخفاء عن «'+DB_ROLES.filter(function(x){return x[0]===r;})[0][1]+'»: '+(nr[r].map(aiNavName).join('، ') || 'لا شيء (إظهار الكل)'));
      });
      out.navRole = nr;
    } else if(k==='rules'){
      var ru = {};
      if(v.openGate==='on' || v.openGate==='off'){ ru.openGate = v.openGate; sum.push('بوابة فتح الحصة: '+(v.openGate==='on'?'مفعّلة':'مغلقة')); }
      [['tattDefault',0,60,'أيام التفقد الافتراضية'],['recStreak',2,20,'عتبة تنبيه التسميع المتتالي']].forEach(function(x){
        if(v[x[0]]===undefined) return; var nn = parseFloat(v[x[0]]); if(!isFinite(nn)) return;
        ru[x[0]] = Math.max(x[1], Math.min(x[2], Math.round(nn))); sum.push(x[3]+': '+ru[x[0]]);
      });
      if(Object.keys(ru).length) out.rules = ru;
    } else if(k==='certQr'){
      var q = {}; ['on','logo','caption'].forEach(function(b){ if(typeof v[b]==='boolean') q[b] = v[b]; });
      if(v.pos==='bl'||v.pos==='br') q.pos = v.pos; if(v.shape==='round'||v.shape==='square') q.shape = v.shape;
      var sz = parseFloat(v.size); if(isFinite(sz)) q.size = Math.max(70, Math.min(130, Math.round(sz)));
      if(/^#[0-9A-Fa-f]{6}$/.test(String(v.color||''))) q.color = QR.safeDark(String(v.color).toUpperCase());
      if(/^https:\/\/[^\s"'<>#]+$/.test(String(v.base||''))) q.base = String(v.base);
      if(Object.keys(q).length){ out.certQr = q; sum.push('باركود الشهادة: '+Object.keys(q).map(function(x){ return x+'='+q[x]; }).join('، ')); }
    } else if(k==='layout'){
      var ly = {};
      [['scale',.7,1.8],['radius',0,40],['gap',0,40]].forEach(function(x){ if(v[x[0]]!==undefined){ var nn = parseFloat(v[x[0]]); if(isFinite(nn)) ly[x[0]] = Math.max(x[1], Math.min(x[2], nn)); } });
      if(DEV_ALIGN[v.align]) ly.align = v.align;
      if(typeof v.stickyBar==='boolean') ly.stickyBar = v.stickyBar;
      if(v.per && typeof v.per==='object'){
        var per = {};
        Object.keys(v.per).forEach(function(a){
          var val = String(v.per[a]||'').replace(/\s/g,''), m = /^(hide|sm|lg|first|last|end)(@([a-z,]+))?$/.exec(val);
          if(/^[A-Za-z0-9_]+$/.test(a) && typeof ACT[a]==='function' && m) per[a] = val; else drop.push('تخطيط زر غير صالح: '+aiTxt(a,25));
        });
        if(Object.keys(per).length) ly.per = per;
      }
      if(Object.keys(ly).length){ out.layout = ly; sum.push('حجم/مكان الأزرار: '+Object.keys(ly).map(function(x){ return x==='per' ? 'أزرار محددة ('+Object.keys(ly.per).length+')' : x+'='+ly[x]; }).join('، ')); }
    } else if(k==='brand'){
      var cs = {};
      Object.keys((v&&v.colors)||{}).forEach(function(ck){
        var def = DEV_COLORS.filter(function(c){return c[0]===ck;})[0]; if(!def) return;
        var hx = devHex(v.colors[ck]); if(hx){ cs[ck] = hx; sum.push('لون «'+def[1]+'»: '+hx); }
      });
      var fs = {};
      DEV_FONT_ROLES.forEach(function(r){ var fv = v && v.fonts ? v.fonts[r[0]] : undefined; if(fv===undefined) return; var fn = fv===null||fv==='' ? '' : devFontOk(fv); if(fv===null||fv===''||fn){ fs[r[0]] = fn; sum.push('خط «'+r[1]+'»: '+(fn||'الأصلي')); } });
      if(Object.keys(cs).length || Object.keys(fs).length){ out.brand = {}; if(Object.keys(cs).length) out.brand.colors = cs; if(Object.keys(fs).length) out.brand.fonts = fs; }
    } else if(k==='custom'){
      var cl = [], seen = {};
      (Array.isArray(v)?v:[]).slice(0,40).forEach(function(c, i){
        if(!c || typeof c!=='object' || CX_TYPES.indexOf(c.type)<0) return;
        var id = /^[A-Za-z0-9_]{1,24}$/.test(String(c.id||'')) ? String(c.id) : 'a'+(i+1); if(seen[id]) return; seen[id] = 1;
        var o = {id:id, label:aiTxt(c.label,60), type:c.type, where:(['nav','dash','both'].indexOf(c.where)>=0 ? c.where : 'dash')};
        if(!o.label) return;
        if(c.type==='page') o.text = aiTxt(c.text!=null?c.text:c.value, 2000); else o.value = aiTxt(c.value, 500);
        var rs = (Array.isArray(c.roles)?c.roles:[]).filter(function(r){ return DEV_ROLES.indexOf(r)>=0; }); if(rs.length) o.roles = rs;
        if(c.type==='link' && !cxUrl(o)){ drop.push('رابط غير صالح: '+o.label); return; }
        if(c.type==='view' && !VIEWS[o.value]){ drop.push('قسم غير موجود: '+aiTxt(o.value,20)); return; }
        if(c.type==='act' && typeof ACT[o.value]!=='function'){ drop.push('إجراء غير موجود: '+aiTxt(o.value,20)); return; }
        cl.push(o);
      });
      out.custom = cl; sum.push('أزرار مخصصة: '+(cl.map(function(c){return c.label;}).join('، ') || 'لا شيء'));
    } else if(k==='btn'){
      var bm = {};
      Object.keys(v||{}).slice(0,200).forEach(function(bk){
        if(!DB_KEYRX.test(bk)) { drop.push('مفتاح زر غير صالح: '+aiTxt(bk,25)); return; }
        if(v[bk]===null){ bm[bk] = null; sum.push('إرجاع الزر «'+bk+'» للافتراضي'); return; }
        var c = dbCleanCfg(v[bk]); if(!c) return;
        bm[bk] = c; sum.push('الزر «'+bk+'»: '+Object.keys(c).map(function(x){ return x+'='+(typeof c[x]==='object'?JSON.stringify(c[x]):c[x]); }).join('، '));
      });
      if(Object.keys(bm).length) out.btn = bm;
    }
  });
  return {clean:out, sum:sum, drop:drop};
}
function aiNavName(id){ var n = NAV_ALL.filter(function(x){return x[0]===id;})[0]; return n ? n[1] : id; }

/* ---------- دمج الاقتراح مع إعدادات المبرمج ---------- */
function aiMerge(dev, c){
  var d = aiClone(dev) || {};
  Object.keys(c).forEach(function(k){
    var v = c[k];
    if(v===null){ delete d[k]; return; }
    if(k==='req'){
      d.req = d.req || {};
      Object.keys(v).forEach(function(sig){ d.req[sig] = d.req[sig] || {};
        Object.keys(v[sig]).forEach(function(fk){ if(v[sig][fk]===null) delete d.req[sig][fk]; else d.req[sig][fk] = v[sig][fk]; });
        if(!Object.keys(d.req[sig]).length) delete d.req[sig]; });
      if(!Object.keys(d.req).length) delete d.req;
    } else if(k==='labels'){
      d.labels = Object.assign({}, d.labels); Object.keys(v).forEach(function(a){ if(v[a]===null) delete d.labels[a]; else d.labels[a] = v[a]; });
      if(!Object.keys(d.labels).length) delete d.labels;
    } else if(k==='hiddenNav'){ if(v.length) d.hiddenNav = v; else delete d.hiddenNav; }
    else if(k==='custom'){ if(v.length) d.custom = v; else delete d.custom; }
    else if(k==='navRole'){
      d.navRole = Object.assign({}, d.navRole); Object.keys(v).forEach(function(r){ if(v[r].length) d.navRole[r] = v[r]; else delete d.navRole[r]; });
      if(!Object.keys(d.navRole).length) delete d.navRole;
    } else if(k==='rules'){
      d.rules = Object.assign({}, d.rules, v); if(d.rules.openGate==='on') delete d.rules.openGate; if(!Object.keys(d.rules).length) delete d.rules;
    } else if(k==='certQr'){
      var q = aiNormQr(Object.assign({}, d.certQr, v)); if(Object.keys(q).length) d.certQr = q; else delete d.certQr;
    } else if(k==='layout'){
      var ly = Object.assign({}, d.layout, v); if(v.per) ly.per = Object.assign({}, (d.layout||{}).per, v.per);
      if(ly.stickyBar===false) delete ly.stickyBar; if(Object.keys(ly).length) d.layout = ly; else delete d.layout;
    } else if(k==='brand'){
      var b = Object.assign({}, d.brand); b.colors = Object.assign({}, b.colors, v.colors);
      DEV_COLORS.forEach(function(x){ if(b.colors[x[0]] && b.colors[x[0]]===x[2]) delete b.colors[x[0]]; });
      if(v.fonts){ b.fonts = Object.assign({}, b.fonts, v.fonts); DEV_FONT_ROLES.forEach(function(r){ if(!b.fonts[r[0]] || b.fonts[r[0]]===r[2]) delete b.fonts[r[0]]; }); }
      if(!Object.keys(b.colors).length) delete b.colors; if(b.fonts && !Object.keys(b.fonts).length) delete b.fonts; if(Object.keys(b).length) d.brand = b; else delete d.brand;
    } else if(k==='btn'){
      var bt = Object.assign({}, d.btn); Object.keys(v).forEach(function(bk){ if(v[bk]===null) delete bt[bk]; else bt[bk] = v[bk]; });
      if(Object.keys(bt).length) d.btn = bt; else delete d.btn;
    }
  });
  return d;
}

/* ---------- SQL المقترح: عرض وتحذير فقط ---------- */
function aiSqlWarn(sql){
  var w = [];
  if(/\b(drop\s+(table|schema|column|policy|function)|truncate|delete\s+from|disable\s+row\s+level|alter\s+table\s+\S+\s+drop)\b/i.test(sql)) w.push('يحتوي أمراً قد يحذف بيانات أو يضعف الحماية — راجعه بعناية');
  if(!/\bbegin\b[\s\S]*\bcommit\b/i.test(sql)) w.push('ليس داخل begin … commit');
  return w;
}

/* ---------- المحادثة ---------- */
function aiErrText(e, cb){
  try{
    if(e && e.context && typeof e.context.json==='function'){ e.context.json().then(function(j){ cb((j && (j.error || j.message)) || e.message); }, function(){ cb(e.message || 'خطأ'); }); return; }
  }catch(x){}
  cb((e && e.message) || 'خطأ غير معروف');
}
ACT.aiSendServer = function(){
  if(!isDev() || AI.busy) return;
  var q = document.getElementById('aiq'), text = q ? q.value.trim() : ''; if(!text){ toast('اكتب طلبك أولاً'); return; }
  S.ui.aiDraft = '';
  var chat = aiChat(); chat.push({r:'u', t:text.slice(0,2000)});
  var cl = (typeof SB!=='undefined') ? SB.client : null;
  if(!cl || !cl.functions){ chat.push({r:'a', t:'المساعد يعمل في وضع الخادم فقط (متصل بـ Supabase). في الوضع المحلي التجريبي غير متاح.', err:1}); render(); return; }
  AI.busy = true; render();
  var msgs = chat.slice(-10).filter(function(m){ return !m.err; }).map(function(m){ return {role:m.r==='u'?'user':'assistant', content:m.t}; });
  while(msgs.length && msgs[0].role!=='user') msgs.shift();
  cl.functions.invoke('dev-assistant', {body:{messages:msgs, context:aiContext()}}).then(function(r){
    AI.busy = false;
    if(r.error){ aiErrText(r.error, function(t){ chat.push({r:'a', t:(/not found|404|failed to send|FunctionsFetch|Failed to fetch/i.test(t) ? 'الإرسال التلقائي غير مفعّل لأن دالة dev-assistant غير منشورة على Supabase (أو لا يوجد مفتاح API).\n✅ استعمل الطريقة المجانية: اضغط «1) نسخ الطلب» ثم الصق الرد في الصندوق أدناه.' : 'تعذّر الاتصال بالمساعد: '+t+'\n(الأسهل: أدخل مفتاح Gemini المجاني في الأعلى ليرد المساعد مباشرة دون دالة)'), err:1}); render(); }); return; }
    aiPushReply(r.data || {}); render();
  }, function(e){ AI.busy = false; chat.push({r:'a', t:'تعذّر الاتصال بالمساعد: '+((e&&e.message)||e), err:1}); render(); });
};
/* ---------- Gemini المجاني مباشرة: المفتاح على جهاز المبرمج فقط (localStorage) ولا يُرسل لأي خادم عدا Google ---------- */
var AI_GEM_MODELS = ['gemini-2.5-flash','gemini-3.6-flash','gemini-2.5-flash-lite','gemini-3.5-flash-lite'];  /* gemini-2.0-flash أُغلق 2026-06-01؛ عند 404 ينتقل تلقائياً للتالي */
function aiKeyGet(){ if(!isDev()) return ''; try{ var k = sessionStorage.getItem('devGeminiKey'); if(k) return k; }catch(e){} try{ return localStorage.getItem('devGeminiKey') || ''; }catch(e){ return ''; } }
function aiModelGet(){ try{ var m = localStorage.getItem('devGeminiModel'); return AI_GEM_MODELS.indexOf(m)>=0 ? m : AI_GEM_MODELS[0]; }catch(e){ return AI_GEM_MODELS[0]; } }
function aiGeminiCall(key, system, msgs, model, tried){
  tried = tried || [];
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
  var body = {
    systemInstruction:{parts:[{text:system}]},
    contents: msgs.map(function(m){ return {role:m.role==='assistant'?'model':'user', parts:[{text:m.content}]}; }),
    generationConfig:{temperature:0.3, maxOutputTokens:8192, responseMimeType:'application/json'}
  };
  return fetch(url, {method:'POST', headers:{'Content-Type':'application/json','x-goog-api-key':key}, body:JSON.stringify(body)}).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(j){
      if(!r.ok){
        var em = (j && j.error && j.error.message) || ('HTTP '+r.status);
        if(r.status===404 || (r.status===400 && /not found|not supported/i.test(em))){
          tried.push(model);
          var nx = AI_GEM_MODELS.filter(function(x){ return tried.indexOf(x)<0; })[0];
          if(nx) return aiGeminiCall(key, system, msgs, nx, tried);
        }
        var e = new Error(r.status===429 ? 'تجاوزتَ الحد المجاني لـ Gemini الآن (حصة الدقيقة أو اليوم). انتظر قليلاً وأعد المحاولة.' :
          (r.status===400 && /api key/i.test(em)) || r.status===403 ? 'مفتاح Gemini غير صالح أو غير مفعّل. أنشئ مفتاحاً جديداً من aistudio.google.com/apikey وأدخله مجدداً.' : 'Gemini: '+em);
        e.status = r.status; throw e;
      }
      var c = j.candidates && j.candidates[0];
      var txt = c && c.content && c.content.parts ? c.content.parts.map(function(p){ return p.text||''; }).join('') : '';
      if(!txt){ throw new Error((j.promptFeedback && j.promptFeedback.blockReason) ? 'رفض Gemini الطلب: '+j.promptFeedback.blockReason : 'ردّ Gemini فارغاً. أعد صياغة الطلب.'); }
      return txt;
    });
  });
}
ACT.aiKeySave = function(){
  if(!isDev()) return;
  var t = document.getElementById('aigkey'), v = t ? t.value.trim() : '';
  if(!/^(AIza|AQ\.)[0-9A-Za-z_.\-]{20,}$/.test(v)){ toast('المفتاح غير صحيح: يبدأ بـ AIza أو AQ. ويُنسخ كاملاً من aistudio.google.com/apikey'); return; }
  var rem = document.getElementById('aigremember');
  try{ if(rem && rem.checked){ localStorage.setItem('devGeminiKey', v); sessionStorage.removeItem('devGeminiKey'); toast('حُفظ المفتاح على هذا الجهاز ✅'); } else { sessionStorage.setItem('devGeminiKey', v); localStorage.removeItem('devGeminiKey'); toast('حُفظ المفتاح لهذه الجلسة فقط (يُمسح عند إغلاق التبويب) ✅'); } }catch(e){ toast('تعذّر الحفظ في المتصفح'); }
  render();
};
ACT.aiKeyClear = function(){ if(!isDev()) return; try{ localStorage.removeItem('devGeminiKey'); }catch(e){} try{ sessionStorage.removeItem('devGeminiKey'); }catch(e){} toast('حُذف المفتاح من هذا الجهاز'); render(); };
ACT.aiSend = function(){
  if(!isDev() || AI.busy) return;
  var q = document.getElementById('aiq'), text = q ? q.value.trim() : ''; if(!text){ toast('اكتب طلبك أولاً'); return; }
  var key = aiKeyGet(), chat = aiChat(), cl = (typeof SB!=='undefined') ? SB.client : null;
  S.ui.aiDraft = '';
  chat.push({r:'u', t:text.slice(0,2000)});
  if(!key){ chat.push({r:'a', t:'لأرد داخل التطبيق مجاناً أحتاج مفتاح Gemini المجاني: ادخل aistudio.google.com/apikey بحساب جوجل واضغط «Create API key» ثم الصقه في الصندوق أعلاه واضغط «حفظ المفتاح». (تستطيع أيضاً استعمال الطريقة اليدوية بالأسفل).', err:1}); render(); return; }
  if(!cl || !cl.rpc){ chat.push({r:'a', t:'يحتاج المساعد الاتصال بـ Supabase ليقرأ معرفة التطبيق (غير متاح في الوضع المحلي التجريبي).', err:1}); render(); return; }
  AI.busy = true; render();
  var msgs = chat.slice(-10).filter(function(m){ return !m.err; }).map(function(m){ return {role:m.r==='u'?'user':'assistant', content:m.t}; });
  while(msgs.length && msgs[0].role!=='user') msgs.shift();
  var last = msgs.length-1;
  msgs[last].content = '<context>'+JSON.stringify(aiContext())+'</context>\n\n'+msgs[last].content;
  cl.rpc('dev_ai_kb').then(function(r){
    var kb = r && r.data;
    if(!r || r.error || typeof kb!=='string' || !kb) throw new Error('تعذّر جلب معرفة التطبيق: شغّل database/generated/36_dev_knowledge.sql في Supabase مرة واحدة (SQL Editor).');
    return aiGeminiCall(key, kb, msgs, aiModelGet());
  }).then(function(txt){
    AI.busy = false;
    aiPushReply(aiExtractJson(txt) || {reply:txt}); render();
  }, function(e){
    AI.busy = false; chat.push({r:'a', t:'تعذّر الرد: '+((e&&e.message)||e), err:1}); render();
  });
};
function aiPushReply(data){
  var chat = aiChat(), cn = aiClean(data.patch), has = Object.keys(cn.clean).length > 0;
  var code = (typeof data.code==='string' && data.code.trim()) ? data.code.trim().slice(0,12000) : '';
  var sql = (typeof data.sql==='string' && data.sql.trim()) ? data.sql.trim().slice(0,12000) : '';
  chat.push({r:'a', t:String(data.reply||'').slice(0,4000) || (has||sql||code ? 'هذا اقتراحي:' : 'لم أفهم الطلب، وضّحه أكثر.'), patch:has?cn.clean:null, sum:cn.sum, drop:cn.drop, sql:sql, code:code, st:has?'pending':''});
}
/* ---------- الوضع المجاني اليدوي: تستعمل محادثة Claude بنفسك ---------- */
function aiTryParse(t){
  var v = [t, t.replace(/[\u201C\u201D]/g,'"'), t.replace(/,\s*([}\]])/g,'$1')];
  for(var i=0;i<v.length;i++){ try{ var o = JSON.parse(v[i]); if(o && typeof o==='object' && !Array.isArray(o)) return o; }catch(e){} }
  return null;
}
/* يستخرج كائن الرد من نص Claude حتى لو أحاط به كلام أو علامات ``` أو أقواس أخرى */
function aiExtractJson(raw){
  var t = String(raw||''), cands = [], re = /```(?:json)?\s*([\s\S]*?)```/gi, m;
  while((m = re.exec(t))) cands.push(m[1]);
  cands.push(t);
  for(var c=0;c<cands.length;c++){
    var x = cands[c], tries = 0;
    for(var st = x.indexOf('{'); st >= 0 && tries < 40; st = x.indexOf('{', st+1), tries++){
      var depth = 0, inStr = false, esc = false, en = -1;
      for(var i=st;i<x.length;i++){
        var ch = x.charAt(i);
        if(inStr){ if(esc) esc = false; else if(ch==='\\') esc = true; else if(ch==='"') inStr = false; continue; }
        if(ch==='"') inStr = true; else if(ch==='{') depth++; else if(ch==='}'){ depth--; if(depth===0){ en = i; break; } }
      }
      if(en < 0) continue;
      var o = aiTryParse(x.slice(st, en+1));
      if(o && ('reply' in o || 'patch' in o || 'sql' in o || 'code' in o)) return o;
    }
  }
  return null;
}
ACT.aiCopyPrompt = function(){
  if(!isDev()) return;
  var q = document.getElementById('aiq'), req = (q ? q.value : (S.ui.aiDraft||'')).trim();
  if(!req){ toast('اكتب طلبك أولاً في الصندوق'); return; }
  var cl = (typeof SB!=='undefined') ? SB.client : null;
  if(!cl || !cl.rpc){ toast('يحتاج الاتصال بـ Supabase (غير متاح في الوضع المحلي)'); return; }
  S.ui.aiDraft = req; toast('… يُجهَّز الطلب');
  cl.rpc('dev_ai_kb').then(function(r){
    var kb = r && r.data;
    if(!r || r.error || typeof kb!=='string' || !kb){ toast('تعذّر جلب معرفة التطبيق: شغّل database/generated/36_dev_knowledge.sql في Supabase (وللمبرمج فقط)'); return; }
    var txt = kb + '\n\n<context>' + JSON.stringify(aiContext()) + '</context>\n\nطلب المبرمج:\n' + req.slice(0,2000) + '\n\nأجب الآن بكائن JSON واحد فقط بالصيغة المذكورة (reply, patch, sql, code) دون أي نص خارجه.';
    S.ui.aiReq = req; S.ui.aiPromptTxt = txt;
    var done = function(){ S.ui.aiCopied = 1; toast('نُسخ الطلب ✅ الصقه الآن في محادثة Claude'); render(); };
    var fb = function(){ S.ui.aiCopied = 0; toast('لم تنسخ الحافظة تلقائياً — انسخ النص من الصندوق الظاهر أدناه'); render(); };
    try{ navigator.clipboard.writeText(txt).then(done, fb); }catch(e){ fb(); }
  }, function(){ toast('تعذّر الاتصال بالخادم'); });
};
ACT.aiSelectPrompt = function(){ var t = document.getElementById('aiout'); if(t){ t.focus(); t.select(); try{ t.setSelectionRange(0, t.value.length); }catch(e){} toast('حُدِّد النص — انسخه (نسخ/Copy) من قائمة الجوال'); } };
ACT.aiPasteApply = function(){
  if(!isDev()) return;
  var t = document.getElementById('aipaste'), raw = t ? t.value : (S.ui.aiPasteDraft||''); if(!raw.trim()){ toast('الصق رد Claude أولاً'); return; }
  var data = aiExtractJson(raw), chat = aiChat();
  if(S.ui.aiReq){ chat.push({r:'u', t:S.ui.aiReq}); S.ui.aiReq = ''; }
  if(!data){ chat.push({r:'a', t:'لم أجد في النص كائن JSON صالحاً. اطلب من Claude: «أعد الرد بكائن JSON واحد فقط بالصيغة المطلوبة»، ثم الصقه كاملاً.', err:1}); render(); return; }
  S.ui.aiPasteDraft = ''; S.ui.aiPromptTxt = ''; S.ui.aiCopied = 0;
  aiPushReply(data); render();
};
document.addEventListener('input', function(ev){
  var id = ev.target && ev.target.id;
  if(id==='aigmodel'){ try{ localStorage.setItem('devGeminiModel', ev.target.value); }catch(e){} } else if(id==='aiq') S.ui.aiDraft = ev.target.value; else if(id==='aipaste') S.ui.aiPasteDraft = ev.target.value;
});
ACT.aiApply = function(d){
  if(!isDev() || !canWrite()) return;
  var m = aiChat()[num(d.i)]; if(!m || !m.patch || m.st!=='pending') return;
  var nd = aiMerge(DV(), m.patch);
  m.st = 'applying'; render();
  devReplace(nd, null).then(function(){ m.st = 'applied'; DEV_SIG = null; toast('طُبّق التعديل — يصل لكل الحسابات'); render(); },
    function(e){ m.st = 'pending'; toast('فشل التطبيق: '+errMsg(e)); render(); });
};
ACT.aiDismiss = function(d){ var m = aiChat()[num(d.i)]; if(m && m.st==='pending'){ m.st = 'dismissed'; render(); } };
ACT.aiCopySql = function(d){
  var m = aiChat()[num(d.i)]; if(!m || !m.sql) return;
  try{ navigator.clipboard.writeText(m.sql).then(function(){ toast('نُسخ SQL — الصقه في Supabase ← SQL Editor'); }, function(){ toast('تعذّر النسخ'); }); }catch(e){ toast('تعذّر النسخ'); }
};
ACT.aiCopyCode = function(d){
  var m = aiChat()[num(d.i)]; if(!m || !m.code) return;
  try{ navigator.clipboard.writeText(m.code).then(function(){ toast('نُسخت المهمة — الصقها في Claude Code'); }, function(){ toast('تعذّر النسخ'); }); }catch(e){ toast('تعذّر النسخ'); }
};
ACT.aiClear = function(){ S.ui.aiChat = []; render(); };
var AI_CHIPS = ['اجعل هاتف ولي الأمر إجبارياً في نافذة الطالب','أخفِ قسم الاستبيانات عن المعلمين','غيّر لون الواجهة الأساسي إلى أزرق داكن','اجعل باركود الشهادة أكبر وفي الجهة اليمنى','أريد جدولاً جديداً لحفظ ملاحظات أولياء الأمور يراه المعلم صاحب الطالب فقط'];
ACT.aiChip = function(d){ var q = document.getElementById('aiq'); if(q){ q.value = AI_CHIPS[num(d.i)] || ''; q.focus(); } };

function devAiCard(){
  var chat = aiChat();
  var h = '<div class="card"><h2>مساعد المبرمج ✨</h2>'+
    '<p class="note">اكتب ما تريد تعديله بالعربية، فيقترح المساعد تعديلاً جاهزاً ترى تفاصيله ثم تضغط «تطبيق». لا يُطبَّق شيء دون موافقتك. إن احتاج الأمر قاعدة بيانات يكتب لك SQL تنسخه وتشغّله بنفسك. <b>يُرسل له إعدادات المبرمج وأسماء النوافذ والأقسام فقط — لا بيانات طلاب ولا معلمين.</b></p>'+
    '<textarea id="aiq" rows="3" style="width:100%" placeholder="مثال: اجعل حقل تاريخ الميلاد إجبارياً عند تسجيل الطالب">'+esc(S.ui.aiDraft||'')+'</textarea>'+
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">'+AI_CHIPS.map(function(c,i){ return '<button type="button" class="btn sm" data-act="aiChip" data-i="'+i+'">'+esc(c)+'</button>'; }).join('')+'</div>'+
    (aiKeyGet()
      ? '<div style="border:2px solid var(--accent,#04403F);border-radius:12px;padding:10px 12px;margin:8px 0"><b>✨ الرد داخل التطبيق (Gemini مجاني)</b><div class="note" style="margin:4px 0">المفتاح محفوظ في هذا المتصفح فقط ولا يُرسل لغير Google.</div>'+
        '<div class="btns"><button type="button" class="btn pri" data-act="aiSend"'+(AI.busy?' disabled':'')+'>إرسال إلى المساعد</button>'+
        '<select id="aigmodel" style="max-width:220px">'+AI_GEM_MODELS.map(function(m){ return '<option value="'+m+'"'+(m===aiModelGet()?' selected':'')+'>'+m+'</option>'; }).join('')+'</select>'+
        '<button type="button" class="btn sm" data-act="aiKeyClear">حذف المفتاح</button></div></div>'
      : '<div style="border:2px solid var(--accent,#04403F);border-radius:12px;padding:10px 12px;margin:8px 0"><b>✨ الرد داخل التطبيق مجاناً (Gemini)</b>'+
        '<ol class="note" style="margin:6px 0;padding-inline-start:20px"><li>افتح aistudio.google.com/apikey بحساب جوجل (مجاني، بلا بطاقة).</li><li>اضغط «Create API key» وانسخ المفتاح.</li><li>الصقه هنا واضغط «حفظ المفتاح» — لا يغادر متصفحك إلا إلى Google.</li></ol>'+
        '<input id="aigkey" type="password" dir="ltr" autocomplete="off" placeholder="AIza... أو AQ...." style="width:100%"><label class="note" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="aigremember"> تذكّر المفتاح على هذا الجهاز (وإلا يُمسح عند إغلاق التبويب)</label><div class="btns" style="margin-top:6px"><button type="button" class="btn pri" data-act="aiKeySave">حفظ المفتاح</button></div></div>')+
    '<details style="margin:8px 0"><summary style="cursor:pointer"><b>🆓 طريقة يدوية بلا مفتاح (نسخ ولصق مع محادثة Claude)</b></summary><div style="padding:6px 0">'+
    '<ol class="note" style="margin:6px 0;padding-inline-start:20px"><li>اكتب طلبك أعلاه ثم اضغط «1) نسخ الطلب».</li><li>افتح محادثة Claude (claude.ai) والصق ما نُسخ وأرسله.</li><li>انسخ ردّ Claude <b>كاملاً</b> والصقه في الصندوق التالي ثم اضغط «2) تحليل الرد».</li></ol>'+
    '<div class="btns"><button type="button" class="btn pri" data-act="aiCopyPrompt">1) نسخ الطلب</button></div>'+
    (S.ui.aiPromptTxt ? '<div style="margin-top:8px"><div class="note">'+(S.ui.aiCopied ? '✅ نُسخ الطلب. إن لم يلصق، انسخه من هنا يدوياً:' : '⚠ لم تنسخ الحافظة تلقائياً — حدّد النص وانسخه يدوياً:')+'</div>'+
      '<textarea id="aiout" rows="4" readonly style="width:100%;direction:ltr;font-size:12px">'+esc(S.ui.aiPromptTxt)+'</textarea>'+
      '<button type="button" class="btn sm" data-act="aiSelectPrompt">تحديد كل النص</button></div>' : '')+
    '<textarea id="aipaste" rows="4" style="width:100%;margin-top:8px" placeholder="الصق هنا رد Claude كاملاً">'+esc(S.ui.aiPasteDraft||'')+'</textarea>'+
    '<div class="btns" style="margin-top:6px"><button type="button" class="btn pri" data-act="aiPasteApply">2) تحليل الرد</button></div></div></details>'+
    '<details style="margin:8px 0"><summary style="cursor:pointer" class="note">⚙ خيار متقدم: دالة Supabase (مفتاح Claude مدفوع)</summary>'+
    '<p class="note">إن نشرتَ الدالة حسب docs/setup/DEV_AI_SETUP_ar.md فسيصلك الرد مباشرة دون نسخ ولصق.</p>'+
    '<button type="button" class="btn" data-act="aiSendServer"'+(AI.busy?' disabled':'')+'>إرسال تلقائي</button></details>';
  chat.forEach(function(m, i){
    if(m.r==='u'){ h += '<div style="margin:10px 0;display:flex;justify-content:flex-start"><div style="background:var(--accent-soft,#E3ECEA);border-radius:14px;padding:9px 13px;max-width:90%;white-space:pre-wrap">'+esc(m.t)+'</div></div>'; return; }
    h += '<div style="margin:10px 0;border:1px solid var(--line);border-radius:14px;padding:10px 13px'+(m.err?';border-color:#C9473E':'')+'"><div style="white-space:pre-wrap">'+esc(m.t)+'</div>';
    if(m.sum && m.sum.length) h += '<div style="margin-top:8px"><b>سيتم:</b><ul style="margin:4px 0;padding-inline-start:20px">'+m.sum.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('')+'</ul></div>';
    if(m.drop && m.drop.length) h += '<div class="note" style="color:#C9473E">تُجوهل: '+esc(m.drop.join(' · '))+'</div>';
    if(m.patch){
      if(m.st==='pending') h += '<div class="btns" style="margin-top:8px"><button type="button" class="btn pri" data-act="aiApply" data-i="'+i+'">تطبيق التعديل</button><button type="button" class="btn" data-act="aiDismiss" data-i="'+i+'">تجاهل</button></div>';
      else h += '<div class="note" style="margin-top:6px">'+(m.st==='applied'?'✅ طُبّق':(m.st==='applying'?'… جارٍ التطبيق':'تم التجاهل'))+'</div>';
    }
    if(m.sql){
      var w = aiSqlWarn(m.sql);
      h += '<div style="margin-top:8px"><b>SQL مقترح</b> <span class="note">(لا يُنفَّذ تلقائياً — راجعه ثم شغّله في Supabase ← SQL Editor)</span>'+
        (w.length ? '<div class="note" style="color:#C9473E">⚠ '+esc(w.join(' · '))+'</div>' : '')+
        '<pre dir="ltr" style="text-align:left;white-space:pre-wrap;word-break:break-word;background:#0F1E22;color:#D7F3EE;border-radius:10px;padding:10px;max-height:300px;overflow:auto;font-size:12px;margin:6px 0">'+esc(m.sql)+'</pre>'+
        '<button type="button" class="btn sm" data-act="aiCopySql" data-i="'+i+'">نسخ SQL</button></div>';
    }
    if(m.code){
      h += '<div style="margin-top:8px"><b>مهمة لتعديل الكود</b> <span class="note">(الصقها في Claude Code داخل مجلد المشروع — يقرأ CLAUDE.md فيعرف كل القواعد)</span>'+
        '<pre style="white-space:pre-wrap;word-break:break-word;background:var(--accent-soft,#E3ECEA);border-radius:10px;padding:10px;max-height:300px;overflow:auto;font-size:13px;margin:6px 0">'+esc(m.code)+'</pre>'+
        '<button type="button" class="btn sm" data-act="aiCopyCode" data-i="'+i+'">نسخ المهمة</button></div>';
    }
    h += '</div>';
  });
  if(AI.busy) h += '<p class="note">… المساعد يفكر</p>';
  if(chat.length) h += '<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-act="aiClear">محادثة جديدة</button></div>';
  return h+'</div>';
}
