# الرفع على GitHub (Vercel يأخذ منه تلقائياً)

ارفع **الملفات التسعة** إلى المستودع، في **المجلد نفسه الذي فيه index.html** (بدون مجلدات):

index.html · manifest.webmanifest · sw.js · vercel.json · install-check.html
icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png

## من الجوال (متصفح أو تطبيق GitHub)
1. فك ضغط الملف أولاً.
2. المستودع ← Add file ← Upload files ← اختر الملفات التسعة (يمكن تحديدها معاً) ← Commit changes.
3. انتظر دقيقة حتى ينشر Vercel، ثم افتح `https://موقعك/install-check.html` لتتأكد أن كل شيء ✔.
4. افتح الموقع في **Chrome** ← القائمة ⋮ ← «تثبيت التطبيق».

## ملاحظات
- إن كان في مستودعك مجلد باسم `site` يحوي index.html فارفع الملفات داخله.
- عند أي تحديث لاحق: غيّر `VERSION` في أول `sw.js` (الآن v5).
- ملفات SQL (09 و08) تُشغَّل في Supabase وليست للمستودع.
