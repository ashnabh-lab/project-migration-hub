-- One push registration per browser, tied to the signed-in device that created it.
ALTER TABLE public.push_devices ADD COLUMN token_hash text, ADD COLUMN session_key text;
CREATE UNIQUE INDEX push_devices_token_hash ON public.push_devices(token_hash);
-- The day a push reminder last went out for a bill, so repeated runs never send it twice.
ALTER TABLE public.bills ADD COLUMN push_reminded_on date;