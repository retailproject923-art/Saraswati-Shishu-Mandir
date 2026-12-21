-- Remove obsolete store-payment RPCs superseded by the ownership-checked v2 flow.
-- The current client calls place_school_store_order_v2 and
-- submit_store_order_payment_proof; neither legacy RPC is referenced in the app.
REVOKE EXECUTE ON FUNCTION public.submit_store_order_proof(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.submit_store_order_reference(uuid, text) FROM PUBLIC, anon, authenticated;
