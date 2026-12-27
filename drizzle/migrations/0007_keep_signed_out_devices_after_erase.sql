CREATE OR REPLACE FUNCTION public.erase_app_data(_user_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE t text; BEGIN
IF _user_id IS NULL THEN RAISE EXCEPTION 'User required';END IF;
FOREACH t IN ARRAY ARRAY['transactions','goals','budgets','bills','profiles','income_sources','family_members','savings_accounts','loans','insurance_policies','recurring_entries','portfolio_holdings','saving_challenges','planning_settings','push_devices','data_consents','consent_events','data_access_events','mfa_factors','mfa_recovery_codes','user_roles'] LOOP
EXECUTE format('DELETE FROM public.%I WHERE user_id=$1',t) USING _user_id;
END LOOP;
-- Signed-out devices stay signed out: removing their entry would let them in again.
DELETE FROM public.app_sessions WHERE user_id=_user_id AND revoked_at IS NULL;
UPDATE public.app_sessions SET user_agent='', mfa_verified_at=NULL WHERE user_id=_user_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.erase_app_data(uuid) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.erase_app_data(uuid) TO service_role;