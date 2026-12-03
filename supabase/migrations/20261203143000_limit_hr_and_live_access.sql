-- Accountant is finance-only; remove explicit access to HR and live-class operations.
drop policy if exists "Management can manage employee profiles" on public.school_employee_profiles;
create policy "Management can manage employee profiles"
on public.school_employee_profiles for all to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
      and p.is_active = true
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
      and p.is_active = true
  )
);

drop policy if exists "live sessions insert teacher management" on public.live_class_sessions;
create policy "live sessions insert teacher management"
on public.live_class_sessions for insert to authenticated
with check (
  teacher_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management','teacher')
      and p.is_active = true
  )
  and (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role in ('owner','principal','management')
    )
    or exists (
      select 1 from public.class_subjects cs
      where cs.class_id = live_class_sessions.class_id
        and cs.teacher_id = (select auth.uid())
    )
    or exists (
      select 1 from public.classes c
      where c.id = live_class_sessions.class_id
        and c.class_teacher_id = (select auth.uid())
    )
  )
);

drop policy if exists "live sessions update teacher management" on public.live_class_sessions;
create policy "live sessions update teacher management"
on public.live_class_sessions for update to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
      and p.is_active = true
  )
  or teacher_id = (select auth.uid())
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
      and p.is_active = true
  )
  or teacher_id = (select auth.uid())
);

drop policy if exists "live attendance read staff or owner" on public.live_class_attendance;
create policy "live attendance read staff or owner"
on public.live_class_attendance for select to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
      and p.is_active = true
  )
  or student_user_id = (select auth.uid())
  or exists (
    select 1 from public.live_class_sessions s
    where s.id = live_class_attendance.session_id
      and s.teacher_id = (select auth.uid())
  )
);

drop policy if exists "live attendance update self or staff" on public.live_class_attendance;
create policy "live attendance update self or staff"
on public.live_class_attendance for update to authenticated
using (
  student_user_id = (select auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
      and p.is_active = true
  )
  or exists (
    select 1 from public.live_class_sessions s
    where s.id = live_class_attendance.session_id
      and s.teacher_id = (select auth.uid())
  )
)
with check (
  student_user_id = (select auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
      and p.is_active = true
  )
  or exists (
    select 1 from public.live_class_sessions s
    where s.id = live_class_attendance.session_id
      and s.teacher_id = (select auth.uid())
  )
);
