begin;
-- التسجيلات وصور الوظائف: للطالب ومعلمه فقط
drop policy if exists docs_media_private on public.docs;
create policy docs_media_private on public.docs as restrictive for select to authenticated using (
  col <> 'recordings' or not public.app_rls_on()
  or (public.app_role() in ('student','parent') and student_id = public.app_student_id())
  or (public.app_role() = 'teacher'
      and (teacher_id = public.app_teacher_id() or data->>'by' = auth.uid()::text))
);

-- أداة داخلية: مسح كل بيانات شخص. الشهادات تبقى وتُعلَّم «صاحبها محذوف»
create or replace function public._purge_person(p_kind text, p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare nm text; no text; k text; col_name text := p_kind || 's';
begin
  if coalesce(p_id,'') = '' or p_kind not in ('student','teacher','supervisor') then return; end if;
  select data->>'name', coalesce(data->>'no', data->>'self_no') into nm, no from public.docs where col = col_name and id = p_id;

  if p_kind in ('student','teacher') then
    update public.docs set data = data || jsonb_build_object('ownerDeleted', true, 'ownerName', coalesce(nm,''),
             'ownerNo', coalesce(no,''), 'ownerDeletedAt', to_char(now(),'YYYY-MM-DD'))
     where col = 'certificates' and data->>'recipientId' = p_id
       and (coalesce(data->>'recipientType','') = 'teacher') = (p_kind = 'teacher');
  end if;

  if p_kind = 'student' then
    delete from public.docs where col in ('enrollments','recordings','homework','studentnotes','exams','rashidiExams','leaveReqs','msglog','msgsched')
       and data->>'studentId' = p_id;
    delete from public.docs where col = 'prog' and id = p_id;
    foreach k in array array['notes','recStatus','recOutcome','attendanceCount','__pl','creditToStudents'] loop
      update public.docs set data = jsonb_set(data, array[k], (data->k) - p_id)
       where col = 'sessions' and jsonb_typeof(data->k) = 'object' and (data->k) ? p_id;
    end loop;
    update public.docs set data = jsonb_set(data, '{marks}', (data->'marks') - p_id)
     where col in ('attendance','mgrades') and jsonb_typeof(data->'marks') = 'object' and (data->'marks') ? p_id;
    delete from public.attendance_marks where student_id = p_id;
    delete from public.attendance_marks_archive where student_id = p_id;
    delete from public.docs_archive where data->>'studentId' = p_id or (col in ('students','prog') and id = p_id);
  elsif p_kind = 'teacher' then
    delete from public.docs where col in ('tevals','tlate','editRequests','recordings') and data->>'teacherId' = p_id;
    delete from public.docs where col = 'leaveReqs' and data->>'kind' = 'teacher' and data->>'teacherId' = p_id;
    update public.docs set data = jsonb_set(data, '{marks}', (data->'marks') - p_id)
     where col = 'tattendance' and jsonb_typeof(data->'marks') = 'object' and (data->'marks') ? p_id;
    update public.docs set data = jsonb_set(data, '{teacherId}', '""'::jsonb)
     where col = 'halaqat' and data->>'teacherId' = p_id;
    delete from public.docs_archive where col = 'teachers' and id = p_id;
  end if;
  delete from public.docs where col = col_name and id = p_id;
end $$;
revoke all on function public._purge_person(text, text) from public, anon, authenticated;

-- حذف طالب/معلم ليس له حساب (من القوائم)
create or replace function public.admin_purge_person(p_kind text, p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare me text := public.app_role(); no text; u uuid;
begin
  if auth.uid() is null or me is null or me not in ('gm','admin') then raise exception 'غير مصرّح' using errcode = '42501'; end if;
  if p_kind not in ('student','teacher') then raise exception 'نوع غير صالح'; end if;
  select regexp_replace(coalesce(data->>'self_no',''), '\D', '', 'g') into no from public.docs where col = p_kind || 's' and id = p_id;
  -- حساب الدخول المرتبط به إن وُجد
  for u in select p.id from public.profiles p
            where p.role = p_kind and p.id <> auth.uid()
              and ((p_kind = 'student' and p.student_id = p_id) or (p_kind = 'teacher' and p.teacher_id = p_id)
                   or (coalesce(no,'') <> '' and p.email = 'u-' || no || '@app.local')) loop
    perform public.admin_delete_user(u);
  end loop;
  perform public._purge_person(p_kind, p_id);
  insert into public.audit_log(uid, role, action, col, doc_id, changes) values (auth.uid(), me, 'delete', p_kind || 's', p_id, '{}'::jsonb);
end $$;
revoke all on function public.admin_purge_person(text, text) from public, anon;
grant execute on function public.admin_purge_person(text, text) to authenticated;

-- حذف حساب مع كل بياناته
create or replace function public.admin_delete_user(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me text := public.app_role(); t record; no text; kind text; pid text;
begin
  if auth.uid() is null or me is null or me not in ('gm','admin') then raise exception 'غير مصرّح' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'لا يمكنك حذف حسابك' using errcode = '42501'; end if;
  select role, email, student_id, teacher_id into t from public.profiles where id = p_user;
  if not found then raise exception 'الحساب غير موجود'; end if;
  if t.role in ('gm','admin') and me <> 'admin' then raise exception 'هذا الحساب لا يحذفه إلا المبرمج' using errcode = '42501'; end if;

  no := substring(coalesce(t.email,'') from '^u-([0-9]+)@app\.local$');
  kind := case when t.role = 'student' then 'student' when t.role = 'teacher' then 'teacher'
               when t.role in ('cs','rm','am') then 'supervisor' end;
  if kind is not null then
    for pid in select d.id from public.docs d where d.col = kind || 's'
                 and (d.id = case kind when 'student' then t.student_id when 'teacher' then t.teacher_id end
                      or (no is not null and regexp_replace(coalesce(d.data->>'self_no',''), '\D', '', 'g') = no)) loop
      perform public._purge_person(kind, pid);
    end loop;
  end if;
  delete from public.docs where (col in ('notifications','tickets') and data->>'by' = p_user::text)
     or (col = 'surveyAnswers' and data->>'createdBy' = p_user::text)
     or (col in ('vwatch','tcresults') and (id like p_user::text || '~%' or id like '%~' || p_user::text));
  delete from public.push_subscriptions where user_id = p_user;
  insert into public.audit_log(uid, role, action, col, doc_id, changes)
  values (auth.uid(), me, 'delete', 'accounts', p_user::text, jsonb_build_object('role', t.role));
  delete from auth.users where id = p_user;
end $$;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- طلبات الإجازة: الطالب ← معلمه، المعلم ← مشرف المركز والمنطقة. (المقبولة تبقى مقروءة لحساب الغياب بعذر)
drop policy if exists docs_leave_route on public.docs;
create policy docs_leave_route on public.docs as restrictive for select to authenticated using (
  col <> 'leaveReqs' or not public.app_rls_on() or data->>'status' = 'approved'
  or data->>'createdBy' = auth.uid()::text or created_by_app = auth.uid()::text
  or (public.app_role() in ('student','parent') and student_id = public.app_student_id())
  or (public.app_role() = 'teacher' and (teacher_id = public.app_teacher_id() or data->>'subId' = public.app_teacher_id()))
  or (data->>'kind' = 'teacher' and public.app_role() in ('cs','rm'))
);
drop policy if exists docs_leave_decide on public.docs;
create policy docs_leave_decide on public.docs as restrictive for update to authenticated using (
  col <> 'leaveReqs' or not public.app_rls_on() or data->>'status' <> 'pending' or created_by_app = auth.uid()::text
  or (public.app_role() = 'teacher' and data->>'kind' = 'student' and teacher_id = public.app_teacher_id())
  or (public.app_role() in ('student','parent') and student_id = public.app_student_id())
  or (data->>'kind' = 'teacher' and public.app_role() in ('cs','rm'))
) with check (true);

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
-- الشهادة تبقى صالحة للتحقق بعد حذف صاحبها
create or replace function public.verify_certificate(p_id text)
returns jsonb language plpgsql stable security definer set search_path = public as $function$
declare c record; nm text; org text;
begin
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{4,64}$' then return jsonb_build_object('valid', false); end if;
  select d.data into c from public.docs d where d.col = 'certificates' and d.id = p_id;
  if not found then return jsonb_build_object('valid', false); end if;
  select x.data->>'name' into nm from public.docs x
   where x.col = case when c.data->>'recipientType' = 'teacher' then 'teachers' else 'students' end
     and x.id = c.data->>'recipientId';
  select s.data->>'institution' into org from public.docs s where s.col = 'settings' and s.id = 'main';
  return jsonb_build_object('valid', true, 'name', coalesce(nm, c.data->>'ownerName', ''), 'title', coalesce(c.data->>'title', c.data->>'kind', ''),
    'date', coalesce(c.data->>'date', ''),
    'no', case when (c.data->>'certNo') ~ '^[0-9]+$' then 'ش-' || lpad(c.data->>'certNo', 4, '0') else '' end,
    'org', coalesce(org, ''));
end; $function$;

do $do$
declare def text := pg_get_functiondef('public.get_certificate_public(text)'::regprocedure);
begin
  if position('ownerName' in def) = 0 then
    def := replace(def, 'coalesce(rec.name, '''')', 'coalesce(rec.name, c.data->>''ownerName'', '''')');
    execute def;
  end if;
end $do$;

commit;
