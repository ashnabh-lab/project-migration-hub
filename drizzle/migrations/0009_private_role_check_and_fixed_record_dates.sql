-- Role check runs with the caller's own access, so the "Read own roles" policy
-- on user_roles hides every other account's role.
ALTER FUNCTION public.has_role(uuid, public.app_role) SECURITY INVOKER;

-- Signed-in users cannot choose or change when a record was created.
-- Privileged imports keep their original dates.
CREATE FUNCTION public.keep_record_created_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.created_at := now();
    ELSE
      NEW.created_at := OLD.created_at;
    END IF;
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER savings_accounts_keep_created_at
BEFORE INSERT OR UPDATE ON public.savings_accounts
FOR EACH ROW EXECUTE FUNCTION public.keep_record_created_at();

CREATE TRIGGER insurance_policies_keep_created_at
BEFORE INSERT OR UPDATE ON public.insurance_policies
FOR EACH ROW EXECUTE FUNCTION public.keep_record_created_at();

CREATE TRIGGER loans_keep_created_at
BEFORE INSERT OR UPDATE ON public.loans
FOR EACH ROW EXECUTE FUNCTION public.keep_record_created_at();