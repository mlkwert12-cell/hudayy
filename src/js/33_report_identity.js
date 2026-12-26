/* ============================================================
   33) هوية التقارير: الشعاران في كل تقرير (PDF / طباعة / HTML / Excel)
       + ترويسة رسمية وتنسيق مهني لتقارير A4 (تعمل فوق الأجزاء السابقة)
   ============================================================ */
function rptLogoSrcs(){
  var old = '';
  try{
    var m = getComputedStyle(document.documentElement).getPropertyValue('--logo-img').match(/url\(\s*["']?([^"')]+)["']?\s*\)/);
    if(m) old = m[1];
  }catch(e){}
  var out = [];
  if(old && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(old)) out.push(old);
  var l2 = brandLogo2(); if(l2 && out.indexOf(l2) < 0) out.push(l2);
  return out.slice(0, 2);
}
function rptColor(name, dflt){
  try{ var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); if(/^#[0-9a-f]{6}$/i.test(v)) return v; }catch(e){}
  return dflt;
}
function rptLogosPng(){          /* Promise → [{u8,w,h}] لتضمين الشعارين في ملفات Excel */
  var srcs = rptLogoSrcs();
  return Promise.all(srcs.map(function(src){
    return new Promise(function(res){
      var im = new Image();
      im.onload = function(){
        try{
          var k = Math.min(1, 160 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h);
          var b = atob(cv.toDataURL('image/png').split(',')[1]), u8 = new Uint8Array(b.length);
          for(var i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
          res({u8:u8, w:w, h:h});
        }catch(e){ res(null); }
      };
      im.onerror = function(){ res(null); };
      im.src = src;
    });
  })).then(function(l){ return l.filter(Boolean); });
}
/* ---- Excel: كل المصنَّفات تحمل الشعارين ---- */
var _rpt_xpExport = xpExport;
xpExport = function(name, sheets, opts){
  return rptLogosPng().catch(function(){ return []; }).then(function(L){
    XW.LOGOS.list = L;
    var p; try{ p = _rpt_xpExport(name, sheets, opts); }finally{ XW.LOGOS.list = []; }
    return p;
  });
};
/* ---- PDF/طباعة/HTML ---- */
function rptCss(){
  var A = rptColor('--accent', '#04403F'), G = '#9C8247';
  return '.lh{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 0 12px;margin:0 0 14px;border-bottom:3px solid '+A+';position:relative;font-family:var(--f-body,"Cairo"),sans-serif}'+
    '.lh:after{content:"";position:absolute;right:0;left:0;bottom:-6px;height:1px;background:'+G+'}'+
    '.lh img{width:72px;height:72px;object-fit:contain;flex:none}'+
    '.lh .lt{flex:1;text-align:center}'+
    '.lh .lt b{display:block;font-family:var(--f-display,"Cairo"),sans-serif;font-size:21px;color:'+A+';line-height:1.4}'+
    '.lh .lt span{display:block;font-size:15px;font-weight:600;color:#12222A;margin-top:2px}'+
    '.lh .lt small{display:block;font-size:11px;color:#5A6B73;margin-top:3px}'+
    '.rp{color:#12222A;font-size:13px;gap:16px}'+
    '.rp-h{border-bottom:1px solid #D6E0DE;background:#F4F8F7;border-radius:8px;padding:10px 14px}'+
    '.rp-h h2{color:'+A+';font-size:19px}'+
    '.rp-grid{gap:10px}'+
    '.rp-box{background:#fff;border:1px solid #D6E0DE;border-top:3px solid '+A+';border-radius:8px;padding:10px 12px;break-inside:avoid}'+
    '.rp-box b{color:#12222A}'+
    '.rp h3{font-size:15px;color:#12222A;border-inline-start:4px solid '+G+';padding-inline-start:8px;margin:2px 0 8px}'+
    '.rp table{border:1px solid #D6E0DE;border-radius:6px;overflow:hidden;break-inside:auto}'+
    '.rp tr{break-inside:avoid}'+
    '.rp th{background:'+A+';color:#fff;font-weight:600;padding:7px 9px;border:0}'+
    '.rp td{padding:6px 9px;border-bottom:1px solid #E3ECEA}'+
    '.rp tbody tr:nth-child(even) td{background:#F7FAF9}'+
    '.rp-note{background:#FBF6EC;border-inline-start:3px solid '+G+'}'+
    '.rp-foot{border-top:1px solid #D6E0DE;padding-top:10px;color:#5A6B73}'+
    '.lf{margin-top:18px;padding-top:8px;border-top:1px solid #D6E0DE;font-size:11px;color:#5A6B73;display:flex;justify-content:space-between;gap:10px}';
}
function rptLetterhead(title, sub){
  var L = rptLogoSrcs(), org = (S.settings && S.settings.institution) || brandApp();
  function im(s){ return s ? '<img src="'+s+'" alt="">' : '<i style="width:72px;flex:none"></i>'; }
  return '<div class="lh">' + im(L[0]) +
    '<div class="lt"><b>' + esc(org) + '</b><span>' + esc(title) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' +
    im(L[1]) + '</div>';
}
function rptFooter(){
  var org = (S.settings && S.settings.institution) || '';
  return '<div class="lf"><span>' + esc(org) + '</span><span>صدر بتاريخ ' + esc(today()) + '</span></div>';
}
var _rpt_standalone = standalone;
standalone = function(title, body, page){
  if(page === 'cert' || /class="lh"/.test(body)) return _rpt_standalone(title, body, page);
  var wrapped = rptLetterhead(title, 'تاريخ الإصدار: ' + today()) + body + rptFooter();
  var h = _rpt_standalone(title, wrapped, page);
  return h.replace('</head>', '<style>' + rptCss() + '@page{margin:12mm 12mm 16mm;@bottom-center{content:counter(page) " / " counter(pages);font-size:10px;color:#5A6B73}}@media print{.lh,.rp-box,.rp th{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head>');
};
/* ---- PDF مباشر (إحصائيات الطالب) ---- */
ACT.pdfFullRpt = function(d){
  var s = D.sMap[d.id]; if(!s) return;
  if(typeof html2pdf === 'undefined'){ toast('مكتبة PDF غير محمّلة'); return; }
  toast('جارٍ إنشاء PDF…');
  var box = document.createElement('div');
  box.innerHTML = '<style>' + rptCss() + '</style>' + rptLetterhead('الإحصائيات الشاملة للطالب', s.name + ' · ' + today()) + fullReportMarkup(d.id) + rptFooter();
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px;background:#fff;color:#12222A;padding:28px 30px;box-sizing:border-box;direction:rtl;font-family:var(--f-body,"Cairo"),sans-serif';
  document.body.appendChild(box);
  var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.resolve(ready).then(function(){ return new Promise(function(r){ setTimeout(r, 350); }); }).then(function(){
    return html2pdf().from(box).set({margin:[8,6,12,6], image:{type:'jpeg',quality:0.98}, html2canvas:{scale:3,useCORS:true,backgroundColor:'#ffffff',logging:false},
      jsPDF:{unit:'mm',format:'a4',orientation:'portrait',compress:true}, pagebreak:{mode:['css','legacy'],avoid:['tr','.rp-box','h3']}})
      .toPdf().get('pdf').then(function(pdf){
        var n = pdf.internal.getNumberOfPages(), W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight();
        try{ pdf.setProperties({title:'Student statistics', subject:'Student report', creator:'Fursan Al-Umma'}); }catch(e){}
        for(var i = 1; i <= n; i++){ pdf.setPage(i); pdf.setFontSize(8); pdf.setTextColor(110,125,133); pdf.text(i + ' / ' + n, W/2, H - 6, {align:'center'}); }
        return pdf.output('blob');
      });
  }).then(function(b){
    box.remove(); downloadBlob('إحصائيات-' + fname(s.name) + '-' + today() + '.pdf', b, 'application/pdf'); toast('تم حفظ PDF');
  }, function(er){ box.remove(); toast('تعذّر إنشاء PDF: ' + ((er && er.message) || er)); });
};
