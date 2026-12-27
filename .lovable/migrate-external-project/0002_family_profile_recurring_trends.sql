ALTER TABLE public.transactions
  ADD COLUMN payment_mode text NOT NULL DEFAULT 'cash',
  ADD COLUMN source text NOT NULL DEFAULT 'manual',
  ADD COLUMN recurring_id uuid;
ALTER TABLE public.goals ADD COLUMN term text;

CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  risk_comfort text CHECK (risk_comfort IN ('low','medium','high')),
  language text NOT NULL DEFAULT 'en',
  onboarding_step integer NOT NULL DEFAULT 0,
  onboarding_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.income_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'regular' CHECK (kind IN ('regular','occasional')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  frequency text NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('monthly','yearly','irregular')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  relationship text NOT NULL,
  age_band text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.savings_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL DEFAULT 'savings' CHECK (kind IN ('savings','fd')),
  bank_name text NOT NULL,
  last4 text CHECK (last4 IS NULL OR last4 ~ '^[0-9]{4}$'),
  balance numeric(14,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  interest_rate numeric(5,2) CHECK (interest_rate IS NULL OR (interest_rate >= 0 AND interest_rate <= 100)),
  maturity_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  lender text,
  outstanding numeric(14,2) NOT NULL DEFAULT 0 CHECK (outstanding >= 0),
  emi_amount numeric(14,2) CHECK (emi_amount IS NULL OR emi_amount > 0),
  emi_day integer CHECK (emi_day IS NULL OR (emi_day BETWEEN 1 AND 31)),
  interest_rate numeric(5,2) CHECK (interest_rate IS NULL OR (interest_rate >= 0 AND interest_rate <= 100)),
  end_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.insurance_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL DEFAULT 'life' CHECK (kind IN ('life','health','vehicle','other')),
  provider text NOT NULL,
  cover_amount numeric(14,2) CHECK (cover_amount IS NULL OR cover_amount > 0),
  premium numeric(14,2) CHECK (premium IS NULL OR premium > 0),
  renewal_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.recurring_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL CHECK (kind IN ('income','expense')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  category text NOT NULL,
  payment_mode text NOT NULL DEFAULT 'cash',
  note text,
  frequency text NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('weekly','monthly','yearly')),
  next_date date NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','income_sources','family_members','savings_accounts','loans','insurance_policies','recurring_entries'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Own rows select" ON public.%I FOR SELECT TO authenticated USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()))', t);
    EXECUTE format('CREATE POLICY "Own rows insert" ON public.%I FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()))', t);
    EXECUTE format('CREATE POLICY "Own rows update" ON public.%I FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step())) WITH CHECK ((select auth.uid()) = user_id AND (select public.has_verified_second_step()))', t);
    EXECUTE format('CREATE POLICY "Own rows delete" ON public.%I FOR DELETE TO authenticated USING ((select auth.uid()) = user_id AND (select public.has_verified_second_step()))', t);
    IF t <> 'profiles' THEN
      EXECUTE format('CREATE INDEX %I ON public.%I (user_id, created_at)', t || '_user_idx', t);
    END IF;
  END LOOP;
END $$;

CREATE FUNCTION public.monthly_totals(from_date date)
RETURNS TABLE (month date, kind text, category text, total numeric, entries bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT date_trunc('month', t.occurred_on)::date, t.kind, t.category, sum(t.amount), count(*)
  FROM public.transactions t
  WHERE t.user_id = (select auth.uid()) AND t.occurred_on >= from_date
  GROUP BY 1, 2, 3
$$;
REVOKE EXECUTE ON FUNCTION public.monthly_totals(date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.monthly_totals(date) TO authenticated, service_role;