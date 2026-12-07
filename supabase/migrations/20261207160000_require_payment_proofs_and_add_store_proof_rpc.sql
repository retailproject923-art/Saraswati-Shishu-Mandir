-- Require verifiable payment evidence before a payment can be confirmed.
CREATE OR REPLACE FUNCTION public.enforce_school_payment_proof()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF TG_TABLE_NAME = 'fee_payment_requests' THEN
    IF NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM 'confirmed' THEN
      IF NULLIF(pg_catalog.btrim(COALESCE(NEW.transaction_reference, '')), '') IS NULL
         OR NULLIF(pg_catalog.btrim(COALESCE(NEW.payment_proof_path, '')), '') IS NULL
         OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='payment-proofs' AND o.name=NEW.payment_proof_path) THEN
        RAISE EXCEPTION 'Fee payment proof and UTR must be uploaded before confirmation';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'school_donations' THEN
    IF NEW.payment_status = 'verified' AND OLD.payment_status IS DISTINCT FROM 'verified' THEN
      IF NULLIF(pg_catalog.btrim(COALESCE(NEW.transaction_reference, '')), '') IS NULL
         OR NULLIF(pg_catalog.btrim(COALESCE(NEW.payment_proof_path, '')), '') IS NULL
         OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='payment-proofs' AND o.name=NEW.payment_proof_path) THEN
        RAISE EXCEPTION 'Donation payment proof and UTR must be uploaded before verification';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'store_orders' THEN
    IF NEW.payment_status = 'paid' AND OLD.payment_status IS DISTINCT FROM 'paid' THEN
      IF NULLIF(pg_catalog.btrim(COALESCE(NEW.payment_reference, '')), '') IS NULL
         OR NULLIF(pg_catalog.btrim(COALESCE(NEW.payment_proof_path, '')), '') IS NULL
         OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='payment-proofs' AND o.name=NEW.payment_proof_path) THEN
        RAISE EXCEPTION 'Store order payment proof and UTR must be uploaded before marking paid';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS require_fee_payment_proof_before_confirm ON public.fee_payment_requests;
CREATE TRIGGER require_fee_payment_proof_before_confirm BEFORE UPDATE ON public.fee_payment_requests
FOR EACH ROW EXECUTE FUNCTION public.enforce_school_payment_proof();
DROP TRIGGER IF EXISTS require_donation_proof_before_verify ON public.school_donations;
CREATE TRIGGER require_donation_proof_before_verify BEFORE UPDATE ON public.school_donations
FOR EACH ROW EXECUTE FUNCTION public.enforce_school_payment_proof();
DROP TRIGGER IF EXISTS require_store_payment_proof_before_paid ON public.store_orders;
CREATE TRIGGER require_store_payment_proof_before_paid BEFORE UPDATE ON public.store_orders
FOR EACH ROW EXECUTE FUNCTION public.enforce_school_payment_proof();
REVOKE ALL ON FUNCTION public.enforce_school_payment_proof() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.submit_store_order_payment_proof(p_order_id uuid, p_path text, p_reference text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL OR NULLIF(pg_catalog.btrim(COALESCE(p_reference, '')), '') IS NULL
     OR pg_catalog.length(pg_catalog.btrim(p_reference)) > 120
     OR p_path !~ ('^store/' || v_user::text || '/' || p_order_id::text || '/[^/]+$') THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_user AND p.is_active = true AND p.role IN ('parent', 'student')) THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'payment-proofs' AND o.name = p_path) THEN RETURN false; END IF;
  UPDATE public.store_orders SET payment_proof_path = p_path, payment_reference = pg_catalog.left(pg_catalog.btrim(p_reference), 120)
  WHERE id = p_order_id AND parent_user_id = v_user AND payment_status = 'pending';
  RETURN FOUND;
END;
$function$;
REVOKE ALL ON FUNCTION public.submit_store_order_payment_proof(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_store_order_payment_proof(uuid, text, text) TO authenticated;
