/* وسيط قراءة الكتب: يجلب ملف PDF من مواقع مسموحة فقط ويعيده من نفس نطاق التطبيق
   حتى يُفتح داخل التطبيق ويُحمَّل دون مغادرته (CORS/CSP تمنعان الجلب المباشر). */
const { Readable } = require('stream');
const ALLOW = ['archive.org', 'dropboxusercontent.com', 'dropbox.com', 'raw.githubusercontent.com', 'github.com', 'githubusercontent.com', 'wikisource.org', 'wikimedia.org', 'islamhouse.com', 'waqfeya.net', 'shamela.ws'];
const MAX = 120 * 1024 * 1024;
function allowed(h){ h = String(h || '').toLowerCase(); return ALLOW.some(function(a){ return h === a || h.endsWith('.' + a); }); }
module.exports = async function(req, res){
  try{
    if(req.method !== 'GET'){ res.statusCode = 405; return res.end('method'); }
    let u;
    try{ u = new URL(String((req.query && req.query.u) || new URL(req.url, 'http://x').searchParams.get('u') || '')); }catch(e){ res.statusCode = 400; return res.end('bad url'); }
    let r = null;
    for(let i = 0; i < 5; i++){
      if(u.protocol !== 'https:' || !allowed(u.hostname) || u.port){ res.statusCode = 403; return res.end('host not allowed'); }
      r = await fetch(u.href, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 FursanLibrary', accept: 'application/pdf,*/*' } });
      if(r.status >= 300 && r.status < 400 && r.headers.get('location')){ u = new URL(r.headers.get('location'), u.href); r = null; continue; }
      break;
    }
    if(!r || !r.ok || !r.body){ res.statusCode = 502; return res.end('upstream'); }
    const ct = String(r.headers.get('content-type') || '').toLowerCase();
    const len = Number(r.headers.get('content-length') || 0);
    if(ct.indexOf('pdf') < 0 && ct.indexOf('octet-stream') < 0){ res.statusCode = 415; return res.end('not pdf'); }
    if(len > MAX){ res.statusCode = 413; return res.end('too large'); }
    res.statusCode = 200;
    res.setHeader('content-type', 'application/pdf');
    res.setHeader('cache-control', 'private, max-age=3600');
    res.setHeader('x-content-type-options', 'nosniff');
    if(len) res.setHeader('content-length', String(len));
    let n = 0;
    const src = Readable.fromWeb(r.body);
    src.on('data', function(c){ n += c.length; if(n > MAX){ src.destroy(); res.destroy(); } });
    src.on('error', function(){ try{ res.destroy(); }catch(e){} });
    src.pipe(res);
  }catch(e){ try{ res.statusCode = 500; res.end('error'); }catch(x){} }
};
