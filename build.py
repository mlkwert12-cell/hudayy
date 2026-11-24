#!/usr/bin/env python3
"""يجمع أجزاء المصدر (src/) في ملف index.html واحد جاهز للنشر.
الاستعمال:  python build.py          (ينتج index.html بجانب هذا الملف)
            python build.py --check  (يتحقق فقط أن index.html الحالي مطابق للمصدر)
            python build.py --find اسم_الدالة  (يعرض الأجزاء التي تُعرِّف هذه الدالة؛ الأخير هو الذي يسري)"""
import json, sys, pathlib
root = pathlib.Path(__file__).parent
if '--find' in sys.argv:
    name = sys.argv[sys.argv.index('--find') + 1]
    mm = json.load(open(root/'src/manifest.json', encoding='utf-8'))
    import re
    pat = re.compile(r'function\s+' + re.escape(name) + r'\s*\(|\b' + re.escape(name) + r'\s*=\s*function|\b(?:ACT|V)\.' + re.escape(name) + r'\s*=')
    hits = [(p, len(pat.findall((root/p).read_text(encoding='utf-8')))) for p in mm['js']]
    hits = [h for h in hits if h[1]]
    print('\n'.join(f'{p}  ({n} تعريف)' for p, n in hits) or 'لم يُعثر عليها')
    sys.exit(0)
m = json.load(open(root/'src/manifest.json', encoding='utf-8'))
rd = lambda p: (root/p).read_text(encoding='utf-8')
out = rd('src/index.template.html')
out = out.replace('{{CSS}}', ''.join(rd(p) for p in m['css']))
out = out.replace('{{JS}}',  ''.join(rd(p) for p in m['js']))
out = out.replace('{{I18N}}', rd('src/js/i18n.js'))
target = root/'index.html'
if '--check' in sys.argv:
    same = target.exists() and target.read_text(encoding='utf-8') == out
    print('مطابق' if same else 'غير مطابق: شغّل python build.py'); sys.exit(0 if same else 1)
target.write_text(out, encoding='utf-8', newline='')
print('تم: index.html', len(out), 'حرف')
