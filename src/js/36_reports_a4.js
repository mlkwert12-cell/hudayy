/* ============================================================
   36) تقارير A4 احترافية: علامة مائية بشعار الحلقات في كل صفحة، هوامش وتباعد مريحان،
       طباعة/PDF متجهي (نص حقيقي)، تصدير Word حقيقي (.docx)، وتحكّم المبرمج بكل ذلك
       (يعمل فوق الجزء 33 ويعدّل standalone و ACT.pdfFullRpt)
   ============================================================ */
function rptClamp(v, a, b, d){ v = parseFloat(v); return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; }
function rptCfg(){
  var r = (DV().reports) || {};
  var labels = String(r.sigLabels || 'أعدّه|راجعه|اعتمده').split('|').map(function(x){ return x.trim(); }).filter(Boolean).slice(0, 4);
  return {
    wm: r.wm !== 'off', wmOp: rptClamp(r.wmOp, 2, 30, 8), wmSize: rptClamp(r.wmSize, 25, 90, 55), wmLogo: r.wmLogo === 'old' ? 'old' : 'new',
    mTop: rptClamp(r.mTop, 8, 40, 16), mSide: rptClamp(r.mSide, 8, 30, 15), mBottom: rptClamp(r.mBottom, 10, 40, 20),
    font: rptClamp(r.font, 10, 18, 13.5), gap: rptClamp(r.gap, 8, 40, 22), rowPad: rptClamp(r.rowPad, 4, 16, 9),
    sig: r.sig === 'on', sigLabels: labels.length ? labels : ['أعدّه', 'راجعه', 'اعتمده'],
    footer: String(r.footer || '').slice(0, 160), org: String(r.org || '').slice(0, 100)
  };
}
function rptOrg(){ var c = rptCfg(); return c.org || (S.settings && S.settings.institution) || brandApp(); }
function rptWmSrc(){
  var c = rptCfg(); if(!c.wm) return '';
  var L = rptLogoSrcs(), nw = brandWm();
  if(c.wmLogo === 'old') return (L.filter(function(x){ return x !== nw; })[0]) || nw || '';
  return nw || L[0] || '';
}
function rptA4Css(c){
  c = c || rptCfg();
  var A = rptColor('--accent', '#04403F');
  return '@page{size:A4 portrait;margin:' + c.mTop + 'mm ' + c.mSide + 'mm ' + c.mBottom + 'mm}' +
    'html,body{background:#fff}body{padding:0!important;font-size:' + c.font + 'px;line-height:1.8;color:#12222A}' +
    '.rp{max-width:none!important;gap:' + c.gap + 'px!important;font-size:' + c.font + 'px}' +
    '.rp-h{padding:14px 18px!important}.rp-grid{gap:14px!important}.rp-box{padding:14px 16px!important}' +
    '.rp table{width:100%;table-layout:auto;border-collapse:separate!important;border-spacing:0}' +
    '.rp th,.rp td{padding:' + c.rowPad + 'px 12px!important;line-height:1.7;vertical-align:top;overflow-wrap:anywhere;word-break:normal}' +
    'thead{display:table-header-group}tfoot{display:table-footer-group}tr,.rp-box,.rp-note,img{break-inside:avoid;page-break-inside:avoid}' +
    'h1,h2,h3{break-after:avoid;page-break-after:avoid}.lh{margin-bottom:' + (c.gap + 4) + 'px!important}.lf{margin-top:' + (c.gap + 6) + 'px!important}' +
    '.wm{position:fixed;top:0;right:0;bottom:0;left:0;display:flex;align-items:center;justify-content:center;z-index:0;pointer-events:none}' +
    '.wm img{width:' + c.wmSize + '%;max-width:420px;opacity:' + (c.wmOp / 100) + ';-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    'body>*:not(.wm){position:relative;z-index:1}' +
    '.sig{display:flex;gap:28px;justify-content:space-between;margin-top:34px;break-inside:avoid}.sig div{flex:1;text-align:center;font-size:12px;color:#5A6B73}' +
    '.sig span{display:block;border-bottom:1px solid #12222A;height:34px;margin-bottom:6px}' +
    '@media screen{body{max-width:210mm;margin:0 auto!important;padding:' + c.mTop + 'mm ' + c.mSide + 'mm!important;box-shadow:0 0 0 1px #E3ECEA}}' +
    '@media print{.rp th,.lh,.rp-box{-webkit-print-color-adjust:exact;print-color-adjust:exact}.rp table{font-size:' + Math.max(10, c.font - 1.5) + 'px}}' +
    '.rp th{background:' + A + '!important}';
}
function rptSigBlock(c){ return '<div class="sig">' + c.sigLabels.map(function(x){ return '<div><span></span>' + esc(x) + '</div>'; }).join('') + '</div>'; }
var _a4_standalone = standalone;
standalone = function(title, body, page){
  var h = _a4_standalone(title, body, page);
  if(page === 'cert') return h;
  var c = rptCfg(), wm = rptWmSrc();
  h = h.replace('</head>', '<style>' + rptA4Css(c) + '</style></head>');
  h = h.replace('<body>', '<body>' + (wm ? '<div class="wm"><img src="' + wm + '" alt=""></div>' : ''));
  if(c.footer) h = h.replace('</body>', '<div class="lf"><span>' + esc(c.footer) + '</span></div></body>');
  if(c.sig) h = h.replace('</body>', rptSigBlock(c) + '</body>');
  return h;
};
/* الشعارات والاسم في الترويسة تتبع إعدادات المبرمج */
var _a4_letterhead = rptLetterhead;
rptLetterhead = function(title, sub){
  var o = (S.settings || {}).institution, c = rptCfg();
  if(!c.org) return _a4_letterhead(title, sub);
  var keep = S.settings.institution; S.settings.institution = c.org;
  try{ return _a4_letterhead(title, sub); } finally { S.settings.institution = keep; }
};
/* «PDF»: طباعة متجهية (نص حقيقي، صفحات A4 دقيقة، علامة مائية بكل صفحة) — تُحفظ من نافذة الطباعة «حفظ بصيغة PDF» */
var _a4_pdfRaster = ACT.pdfFullRpt;
ACT.pdfFullRpt = function(d){
  var s = D.sMap[d.id]; if(!s) return;
  var w = window.open('', '_blank');
  if(!w){ if(_a4_pdfRaster) return _a4_pdfRaster(d); toast('اسمح بالنوافذ المنبثقة'); return; }
  w.document.write(standalone('إحصائيات ' + s.name, fullReportMarkup(d.id), 'a4p'));
  w.document.close();
  toast('في نافذة الطباعة اختر «حفظ بصيغة PDF» والورق A4');
  setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} }, 700);
};

/* =============== Word حقيقي (.docx) =============== */
var DX = (function(){
  var enc = new TextEncoder();
  function xe(s){ return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/[&<>"]/g, function(c){ return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'; }); }
  var BLOCK = {DIV:1, P:1, H1:1, H2:1, H3:1, H4:1, H5:1, H6:1, TABLE:1, UL:1, OL:1, LI:1, SECTION:1, ARTICLE:1, HEADER:1, FOOTER:1, FORM:1, FIELDSET:1, HR:1, PRE:1, BLOCKQUOTE:1, TEXTAREA:1};
  var HEXC = /^#[0-9a-fA-F]{6}$/;
  function hexOf(c, d){ c = String(c || '').trim(); return HEXC.test(c) ? c.slice(1).toUpperCase() : d; }
  function rpr(f){
    return '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>' + (f.b ? '<w:b/><w:bCs/>' : '') + (f.i ? '<w:i/><w:iCs/>' : '') +
      '<w:color w:val="' + (f.color || '12222A') + '"/><w:sz w:val="' + (f.sz || 21) + '"/><w:szCs w:val="' + (f.sz || 21) + '"/><w:rtl/></w:rPr>';
  }
  function run(t, f){
    if(t === '\n') return '<w:r>' + rpr(f) + '<w:br/></w:r>';
    return '<w:r>' + rpr(f) + '<w:t xml:space="preserve">' + xe(t) + '</w:t></w:r>';
  }
  function ppr(o){
    o = o || {};
    return '<w:pPr>' + (o.keep ? '<w:keepNext/>' : '') +
      (o.bdr ? '<w:pBdr>' + o.bdr + '</w:pBdr>' : '') + (o.shd ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shd + '"/>' : '') +
      '<w:bidi/><w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 80 : o.after) + '" w:line="' + (o.line || 340) + '" w:lineRule="auto"/>' +
      (o.ind ? '<w:ind w:start="' + o.ind + '" w:end="' + o.ind + '"/>' : '') + '<w:jc w:val="' + (o.jc || 'left') + '"/></w:pPr>';
  }
  function para(runs, o){ return '<w:p>' + ppr(o) + runs.join('') + '</w:p>'; }
  /* جمع المقاطع النصّية المضمَّنة */
  function inl(node, f, out){
    for(var n = node.firstChild; n; n = n.nextSibling){
      if(n.nodeType === 3){
        var t = n.nodeValue.replace(/\s+/g, ' ');
        if(t) out.push({t: t, f: f});
      } else if(n.nodeType === 1){
        var tag = n.tagName;
        if(tag === 'BR'){ out.push({t: '\n', f: f}); continue; }
        if(tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IMG' || tag === 'SVG' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT') continue;
        if(BLOCK[tag]) continue;
        var g = Object.assign({}, f);
        if(tag === 'B' || tag === 'STRONG') g.b = true;
        if(tag === 'I' || tag === 'EM') g.i = true;
        if(tag === 'SMALL'){ g.sz = Math.min(g.sz || 21, 18); g.color = '5A6B73'; }
        inl(n, g, out);
      }
    }
  }
  function hasBlock(el){ for(var n = el.firstChild; n; n = n.nextSibling){ if(n.nodeType === 1 && (BLOCK[n.tagName])) return true; } return false; }
  function runsOf(el, f){
    var items = []; inl(el, f, items);
    // قصّ المسافات في الأطراف وتجميع
    var out = [];
    items.forEach(function(x){ out.push(x); });
    while(out.length && out[0].t !== '\n' && !out[0].t.trim()) out.shift();
    while(out.length && out[out.length - 1].t !== '\n' && !out[out.length - 1].t.trim()) out.pop();
    if(out.length){ out[0] = {t: out[0].t.replace(/^\s+/, ''), f: out[0].f}; var L = out.length - 1; out[L] = {t: out[L].t.replace(/\s+$/, ''), f: out[L].f}; }
    return out.map(function(x){ return run(x.t, x.f); });
  }
  function cls(el, c){ return (' ' + (el.getAttribute('class') || '') + ' ').indexOf(' ' + c + ' ') >= 0; }
  var ACC = '08807A', GOLD = 'B5760E';

  function cellBlocks(el, ctx){
    var xml = blocks(el, ctx);
    return xml.length ? xml.join('') : para([], {after: 0});
  }
  function tableXml(tb, ctx){
    var rows = [].slice.call(tb.querySelectorAll('tr')).filter(function(tr){ return tr.closest('table') === tb; });
    if(!rows.length) return '';
    var ncol = 0, wts = [];
    rows.forEach(function(tr){
      var k = 0;
      [].slice.call(tr.children).forEach(function(c){
        var sp = Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1), len = Math.min(40, Math.max(4, (c.textContent || '').trim().length));
        for(var i = 0; i < sp; i++){ wts[k + i] = Math.max(wts[k + i] || 0, len / sp); }
        k += sp;
      });
      ncol = Math.max(ncol, k);
    });
    if(!ncol) return '';
    var total = ctx.width || 9638, sum = 0; for(var i = 0; i < ncol; i++){ wts[i] = wts[i] || 4; sum += wts[i]; }
    var w = wts.map(function(x){ return Math.max(520, Math.round(total * x / sum)); });
    var diff = total - w.reduce(function(a, b){ return a + b; }, 0); w[w.length - 1] += diff;
    var bd = function(n){ return '<w:' + n + ' w:val="single" w:sz="4" w:space="0" w:color="D6E0DE"/>'; };
    var x = '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="' + total + '" w:type="dxa"/><w:tblBorders>' + bd('top') + bd('left') + bd('bottom') + bd('right') + bd('insideH') + bd('insideV') + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:start w:w="110" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:end w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      w.map(function(v){ return '<w:gridCol w:w="' + v + '"/>'; }).join('') + '</w:tblGrid>';
    var bodyIdx = 0;
    rows.forEach(function(tr){
      var inHead = !!tr.closest('thead') || (tr.children.length && [].every.call(tr.children, function(c){ return c.tagName === 'TH'; }));
      var k = 0, cells = '';
      [].slice.call(tr.children).forEach(function(c){
        var sp = Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1), cw = 0;
        for(var i = 0; i < sp; i++) cw += w[k + i] || 0; k += sp;
        var head = inHead || c.tagName === 'TH';
        var f = {sz: ctx.cellSz || 19}; if(head){ f.b = true; f.color = 'FFFFFF'; }
        var jc = (cls(c, 'n') ) ? 'right' : 'left';
        var inner = hasBlock(c) ? blocks(c, Object.assign({}, ctx, {f: f, width: cw - 220, cellSz: ctx.cellSz})).join('') : para(runsOf(c, f), {jc: jc, after: 0, line: 300});
        if(!inner) inner = para([], {after: 0});
        var shd = head ? ACC : (bodyIdx % 2 === 1 ? 'F4F8F7' : '');
        cells += '<w:tc><w:tcPr><w:tcW w:w="' + cw + '" w:type="dxa"/>' + (sp > 1 ? '<w:gridSpan w:val="' + sp + '"/>' : '') + (shd ? '<w:shd w:val="clear" w:color="auto" w:fill="' + shd + '"/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' + inner + '</w:tc>';
      });
      if(!inHead) bodyIdx++;
      x += '<w:tr><w:trPr><w:cantSplit/>' + (inHead ? '<w:tblHeader/>' : '') + '</w:trPr>' + cells + '</w:tr>';
    });
    return x + '</w:tbl>' + para([], {after: 120, line: 120});
  }
  function gridXml(el, ctx){
    var kids = [].slice.call(el.children); if(!kids.length) return '';
    var n = Math.min(kids.length, 4), rowsN = Math.ceil(kids.length / n), total = ctx.width || 9638, cw = Math.floor(total / n);
    var bd = function(nm){ return '<w:' + nm + ' w:val="single" w:sz="6" w:space="0" w:color="D6E0DE"/>'; };
    var x = '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="' + total + '" w:type="dxa"/><w:tblBorders>' + bd('top') + bd('left') + bd('bottom') + bd('right') + bd('insideH') + bd('insideV') + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="110" w:type="dxa"/><w:start w:w="140" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:end w:w="140" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      new Array(n + 1).join('<w:gridCol w:w="' + cw + '"/>') + '</w:tblGrid>';
    for(var r = 0; r < rowsN; r++){
      x += '<w:tr><w:trPr><w:cantSplit/></w:trPr>';
      for(var c = 0; c < n; c++){
        var k = kids[r * n + c], inner = k ? blocks(k, Object.assign({}, ctx, {box: true, width: cw - 280})).join('') : '';
        x += '<w:tc><w:tcPr><w:tcW w:w="' + cw + '" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F4F8F7"/></w:tcPr>' + (inner || para([], {after: 0})) + '</w:tc>';
      }
      x += '</w:tr>';
    }
    return x + '</w:tbl>' + para([], {after: 120, line: 120});
  }
  function blocks(el, ctx){
    var out = [], buf = [];
    function flush(o){
      var items = buf; buf = [];
      var runs = [];
      var tmp = {childNodes: []};
      items.forEach(function(x){ runs.push(x); });
      while(runs.length && runs[0].t !== '\n' && !runs[0].t.trim()) runs.shift();
      while(runs.length && runs[runs.length - 1].t !== '\n' && !runs[runs.length - 1].t.trim()) runs.pop();
      if(!runs.length) return;
      runs[0] = {t: runs[0].t.replace(/^\s+/, ''), f: runs[0].f}; var L = runs.length - 1; runs[L] = {t: runs[L].t.replace(/\s+$/, ''), f: runs[L].f};
      out.push(para(runs.map(function(x){ return run(x.t, x.f); }), Object.assign({jc: 'left'}, ctx.p || {}, o || {})));
    }
    var base = Object.assign({sz: 21}, ctx.f || {});
    for(var n = el.firstChild; n; n = n.nextSibling){
      if(n.nodeType === 3){ var t = n.nodeValue.replace(/\s+/g, ' '); if(t.trim() || buf.length) buf.push({t: t, f: base}); continue; }
      if(n.nodeType !== 1) continue;
      var tag = n.tagName;
      if(tag === 'SCRIPT' || tag === 'STYLE' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || cls(n, 'noprint')) continue;
      if(!BLOCK[tag]){
        var g = Object.assign({}, base);
        if(tag === 'B' || tag === 'STRONG'){ g.b = true; if(ctx.box) g.sz = 32; }
        if(tag === 'SMALL'){ g.sz = 18; g.color = '5A6B73'; }
        if(tag === 'I' || tag === 'EM') g.i = true;
        if(tag === 'BR'){ buf.push({t: '\n', f: base}); continue; }
        if(tag === 'IMG') continue;
        var brk = (tag === 'SMALL' || tag === 'B' || tag === 'STRONG') && n.closest && n.closest('.rp-h,.rp-box');
        if(brk) flush();
        var sub = []; inl(n, g, sub);
        if(tag === 'B' || tag === 'STRONG' || tag === 'SMALL' || tag === 'I' || tag === 'EM' || tag === 'SPAN' || tag === 'A' || tag === 'LABEL' || tag === 'U'){ sub.forEach(function(x){ buf.push(x); }); if(!sub.length && n.textContent) buf.push({t: n.textContent, f: g}); }
        else sub.forEach(function(x){ buf.push(x); });
        if(brk) flush();
        continue;
      }
      flush();
      if(tag === 'TABLE'){ out.push(tableXml(n, ctx)); continue; }
      if(tag === 'HR'){ out.push(para([], {bdr: '<w:bottom w:val="single" w:sz="6" w:space="1" w:color="D6E0DE"/>', after: 120, line: 120})); continue; }
      if(/^H[1-6]$/.test(tag)){
        var big = tag === 'H1' || tag === 'H2';
        var f2 = Object.assign({}, base, {b: true, sz: big ? 30 : 24, color: big ? ACC : '12222A'});
        var rs = runsOf(n, f2); if(!rs.length) continue;
        out.push(para(rs, big ? {keep: true, before: 120, after: 100, jc: 'left'} : {keep: true, before: 200, after: 100, jc: 'left', bdr: '<w:start w:val="single" w:sz="24" w:space="6" w:color="' + GOLD + '"/>'}));
        continue;
      }
      if(tag === 'UL' || tag === 'OL'){
        var idx = 0;
        [].slice.call(n.children).forEach(function(li){
          idx++; var rs2 = runsOf(li, base); if(!rs2.length) return;
          out.push(para([run((tag === 'OL' ? idx + '. ' : '• '), base)].concat(rs2), {ind: 240, after: 40}));
        });
        continue;
      }
      if(cls(n, 'rp-grid')){ out.push(gridXml(n, ctx)); continue; }
      var pc = ctx;
      if(cls(n, 'rp-note')) pc = Object.assign({}, ctx, {p: {shd: 'FBF6EC', bdr: '<w:start w:val="single" w:sz="18" w:space="6" w:color="' + GOLD + '"/>', ind: 120}});
      if(hasBlock(n) || (n.closest && n.closest('.rp-h,.rp-box'))){ blocks(n, pc).forEach(function(x){ out.push(x); }); continue; }
      var rs3 = runsOf(n, base);
      if(rs3.length) out.push(para(rs3, Object.assign({jc: 'left'}, pc.p || {})));
    }
    flush();
    return out;
  }
  /* ---------- حزمة docx ---------- */
  var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  function drawing(rid, id, cx, cy, anchor){
    var g = '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + id + '" name="img' + id + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>';
    if(!anchor) return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="img' + id + '"/><wp:cNvGraphicFramePr/>' + g + '</wp:inline></w:drawing></w:r>';
    return '<w:r><w:rPr><w:noProof/></w:rPr><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="251658240" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="margin"><wp:align>center</wp:align></wp:positionH><wp:positionV relativeFrom="margin"><wp:align>center</wp:align></wp:positionV><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="' + id + '" name="wm' + id + '"/><wp:cNvGraphicFramePr/>' + g + '</wp:anchor></w:drawing></w:r>';
  }
  function emu(cm){ return Math.round(cm * 360000); }
  function fit(img, maxCm){ var k = maxCm / Math.max(img.w, img.h); return {cx: emu(img.w * k), cy: emu(img.h * k)}; }
  /* opts: {title, sub, org, html, logos:[{u8,w,h}], wm:{u8,w,h}|null, footer, sig, sigLabels, accent} */
  function build(o){
    var doc = new DOMParser().parseFromString('<!doctype html><body>' + o.html + '</body>', 'text/html');
    var body = blocks(doc.body, {width: 9638, f: {sz: 21}}).join('');
    var rels = [], files = [], rid = 0;
    function addImg(img){ rid++; var name = 'media/img' + rid + '.png'; rels.push('<Relationship Id="rId' + (10 + rid) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + name + '"/>'); files.push({name: 'word/' + name, data: img.u8}); return 'rId' + (10 + rid); }
    var hrels = [];
    // ترويسة الصفحة الأولى داخل المتن: شعاران + اسم الجهة + عنوان التقرير
    function logoCell(img, w){
      var inner = img ? para([drawing(addImg(img), 100 + rid, fit(img, 2.2).cx, fit(img, 2.2).cy, false)], {jc: 'center', after: 0}) : para([], {after: 0});
      return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + inner + '</w:tc>';
    }
    var L = o.logos || [];
    var lh = '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="9638" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="1500"/><w:gridCol w:w="6638"/><w:gridCol w:w="1500"/></w:tblGrid><w:tr>' +
      logoCell(L[0], 1500) +
      '<w:tc><w:tcPr><w:tcW w:w="6638" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' +
        para([run(o.org, {b: true, sz: 40, color: ACC})], {jc: 'center', after: 40}) +
        para([run(o.title, {b: true, sz: 30})], {jc: 'center', after: 20}) +
        (o.sub ? para([run(o.sub, {sz: 18, color: '5A6B73'})], {jc: 'center', after: 0}) : '') + '</w:tc>' +
      logoCell(L[1], 1500) + '</w:tr></w:tbl>' +
      para([], {bdr: '<w:bottom w:val="single" w:sz="24" w:space="1" w:color="' + ACC + '"/>', after: 40, line: 100}) +
      para([], {bdr: '<w:bottom w:val="single" w:sz="4" w:space="1" w:color="' + GOLD + '"/>', after: 200, line: 100});
    var sig = '';
    if(o.sig){
      var labs = o.sigLabels || [], cw = Math.floor(9638 / Math.max(1, labs.length));
      sig = para([], {after: 300}) + '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="9638" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + labs.map(function(){ return '<w:gridCol w:w="' + cw + '"/>'; }).join('') + '</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' +
        labs.map(function(x){ return '<w:tc><w:tcPr><w:tcW w:w="' + cw + '" w:type="dxa"/></w:tcPr>' + para([], {after: 480}) + para([run(x, {sz: 20, color: '5A6B73'})], {jc: 'center', after: 0, bdr: '<w:top w:val="single" w:sz="6" w:space="4" w:color="12222A"/>', ind: 240}) + '</w:tc>'; }).join('') + '</w:tr></w:tbl>';
    }
    var sect = '<w:sectPr><w:headerReference w:type="default" r:id="rId1"/><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/><w:bidi/></w:sectPr>';
    var document_ = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + '><w:body>' + lh + body + sig + sect + '</w:body></w:document>';
    // الترويسة: علامة مائية خلف النص
    var wmRun = '';
    if(o.wm){ rid++; var nm = 'media/wm.png'; hrels.push('<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + nm + '"/>'); files.push({name: 'word/' + nm, data: o.wm.u8}); var f = fit(o.wm, o.wmCm || 12); wmRun = drawing('rId1', 900, f.cx, f.cy, true); }
    var header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + NS + '><w:p><w:pPr><w:bidi/><w:spacing w:after="0"/></w:pPr>' + wmRun + '</w:p></w:hdr>';
    var fld = function(ins){ return '<w:fldSimple w:instr="' + ins + '"><w:r>' + rpr({sz: 17, color: '5A6B73'}) + '<w:t>1</w:t></w:r></w:fldSimple>'; };
    var footer = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="D6E0DE"/></w:pBdr><w:bidi/><w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/></w:pPr>' +
      run(o.org + (o.footer ? ' — ' + o.footer : '') + ' — ' + o.date + ' — صفحة ', {sz: 17, color: '5A6B73'}) + fld('PAGE') + run(' من ', {sz: 17, color: '5A6B73'}) + fld('NUMPAGES') + '</w:p></w:ftr>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="ar-SA" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:bidi/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>';
    var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    var docRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/header" Target="header1.xml"/><Relationship Id="rId2" Type="' + R + '/footer" Target="footer1.xml"/><Relationship Id="rId3" Type="' + R + '/styles" Target="styles.xml"/>' + rels.join('') + '</Relationships>';
    var hdrRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + hrels.join('') + '</Relationships>';
    var root = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/></Relationships>';
    var all = [
      {name: '[Content_Types].xml', data: enc.encode(ct)}, {name: '_rels/.rels', data: enc.encode(root)},
      {name: 'word/document.xml', data: enc.encode(document_)}, {name: 'word/_rels/document.xml.rels', data: enc.encode(docRels)},
      {name: 'word/styles.xml', data: enc.encode(styles)}, {name: 'word/header1.xml', data: enc.encode(header)}, {name: 'word/_rels/header1.xml.rels', data: enc.encode(hdrRels)},
      {name: 'word/footer1.xml', data: enc.encode(footer)}
    ].concat(files);
    return XW.zip(all).then(function(u8){ return new Blob([u8], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}); });
  }
  return {build: build, blocks: blocks};
})();

/* ---------- Word (.docx): يستعمل نفس محتوى التقرير + شعاران + علامة مائية + ترقيم ---------- */
function rptWmPng(){
  var src = rptWmSrc(), c = rptCfg();
  if(!src) return Promise.resolve(null);
  return new Promise(function(res){
    var im = new Image();
    im.onload = function(){
      try{
        var k = Math.min(1, 700 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d');
        x.globalAlpha = Math.min(0.5, c.wmOp / 100 * 1.4); x.drawImage(im, 0, 0, w, h);
        var b = atob(cv.toDataURL('image/png').split(',')[1]), u8 = new Uint8Array(b.length);
        for(var i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
        res({u8: u8, w: w, h: h});
      }catch(e){ res(null); }
    };
    im.onerror = function(){ res(null); };
    im.src = src;
  });
}
function rptDocxSave(title, sub, html, file){
  var c = rptCfg();
  toast('جارٍ إنشاء ملف Word…');
  return Promise.all([rptLogosPng().catch(function(){ return []; }), rptWmPng().catch(function(){ return null; })]).then(function(r){
    return DX.build({title: title, sub: sub, org: rptOrg(), date: today(), html: html, logos: r[0], wm: r[1], wmCm: 21 * c.wmSize / 100 * 1.0, footer: c.footer, sig: c.sig, sigLabels: c.sigLabels});
  }).then(function(b){ downloadBlob(file, b, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); toast('تم حفظ ملف Word'); },
    function(e){ toast('تعذّر إنشاء Word: ' + ((e && e.message) || e)); });
}
ACT.saveRptDocx = function(d){
  var s = D.sMap[d.id]; if(!s) return;
  rptDocxSave('تقرير الطالب', s.name + ' · ' + today(), reportMarkup(d.id), 'تقرير-' + fname(s.name) + '-' + today() + '.docx');
};
ACT.saveFullRptDocx = function(d){
  var s = D.sMap[d.id]; if(!s) return;
  rptDocxSave('الإحصائيات الشاملة للطالب', s.name + ' · ' + today(), fullReportMarkup(d.id), 'إحصائيات-' + fname(s.name) + '-' + today() + '.docx');
};

/* ---------- لوحة المبرمج: التقارير والطباعة ---------- */
function devReportsCard(){
  var r = DV().reports || {}, c = rptCfg();
  var opt = function(v, t, cur){ return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + t + '</option>'; };
  return '<form class="card" id="devreports" novalidate><h2>التقارير والطباعة (PDF · Word · الطباعة)</h2>' +
    '<p class="note">تنطبق على كل التقارير: طباعة/PDF وملفات Word. الشهادات لها إعداداتها في تبويب «الشهادة والباركود». الفارغ = القيمة الافتراضية.</p><div class="cfg">' +
    '<div class="fld"><label>العلامة المائية (شعار الحلقات)</label><select name="wm">' + opt('on', 'ظاهرة في كل صفحة', c.wm ? 'on' : 'off') + opt('off', 'مخفية', c.wm ? 'on' : 'off') + '</select></div>' +
    '<div class="fld"><label>أي شعار للعلامة المائية</label><select name="wmLogo">' + opt('new', 'الشعار الرئيسي للمؤسسة', c.wmLogo) + opt('old', 'الشعار الثاني', c.wmLogo) + '</select></div>' +
    devNumField('wmOp', 'شفافية العلامة المائية %', r.wmOp, 'الافتراضي 8 (2 خفيفة جداً — 30 واضحة)', 2, 30) +
    devNumField('wmSize', 'حجم العلامة المائية % من عرض الصفحة', r.wmSize, 'الافتراضي 55', 25, 90) +
    devNumField('mTop', 'هامش الصفحة العلوي (مم)', r.mTop, 'الافتراضي 16', 8, 40) +
    devNumField('mBottom', 'هامش الصفحة السفلي (مم)', r.mBottom, 'الافتراضي 20', 10, 40) +
    devNumField('mSide', 'الهامش الجانبي (مم)', r.mSide, 'الافتراضي 15', 8, 30) +
    devNumField('font', 'حجم الخط (بكسل)', r.font, 'الافتراضي 13.5', 10, 18) +
    devNumField('gap', 'المسافة بين أقسام التقرير (بكسل)', r.gap, 'الافتراضي 22', 8, 40) +
    devNumField('rowPad', 'ارتفاع صفوف الجداول (بكسل)', r.rowPad, 'الافتراضي 9', 4, 16) +
    '<div class="fld"><label>أسطر التواقيع أسفل التقرير (أعدّه / راجعه / اعتمده)</label><select name="sig">' + opt('off', 'بدون', c.sig ? 'on' : 'off') + opt('on', 'مع أسطر توقيع', c.sig ? 'on' : 'off') + '</select></div>' +
    '<div class="fld"><label>عناوين التواقيع (افصل بـ | حتى 4)</label><input type="text" name="sigLabels" maxlength="80" value="' + esc(r.sigLabels || '') + '" placeholder="أعدّه|راجعه|اعتمده"></div>' +
    '<div class="fld"><label>اسم الجهة في ترويسة التقارير</label><input type="text" name="org" maxlength="100" value="' + esc(r.org || '') + '" placeholder="' + esc((S.settings && S.settings.institution) || '') + '"></div>' +
    '<div class="fld"><label>سطر إضافي أسفل كل تقرير</label><input type="text" name="footer" maxlength="160" value="' + esc(r.footer || '') + '" placeholder="مثال: هاتف/عنوان/موقع الجهة"></div>' +
    '</div><div class="mact" style="margin-top:14px"><button type="submit" class="btn pri">حفظ</button><button type="button" class="btn" data-act="devReportsReset">إرجاع الافتراضي</button></div></form>';
}
ACT.devReportsReset = function(){
  var d = Object.assign({}, DV()); delete d.reports;
  var top = Object.assign({}, S.settings, {dev: d}); delete top.id;
  Data.put('settings', 'main', top).then(function(){ toast('أُرجعت إعدادات التقارير'); render(); }, function(e){ toast('فشل الحفظ: ' + errMsg(e)); });
};
document.addEventListener('submit', function(ev){
  if(!ev.target || ev.target.id !== 'devreports') return;
  ev.preventDefault();
  if(!isDev() || !canWrite()) return;
  var o = {}; new FormData(ev.target).forEach(function(v, k){ o[k] = String(v == null ? '' : v).trim(); });
  var rr = {};
  function numK(k, a, b){ if(o[k] !== '' && isFinite(parseFloat(o[k]))) rr[k] = rptClamp(o[k], a, b, undefined); }
  if(o.wm === 'off') rr.wm = 'off';
  if(o.wmLogo === 'old') rr.wmLogo = 'old';
  numK('wmOp', 2, 30); numK('wmSize', 25, 90); numK('mTop', 8, 40); numK('mBottom', 10, 40); numK('mSide', 8, 30); numK('font', 10, 18); numK('gap', 8, 40); numK('rowPad', 4, 16);
  if(o.sig === 'on') rr.sig = 'on';
  if(o.sigLabels) rr.sigLabels = o.sigLabels.slice(0, 80);
  if(o.org) rr.org = o.org.slice(0, 100);
  if(o.footer) rr.footer = o.footer.slice(0, 160);
  var d = Object.assign({}, DV()); if(Object.keys(rr).length) d.reports = rr; else delete d.reports;
  var top = Object.assign({}, S.settings, {dev: d}); delete top.id;
  Data.put('settings', 'main', top).then(function(){ toast('حُفظت إعدادات التقارير — تظهر لكل الحسابات'); render(); }, function(e){ toast('فشل الحفظ: ' + errMsg(e)); });
});

