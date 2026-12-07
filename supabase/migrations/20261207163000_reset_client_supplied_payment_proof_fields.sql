-- Ignore client-supplied proof paths and references when creating public payment requests.
CREATE OR REPLACE FUNCTION public.reset_untrusted_payment_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
BEGIN
  IF TG_TABLE_NAME = 'fee_payment_requests' THEN
    NEW.status := 'pending'; NEW.receipt_no := NULL; NEW.confirmed_at := NULL; NEW.confirmed_by := NULL;
    NEW.payment_proof_path := NULL; NEW.transaction_reference := NULL;
  ELSIF TG_TABLE_NAME = 'school_donations' THEN
    NEW.payment_status := 'pending'; NEW.receipt_no := NULL; NEW.verified_by := NULL; NEW.verified_at := NULL;
    NEW.payment_submitted_at := NULL; NEW.confirmation_deadline_at := NULL;
    NEW.payment_proof_path := NULL; NEW.transaction_reference := NULL;
  END IF;
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS reset_untrusted_fee_payment_fields ON public.fee_payment_requests;
CREATE TRIGGER reset_untrusted_fee_payment_fields BEFORE INSERT ON public.fee_payment_requests
FOR EACH ROW EXECUTE FUNCTION public.reset_untrusted_payment_fields();
DROP TRIGGER IF EXISTS reset_untrusted_donation_payment_fields ON public.school_donations;
CREATE TRIGGER reset_untrusted_donation_payment_fields BEFORE INSERT ON public.school_donations
FOR EACH ROW EXECUTE FUNCTION public.reset_untrusted_payment_fields();
REVOKE ALL ON FUNCTION public.reset_untrusted_payment_fields() FROM PUBLIC, anon, authenticated;
