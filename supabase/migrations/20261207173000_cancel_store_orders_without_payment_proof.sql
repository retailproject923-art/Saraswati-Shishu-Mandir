-- Release reserved stock if a Parent/Student cannot upload proof for a pending order.
CREATE OR REPLACE FUNCTION public.cancel_school_store_order_without_proof(p_order_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id=v_user AND p.is_active=true AND p.role IN ('parent','student')
  ) THEN RETURN false; END IF;
  UPDATE public.store_orders
  SET order_status='cancelled', payment_status='failed'
  WHERE id=p_order_id AND parent_user_id=v_user
    AND payment_status='pending' AND payment_proof_path IS NULL
    AND order_status NOT IN ('cancelled','delivered');
  RETURN FOUND;
END;
$function$;
REVOKE ALL ON FUNCTION public.cancel_school_store_order_without_proof(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_school_store_order_without_proof(uuid) TO authenticated;
