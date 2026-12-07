-- These helpers are only used by authenticated RLS and order workflows.
REVOKE EXECUTE ON FUNCTION private.is_active_school_user() FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_active_school_user() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.submit_store_order_proof(uuid,text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_store_order_proof(uuid,text) TO authenticated;
