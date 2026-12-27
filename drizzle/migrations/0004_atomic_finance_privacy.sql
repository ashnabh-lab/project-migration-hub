CREATE FUNCTION public.erase_app_data(_user_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE t text; BEGIN
IF _user_id IS NULL THEN RAISE EXCEPTION 'User required';END IF;
FOREACH t IN ARRAY ARRAY['transactions','goals','budgets','bills','profiles','income_sources','family_members','savings_accounts','loans','insurance_policies','recurring_entries','portfolio_holdings','saving_challenges','planning_settings','push_devices','data_consents','consent_events','data_access_events','mfa_factors','mfa_recovery_codes','app_sessions','user_roles'] LOOP
EXECUTE format('DELETE FROM public.%I WHERE user_id=$1',t) USING _user_id;
END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.erase_app_data(uuid) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.erase_app_data(uuid) TO service_role;
CREATE FUNCTION public.contribute_goal(_id uuid,_amount numeric) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN
IF _amount<=0 OR _amount>1000000000000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
UPDATE public.goals SET saved_amount=saved_amount+_amount WHERE id=_id AND user_id=auth.uid();IF NOT FOUND THEN RAISE EXCEPTION 'Goal unavailable';END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.contribute_goal(uuid,numeric) FROM public,anon;GRANT EXECUTE ON FUNCTION public.contribute_goal(uuid,numeric) TO authenticated;
CREATE FUNCTION public.apply_due_recurring(_today date) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ DECLARE r record; d date; n date; i integer; BEGIN
IF _today>CURRENT_DATE+1 THEN RAISE EXCEPTION 'Invalid date'; END IF;
FOR r IN SELECT * FROM public.recurring_entries WHERE user_id=auth.uid() AND active AND next_date<=_today ORDER BY next_date,id LIMIT 50 FOR UPDATE SKIP LOCKED LOOP
d:=r.next_date;i:=0;
WHILE d<=_today AND i<60 LOOP
n:=CASE WHEN r.frequency='weekly' THEN d+7 WHEN r.frequency='yearly' THEN (d+interval '1 year')::date ELSE (d+interval '1 month')::date END;
INSERT INTO public.transactions(kind,amount,category,payment_mode,note,occurred_on,source,recurring_id) VALUES(r.kind,r.amount,r.category,r.payment_mode,r.note,d,'recurring',r.id);
UPDATE public.recurring_entries SET next_date=n WHERE id=r.id;
d:=n;i:=i+1;
END LOOP;
END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.apply_due_recurring(date) FROM public,anon;GRANT EXECUTE ON FUNCTION public.apply_due_recurring(date) TO authenticated;
