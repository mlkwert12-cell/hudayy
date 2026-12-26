#!/usr/bin/env python3
"""يجمع أجزاء المصدر (src/) في ملف index.html واحد جاهز للنشر، ويختم رقم النسخة في sw.js.
الاستعمال:  python build.py          (ينتج index.html ويحدّث رقم النسخة في sw.js)
            python build.py --check  (يتحقق أن index.html وsw.js مطابقان للمصدر وVERSION)
            python build.py --find اسم_الدالة  (يعرض الأجزاء التي تُعرِّف هذه الدالة؛ الأخير هو الذي يسري)
رقم النسخة يُكتب في ملف VERSION فقط (مثلاً 77)؛ لا تعدّله في sw.js يدوياً.
الصور المضمَّنة (الشعارات) تُقرأ من brand/ وتُدمج وقت البناء؛ وسوم {{LOGO_*}} في المصدر تُستبدل بها."""
import json, sys, re, base64, pathlib
root = pathlib.Path(__file__).parent
if '--find' in sys.argv:
    name = sys.argv[sys.argv.index('--find') + 1]
    mm = json.load(open(root/'src/manifest.json', encoding='utf-8'))
    pat = re.compile(r'function\s+' + re.escape(name) + r'\s*\(|\b' + re.escape(name) + r'\s*=\s*function|\b(?:ACT|V)\.' + re.escape(name) + r'\s*=')
    hits = [(p, len(pat.findall((root/p).read_text(encoding='utf-8')))) for p in mm['js']]
    hits = [h for h in hits if h[1]]
    print('\n'.join(f'{p}  ({n} تعريف)' for p, n in hits) or 'لم يُعثر عليها')
    sys.exit(0)

# وسم في المصدر -> ملف الصورة في brand/
ASSETS = {
    '{{LOGO_UI}}':     'brand/ui_logo.png',      # رمز «فرسان الأمة» (كتاب+وردة) للأسطح الفاتحة (--logo-img)
    '{{LOGO_QR}}':     'brand/qr_logo.png',      # مركز رمز QR (الرمز على أبيض)
    '{{LOGO_UI_DARK}}': 'brand/ui_logo_dark.png', # نسخة الأسطح الفيروزية/الداكنة (الشريط الجانبي)
    '{{LOGO_WM}}':     'brand/wm_logo.png',      # شعار «فرسان الأمة» كاملاً: علامة مائية افتراضية في الشهادات
}
def data_uri(rel):
    return 'data:image/png;base64,' + base64.b64encode((root/rel).read_bytes()).decode('ascii')
URIS = {tag: data_uri(rel) for tag, rel in ASSETS.items() if (root/rel).exists()}

m = json.load(open(root/'src/manifest.json', encoding='utf-8'))
def rd(p):
    t = (root/p).read_text(encoding='utf-8')
    for tag, uri in URIS.items():
        t = t.replace(tag, uri)
    return t
out = rd('src/index.template.html')
out = out.replace('{{CSS}}', ''.join(rd(p) for p in m['css']))
out = out.replace('{{JS}}',  ''.join(rd(p) for p in m['js']))
out = out.replace('{{I18N}}', rd('src/js/i18n.js'))
left = re.findall(r'\{\{[A-Z0-9_]+\}\}', out)
if left:
    print('وسوم غير مستبدلة:', sorted(set(left))); sys.exit(1)

ver = (root/'VERSION').read_text(encoding='utf-8').strip()
if not re.fullmatch(r'\d+', ver):
    print('VERSION يجب أن يكون رقماً فقط (مثل 77)'); sys.exit(1)
sw_p = root/'sw.js'
sw = sw_p.read_text(encoding='utf-8')
sw_new, n = re.subn(r"const VERSION = '[^']*';", "const VERSION = 'v%s';" % ver, sw, count=1)
if n != 1:
    print('لم يُعثر على سطر VERSION في sw.js'); sys.exit(1)

target = root/'index.html'
if '--check' in sys.argv:
    same = target.exists() and target.read_text(encoding='utf-8') == out
    sw_ok = (sw == sw_new)
    if same and sw_ok:
        print('مطابق'); sys.exit(0)
    print('غير مطابق: ' + ('index.html ' if not same else '') + ('sw.js(VERSION) ' if not sw_ok else '') + '— شغّل python build.py'); sys.exit(1)
target.write_text(out, encoding='utf-8', newline='')
sw_p.write_text(sw_new, encoding='utf-8', newline='')
print('تم: index.html', len(out), 'حرف · النسخة v' + ver)
