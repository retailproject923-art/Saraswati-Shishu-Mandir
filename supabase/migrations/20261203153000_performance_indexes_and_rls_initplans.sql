-- Cover foreign keys used by RLS and role dashboards.
create index if not exists fee_payment_requests_confirmed_by_idx on public.fee_payment_requests(confirmed_by);
create index if not exists live_class_attendance_class_id_idx on public.live_class_attendance(class_id);
create index if not exists live_class_attendance_student_id_idx on public.live_class_attendance(student_id);
create index if not exists live_class_attendance_student_user_id_idx on public.live_class_attendance(student_user_id);
create index if not exists live_class_sessions_teacher_id_idx on public.live_class_sessions(teacher_id);
create index if not exists school_book_donations_donor_user_id_idx on public.school_book_donations(donor_user_id);
create index if not exists school_contacts_created_by_idx on public.school_contacts(created_by);
create index if not exists school_tasks_assigned_by_idx on public.school_tasks(assigned_by);

-- Cache auth.uid() once per statement instead of re-evaluating it for every row.
drop policy if exists "task_insert_management" on public.school_tasks;
create policy "task_insert_management" on public.school_tasks
for insert to authenticated
with check (
  assigned_by = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
  )
);

drop policy if exists "task_select_assigned_or_management" on public.school_tasks;
create policy "task_select_assigned_or_management" on public.school_tasks
for select to authenticated
using (
  assigned_to = (select auth.uid())
  or assigned_by = (select auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
  )
);

drop policy if exists "task_update_assignee_or_management" on public.school_tasks;
create policy "task_update_assignee_or_management" on public.school_tasks
for update to authenticated
using (
  assigned_to = (select auth.uid())
  or assigned_by = (select auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
  )
)
with check (
  assigned_to = (select auth.uid())
  or assigned_by = (select auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner','principal','management')
  )
);

drop policy if exists "live attendance insert self" on public.live_class_attendance;
create policy "live attendance insert self" on public.live_class_attendance
for insert to authenticated
with check (
  student_user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('student','parent')
      and p.is_active = true
  )
  and exists (
    select 1 from public.live_class_sessions s
    where s.id = live_class_attendance.session_id
      and s.class_id = live_class_attendance.class_id
      and s.status = 'live'
  )
  and exists (
    select 1 from public.students st
    where st.id = live_class_attendance.student_id
      and st.class_id = live_class_attendance.class_id
      and (st.student_user_id = (select auth.uid()) or st.parent_user_id = (select auth.uid()))
      and st.is_active = true
  )
);

drop policy if exists "Employee can view own profile" on public.school_employee_profiles;
create policy "Employee can view own profile" on public.school_employee_profiles
for select to authenticated
using (profile_id = (select auth.uid()));

drop policy if exists "fee_payment_requests_management_select" on public.fee_payment_requests;
create policy "fee_payment_requests_management_select" on public.fee_payment_requests
for select to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('owner','principal','management','accountant')
  )
);

drop policy if exists "fee_payment_requests_management_update" on public.fee_payment_requests;
create policy "fee_payment_requests_management_update" on public.fee_payment_requests
for update to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('owner','principal','management','accountant')
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('owner','principal','management','accountant')
  )
);

drop policy if exists "students read their linked store orders" on public.store_orders;
create policy "students read their linked store orders" on public.store_orders
for select to authenticated
using (
  exists (
    select 1 from public.students s
    where s.id = store_orders.student_id
      and s.student_user_id = (select auth.uid())
  )
);

drop policy if exists "students read their linked order items" on public.store_order_items;
create policy "students read their linked order items" on public.store_order_items
for select to authenticated
using (
  exists (
    select 1
    from public.store_orders o
    join public.students s on s.id = o.student_id
    where o.id = store_order_items.order_id
      and s.student_user_id = (select auth.uid())
  )
);
