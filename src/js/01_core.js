(function(){
'use strict';
document.documentElement.lang='ar';
document.documentElement.dir='rtl';
/* ============================================================
   الثوابت الأساسية
   ============================================================ */
var SHIFTS_ALL=['ذكور','إناث'];
var SHIFTS=SHIFTS_ALL.slice();
var ADM=['قيد القبول','مقبول','مرفوض','منسحب'];
var ENST=['نشط','متوقف','منتهٍ','منقول','منسحب'];
var SESS_TYPES={
  talqeen:{ar:'تلقين',        desc:'نطاق صفحات + حضور'},
  manhaj: {ar:'منهج علمي',    desc:'كتاب + درس + حضور'},
  musahib:{ar:'منهج مصاحب',   desc:'كتاب + درس + أهداف + حضور'},
  fardi:  {ar:'متابعة فردية', desc:'تسميع لكل طالب'}
};
var SESS_ROUNDS=['الحصة الأولى','الحصة الثانية','الحصة الثالثة'];
var SESS_ST=['مجدولة','جارية','تمت','ملغاة','مغلقة'];
var GRADES={good:'جيد', vgood:'جيد جداً', excellent:'ممتاز', redo:'إعادة التسميع'};
var GRADES_SHORT={good:'ج', vgood:'جج', excellent:'م', redo:'إ'};
var ATT={p:'حاضر', l:'متأخر', a:'غائب'};
var REC_ST={nolisten:'لم يسمع', exam:'عنده اختبار'};   // بدائل التسميع في المتابعة الفردية
var REC_STREAK=3;                                      // عدد المرات المتتالية التي يُرسل بعدها تنبيه
var TATT={p:'حاضر', l:'متأخر', a:'غائب', e:'بعذر'};
var EXAM_KIND='نهاية مرحلة — المذاكرات';
var CERT_KINDS=['إتمام جزء من القرآن','اجتياز اختبار جزء','إتمام مرحلة تعليمية','اجتياز اختبار مرحلة','إتقان القرآن كاملًا','تفوق وتميّز','شكر وتقدير','إتمام الكتاب الرشيدي','اجتياز اختبار الرشيدي',EXAM_KIND];
function allowedCertKinds(){return myLevel()>=3?CERT_KINDS:[EXAM_KIND];}
var CERT_SHORT={'إتمام جزء من القرآن':'إتمام جزء','اجتياز اختبار جزء':'اجتياز اختبار','إتمام مرحلة تعليمية':'إتمام مرحلة','تفوق وتميّز':'تفوّق وتميّز','شكر وتقدير':'شكر وتقدير','إتمام الكتاب الرشيدي':'إتمام الرشيدي','اجتياز اختبار الرشيدي':'اجتياز الرشيدي','اجتياز اختبار مرحلة':'اجتياز مرحلة','إتقان القرآن كاملًا':'إتقان القرآن'};
var CRIT=['الالتزام والانضباط','جودة التحضير والشرح','متابعة الطلاب','التعاون مع الإدارة','القدوة والأخلاق'];
var EXAM_TYPES={quiz:'اختبار قصير', mid:'نصف الفصل', final:'نهائي', review:'مراجعة'};
/* الرشيدي: 57 درساً + التشهد + نموذج تدريبي + 6 نماذج = 65 عنصراً */
var ORD=['','الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر'];
var CU=['','الحادي','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع'];
var CT={2:'العشرون',3:'الثلاثون',4:'الأربعون',5:'الخمسون'};
function ordName(n){
  if(n<=10)return ORD[n];
  if(n<20)return CU[n-10]+' عشر';
  var t=Math.floor(n/10),u=n%10;
  return u?CU[u]+' و'+CT[t]:CT[t];
}
var RASH=(function(){
  var P=[6,8,10,12,14,16],i,o=[];
  for(i=7;i<=34;i++)P.push(i+11);
  P=P.concat([48,56,60,64,66,68,70,72,75,80,82,85,87,90,93,95,97,99,102,104,106,108,110]);
  var sub={35:'تشكيل الحروف بالفتحة',36:'تشكيل الحروف بالكسرة',47:'مد الحروف بالواو'};
  for(i=1;i<=57;i++)o.push({n:i,t:'الدرس '+ordName(i),p:P[i-1],sub:sub[i]||''});
  o.push({n:58,t:'التشهد',p:112,sub:''},{n:59,t:'نموذج تدريبي',p:114,sub:''});
  for(i=1;i<=6;i++)o.push({n:59+i,t:'النموذج '+ordName(i),p:121+i,sub:''});
  return o;
})();
var RLESSONS=57;
/* ============================================================
   المجموعات
   ============================================================ */
var COLS=['regions','centers','halaqat','students','enrollments','teachers','supervisors',
          'books','lessons','attendance','tattendance',
          'prog','tevals','certificates','studentnotes','sessions','recordings','depts','homework',
          'msglog','msgsched','notifications','exams','rashidiExams','editRequests','tickets','mgrades','announcements','surveyAnswers','leaveReqs','tlate','tcourses','tcresults','tckeys','library'];
var LIMIT=300;
/* ============================================================
   الإعدادات الافتراضية
   ============================================================ */
var DEF={
  institution:'فرسان الأمة',
  years:['2025-2026','2026-2027'],
  currentYear:'2026-2027',
  stages:['الابتدائية','الإعدادية','الثانوية'],
  sections:['أ','ب','ج'],
  countryCode:'963',
  levels:['المستوى 1','المستوى 2','المستوى 3','المستوى 4','المستوى 5','المستوى 6','المستوى 7','المستوى 8','المستوى 9','المستوى 10'],
  quranUrl:'https://quran.com/page/{n}',
  rashidiUrl:'',
  rashidiPages:124,
  regions:[],
  theme:'auto',
  rules:{
    present:1, late:-2, absent:-2,
    good:1, vgood:2, excellent:3, redo:-3,
    streakDays:15, streakBonus:15,
    examFactor:1
  },
  msg:{
    paused:false,
    appUrl:'https://claude.ai/artifacts',
    tpl:{
      absent:'السلام عليكم ولي أمر الطالب {الاسم}، نفيدكم بغياب ابنكم عن حصة اليوم {التاريخ}. نرجو الاطمئنان عليه وإبلاغنا بالسبب. {المؤسسة}',
      session:'السلام عليكم {الاسم}، تذكير بحصتكم اليوم {التاريخ} الساعة {الوقت}: {العنوان}. {المؤسسة}',
      account:'السلام عليكم {الاسم}، تم تجهيز حسابكم في {المؤسسة} بصلاحية «{الصلاحية}». رابط التطبيق: {الرابط}'
    },
    rules:{
      absent:{on:true,time:'14:00'},
      session:{on:true,lead:60}
    }
  },
  notifs:{
    enabled:true,
    quiet:{from:'23:00',to:'07:00'},
    inactivity:{ teacher:3, cs:3, rm:5, gm:7, student:7 }
  },
  badges:{ enabled:true },
  soundEnabled:true
};
/* ============================================================
   الأدوار
   ============================================================ */
var ROLES={
  gm:      {ar:'مدير عام',    level:6, color:'gold', icon:'sup'},
  am:      {ar:'مدير إدارة',  level:5, color:'gold', icon:'sup'},
  rm:      {ar:'مدير منطقة',  level:4, color:'gold', icon:'sup'},
  cs:      {ar:'مشرف',   level:3, color:'acc',  icon:'sup'},
  teacher: {ar:'معلم',        level:2, color:'acc',  icon:'teacher'},
  student: {ar:'طالب',        level:1, color:'',     icon:'students'},
  parent:  {ar:'ولي أمر',     level:1, color:'',     icon:'students'},
  pending: {ar:'بانتظار',     level:0, color:'warn', icon:'eye'},
  admin:   {ar:'مدير عام',    level:6, color:'gold', icon:'sup'},
  staff:   {ar:'موظف',        level:2, color:'acc',  icon:'teacher'},
  viewer:  {ar:'عرض فقط',     level:1, color:'',     icon:'eye'}
};
/* ============================================================
   الأيقونات
   ============================================================ */
var IC={
  dash:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  students:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2a3 3 0 010 5.6M18 14.4c1.8.8 3 2.6 3 5.6"/>',
  enroll:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
  rep:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  set:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  dl:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  ul:'<path d="M12 20V9M7 13l5-5 5 5M5 4h14"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  att:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M8.5 13.5l2.5 2.5 4.5-5"/>',
  quran:'<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  teacher:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 5h6v6h-6z"/>',
  cert:'<rect x="3" y="4" width="18" height="13" rx="2"/><circle cx="12" cy="10.5" r="2.5"/><path d="M9.5 17l-1 4 3.5-2 3.5 2-1-4"/>',
  more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  report:'<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
  wa:'<path d="M4 20l1.3-4.2A8 8 0 1112 20a8 8 0 01-3.6-.9z"/>',
  sess:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8 14h5"/>',
  msg:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  acc:'<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H21M17 12v3M20 12v2"/>',
  sup:'<circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7M17.5 3.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
  center:'<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>',
  region:'<path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7z"/><circle cx="12" cy="9" r="2.5"/>',
  books:'<path d="M4 4h7v16H4zM13 4h7v16h-7zM7 8h1M16 8h1"/>',
  bell:'<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 003.4 0"/>',
  logout:'<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
  quranbook:'<path d="M2 5h8a3 3 0 013 3v11a2 2 0 00-2-2H2zM22 5h-8a3 3 0 00-3 3v11a2 2 0 012-2h9z"/>',
  badge:'<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 22l5-3 5 3-1.5-8.5"/>',
  check:'<path d="M4 12l5 5L20 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  warn:'<path d="M12 3l10 18H2zM12 10v5M12 18v0"/>'
};
function navAllowed(v){
  var lvl=myLevel();
  if(v==='journey')return lvl>=6;
  if(lvl<3&&v==='acc')return false;
  if(lvl<4&&(v==='regions'||v==='compare'||v==='tickets'))return false;
  if(lvl<6&&v==='depts')return false;
  if(lvl<6&&v==='posts')return false;
  if(lvl<4&&v==='supervisors')return false;
  if(lvl<3&&(v==='centers'||v==='teachers'||v==='insights'))return false;
  if(lvl<3&&v==='certs')return false;
  if(lvl<2&&v!=='dash')return false;
  return true;
}
function ico(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(IC[name]||'')+'</svg>';}
/* ============================================================
   قائمة التنقل
   ============================================================ */
var NAV=[
  ['dash','لوحة التحكم','لوحة','dash',''],
  ['sessions','الحصص','الحصص','sess','الحلقة والتعليم'],
  ['editreq','طلبات التعديل','طلبات','sess','الحلقة والتعليم'],
  ['examcerts','المذاكرات والشهادات','المذاكرات','cert','الحلقة والتعليم'],
  ['rash','الرشيدي','الرشيدي','quranbook','الحلقة والتعليم'],
  ['points','النقاط','النقاط','star','الحلقة والتعليم'],
  ['books','الكتب','الكتب','books','الحلقة والتعليم'],
  ['teachers','المعلمون','المعلمون','teacher','الحلقة والتعليم'],
  ['students','الطلاب','الطلاب','students','الإدارة'],
  ['enroll','التسجيلات','التسجيل','enroll','الإدارة'],
  ['regions','المناطق','المناطق','region','الإدارة'],
  ['centers','المراكز والحلقات','المراكز','center','الإدارة'],
  ['supervisors','المشرفون','المشرفون','sup','الإدارة'],
  ['rep','التقارير','التقارير','rep','التقارير'],
  ['certs','الشهادات','الشهادات','cert','التقارير'],
  ['msg','الرسائل','الرسائل','msg','النظام'],
  ['notifs','الإشعارات','الإشعارات','bell','النظام'],
  ['acc','الحسابات','الحسابات','acc','النظام'],
  ['tickets','تذاكر الدعم','الدعم','sess','النظام'],
  ['set','الإعدادات','إعدادات','set','النظام']
];
/* ============================================================
   حالة التطبيق
   ============================================================ */
var RAW={};
var S={
  regions:[], centers:[], halaqat:[], students:[], enrollments:[], teachers:[], supervisors:[],
  books:[], lessons:[], attendance:[], tattendance:[], leaveReqs:[], tlate:[], tcourses:[], tcresults:[], tckeys:[], library:[], vwatch:[],
  prog:[], tevals:[], certificates:[], studentnotes:[], sessions:[],
  msglog:[], msgsched:[], notifications:[], exams:[], rashidiExams:[], recordings:[], depts:[], homework:[],
  settings:JSON.parse(JSON.stringify(DEF)),
  loaded:{},
  mode:'wait',
  role:'gm',
  user:null,
  profile:null,
  view:'dash',
  year:'',
  ui:{},
  modals:[],
  dbErr:'',
  dbg:''
};
/* ============================================================
   الكاش المشتق
   ============================================================ */
var D={
  sMap:{}, eMap:{}, tMap:{}, supMap:{},
  cMap:{}, rMap:{}, bookMap:{}, lessonMap:{},
  att:{}, tatt:{}, pg:{},
  classDates:[]
};
/* ============================================================
   مراجع خارجية
   ============================================================ */
var cl=window.claude;
var SB={on:false, client:null, user:null, role:'', users:[], rt:false, adapter:null};
var SB_URL='https://sphugxtrnooyeljnbvdh.supabase.co';
var SB_KEY='sb_publishable_6isSjgasfZl0VXZy3Jfq3Q_FCKRG0ul';
var APP_URL='https://claude.ai/artifacts';
/* ============================================================
   دوال مساعدة أساسية
   ============================================================ */
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function num(v){var n=Number(v);return isFinite(n)?n:0;}
function fmt(n){return new Intl.NumberFormat('en-US').format(Math.round(num(n)));}
function pad(n){return String(n).padStart(2,'0');}
function today(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function nowTime(){var d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes());}
function nowStr(){return today()+' '+nowTime();}
function uid(){try{var a=new Uint32Array(4);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(n){return n.toString(36);}).join('').slice(0,22)+Date.now().toString(36).slice(-3);}catch(e){return Math.random().toString(36).slice(2,10)+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);}}
function uniq(a){var o=[];a.forEach(function(x){if(x&&o.indexOf(x)<0)o.push(x);});return o;}
function isObj(x){return x&&typeof x==='object'&&!Array.isArray(x);}
function clone(o){try{return JSON.parse(JSON.stringify(o));}catch(e){return o;}}
function safeUrl(u){u=String(u||'').trim();return /^https?:\/\//i.test(u)?u:'';}
function fname(s){return String(s).replace(/[\\/:*?"<>|\s]+/g,'-');}
function byName(a,b){var na=a.name||a.studentId||'',nb=b.name||b.studentId||'';return na<nb?-1:na>nb?1:0;}
function inR(d,f,t){return (!f||d>=f)&&(!t||d<=t);}
function range(a,b){var o=[];for(var i=a;i<=b;i++)o.push(i);return o;}
/* ============================================================
   الأدوار والصلاحيات
   ============================================================ */
function myRole(){
  if(S.mode==='local')return 'gm';
  return S.role||'pending';
}
function myLevel(){return (ROLES[myRole()]||ROLES.pending).level;}
function roleName(r){
  if(r==='rm'&&S.gender) return 'مدير منطقة ('+(S.gender==='إناث'?'إناث':'ذكور')+')';
  return (ROLES[r]||{}).ar||r;
}
function canCreateRole(target){return myLevel()>(ROLES[target]?ROLES[target].level:99);}
function isAtLeast(lvl){return myLevel()>=lvl;}
function canWrite(){return myLevel()>=2;}
function canManageTeachers(){return myLevel()>=3;}
function canManageCenters(){return myLevel()>=3;}
function canManageRegions(){return myLevel()>=4;}
function canAdmin(){return myLevel()>=6;}
/* أغلفة شرطية للاستخدام في القوالب */
function W(h){return canWrite()?h:'';}
function A(h){return myLevel()>=3?h:'';}
function G(h){return canAdmin()?h:'';}
/* ============================================================
   أدوات السنة والمراحل
   ============================================================ */
function curYear(){return S.year||S.settings.currentYear||DEF.currentYear;}
function yearsList(){return uniq(S.settings.years.concat([S.settings.currentYear],DEF.years)).sort();}
function stageList(){return uniq(S.settings.stages.concat(S.enrollments.map(function(e){return e.stage;})));}
function levelsList(){return (S.settings.levels&&S.settings.levels.length)?S.settings.levels:DEF.levels;}
function withCur(list,cur){return cur&&list.indexOf(cur)<0?list.concat([cur]):list;}
/* ============================================================
   رسائل الأخطاء
   ============================================================ */
function errMsg(e){
  if(e&&e.sessGuard)return e.message;
  var c=e&&e.code;
  if(c==='quota_exceeded')return 'امتلأت سعة قاعدة البيانات. احذف سجلات غير لازمة ثم أعد المحاولة.';
  if(c==='invalid_argument')return 'ليست لديك صلاحية التعديل على هذه البيانات.';
  if(c==='resource_exhausted')return 'عدد كبير من العمليات. انتظر لحظات ثم أعد المحاولة.';
  if(c==='sb'&&e.dbmsg)return 'رفضت قاعدة البيانات الحفظ: '+String(e.dbmsg).slice(0,180);
  if(c==='sb')return 'تعذّر الاتصال بقاعدة البيانات. أعد المحاولة.';
  return 'تعذّر الحفظ. أعد المحاولة بعد قليل.';
}
/* ============================================================
   Toast
   ============================================================ */
function toast(m){
  toast.n=(toast.n||0)+1;
  try{if(/^(فشل|تعذّر|تعذر|خطأ|رفضت)/.test(String(m))&&window.__hbAddErr)window.__hbAddErr('toast',m,'');}catch(e){}
  var t=$('#toast');
  if(!t)return;
  t.firstChild.textContent=m;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t=setTimeout(function(){t.classList.remove('show');},/^رفضت/.test(String(m))?12000:3200);   /* سبب رفض الخادم يبقى 12 ثانية ليُقرأ */
}

/* ============================================================
   مساعدات ناقصة: waLink / certName / downloadBlob / isEx
   ============================================================ */
function waLink(phone,text){
  var d=String(phone||'').replace(/\D/g,'');
  if(!d)return '';
  var cc=String((S.settings&&S.settings.countryCode)||DEF.countryCode).replace(/\D/g,'');
  d=d.replace(/^00/,'');
  if(d.charAt(0)==='0')d=cc+d.slice(1);
  else if(cc&&d.indexOf(cc)!==0&&d.length<=10)d=cc+d;
  return 'https://wa.me/'+d+'?text='+encodeURIComponent(text||'');
}
function certName(c){
  var r=c.recipientType==='teacher'?D.tMap[c.recipientId]:D.sMap[c.recipientId];
  return r?r.name:'—';
}
function downloadBlob(name,data,mime){
  try{
    var blob=new Blob([data],{type:mime||'application/octet-stream'});
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url;a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},60000);
    toast('تم تنزيل الملف');
  }catch(e){toast('تعذّر إنشاء الملف.');}
}
function isEx(x){return !!(x&&x.ex===true);}

// [التكملة في الجزء 3]
 // [الجزء 3: derive + Data + refresh + render + renderNav + ACT]

/* ============================================================
   عزل البيانات حسب الدور (إدارة ← منطقة ← مركز ← معلم ← طالب)
   ملاحظة: هذا تقييد في الواجهة، والحماية الحقيقية تحتاج سياسات RLS في Supabase.
   ============================================================ */
function ALL(c){return (S.mode==='shared'&&RAW[c])?RAW[c]:S[c];}
function supLevelNorm(l){return l==='مشرف مركز'?'مدير مركز':l==='مشرف منطقة'?'مدير منطقة':l;}
function supRole(l){l=supLevelNorm(l);return l==='مدير إدارة'?'am':l==='مدير منطقة'?'rm':'cs';}
function computeMe(){
  var m={};
  var p=S.profile||{};
  var em=String((SB.user&&SB.user.email)||p.email||'');
  var mm=/^u-(\d+)@/.exec(em);
  var no=mm?num(mm[1]):0;
  function byNo(col){
    if(!no)return null;
    return (RAW[col]||[]).filter(function(x){return num(String(x.self_no||'').replace(/\D/g,''))===no;})[0]||null;
  }
  function byId(col,id){return id?((RAW[col]||[]).filter(function(x){return x.id===id;})[0]||null):null;}
  var role=myRole();
  if(role==='student'||role==='parent'){
    var s=byNo('students')||byId('students',p.student_id);
    m.studentId=s?s.id:(p.student_id||'');
  }else if(role==='teacher'){
    var t=byId('teachers',p.teacher_id)||byNo('teachers');
    if(t){m.teacherId=t.id;m.centerId=t.centerId||'';}
    else m.teacherId=p.teacher_id||'';
  }else if(role==='am'||role==='rm'||role==='cs'){
    var sp=byNo('supervisors');
    if(sp){m.deptId=sp.deptId||'';m.regionId=sp.regionId||'';m.centerId=sp.centerId||'';
      var tt=(RAW.teachers||[]).filter(function(x){return x.supId===sp.id;})[0];if(tt)m.asTeacherId=tt.id;}
  }
  if(p.dept_id)m.deptId=p.dept_id;
  if(p.region_id)m.regionId=p.region_id;
  if(p.center_id)m.centerId=p.center_id;
  return m;
}
function applyScope(){
  if(S.mode!=='shared')return;
  var role=myRole();
  var scoped=['am','rm','cs','teacher','student','parent'].indexOf(role)>=0;
  if(!scoped){COLS.forEach(function(c){S[c]=RAW[c]||[];});S.me={};return;}
  var me=computeMe();S.me=me;
  var R=function(c){return RAW[c]||[];};
  var myId=SB.user&&SB.user.id;
  var isStu=(role==='student'||role==='parent');
  var cs={},regs={};
  if(role==='am'){
    R('regions').forEach(function(r){if(me.deptId&&r.deptId===me.deptId)regs[r.id]=1;});
    R('centers').forEach(function(c){if(regs[c.regionId])cs[c.id]=1;});
  }else if(role==='rm'){
    if(me.regionId){regs[me.regionId]=1;R('centers').forEach(function(c){if(c.regionId===me.regionId)cs[c.id]=1;});}
  }else if(role==='cs'||role==='teacher'){
    if(me.centerId)cs[me.centerId]=1;
  }
  var HM={};R('halaqat').forEach(function(h){HM[h.id]=h;});
  var SUB={};
  if(role==='teacher'&&me.teacherId){R('leaveReqs').forEach(function(r){if(r.kind==='teacher'&&r.status==='approved'&&r.subId===me.teacherId&&(r.to||r.from)>=today()){R('halaqat').forEach(function(h){if(h.teacherId===r.teacherId)SUB[h.id]=1;});}});}
  var E=R('enrollments').filter(function(e){
    if(isStu)return e.studentId===me.studentId;
    if(role==='teacher'){
      if(!me.teacherId)return false;
      if(e.teacherId===me.teacherId)return true;
      var _h=e.halaqaId&&R('halaqat').filter(function(h){return h.id===e.halaqaId;})[0];
      return !!(_h&&(_h.teacherId===me.teacherId||SUB[_h.id]));
    }
    var _hc=e.halaqaId&&HM[e.halaqaId];
    return !!cs[_hc?_hc.centerId:e.centerId];
  });
  var Eid={},St={},Tt={},Hh={};
  E.forEach(function(e){Eid[e.id]=1;St[e.studentId]=1;if(e.teacherId)Tt[e.teacherId]=1;if(e.halaqaId&&HM[e.halaqaId]&&HM[e.halaqaId].teacherId)Tt[HM[e.halaqaId].teacherId]=1;if(e.halaqaId)Hh[e.halaqaId]=1;if(isStu&&e.centerId)cs[e.centerId]=1;});
  var students=isStu?R('students').filter(function(s){return St[s.id];}):
    R('students').filter(function(s){return St[s.id]||(s.createdBy&&s.createdBy===myId);});
  if(isStu&&me.studentId){
    St[me.studentId]=1;
    var _own=R('students').filter(function(s){return s.id===me.studentId;})[0];
    if(_own&&students.indexOf(_own)<0)students.push(_own);
  }
  students.forEach(function(s){St[s.id]=1;});
  var teachers=R('teachers').filter(function(x){
    if(role==='teacher')return x.id===me.teacherId;
    if(isStu)return Tt[x.id];
    return cs[x.centerId]||(x.createdBy&&x.createdBy===myId);
  });
  teachers.forEach(function(x){Tt[x.id]=1;});
  var centers=R('centers').filter(function(c){return cs[c.id];});
  if(role==='rm'||role==='am'){}
  centers.forEach(function(c){if(c.regionId)regs[c.regionId]=1;});
  var regions=R('regions').filter(function(r){return regs[r.id];});
  var dp={};regions.forEach(function(r){if(r.deptId)dp[r.deptId]=1;});if(me.deptId)dp[me.deptId]=1;
  var books=R('books').filter(function(b){
    if(isStu){return teachers.some(function(x){return (x.selectedBooks||[]).indexOf(b.id)>=0;});}
    return cs[b.centerId];
  });
  var Bk={};books.forEach(function(b){Bk[b.id]=1;});
  var annHome=window.__annHomeFor?window.__annHomeFor(role,me,E):null;
  var mySv={};R('announcements').forEach(function(a){if(a.createdBy===myId)mySv[a.id]=1;});
  var out={
    depts:R('depts').filter(function(d){return dp[d.id];}),
    regions:regions,
    centers:centers,
    halaqat:R('halaqat').filter(function(h){return isStu?Hh[h.id]:role==='teacher'?(h.teacherId===me.teacherId||Hh[h.id]):cs[h.centerId];}),
    students:students,
    enrollments:E,
    teachers:teachers,
    supervisors:isStu||role==='teacher'?[]:R('supervisors').filter(function(x){
      return (x.createdBy&&x.createdBy===myId)||(me.deptId&&x.deptId===me.deptId&&role==='am')||regs[x.regionId]||cs[x.centerId];
    }),
    books:books,
    lessons:R('lessons').filter(function(l){return Bk[l.bookId];}),
    attendance:R('attendance').map(function(a){
      var mk={};Object.keys(a.marks||{}).forEach(function(k){if(St[k])mk[k]=a.marks[k];});
      return Object.assign({},a,{marks:mk});
    }),
    tattendance:isStu?[]:R('tattendance').map(function(a){
      var mk={};Object.keys(a.marks||{}).forEach(function(k){if(Tt[k])mk[k]=a.marks[k];});
      return Object.assign({},a,{marks:mk});
    }),
    prog:R('prog').filter(function(p){return St[p.id];}),
    tevals:isStu?[]:R('tevals').filter(function(e){return Tt[e.teacherId];}),
    certificates:R('certificates').filter(function(c){return c.recipientType==='teacher'?(!isStu&&Tt[c.recipientId]):St[c.recipientId];}),
    studentnotes:R('studentnotes').filter(function(x){return St[x.studentId];}),
    sessions:R('sessions').filter(function(x){return (x.teacherId&&Tt[x.teacherId])||(x.savedBy&&x.savedBy===myId);}).map(function(x){
      return isStu?Object.assign({},x,{notes:{}}):x;
    }),
    exams:R('exams').filter(function(x){return St[x.studentId];}),
    rashidiExams:R('rashidiExams').filter(function(x){return St[x.studentId];}),
    recordings:R('recordings').filter(function(x){
      if(isStu)return x.studentId===me.studentId;
      if(role==='teacher')return x.teacherId?x.teacherId===me.teacherId:(x.by&&x.by===myId);
      return false; // المشرفون والإدارات لا يرون التسجيلات: تصل للمعلم فقط
    }),
    homework:R('homework').filter(function(x){return St[x.studentId];}),
    tickets:R('tickets').filter(function(x){return x.by===myId||(role==='rm'&&x.regionId&&regs[x.regionId]);}),
    mgrades:isStu?[]:R('mgrades').filter(function(g){return role==='teacher'?((g.teacherId&&g.teacherId===me.teacherId)||(g.kind==='cfg'&&g.centerId&&cs[g.centerId])):!!(g.centerId&&cs[g.centerId]);}),
    editRequests:R('editRequests').filter(function(x){return (x.teacherId&&Tt[x.teacherId])||(x.by&&x.by===myId);}),
    leaveReqs:R('leaveReqs').filter(function(x){
      if(isStu)return !!x.studentId&&x.studentId===me.studentId;
      return (x.teacherId&&Tt[x.teacherId])||(x.studentId&&St[x.studentId])||(x.by&&x.by===myId);
    }),
    tlate:isStu?[]:R('tlate').filter(function(x){return x.teacherId&&Tt[x.teacherId];}),
    tcourses:isStu?[]:R('tcourses'),
    tckeys:(role==='am')?R('tckeys'):[],
    library:R('library'),
    tcresults:isStu?[]:R('tcresults').filter(function(x){return x.by===myId||(role!=='teacher'&&((x.teacherId&&Tt[x.teacherId])||(x.centerId&&cs[x.centerId])));}),
    msglog:R('msglog'),msgsched:R('msgsched'),notifications:R('notifications').filter(function(n){return n.by===myId;}).map(function(n){var i=String(n.id||''),k=i.lastIndexOf('~');return k>0?Object.assign({},n,{id:i.slice(0,k)}):n;}),
    announcements:R('announcements').filter(function(a){return a.createdBy===myId||(annHome&&window.__annVisible(a,role,annHome));}),
    surveyAnswers:R('surveyAnswers').filter(function(x){return x.createdBy===myId||mySv[x.surveyId];})
  };
  COLS.forEach(function(c){S[c]=out[c]||[];});
}

/* ============================================================
   derive() — بناء الكاش المشتق من S
   ============================================================ */
function applyGender(){
  var gs=[]; (S.regions||[]).forEach(function(r){if(r.gender&&gs.indexOf(r.gender)<0)gs.push(r.gender);});
  var one=(myLevel()<6&&gs.length===1)?gs[0]:'';
  S.gender=one;
  SHIFTS.splice(0,SHIFTS.length); (one?[one]:SHIFTS_ALL).forEach(function(x){SHIFTS.push(x);});
  var rg={}, sg={}, tc={};
  (S.centers||[]).forEach(function(c){var r=(S.regions||[]).filter(function(x){return x.id===c.regionId;})[0]; if(r&&r.gender)rg[c.id]=r.gender;});
  (S.students||[]).forEach(function(s){sg[s.id]=s.gender==='أنثى'?'إناث':s.gender==='ذكر'?'ذكور':'';});
  (S.teachers||[]).forEach(function(x){tc[x.id]=x.centerId;});
  (S.enrollments||[]).forEach(function(e){if(SHIFTS_ALL.indexOf(e.shift)<0)e.shift=rg[e.centerId]||sg[e.studentId]||one||e.shift;});
  (S.sessions||[]).forEach(function(s){if(s.shift&&SHIFTS_ALL.indexOf(s.shift)<0)s.shift=rg[tc[s.teacherId]]||one||s.shift;});
  if(document.body)document.body.classList.toggle('fem',one==='إناث');
  if(document.body)document.body.classList.toggle('is-teacher',myRole()==='teacher');
}
function derive(){
  applyScope();
  hwSplit();
  applyGender();
  var _rp = Math.round(num(S.settings.rashidiPages));
  if(_rp >= 1){ RASHIDI_PAGES = _rp; RLESSONS = _rp; }
  var sMap={},eMap={},tMap={},supMap={},cMap={},rMap={},bookMap={},lessonMap={};
  var pg={},att={},tatt={};
  S.students.forEach(function(x){sMap[x.id]=x;});
  S.enrollments.forEach(function(x){eMap[x.id]=x;});
  S.teachers.forEach(function(x){tMap[x.id]=x;});
  S.supervisors.forEach(function(x){supMap[x.id]=x;});
  S.centers.forEach(function(x){cMap[x.id]=x;});
  S.regions.forEach(function(x){rMap[x.id]=x;});
  S.books.forEach(function(x){bookMap[x.id]=x;});
  S.lessons.forEach(function(x){lessonMap[x.id]=x;});
  S.prog.forEach(function(p){pg[p.id]=p;});
  S.attendance.forEach(function(a){
    if(a.marks&&Object.keys(a.marks).length)att[a.id]=a.marks;
  });
  S.tattendance.forEach(function(a){
    if(a.marks&&Object.keys(a.marks).length)tatt[a.id]=a.marks;
  });
  D.sMap=sMap; D.eMap=eMap; D.tMap=tMap; D.supMap=supMap;
  D.cMap=cMap; D.rMap=rMap; D.bookMap=bookMap; D.lessonMap=lessonMap;
  D.pg=pg;
  D.att=att; D.tatt=tatt;
  D.classDates=Object.keys(att).sort();
}
/* ============================================================
   طبقة البيانات (محلي + مشترك)
   ============================================================ */
var Data={
  db:null,
  local:{settings:{}},
  loadLocal:function(){
    try{
      var r=localStorage.getItem('sms.v2');
      if(r){
        var o=JSON.parse(r);
        COLS.concat(['settings']).forEach(function(c){
          if(o[c])Data.local[c]=o[c];
        });
      }
    }catch(e){}
  },
  saveLocal:function(){
    try{localStorage.setItem('sms.v2',JSON.stringify(Data.local));}catch(e){}
  },
  pull:function(){
    COLS.forEach(function(c){
      var bucket=Data.local[c]||{};
      S[c]=Object.keys(bucket).map(function(id){
        return Object.assign({id:id},bucket[id]);
      });
    });
    S.settings=Object.assign(JSON.parse(JSON.stringify(DEF)),Data.local.settings.main||{});
  },
  put:function(col,id,data){
    if(col==='sessions'&&myLevel()<3){var ex=find('sessions',id);if(ex&&window.__sess&&window.__sess.locked(ex)){var le=new Error('الحصة مغلقة: لا يمكن التعديل إلا بعد موافقة مشرف المركز على طلب تعديل.');le.sessGuard=1;return Promise.reject(le);}}
    if(col==='sessions'&&data&&data.status==='تمت'){var gm=window.__sess?window.__sess.guard(data):'';if(gm){var ge=new Error(gm);ge.sessGuard=1;return Promise.reject(ge);}}
    var d=Object.assign({},data);
    delete d.id;
    if(Data.db){
      var pw=Data.db.collection(col).doc(id).set(d);
      if(col==='prog'||col==='attendance')pw=pw.then(function(x){if(typeof SP!=='undefined')SP.clear(true);return x;});
      return pw;
    }
    if(!Data.local[col])Data.local[col]={};
    Data.local[col][id]=d;
    Data.saveLocal();
    Data.pull();
    refresh();
    return Promise.resolve();
  },
  del:function(col,id){
    if(col==='sessions'&&myLevel()<3){var ex=find('sessions',id);if(ex&&window.__sess&&window.__sess.locked(ex)){var le=new Error('الحصة مغلقة: لا يمكن التعديل إلا بعد موافقة مشرف المركز على طلب تعديل.');le.sessGuard=1;return Promise.reject(le);}}
    if(Data.db)return Data.db.collection(col).doc(id).delete();
    if(Data.local[col])delete Data.local[col][id];
    Data.saveLocal();
    Data.pull();
    refresh();
    return Promise.resolve();
  },
  mergeMarks:function(col,id,marks){
    if(!Data.db){
      if(!Data.local[col])Data.local[col]={};
      var old=Data.local[col][id]||{};
      Data.local[col][id]={date:id,marks:Object.assign({},old.marks||{},marks)};
      Data.saveLocal();
      Data.pull();
      refresh();
      return Promise.resolve();
    }
    var ref=Data.db.collection(col).doc(id);
    function legacy(){
      return ref.update({marks:marks}).catch(function(e){
        if(e&&e.code==='invalid_argument')return ref.set({date:id,marks:marks});
        throw e;
      });
    }
    /* [fix] دمج ذرّي في الخادم: يمنع ضياع علامات معلمين يحفظون نفس اليوم */
    if(Data.db.rpc){
      return Data.db.rpc('merge_marks',{p_col:col,p_id:id,p_marks:marks}).then(function(r){
        if(r.error){
          if(r.error.code==='42883'||r.error.code==='PGRST202')return legacy();
          var x=new Error(r.error.message||'error');x.code='sb';x.dbmsg=r.error.message||'';throw x;
        }
        Data.db.mergeLocal(col,id,marks);
        if(typeof SP!=='undefined')SP.clear(true);
      });
    }
    return legacy();
  },
  /* [perf 1.6] حفظ دفعي: عدة سجلات في طلب شبكة واحد */
  putMany:function(rows){
    rows=(rows||[]).filter(Boolean);
    var hasSess=rows.some(function(r){return r.col==='sessions';});
    if(!Data.db||!Data.db.rpc||hasSess){
      return Promise.all(rows.map(function(r){return Data.put(r.col,r.id,r.data);}));
    }
    var chunks=[];
    for(var i=0;i<rows.length;i+=200)chunks.push(rows.slice(i,i+200));
    return chunks.reduce(function(p,ch){
      return p.then(function(){
        return Data.db.rpc('docs_upsert_many',{p_rows:ch.map(function(r){
          var d=Object.assign({},r.data);delete d.id;
          return {col:r.col,id:r.id,data:d};
        })}).then(function(x){
          if(x.error){var e=new Error(x.error.message||'error');e.code='sb';throw e;}
          var cs={};
          ch.forEach(function(r){var d=Object.assign({},r.data);delete d.id;Data.db.cacheSet(r.col,r.id,d);cs[r.col]=1;});
          Data.db.touch(Object.keys(cs));
        });
      });
    },Promise.resolve());
  },
  /* [2.3] حفظ الحصة كاملة (حضور + تسميع + واجب + وثيقة الحصة) في معاملة واحدة على الخادم.
     يرجع {legacy:true} إن لم تتوفر الدالة save_session (فيُستعمل المسار القديم). */
  saveSessionAtomic:function(sessionId,sessionDoc,date,marks,prog,hw){
    if(!Data.db||!Data.db.rpc)return Promise.resolve({legacy:true});
    if(myLevel()<3){var ex=find('sessions',sessionId);if(ex&&window.__sess&&window.__sess.locked(ex)){var le=new Error('الحصة مغلقة: لا يمكن التعديل إلا بعد موافقة مشرف المركز على طلب تعديل.');le.sessGuard=1;return Promise.reject(le);}}
    if(sessionDoc&&sessionDoc.status==='تمت'){var gm=window.__sess?window.__sess.guard(sessionDoc):'';if(gm){var ge=new Error(gm);ge.sessGuard=1;return Promise.reject(ge);}}
    var sd=Object.assign({},sessionDoc);delete sd.id;
    return Data.db.rpc('save_session',{p_session_id:sessionId,p_session:sd,p_date:date,p_marks:marks,p_prog:prog,p_homework:hw}).then(function(r){
      if(r.error){
        if(r.error.code==='42883'||r.error.code==='PGRST202')return {legacy:true};
        var x=new Error(r.error.message||'error');x.code='sb';x.dbmsg=r.error.message||'';throw x;
      }
      if(Object.keys(marks).length)Data.db.mergeLocal('attendance',date,marks);
      var keep=function(a){return (Array.isArray(a)?a:[]).filter(function(x){return x.sessionId!==sessionId;});};
      Object.keys(prog).forEach(function(sid){
        var b=clone(D.pg[sid]||{});delete b.id;
        var inc=prog[sid]||{};
        Data.db.cacheSet('prog',sid,Object.assign({},b,{
          rec:keep(b.rec).concat(inc.rec||[]),rash:keep(b.rash).concat(inc.rash||[]),
          exams:b.exams||[],adds:b.adds||[]}));
      });
      Object.keys(hw).forEach(function(sid){Data.db.cacheSet('homework',sid,hw[sid]);});
      Data.db.cacheSet('sessions',sessionId,sd);
      Data.db.touch(['sessions','prog','homework']);
      if(typeof SP!=='undefined')SP.clear(true);
      return {ok:true};
    });
  },
  subscribe:function(){
    if(!Data.db)return;
    COLS.forEach(function(c){
      Data.db.collection(c).onSnapshot(function(snap){
        RAW[c]=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());});
        S[c]=RAW[c];
        S.loaded[c]=true;
        refresh();
      },dbError);
    });
    Data.db.doc('settings/main').onSnapshot(function(d){
      S.settings=Object.assign(JSON.parse(JSON.stringify(DEF)),d.exists?d.data():{});
      S.loaded.settings=true;
      refresh();
    },dbError);
  }
};
function dbError(e){
  S.dbErr=(e&&e.code==='revoked')
    ?'انتهت صلاحية الوصول إلى البيانات. أعد فتح الصفحة.'
    :'تعذّر الاتصال بقاعدة البيانات.';
  refresh();
}
/* ============================================================
   نظام النوافذ (placeholder — يُكتمل في الجزء 4)
   ============================================================ */
var M={
  push:function(def){S.modals.push(def);M.draw(true);},
  pop:function(){S.modals.pop();M.draw();},
  draw:function(focus){
    var root=$('#mroot');
    if(!root)return;
    var top=S.modals[S.modals.length-1];
    if(!top){
      root.innerHTML='';
      document.documentElement.classList.remove('lock');
      return;
    }
    var body;
    if(top.fields){
      body='<p class="note">سيُعرض هذا النموذج بعد اكتمال الجزء 4.</p>';
    }else if(typeof top.body==='function'){
      body=top.body();
    }else{
      body=String(top.body||'');
    }
    var title=typeof top.title==='function'?top.title():top.title;
    root.innerHTML='<div class="ov" id="ov"><div class="md'+(top.wide?' wide':'')+'" role="dialog" aria-modal="true" aria-labelledby="mt">'+
      '<div class="mh"><h2 id="mt">'+esc(title)+'</h2><button type="button" class="ibtn" data-act="close" aria-label="إغلاق">'+ico('x')+'</button></div>'+
      '<div class="mb">'+body+'</div></div></div>';
    document.documentElement.classList.add('lock');
  }
};
/* ============================================================
   refresh() — نسخة مؤجلة من render (تجنّب الرسم المتكرر)
   ============================================================ */
var rq=0;
function refresh(){
  if(rq)return;
  rq=requestAnimationFrame(function(){
    rq=0;
    render();
    var t=S.modals[S.modals.length-1];
    if(t&&t.live)M.draw();
  });
}
/* ============================================================
   سجل الصفحات (Views) — يُملأ في الأجزاء القادمة
   ============================================================ */
var VIEWS={};
/* ============================================================
   render() — الرسم الرئيسي للصفحة
   ============================================================ */
function render(){
  derive();
  var main=$('#main');
  if(!main)return;
  var f=document.activeElement;
  var keep=(f&&main.contains(f)&&f.id!=='gq'&&(f.id||f.getAttribute('data-bind')))
    ?{id:f.id,b:f.getAttribute('data-bind'),s:f.selectionStart,e:f.selectionEnd}
    :null;
  var ready=S.mode==='local'||(S.mode==='shared'&&
    COLS.concat(['settings']).every(function(c){return S.loaded[c];}));
  if(!ready){
    main.innerHTML='<div class="card">'+
      '<div class="skel" style="width:40%"></div>'+
      '<div class="skel"></div>'+
      '<div class="skel" style="width:80%"></div>'+
      '<div class="skel" style="width:60%"></div></div>';
  }else{
    var view=VIEWS[S.view];
    try{main.innerHTML=view?view():'<div class="card"><p class="note">هذه الصفحة قيد التطوير.</p></div>';}
    catch(err){console.error(err);main.innerHTML='<div class="card"><h2>تعذّر عرض الصفحة</h2><p class="note">'+esc(err.message||String(err))+'</p></div>';}
  }
  renderNav();
  var bn=$('#brandName');
  if(bn)bn.textContent=S.settings.institution|| brandApp();
  var ys=$('#yearSel');
  if(ys){
    var cy=curYear();
    var opt=yearsList().map(function(y){
      return '<option value="'+esc(y)+'"'+(y===cy?' selected':'')+'>السنة '+esc(y)+'</option>';
    }).join('');
    if(ys.getAttribute('data-k')!==opt){ys.innerHTML=opt;ys.setAttribute('data-k',opt);}
    ys.value=cy;
  }
  var chip=$('#modeChip');
  if(chip){
    chip.className='chip'+(S.mode==='shared'?' ok':S.mode==='local'?' warn':'');
    chip.textContent=S.mode==='shared'
      ?'بيانات محفوظة ومشتركة'
      :S.mode==='local'?'محلي: هذا المتصفح فقط':'جارٍ التحميل';
  }
  var b='';
  if(S.dbErr)b='<div class="banner">'+esc(S.dbErr)+'</div>';
  else if(S.mode==='local')b='<div class="banner">وضع محلي: البيانات تُحفظ في هذا المتصفح فقط ولا تُشارَك مع أحد.</div>';
  else if(S.mode==='shared'&&!canWrite())b='<div class="banner">عرض فقط: ليست لديك صلاحية تعديل البيانات.</div>';
  var banner=$('#banner');
  if(banner)banner.innerHTML=b;
  if(keep){
    var el=keep.id?document.getElementById(keep.id):main.querySelector('[data-bind="'+keep.b+'"]');
    if(el){
      el.focus();
      try{if(keep.s!=null)el.setSelectionRange(keep.s,keep.e);}catch(e){}
    }
  }
}
/* ============================================================
   renderNav() — القائمة الجانبية والشريط السفلي
   ============================================================ */
function renderNav(){
  var h='',g='';
  var lvl=myLevel();
  NAV.forEach(function(n){
    var v=n[0];
    if(lvl<6&&(v==='acc'||v==='posts'||v==='journey'))return;
    if(lvl<4&&(v==='regions'||v==='tickets'))return;
    if(lvl<3&&(v==='centers'||v==='supervisors'||v==='teachers'||v==='books'||v==='gov'||v==='export'))return;
    if(lvl<2&&(v==='editreq'||v==='msg'||v==='sessions'||v==='att'||v==='quran'||v==='rash'||v==='points'))return;
    if(n[4]!==g){g=n[4];if(g)h+='<h4>'+g+'</h4>';}
    h+='<button type="button" data-act="nav" data-v="'+v+'"'+
       (S.view===v?' aria-current="page"':'')+'>'+
       ico(n[3])+esc(n[1])+'</button>';
  });
  var navEl=$('#nav');
  if(navEl)navEl.innerHTML=h;
  var prim=['dash','sessions','quran','students'];
  var tb=$('#tabbar');
  if(tb){
    tb.innerHTML=prim.map(function(id){
      var n=NAV.filter(function(x){return x[0]===id;})[0];
      if(!n)return '';
      return '<button type="button" data-act="nav" data-v="'+id+'"'+
             (S.view===id?' aria-current="page"':'')+'>'+
             ico(n[3])+'<span>'+esc(n[2])+'</span></button>';
    }).join('')+
    '<button type="button" data-act="more"'+
    (prim.indexOf(S.view)<0?' aria-current="page"':'')+'>'+
    ico('more')+'<span>المزيد</span></button>';
  }
}
/* ============================================================
   saveSettings
   ============================================================ */
function saveSettings(patch){
  var data=Object.assign({},S.settings,patch);
  delete data.id;
  return Data.put('settings','main',data);
}
/* ============================================================
   الأفعال (ACT) — الجزء الأساسي
   ============================================================ */
var ACT={
  nav:function(d){
    if(S.modals.length){S.modals=[];M.draw();}
    S.view=d.v;
    render();
    window.scrollTo(0,0);
  },
  close:function(){M.pop();},
  confirmYes:function(){
    var t=S.modals[S.modals.length-1];
    var fn=t&&t.yes;
    M.pop();
    if(fn)try{fn();}catch(e){toast(errMsg(e));}
  },
  more:function(){
    M.push({
      title:'كل الأقسام',
      body:function(){
        return '<div class="morelist">'+NAV.filter(function(n){return navAllowed(n[0]);}).map(function(n){
          return '<button type="button" class="btn" data-act="nav" data-v="'+n[0]+'">'+
            ico(n[3])+esc(n[1])+'</button>';
        }).join('')+'</div>';
      }
    });
  },
  tab:function(d){S.ui.ttab=d.k;render();}
};
/* ============================================================
   مستمعو الأحداث
   ============================================================ */
document.addEventListener('click',function(ev){
  var ov=ev.target;
  if(ov&&ov.id==='ov'){M.pop();return;}
  var el=ev.target.closest('[data-act]');
  if(!el)return;
  var fn=ACT[el.getAttribute('data-act')];
  if(!fn)return;
  var d={};
  for(var i=0;i<el.attributes.length;i++){
    var a=el.attributes[i];
    if(a.name.indexOf('data-')===0)d[a.name.slice(5)]=a.value;
  }
  try{fn(d,ev);}catch(e){console.error(e);toast('خطأ: '+e.message);}
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&S.modals.length){M.pop();}
});
document.addEventListener('input',function(ev){
  var t=ev.target;
  if(t.id==='gq')return;
  var k=t.getAttribute&&t.getAttribute('data-bind');
  if(k&&k.indexOf('.')>=0)return;
  if(k){
    S.ui[k]=t.value;
    render();
    return;
  }
  var top=S.modals[S.modals.length-1];
  if(top&&top.onInput&&t.form&&t.form.id==='mform'){
    top.onInput(t.form);
  }
},true);
var ys=$('#yearSel');
if(ys)ys.addEventListener('change',function(e){S.year=e.target.value;render();});
/* ============================================================
   عرض أولي للاختبار (سيُستبدل عند التهيئة في الجزء 6)
   ============================================================ */
// ✅ نهاية الجزء 3 من 20 (بعد التحقق)
 // [الجزء 4: نظام النوافذ الكامل + الأدوات + جداول + نماذج]
