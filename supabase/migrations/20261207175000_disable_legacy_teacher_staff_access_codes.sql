-- Teacher and Staff now authenticate with their Employee IDs, not legacy pooled codes.
UPDATE public.school_access_codes
SET is_active = false
WHERE assigned_role IN ('teacher','staff') AND is_active = true;
