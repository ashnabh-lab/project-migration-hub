CREATE TABLE public.bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  due_date date NOT NULL,
  repeats_monthly boolean NOT NULL DEFAULT true,
  paid boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bills_user_due_idx ON public.bills (user_id, due_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bills TO authenticated;
GRANT ALL ON public.bills TO service_role;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.mfa_factors (
  user_id uuid PRIMARY KEY,
  kind text NOT NULL DEFAULT 'totp',
  secret_enc text NOT NULL,
  confirmed_at timestamptz,
  failed_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  last_step bigint,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.mfa_factors TO service_role;
ALTER TABLE public.mfa_factors ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.mfa_recovery_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  code_hash text NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mfa_recovery_codes_user_idx ON public.mfa_recovery_codes (user_id, code_hash);
GRANT ALL ON public.mfa_recovery_codes TO service_role;
ALTER TABLE public.mfa_recovery_codes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.app_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_key text NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  user_agent text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  mfa_verified_at timestamptz,
  revoked_at timestamptz
);
CREATE INDEX app_sessions_user_idx ON public.app_sessions (user_id, last_seen_at DESC);
GRANT ALL ON public.app_sessions TO service_role;
ALTER TABLE public.app_sessions ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.has_verified_second_step()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.app_sessions s
    WHERE s.user_id = (select auth.uid())
      AND s.mfa_verified_at IS NOT NULL
      AND s.revoked_at IS NULL
      AND s.last_seen_at > now() - interval '15 minutes'
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_verified_second_step() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_verified_second_step() TO authenticated, service_role;

CREATE POLICY "Own bills select" ON public.bills FOR SELECT TO authenticated USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
CREATE POLICY "Own bills insert" ON public.bills FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
CREATE POLICY "Own bills update" ON public.bills FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step())) WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
CREATE POLICY "Own bills delete" ON public.bills FOR DELETE TO authenticated USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));

ALTER POLICY "Own transactions select" ON public.transactions USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own transactions insert" ON public.transactions WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own transactions update" ON public.transactions USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step())) WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own transactions delete" ON public.transactions USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));

ALTER POLICY "Own goals select" ON public.goals USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own goals insert" ON public.goals WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own goals update" ON public.goals USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step())) WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own goals delete" ON public.goals USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));

ALTER POLICY "Own budgets select" ON public.budgets USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own budgets insert" ON public.budgets WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own budgets update" ON public.budgets USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step())) WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));
ALTER POLICY "Own budgets delete" ON public.budgets USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()));