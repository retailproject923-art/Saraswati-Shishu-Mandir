CREATE POLICY school_active_user_gate
ON public.school_tasks
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (private.is_active_school_user())
WITH CHECK (private.is_active_school_user());
