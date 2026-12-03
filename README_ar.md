# فرسان الأمة — فهرس المشروع

```
hudayy/
├─ README_ar.md            ← هذا الفهرس
├─ CHANGELOG.md            ← سجل الإصدارات (آخره v79)
├─ VERSION                 ← رقم النسخة (مصدر واحد)؛ build.py يختمه في sw.js تلقائياً
├─ CLAUDE.md               ← (اختياري) يُولَّد محلياً بـ tools/gen_ai_knowledge.py؛ مُتجاهَل في git
│
├─ ── التطبيق (الواجهة) ──────────────────────────────────────────
├─ index.html              ← الناتج المنشور (لا يُعدَّل يدوياً؛ يُبنى من src/)
├─ build.py                ← python build.py  (و --check للتحقق، و --find اسم_دالة)؛ يدمج الشعارات من brand/ ويختم VERSION في sw.js
├─ brand/                  ← هوية «فرسان الأمة»: fursan_bg.jpg (الخلفية) · fursan_lockup_light/white · ui_logo · ui_logo_dark · qr_logo · wm_logo · زخرفة النجمة؛ تُولَّد من brand/source/fursan_logo.pdf بـ tools/make_fursan_brand.py
├─ src/                    ← المصدر: manifest.json (ترتيب الأجزاء) · js/ (01…44 مرتّبة بترتيب التحميل، والكبير مقسوم _1 _2… + i18n) · css/ · index.template.html
├─ sw.js · install-check.html   ← عامل الخدمة (كاش + Push) وصفحة فحص التثبيت (النسخة من ملف VERSION، لا تعدّلها يدوياً)
├─ manifest.webmanifest · icon-192.png · icon-512.png (شفافتان لجزيئات شاشة البدء) · icon-app-192.png · icon-app-512.png (أيقونتا التثبيت: معتمتان وبـ«any maskable») · apple-touch-icon.png   ← PWA
├─ vercel.json             ← ترويسات الاستضافة: CSP مفروضة + HSTS + nosniff + منع التضمين...
│
├─ ── قاعدة البيانات (Supabase) ──────────────────────────────────
├─ database/
│   ├─ README_ar.md        ← ترتيب التنفيذ خطوة بخطوة (ابدأ من هنا)
│   ├─ MISSING_ar.md       ← ما لا يوجد في الحزمة وأين تضعه
│   └─ run/                ← ملفات جاهزة للصق في SQL Editor، أرقامها = ترتيب التنفيذ (تُنسخ من المصدر بـ tools/sync_db.py؛ لا تعدّلها يدوياً)
│        00 what_is_applied · 01 security_check · 05 audit_02c · 10 base_01_to_11 · 20 hardening_13_to_28
│        30 verify · 31–36 ميزات (29–34) · 40 lockdown_22 · 50 enforce_rls_12 ⚠ · 60 lock_rls_25 ⚠
│        70 dev_ai_knowledge_36 · 71 examiner_37 · 39i applied_sql_files_48 · 80 test_roles · 90 rollback   |   optional_ai/ = مساعد الخادم (اختياري)
├─ source/                 ← (داخل database/) المصدر المرقّم لكل ملف SQL — مصدر الحقيقة
├─ generated/              ← (داخل database/) SQL مولَّد: A_base · 00_all_in_order · verify · what_is_applied · 36 · 37 · 38–48 · test_roles · rollback
│
├─ ── الخادم ───────────────────────────────────────────────────
├─ supabase/
│   ├─ functions/          ← dev-assistant (مساعد المبرمج) · send-push (إشعارات الخلفية) · fetch-form
│   ├─ optional/           ← hudaa-assistant (اختياري، غير مستعمل في الواجهة)
│   └─ migrations/         ← مولَّدة من database/run بـ tools/make_migrations.py
│
├─ ── الأدوات ──────────────────────────────────────────────────
├─ tools/                  ← make_fursan_brand · sync_db (+ db_pairs) · gen_probes · gen_ai_knowledge · make_migrations · make_sums · build_package · set_supabase · sri_pin
│
├─ ── الجودة ───────────────────────────────────────────────────
├─ tests/
│   ├─ verify_all.py · db_layout_check.py   ← الفحص الشامل (38) وتخطيط القاعدة
│   ├─ app/                ← smoke · views_* · xss_fuzz · csp_check · reports_* · ... (Playwright/Node)
│   ├─ unit/               ← اختبارات الوحدات + sources.json
│   ├─ sql/                ← اختبارات SQL (Postgres) ونموذج الحضور
│   └─ load/               ← k6_students.js
│
├─ ── الوثائق والتقارير ────────────────────────────────────────
├─ docs/
│   ├─ setup/              ← START_HERE · NEW_SETUP_GUIDE · RUN_ORDER · STAGING_CHECKLIST · PUSH_SETUP · DEV_AI_SETUP
│   ├─ security/           ← SECURITY · KNOWN_ISSUES · GOVERNANCE
│   ├─ ai/                 ← APP_KNOWLEDGE · DEV_AI_PROMPT · CLAUDE_head (مصدر معرفة المساعد)
│   └─ NEXT_LESSON_ar.md
└─ reports/                ← VERIFICATION_REPORT.md · SHA256SUMS.txt (تُولَّد)
```

## أوامر يومية
| الغرض | الأمر |
|---|---|
| رفع النسخة | عدّل رقماً واحداً في `VERSION` ثم `python build.py` |
| بناء الملف | `python build.py` |
| تحقق من تطابق المصدر والناتج | `python build.py --check` |
| بحث عن دالة (التعريف الأخير يسري) | `python build.py --find اسم` |
| تغيير الشعار | ضع ملف PDF الجديد في `brand/source/fursan_logo.pdf` ثم `python tools/make_fursan_brand.py` ثم `python build.py` |
| بعد تعديل أي ملف SQL مصدر | `python tools/sync_db.py` (ينسخ إلى `run/` ويولّد الترحيلات) |
| الفحص الشامل | `python tests/verify_all.py` |
| تشغيل الاختبارات | `for t in smoke views_smoke views_dev examiner viewas; do node tests/$t.js index.html; done` |
| فحص حقن XSS (يحتاج playwright) | `node tests/app/xss_fuzz.js index.html` |
| فحص تخطيط SQL (بلا قاعدة) | `python3 tests/db_layout_check.py` |
| فحص CSP (يحتاج playwright) | `node tests/app/csp_check.js index.html` |
| تثبيت المكتبات + SRI (جهاز متصل) | `python3 tools/sri_pin.py` ثم `python3 build.py` |
| فحص أمان قاعدة Supabase (قراءة فقط) | شغّل `database/generated/security_check.sql` في SQL Editor |
| تحديث معرفة المساعد وCLAUDE.md بعد تغيير قاعدة | عدّل `docs/ai/APP_KNOWLEDGE_ar.md` ثم `python tools/gen_ai_knowledge.py` ثم `python build.py` |

## ماذا يُنشر وماذا لا يُنشر
- **يُنشر:** `index.html` وملفات الموقع الثابتة (sw.js، الأيقونات، manifest…).
- **لا يُنشر علناً أبداً:** `src/` · `database/` · `supabase/` · `tools/` · `docs/` · `tests/` · `reports/` · `CLAUDE.md` · أي ملف مفاتيح. أبقِ المستودع Private. (يصف الأمان والبنية.)

## ترتيب العمل على Supabase
اتبع `docs/setup/RUN_ORDER_ar.md` ثم `docs/setup/STAGING_CHECKLIST_ar.md`. **الأسهل: `database/README_ar.md`** (ملفات `database/run/` مرقّمة بترتيب التنفيذ). الملفات الجديدة: `36_dev_knowledge.sql` (معرفة المساعد، للمبرمج فقط) و`37_examiner.sql` (المختبر + Push الترشيح).
