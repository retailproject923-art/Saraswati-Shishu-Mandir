-- Remove direct RPC execution from trigger-only and obsolete store-order functions.
-- Current app checkout uses place_school_store_order_v2 exclusively.
revoke execute on function public.assign_fee_request_receipt() from public, anon, authenticated;
revoke execute on function public.sync_store_stock_on_order_status() from public, anon, authenticated;
revoke execute on function public.place_school_store_order(uuid,jsonb,text) from public, anon, authenticated;
revoke execute on function public.place_school_store_order_with_method(uuid,jsonb,text) from public, anon, authenticated;
