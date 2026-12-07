-- Require an active Parent/Student profile for store order proof uploads.
DROP POLICY IF EXISTS "Parents upload own store order payment proofs" ON storage.objects;
CREATE POLICY "Parents upload own store order payment proofs"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'payment-proofs'
  AND (storage.foldername(name))[1] = 'store'
  AND (storage.foldername(name))[2] = (auth.uid())::text
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.is_active = true AND p.role IN ('parent','student')
  )
  AND EXISTS (
    SELECT 1 FROM public.store_orders o
    WHERE o.id::text = (storage.foldername(objects.name))[3]
      AND o.parent_user_id = auth.uid() AND o.payment_status = 'pending'
  )
);
