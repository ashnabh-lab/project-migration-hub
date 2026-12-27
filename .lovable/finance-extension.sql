CREATE TYPE public.app_role AS ENUM ('admin','user');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, role public.app_role NOT NULL, UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) FROM public,anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
INSERT INTO public.user_roles(user_id,role) VALUES('c790d38b-ceef-4b9d-b33a-1f9dc0aaab83','admin');
CREATE TABLE public.data_consents(user_id uuid NOT NULL, data_type text NOT NULL CHECK(data_type IN ('transactions','goals','bills','portfolio','family','notifications')), granted boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,data_type));
GRANT SELECT ON public.data_consents TO authenticated; GRANT ALL ON public.data_consents TO service_role;
ALTER TABLE public.data_consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own consent" ON public.data_consents FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE TABLE public.consent_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,data_type text NOT NULL,granted boolean NOT NULL,purpose text NOT NULL,policy_version text NOT NULL DEFAULT '2026-12-27',created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.consent_events TO authenticated; GRANT ALL ON public.consent_events TO service_role;
ALTER TABLE public.consent_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own consent history" ON public.consent_events FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX consent_events_user_date ON public.consent_events(user_id,created_at DESC);
CREATE FUNCTION public.set_data_consent(_type text,_granted boolean,_purpose text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
IF auth.uid() IS NULL OR _type NOT IN ('transactions','goals','bills','portfolio','family','notifications') THEN RAISE EXCEPTION 'Invalid consent'; END IF;
INSERT INTO public.data_consents(user_id,data_type,granted) VALUES(auth.uid(),_type,_granted) ON CONFLICT(user_id,data_type) DO UPDATE SET granted=excluded.granted,updated_at=now();
INSERT INTO public.consent_events(user_id,data_type,granted,purpose) VALUES(auth.uid(),_type,_granted,_purpose);
END $$;
REVOKE EXECUTE ON FUNCTION public.set_data_consent(text,boolean,text) FROM public,anon; GRANT EXECUTE ON FUNCTION public.set_data_consent(text,boolean,text) TO authenticated;
CREATE FUNCTION public.has_data_consent(_type text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.data_consents WHERE user_id=auth.uid() AND data_type=_type AND granted) $$;
REVOKE EXECUTE ON FUNCTION public.has_data_consent(text) FROM public,anon; GRANT EXECUTE ON FUNCTION public.has_data_consent(text) TO authenticated,service_role;
CREATE TABLE public.data_access_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,action text NOT NULL,data_type text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.data_access_events TO authenticated; GRANT ALL ON public.data_access_events TO service_role;
ALTER TABLE public.data_access_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own access log" ON public.data_access_events FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX data_access_user_date ON public.data_access_events(user_id,created_at DESC);
ALTER TABLE public.goals ADD COLUMN assumed_return numeric NOT NULL DEFAULT 0 CHECK(assumed_return BETWEEN 0 AND 30), ADD COLUMN planned_monthly numeric NOT NULL DEFAULT 0 CHECK(planned_monthly>=0);
ALTER TABLE public.bills ADD COLUMN bill_type text NOT NULL DEFAULT 'utility' CHECK(bill_type IN ('utility','emi','insurance','school','fd')), ADD COLUMN reminders_enabled boolean NOT NULL DEFAULT false;
CREATE TABLE public.portfolio_holdings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL DEFAULT auth.uid(),name_enc text NOT NULL,asset_type text NOT NULL CHECK(asset_type IN ('stocks','mutual_funds','gold_etf','fd','other')),units numeric NOT NULL CHECK(units>0),invested numeric NOT NULL CHECK(invested>=0),price numeric NOT NULL CHECK(price>=0),price_date date NOT NULL,price_source text NOT NULL CHECK(price_source IN ('sample','manual')),created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.portfolio_holdings TO authenticated; GRANT ALL ON public.portfolio_holdings TO service_role;
ALTER TABLE public.portfolio_holdings ENABLE ROW LEVEL SECURITY;
CREATE INDEX holdings_user_date ON public.portfolio_holdings(user_id,created_at,id);
CREATE TABLE public.saving_challenges(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL DEFAULT auth.uid(),month date NOT NULL,target numeric NOT NULL CHECK(target>0),created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,month));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.saving_challenges TO authenticated; GRANT ALL ON public.saving_challenges TO service_role;
ALTER TABLE public.saving_challenges ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.planning_settings(user_id uuid PRIMARY KEY DEFAULT auth.uid(),emergency_months integer NOT NULL DEFAULT 6 CHECK(emergency_months BETWEEN 1 AND 24),target_mix jsonb NOT NULL DEFAULT '{}',updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.planning_settings TO authenticated; GRANT ALL ON public.planning_settings TO service_role;
ALTER TABLE public.planning_settings ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.push_devices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,token_enc text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.push_devices TO service_role; ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
CREATE INDEX push_devices_user ON public.push_devices(user_id);
CREATE TABLE public.market_observations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),series text NOT NULL CHECK(series IN ('broad_index','gold','debt')),observed_on date NOT NULL,value numeric NOT NULL CHECK(value>0),source text NOT NULL,source_url text, sample boolean NOT NULL DEFAULT true, UNIQUE(series,observed_on,sample));
GRANT SELECT ON public.market_observations TO anon,authenticated; GRANT ALL ON public.market_observations TO service_role;
ALTER TABLE public.market_observations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shared observations" ON public.market_observations FOR SELECT TO anon,authenticated USING(true);
CREATE INDEX observations_series_date ON public.market_observations(series,observed_on);
CREATE TABLE public.market_commentary(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),topic text NOT NULL CHECK(topic IN ('inflation','interest_rates','global_events')),body text NOT NULL,source text NOT NULL,source_url text NOT NULL,as_of date NOT NULL,status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved')),created_by uuid NOT NULL,approved_by uuid,approved_at timestamptz,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.market_commentary TO anon,authenticated; GRANT ALL ON public.market_commentary TO service_role;
ALTER TABLE public.market_commentary ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published commentary public" ON public.market_commentary FOR SELECT TO anon USING(status='approved');
CREATE POLICY "Published or admin commentary" ON public.market_commentary FOR SELECT TO authenticated USING(status='approved' OR (select public.has_role((select auth.uid()),'admin')));
CREATE INDEX commentary_status_date ON public.market_commentary(status,created_at DESC);
DO $$ DECLARE t text; c text; p record; BEGIN
FOREACH t IN ARRAY ARRAY['transactions','goals','budgets','bills','profiles','income_sources','family_members','savings_accounts','loans','insurance_policies','recurring_entries','portfolio_holdings','saving_challenges','planning_settings'] LOOP
c:=CASE WHEN t IN ('transactions','budgets','recurring_entries') THEN 'transactions' WHEN t IN ('goals','saving_challenges','planning_settings') THEN 'goals' WHEN t='bills' THEN 'bills' WHEN t='portfolio_holdings' THEN 'portfolio' ELSE 'family' END;
IF t IN ('portfolio_holdings','saving_challenges','planning_settings') THEN
EXECUTE format('CREATE POLICY "Own consented records" ON public.%I FOR ALL TO authenticated USING(user_id=(select auth.uid()) AND (select public.has_verified_second_step()) AND (select public.has_data_consent(%L))) WITH CHECK(user_id=(select auth.uid()) AND (select public.has_verified_second_step()) AND (select public.has_data_consent(%L)))',t,c,c);
ELSE
FOR p IN SELECT policyname,cmd FROM pg_policies WHERE schemaname='public' AND tablename=t LOOP
IF p.cmd IN ('SELECT','DELETE') THEN EXECUTE format('ALTER POLICY %I ON public.%I USING(user_id=(select auth.uid()) AND (select public.has_verified_second_step()) AND (select public.has_data_consent(%L)))',p.policyname,t,c);
ELSIF p.cmd='INSERT' THEN EXECUTE format('ALTER POLICY %I ON public.%I WITH CHECK(user_id=(select auth.uid()) AND (select public.has_verified_second_step()) AND (select public.has_data_consent(%L)))',p.policyname,t,c);
ELSE EXECUTE format('ALTER POLICY %I ON public.%I USING(user_id=(select auth.uid()) AND (select public.has_verified_second_step()) AND (select public.has_data_consent(%L))) WITH CHECK(user_id=(select auth.uid()) AND (select public.has_verified_second_step()) AND (select public.has_data_consent(%L)))',p.policyname,t,c,c); END IF;
END LOOP;
END IF;
END LOOP;
END $$;
INSERT INTO public.market_observations(series,observed_on,value,source,sample)
SELECT s, make_date(y,12,27), round((100*power(1+r,y-2016))::numeric,2),'Synthetic illustration — not market data',true FROM (VALUES('broad_index',0.07),('gold',0.05),('debt',0.03)) AS series(s,r) CROSS JOIN generate_series(2016,2026) y;
