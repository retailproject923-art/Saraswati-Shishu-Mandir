-- Staff, like teachers, may read only their own payroll records.
DROP POLICY IF EXISTS "staff reads own salary" ON public.staff_salary;
CREATE POLICY "staff reads own salary"
ON public.staff_salary
FOR SELECT
TO authenticated
USING (
  staff_user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active = true
      AND p.role = 'staff'
  )
);
