/* البحث عن نسخة PDF لكتاب في archive.org وإرجاع المرشّحين (اسم الملف والحجم). */
const AIO = 'https://archive.org';
function clean(s){ return String(s || '').replace(/[()«»\[\]"':!?\\]/g, ' ').replace(/\s+/g, ' ').trim(); }
async function j(u, ms){ const c = new AbortController(); const t = setTimeout(function(){ c.abort(); }, ms || 8000); try{ const r = await fetch(u, { signal: c.signal, headers: { 'user-agent': 'FursanLibrary' } }); if(!r.ok) throw new Error('x'); return await r.json(); } finally { clearTimeout(t); } }
module.exports = async function(req, res){
  try{
    const sp = new URL(req.url, 'http://x').searchParams;
    const t = clean(sp.get('t')).slice(0, 120), a = clean(sp.get('a')).replace(/\(ت.*$/, '').slice(0, 80);
    if(t.length < 3){ res.statusCode = 400; return res.end('{"error":"bad"}'); }
    const tries = [ '(title:(' + t + ') AND mediatype:texts)', '(' + t + ' ' + a + ' AND mediatype:texts)' ];
    let docs = [];
    for(const q of tries){
      const u = AIO + '/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=creator&rows=8&sort%5B%5D=downloads+desc&output=json';
      try{ const d = await j(u); docs = (d.response && d.response.docs) || []; }catch(e){ docs = []; }
      if(docs.length) break;
    }
    const out = [];
    await Promise.all(docs.slice(0, 8).map(async function(d){
      try{
        const m = await j(AIO + '/metadata/' + encodeURIComponent(d.identifier), 7000);
        const fs = (m.files || []).filter(function(f){ return /pdf/i.test(f.format || '') || /\.pdf$/i.test(f.name || ''); });
        if(!fs.length) return;
        fs.sort(function(x, y){ return Number(y.size || 0) - Number(x.size || 0); });
        const f = fs[0];
        out.push({ id: d.identifier, title: Array.isArray(d.title) ? d.title[0] : d.title, creator: Array.isArray(d.creator) ? d.creator.join('، ') : (d.creator || ''), file: f.name, size: Number(f.size || 0) });
      }catch(e){}
    }));
    res.statusCode = 200;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'private, max-age=600');
    res.end(JSON.stringify({ results: out.slice(0, 6) }));
  }catch(e){ res.statusCode = 500; res.end('{"error":"x"}'); }
};
