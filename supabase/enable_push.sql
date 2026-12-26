-- يُشغَّل مرة واحدة في Supabase ← SQL Editor لتفعيل إشعارات الهاتف والتطبيق مغلق. قابل للإعادة.
begin;
create extension if not exists pg_net;
insert into public.app_config(key, value)
values ('push_function_url', 'https://sphugxtrnooyeljnbvdh.supabase.co/functions/v1/send-push')
on conflict (key) do update set value = excluded.value;
-- سر عشوائي يبقى داخل القاعدة فقط
insert into public.app_config(key, value)
values ('push_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;
commit;
