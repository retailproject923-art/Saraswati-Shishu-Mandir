-- Do not attach a guessed path to a payment request: the uploaded object must exist.
CREATE OR REPLACE FUNCTION public.submit_fee_payment_proof(p_tracking_token uuid, p_path text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
BEGIN
  IF p_path !~ ('^fee/' || p_tracking_token::text || '/[^/]+$')
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='payment-proofs' AND o.name=p_path) THEN RETURN false; END IF;
  UPDATE public.fee_payment_requests SET payment_proof_path=p_path
  WHERE tracking_token=p_tracking_token AND status='pending';
  RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_school_donation_proof(p_token uuid, p_path text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
BEGIN
  IF p_path !~ ('^donation/' || p_token::text || '/[^/]+$')
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='payment-proofs' AND o.name=p_path) THEN RETURN false; END IF;
  UPDATE public.school_donations SET payment_proof_path=p_path
  WHERE donation_tracking_token=p_token AND payment_status='pending';
  RETURN FOUND;
END;
$function$;
