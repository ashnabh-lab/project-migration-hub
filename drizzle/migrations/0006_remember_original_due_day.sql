ALTER TABLE public.bills ADD COLUMN due_day smallint CHECK (due_day BETWEEN 1 AND 31);
ALTER TABLE public.recurring_entries ADD COLUMN due_day smallint CHECK (due_day BETWEEN 1 AND 31);
UPDATE public.bills SET due_day = extract(day FROM due_date);
UPDATE public.recurring_entries SET due_day = extract(day FROM next_date);

-- The date `_months` after `_from`, on `_day` of that month or its last day when the month is shorter.
CREATE FUNCTION public.next_month_date(_from date, _months integer, _day integer) RETURNS date
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT s.m + (LEAST(_day, extract(day FROM (s.m + interval '1 month - 1 day'))::integer) - 1)
  FROM (SELECT (date_trunc('month', _from::timestamp) + make_interval(months => _months))::date AS m) s
$$;
REVOKE EXECUTE ON FUNCTION public.next_month_date(date, integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.next_month_date(date, integer, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.apply_due_recurring(_today date) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE r record; d date; n date; i integer; a integer;
BEGIN
  IF _today > CURRENT_DATE + 1 THEN RAISE EXCEPTION 'Invalid date'; END IF;
  FOR r IN SELECT * FROM public.recurring_entries WHERE user_id = auth.uid() AND active AND next_date <= _today ORDER BY next_date, id LIMIT 50 FOR UPDATE SKIP LOCKED LOOP
    d := r.next_date;
    a := COALESCE(r.due_day, extract(day FROM r.next_date)::integer);
    i := 0;
    WHILE d <= _today AND i < 60 LOOP
      n := CASE
        WHEN r.frequency = 'weekly' THEN d + 7
        WHEN r.frequency = 'yearly' THEN public.next_month_date(d, 12, a)
        ELSE public.next_month_date(d, 1, a)
      END;
      INSERT INTO public.transactions(kind, amount, category, payment_mode, note, occurred_on, source, recurring_id)
      VALUES (r.kind, r.amount, r.category, r.payment_mode, r.note, d, 'recurring', r.id);
      UPDATE public.recurring_entries SET next_date = n, due_day = a WHERE id = r.id;
      d := n;
      i := i + 1;
    END LOOP;
  END LOOP;
END $$;