-- Remove the overly broad active-user catch-all on private storage.
-- It bypassed the folder-scoped policies and could expose other users' private files.
drop policy if exists school_active_user_gate on storage.objects;

-- Only an active, approved employee can upload their own attendance selfie.
drop policy if exists "employees upload own attendance selfies" on storage.objects;
create policy "approved employees upload own attendance selfies"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'school-private'
  and (storage.foldername(name))[1] = 'teacher-attendance'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('teacher','staff')
  )
  and exists (
    select 1 from public.school_employee_profiles e
    where e.profile_id = (select auth.uid())
      and e.employee_role in ('teacher','staff')
      and e.is_active = true
      and e.is_approved = true
  )
);

-- Allow cleanup only for unreferenced attendance selfies. Once used by an attendance
-- record, the photo is immutable and retained as an audit record.
drop policy if exists "employees delete own attendance selfies" on storage.objects;
create policy "employees delete unreferenced attendance selfies"
on storage.objects for delete to authenticated
using (
  bucket_id = 'school-private'
  and (storage.foldername(name))[1] = 'teacher-attendance'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('teacher','staff')
  )
  and not exists (
    select 1 from public.teacher_attendance a
    where a.selfie_path = objects.name
  )
);

-- Management may manage general school assets, but cannot overwrite or erase
-- attendance evidence after it has been submitted.
drop policy if exists "admin delete school assets" on storage.objects;
create policy "admin delete school assets"
on storage.objects for delete to authenticated
using (
  bucket_id in ('school-public','school-private')
  and (bucket_id <> 'school-private' or (storage.foldername(name))[1] <> 'teacher-attendance')
  and (select private.is_school_admin())
);

drop policy if exists "admin update school assets" on storage.objects;
create policy "admin update school assets"
on storage.objects for update to authenticated
using (
  bucket_id in ('school-public','school-private')
  and (bucket_id <> 'school-private' or (storage.foldername(name))[1] <> 'teacher-attendance')
  and (select private.is_school_admin())
)
with check (
  bucket_id in ('school-public','school-private')
  and (bucket_id <> 'school-private' or (storage.foldername(name))[1] <> 'teacher-attendance')
  and (select private.is_school_admin())
);

drop policy if exists "admin upload public assets" on storage.objects;
create policy "admin upload public assets"
on storage.objects for insert to authenticated
with check (
  bucket_id in ('school-public','school-private')
  and (bucket_id <> 'school-private' or (storage.foldername(name))[1] <> 'teacher-attendance')
  and (select private.is_school_admin())
);
