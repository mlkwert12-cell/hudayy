// send-push: يرسل إشعارات Web Push. يستدعيه مشغّل قاعدة البيانات بترويسة x-push-secret.
// GET يُرجع المفتاح العام (VAPID). المفاتيح تُولَّد مرة واحدة وتُحفظ في app_config (مقفل على الواجهة).
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-push-secret',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function config(key: string): Promise<string> {
  const { data, error } = await db.from('app_config').select('value').eq('key', key).maybeSingle();
  if (error) throw error;
  return data?.value ?? '';
}

async function vapid(): Promise<{ publicKey: string; privateKey: string }> {
  let v = await config('vapid_keys');
  if (!v) {
    const { error } = await db.from('app_config')
      .upsert({ key: 'vapid_keys', value: JSON.stringify(webpush.generateVAPIDKeys()) },
        { onConflict: 'key', ignoreDuplicates: true });
    if (error) throw error;
    v = await config('vapid_keys');   // نقرأ من جديد: قد يكون طلب آخر سبقنا
  }
  return JSON.parse(v);
}

// deno-lint-ignore no-explicit-any
async function all(build: () => any): Promise<any[]> {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build().range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

const subs = () => db.from('push_subscriptions').select('*').order('endpoint');
const docsOf = (col: string) => all(() => db.from('docs').select('id,data').eq('col', col).order('id'));

// المختبرون حسابهم بدور cs: لا تصلهم إشعارات مشرف المركز العامة
async function examinerIds(): Promise<Set<string>> {
  const emails = (await docsOf('supervisors'))
    .filter((r) => r.data?.level === 'مختبر')
    .map((r) => 'u-' + String(r.data?.self_no ?? '').replace(/\D/g, '') + '@app.local');
  if (!emails.length) return new Set();
  const { data, error } = await db.from('profiles').select('id').in('email', emails);
  if (error) throw error;
  return new Set(data.map((p) => p.id));
}

// الإعلان: نفس شرط الظهور في التطبيق (الفئة + النطاق)
// deno-lint-ignore no-explicit-any
async function announcementFilter(id: string): Promise<((s: any) => boolean)> {
  const { data, error } = await db.from('docs').select('data').eq('col', 'announcements').eq('id', id).maybeSingle();
  if (error) throw error;
  const a = data?.data;
  if (!a?.aud) return () => false;
  const centers = new Map((await docsOf('centers')).map((r) => [r.id, r.data]));
  const regions = new Map((await docsOf('regions')).map((r) => [r.id, r.data]));
  const sc = a.scope ?? { level: 'all' };
  const audOf: Record<string, string> = {
    student: 'student', parent: 'parent', teacher: 'teacher', staff: 'teacher', am: 'sup', rm: 'sup', cs: 'sup',
  };
  return (s) => {
    if (!a.aud.includes(audOf[s.role]) || s.user_id === a.createdBy) return false;
    if (sc.level === 'all') return true;
    const region = s.region_id || centers.get(s.center_id)?.regionId;
    const dept = s.dept_id || regions.get(region)?.deptId;
    if (sc.level === 'center') return s.center_id === sc.id;
    if (sc.level === 'region') return region === sc.id;
    if (sc.level === 'dept') return dept === sc.id;
    return false;
  };
}

// deno-lint-ignore no-explicit-any
async function recipients(target: any, tag: string): Promise<any[]> {
  let list;
  if (tag.startsWith('ann-')) {
    list = (await all(subs)).filter(await announcementFilter(tag.slice(4)));
  } else if (Array.isArray(target?.user_ids)) {
    list = await all(() => subs().in('user_id', target.user_ids));
  } else if (target?.teacher_id) {
    list = await all(() => subs().eq('teacher_id', target.teacher_id).in('role', ['teacher', 'staff']));
  } else if (Array.isArray(target?.roles)) {
    if (!target.center_id) return [];
    list = await all(() => subs().in('role', target.roles).eq('center_id', target.center_id));
    if (target.roles.includes('cs')) {
      const ex = await examinerIds();
      list = list.filter((s) => !ex.has(s.user_id));
    }
  } else if (target?.center_id) {
    list = await all(() => subs().eq('center_id', target.center_id));
  } else if (target?.all === true) {
    list = await all(subs);
  } else return [];
  const off = new Set((await all(() => db.from('profiles').select('id').eq('disabled', true).order('id'))).map((p) => p.id));
  return list.filter((s) => !off.has(s.user_id));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    if (req.method === 'GET') return reply({ publicKey: (await vapid()).publicKey });
    if (req.method !== 'POST') return reply({ error: 'method' }, 405);

    const secret = await config('push_secret');
    if (secret.length < 8 || req.headers.get('x-push-secret') !== secret) return reply({ error: 'forbidden' }, 403);

    const n = await req.json();
    const list = await recipients(n.target, String(n.tag ?? ''));
    const keys = await vapid();
    webpush.setVapidDetails(Deno.env.get('SUPABASE_URL')!, keys.publicKey, keys.privateKey);
    const payload = JSON.stringify({ title: n.title, body: n.body, url: n.url, tag: n.tag });

    let sent = 0, failed = 0;
    for (let i = 0; i < list.length; i += 50) {
      await Promise.all(list.slice(i, i + 50).map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload,
            { TTL: 86400, urgency: 'high' });
          sent++;
        } catch (e) {
          failed++;
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        }
      }));
    }
    return reply({ sent, failed });
  } catch (e) {
    console.error('send-push', e);
    return reply({ error: 'internal' }, 500);
  }
});
