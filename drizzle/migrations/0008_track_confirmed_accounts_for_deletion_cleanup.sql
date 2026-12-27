CREATE TABLE public.account_cleanup_registry (user_id uuid PRIMARY KEY, registered_at timestamptz NOT NULL DEFAULT now(), checked_at timestamptz NOT NULL DEFAULT '1970-01-01', leased_until timestamptz NOT NULL DEFAULT '1970-01-01');
GRANT ALL ON public.account_cleanup_registry TO service_role;
ALTER TABLE public.account_cleanup_registry ENABLE ROW LEVEL SECURITY;
CREATE INDEX cleanup_registry_check ON public.account_cleanup_registry(checked_at,user_id);
CREATE FUNCTION public.claim_account_cleanup() RETURNS TABLE(user_id uuid) LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
WITH candidates AS (SELECT r.user_id FROM public.account_cleanup_registry r WHERE r.leased_until<now() ORDER BY r.checked_at,r.user_id LIMIT 5 FOR UPDATE SKIP LOCKED)
UPDATE public.account_cleanup_registry r SET leased_until=now()+interval '10 minutes' FROM candidates c WHERE r.user_id=c.user_id RETURNING r.user_id
$$;
CREATE FUNCTION public.erase_deleted_account(_user_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT EXISTS(SELECT 1 FROM public.account_cleanup_registry WHERE user_id=_user_id) THEN RAISE EXCEPTION 'Account is not registered'; END IF;
PERFORM public.erase_app_data(_user_id);
DELETE FROM public.app_sessions WHERE user_id=_user_id;
DELETE FROM public.account_cleanup_registry WHERE user_id=_user_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_account_cleanup() FROM public,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.erase_deleted_account(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_account_cleanup(),public.erase_deleted_account(uuid) TO service_role;