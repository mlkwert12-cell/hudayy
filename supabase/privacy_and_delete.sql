begin;
-- التسجيلات وصور الوظائف: للطالب ومعلمه فقط
drop policy if exists docs_media_private on public.docs;
create policy docs_media_private on public.docs as restrictive for select to authenticated using (
  col <> 'recordings' or not public.app_rls_on()
  or (public.app_role() in ('student','parent') and student_id = public.app_student_id())
  or (public.app_role() = 'teacher'
      and (teacher_id = public.app_teacher_id() or data->>'by' = auth.uid()::text))
);

-- حذف حساب دخول نهائياً (المدير العام والمبرمج)
create or replace function public.admin_delete_user(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me text := public.app_role(); t text;
begin
  if auth.uid() is null or me is null or me not in ('gm','admin') then
    raise exception 'غير مصرّح' using errcode = '42501';
  end if;
  if p_user = auth.uid() then raise exception 'لا يمكنك حذف حسابك' using errcode = '42501'; end if;
  select role into t from public.profiles where id = p_user;
  if not found then raise exception 'الحساب غير موجود'; end if;
  if t in ('gm','admin') and me <> 'admin' then
    raise exception 'هذا الحساب لا يحذفه إلا المبرمج' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where user_id = p_user;
  insert into public.audit_log(uid, role, action, col, doc_id, changes)
  values (auth.uid(), me, 'delete', 'accounts', p_user::text, jsonb_build_object('role', t));
  delete from auth.users where id = p_user;
end $$;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- حذف كل صور الوظائف نهائياً (دون عرضها)
create or replace function public.admin_purge_homework_photos()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer; me text := public.app_role();
begin
  if auth.uid() is null or me is null or me not in ('gm','admin') then
    raise exception 'غير مصرّح' using errcode = '42501';
  end if;
  delete from public.docs where col = 'recordings' and data->>'kind' = 'hw';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.admin_purge_homework_photos() from public, anon;
grant execute on function public.admin_purge_homework_photos() to authenticated;
commit;
