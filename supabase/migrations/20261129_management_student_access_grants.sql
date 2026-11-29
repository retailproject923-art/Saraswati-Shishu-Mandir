-- Management-approved, time-bounded access to a specific student's records.
-- Applied to the linked Supabase project on 2026-11-29.
create table if not exists public.management_access_grants (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  student_name_snapshot text not null,
  admission_no_snapshot text,
  permission_code text not null check (permission_code in ('student_attendance','homework_submissions','books_copies','results')),
  purpose text not null check (length(trim(purpose)) between 3 and 500),
  access_location text not null check (length(trim(access_location)) between 2 and 300),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  is_active boolean not null default true,
  revoked_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint management_access_grant_dates_check check (expires_at > starts_at)
);
create index if not exists management_access_grants_recipient_active_idx
  on public.management_access_grants(recipient_user_id, student_id, permission_code, expires_at)
  where is_active = true and revoked_at is null;
alter table public.management_access_grants enable row level security;
revoke all on public.management_access_grants from anon, authenticated;
grant select, insert, update, delete on public.management_access_grants to authenticated;

drop policy if exists "access grants recipient or management read" on public.management_access_grants;
create policy "access grants recipient or management read"
  on public.management_access_grants for select to authenticated
  using (recipient_user_id = (select auth.uid()) or private.is_school_management());
drop policy if exists "access grants management create" on public.management_access_grants;
create policy "access grants management create"
  on public.management_access_grants for insert to authenticated
  with check (private.is_school_management() and created_by = (select auth.uid()));
drop policy if exists "access grants management update" on public.management_access_grants;
create policy "access grants management update"
  on public.management_access_grants for update to authenticated
  using (private.is_school_management())
  with check (private.is_school_management());
drop policy if exists "access grants management delete" on public.management_access_grants;
create policy "access grants management delete"
  on public.management_access_grants for delete to authenticated
  using (private.is_school_management());

create or replace function private.has_student_access(target_student uuid, target_permission text)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.management_access_grants g
    join public.profiles p on p.id = g.recipient_user_id
    where g.recipient_user_id = (select auth.uid())
      and g.student_id = target_student
      and g.permission_code = target_permission
      and g.is_active = true and g.revoked_at is null
      and g.starts_at <= now() and g.expires_at > now()
      and p.is_active = true and p.role = 'teacher'
  );
$function$;
revoke all on function private.has_student_access(uuid,text) from public, anon;
grant execute on function private.has_student_access(uuid,text) to authenticated;

drop policy if exists "teacher reads assigned class attendance" on public.student_attendance;
drop policy if exists "teacher mark assigned student attendance" on public.student_attendance;
drop policy if exists "teacher reads granted student attendance" on public.student_attendance;
create policy "teacher reads granted student attendance"
  on public.student_attendance for select to authenticated
  using (private.has_student_access(student_id, 'student_attendance'));
drop policy if exists "teacher marks granted student attendance" on public.student_attendance;
create policy "teacher marks granted student attendance"
  on public.student_attendance for insert to authenticated
  with check (marked_by = (select auth.uid()) and private.has_student_access(student_id, 'student_attendance'));

drop policy if exists "teacher reads assigned homework submissions" on public.homework_submissions;
drop policy if exists "teacher reads granted student submissions" on public.homework_submissions;
create policy "teacher reads granted student submissions"
  on public.homework_submissions for select to authenticated
  using (private.has_student_access(student_id, 'homework_submissions') or private.has_student_access(student_id, 'books_copies'));

drop policy if exists "teachers manage assigned results" on public.results;
drop policy if exists "teacher reads granted student results" on public.results;
create policy "teacher reads granted student results"
  on public.results for select to authenticated
  using (private.has_student_access(student_id, 'results'));
drop policy if exists "teacher inserts granted student results" on public.results;
create policy "teacher inserts granted student results"
  on public.results for insert to authenticated
  with check (private.has_student_access(student_id, 'results'));

drop policy if exists "teacher reads own teacher attendance only" on public.teacher_attendance;
create policy "teacher reads own teacher attendance only"
  on public.teacher_attendance as restrictive for select to authenticated
  using (private.is_school_management() or teacher_id = (select auth.uid()));
drop policy if exists "teacher reads own salary only" on public.staff_salary;
create policy "teacher reads own salary only"
  on public.staff_salary as restrictive for select to authenticated
  using (private.is_school_management() or private.is_finance_user() or staff_user_id = (select auth.uid()));
