# حلقات أنوار الهداية — فهرس المشروع

```
hudayy/
├─ README_ar.md            ← هذا الفهرس
├─ CHANGELOG.md            ← سجل الإصدارات (آخره v67)
├─ CLAUDE.md               ← (اختياري) يُولَّد محلياً بـ deploy/gen_ai_knowledge.py؛ مُتجاهَل في git
│
├─ ── التطبيق (الواجهة) ──────────────────────────────────────────
├─ index.html              ← الناتج المنشور (لا يُعدَّل يدوياً؛ يُبنى من src/)
├─ build.py                ← python build.py  (و --check للتحقق، و --find اسم_دالة)
├─ src/                    ← المصدر: manifest.json (ترتيب الأجزاء) · js/ (01…32 + i18n) · css/ · index.template.html
├─ sw.js · install-check.html   ← عامل الخدمة (كاش + Push) وصفحة فحص التثبيت (غيّر VERSION في sw.js عند كل رفع)
├─ manifest.webmanifest · icon-192.png · icon-512.png (شفافتان لجزيئات شاشة البدء) · icon-app-192.png · icon-app-512.png (أيقونتا التثبيت: معتمتان وبـ«any maskable») · apple-touch-icon.png   ← PWA
├─ vercel.json             ← ترويسات الاستضافة: CSP مفروضة + HSTS + nosniff + منع التضمين...
│
├─ ── قاعدة البيانات (Supabase) ──────────────────────────────────
├─ database/
│   ├─ README_ar.md        ← ترتيب التنفيذ خطوة بخطوة (ابدأ من هنا)
│   ├─ MISSING_ar.md       ← ما لا يوجد في الحزمة وأين تضعه
│   └─ run/                ← ملفات جاهزة للصق في SQL Editor، أرقامها = ترتيب التنفيذ
│        00 what_is_applied · 01 security_check · 05 audit_02c · 10 base_01_to_11 · 20 hardening_13_to_28
│        30 verify · 31–36 ميزات (29–34) · 40 lockdown_22 · 50 enforce_rls_12 ⚠ · 60 lock_rls_25 ⚠
│        70 dev_ai_knowledge_36 · 71 examiner_37 · 80 test_roles · 90 rollback   |   optional_ai/ = مساعد الخادم (اختياري)
├─ sql/                    ← المصدر المرقّم لكل ملف SQL (مصدر الحقيقة لـ run/10 و run/20)
│
├─ ── الخادم والنشر ────────────────────────────────────────────
├─ deploy/
│   ├─ optional_ai_function/ ← hudaa-assistant (اختياري، غير مستعمل في الواجهة)
│   ├─ supabase/functions/ ← dev-assistant (مساعد المبرمج) · send-push (إشعارات الخلفية)
│   ├─ docs/               ← أدلة: RUN_ORDER · STAGING_CHECKLIST · PUSH_SETUP · DEV_AI_SETUP + مصدر معرفة المساعد (APP_KNOWLEDGE, DEV_AI_PROMPT, CLAUDE_head)
│   ├─ gen_probes.py · gen_ai_knowledge.py · build_package.py · set_supabase.py · sri_pin.py   ← أدوات
│   └─ (ملفات SQL المولَّدة: A_base · 00_all_in_order · what_is_applied · verify · 36 · 37 · test_roles · rollback · security_check)
│
├─ ── الجودة والوثائق ──────────────────────────────────────────
├─ tests/                  ← smoke · views_* · examiner · viewas · xss_fuzz · csp_check · reports_logo · fonts_load · form_keep · db_layout_check · unit/ · verify_all.py
├─ loadtest/               ← k6_students.js
└─ docs/                   ← SECURITY · KNOWN_ISSUES · GOVERNANCE · NEXT_LESSON · START_HERE · NEW_SETUP_GUIDE_ar (من الحزم القديمة)
```

## أوامر يومية
| الغرض | الأمر |
|---|---|
| بناء الملف | `python build.py` |
| تحقق من تطابق المصدر والناتج | `python build.py --check` |
| بحث عن دالة (التعريف الأخير يسري) | `python build.py --find اسم` |
| تشغيل الاختبارات | `for t in smoke views_smoke views_dev examiner viewas; do node tests/$t.js index.html; done` |
| فحص حقن XSS (يحتاج playwright) | `node tests/xss_fuzz.js index.html` |
| فحص تخطيط SQL (بلا قاعدة) | `python3 tests/db_layout_check.py` |
| فحص CSP (يحتاج playwright) | `node tests/csp_check.js index.html` |
| تثبيت المكتبات + SRI (جهاز متصل) | `python3 deploy/sri_pin.py` ثم `python3 build.py` |
| فحص أمان قاعدة Supabase (قراءة فقط) | شغّل `deploy/security_check.sql` في SQL Editor |
| تحديث معرفة المساعد وCLAUDE.md بعد تغيير قاعدة | عدّل `deploy/docs/APP_KNOWLEDGE_ar.md` ثم `python deploy/gen_ai_knowledge.py` ثم `python build.py` |

## ماذا يُنشر وماذا لا يُنشر
- **يُنشر:** `index.html` وملفات الموقع الثابتة (sw.js، الأيقونات، manifest…).
- **لا يُنشر علناً أبداً:** `src/` · `deploy/` · `docs/` · `tests/` · `CLAUDE.md` · أي ملف مفاتيح. أبقِ المستودع Private. (يصف الأمان والبنية.)

## ترتيب العمل على Supabase
اتبع `deploy/docs/RUN_ORDER_ar.md` ثم `deploy/docs/STAGING_CHECKLIST_ar.md`. **الأسهل: `database/README_ar.md`** (ملفات `database/run/` مرقّمة بترتيب التنفيذ). الملفات الجديدة: `36_dev_knowledge.sql` (معرفة المساعد، للمبرمج فقط) و`37_examiner.sql` (المختبر + Push الترشيح).
