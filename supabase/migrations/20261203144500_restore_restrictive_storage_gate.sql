-- Retain the global active-account check as a RESTRICTIVE guard.
-- It ANDs with bucket/folder policies and never grants access by itself.
drop policy if exists school_active_user_gate on storage.objects;
create policy school_active_user_gate
on storage.objects as restrictive
for all to authenticated
using (private.is_active_school_user())
with check (private.is_active_school_user());
