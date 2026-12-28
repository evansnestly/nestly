DROP POLICY IF EXISTS "Anyone can submit account recovery request" ON public.account_recovery_requests;

CREATE POLICY "Visitors can submit a valid pending recovery request"
ON public.account_recovery_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'pending'
  AND char_length(btrim(full_name)) BETWEEN 2 AND 100
  AND (phone IS NULL OR char_length(phone) <= 30)
  AND (details IS NULL OR char_length(details) <= 1000)
  AND created_at BETWEEN now() - interval '5 minutes' AND now() + interval '5 minutes'
);