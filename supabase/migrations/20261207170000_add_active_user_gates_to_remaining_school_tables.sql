-- Apply the active-account gate to authenticated school data tables.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['live_class_sessions','live_class_attendance','school_book_donations','school_employee_profiles'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS school_active_user_gate ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY school_active_user_gate ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (private.is_active_school_user()) WITH CHECK (private.is_active_school_user())',
      t
    );
  END LOOP;
END $$;
