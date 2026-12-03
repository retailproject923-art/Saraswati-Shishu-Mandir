-- Live room codes are join credentials: expose only sessions relevant to the signed-in role.
drop policy if exists "live sessions read authenticated" on public.live_class_sessions;
create policy "live sessions read role scoped"
on public.live_class_sessions for select to authenticated
using (
  private.is_school_management()
  or (
    status in ('live','ended')
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.is_active = true
        and p.role = 'teacher'
    )
    and (
      teacher_id = (select auth.uid())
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
  )
  or exists (
    select 1 from public.profiles p
    join public.school_employee_profiles e on e.profile_id = p.id
    where p.id = (select auth.uid())
      and p.role = 'staff'
      and p.is_active = true
      and e.employee_role = 'staff'
      and e.is_active = true
      and e.is_approved = true
      and live_class_sessions.status = 'live'
  )
  or (
    live_class_sessions.status = 'live'
    and exists (
      select 1 from public.students st
      where st.class_id = live_class_sessions.class_id
        and st.is_active = true
        and (
          st.student_user_id = (select auth.uid())
          or st.parent_user_id = (select auth.uid())
        )
    )
  )
);
