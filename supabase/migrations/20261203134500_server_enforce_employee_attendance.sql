-- Server-side attendance validation. Client-side GPS checks are only a convenience;
-- the database is the authority for role, geofence, accuracy and selfie ownership.
create or replace function private.enforce_employee_attendance_geofence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := (select auth.uid());
  v_role text;
  v_school_lat numeric;
  v_school_lon numeric;
  v_radius numeric;
  v_accuracy numeric;
  v_distance numeric;
  v_lat1 double precision;
  v_lat2 double precision;
  v_dlat double precision;
  v_dlon double precision;
  v_a double precision;
begin
  if v_user is null then
    raise exception 'Active employee login required';
  end if;

  select p.role into v_role
  from public.profiles p
  where p.id = v_user and p.is_active = true;

  if v_role not in ('teacher','staff') then
    raise exception 'Only active teachers and staff can submit attendance';
  end if;

  if new.teacher_id is distinct from v_user then
    raise exception 'Attendance can only be submitted for your own employee account';
  end if;

  if not exists (
    select 1 from public.school_employee_profiles e
    where e.profile_id = v_user
      and e.employee_role = v_role
      and e.is_active = true
      and e.is_approved = true
  ) then
    raise exception 'Employee ID is not active and Management-approved';
  end if;

  if new.latitude is null or new.longitude is null
     or new.latitude < -90 or new.latitude > 90
     or new.longitude < -180 or new.longitude > 180 then
    raise exception 'Valid GPS coordinates are required';
  end if;

  v_accuracy := new.location_accuracy_meters;
  if v_accuracy is null or v_accuracy < 0 or v_accuracy > 60 then
    raise exception 'GPS accuracy must be 60 metres or better';
  end if;

  select s.school_latitude, s.school_longitude,
         greatest(coalesce(nullif(s.attendance_radius_meters,0),50),10)
    into v_school_lat, v_school_lon, v_radius
  from public.school_settings s
  where s.id = 1;

  if v_school_lat is null or v_school_lon is null then
    raise exception 'School GPS location is not configured';
  end if;

  v_lat1 := radians(new.latitude::double precision);
  v_lat2 := radians(v_school_lat::double precision);
  v_dlat := radians((new.latitude - v_school_lat)::double precision);
  v_dlon := radians((new.longitude - v_school_lon)::double precision);
  v_a := sin(v_dlat/2)^2
       + cos(v_lat2) * cos(v_lat1) * sin(v_dlon/2)^2;
  v_distance := 6371000 * 2 * atan2(sqrt(v_a), sqrt(greatest(0,1-v_a)));

  if v_distance > v_radius then
    raise exception 'Outside school attendance radius: % metres (allowed % metres)',
      round(v_distance::numeric,1), v_radius;
  end if;

  if new.selfie_path is null
     or new.selfie_path !~ ('^teacher-attendance/' || v_user::text || '/[^/]+\.(jpg|jpeg|png|webp)$') then
    raise exception 'A valid personal attendance selfie is required';
  end if;

  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'school-private'
      and o.name = new.selfie_path
      and coalesce(o.owner::text,o.owner_id) = v_user::text
  ) then
    raise exception 'Attendance selfie upload is missing or does not belong to this employee';
  end if;

  new.attendance_date := (now() at time zone 'Asia/Kolkata')::date;
  new.check_in := now();
  new.check_out := null;
  new.distance_meters := round(v_distance::numeric,2);
  new.location_accuracy_meters := round(v_accuracy,2);
  new.verification_status := 'submitted';
  new.selfie_verified := false;
  return new;
end;
$function$;

revoke all on function private.enforce_employee_attendance_geofence() from public, anon, authenticated;

drop trigger if exists enforce_employee_attendance_geofence on public.teacher_attendance;
create trigger enforce_employee_attendance_geofence
before insert on public.teacher_attendance
for each row execute function private.enforce_employee_attendance_geofence();
