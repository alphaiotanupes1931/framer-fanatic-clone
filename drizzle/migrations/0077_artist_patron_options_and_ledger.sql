ALTER TABLE public.organizations
  ADD COLUMN patron_monthly_cents integer,
  ADD COLUMN patron_yearly_cents integer;

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_patron_monthly_cents_check CHECK (patron_monthly_cents IS NULL OR patron_monthly_cents >= 100),
  ADD CONSTRAINT organizations_patron_yearly_cents_check CHECK (patron_yearly_cents IS NULL OR patron_yearly_cents >= 100);

CREATE TABLE public.organization_patrons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  patron_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stripe_customer_id text,
  stripe_subscription_id text UNIQUE,
  amount_cents integer NOT NULL CHECK (amount_cents >= 100),
  interval text NOT NULL CHECK (interval IN ('monthly', 'yearly')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'incomplete', 'canceled')),
  started_at timestamptz NOT NULL DEFAULT now(),
  current_period_end timestamptz,
  canceled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, patron_id)
);

GRANT SELECT ON public.organization_patrons TO authenticated;
GRANT ALL ON public.organization_patrons TO service_role;

ALTER TABLE public.organization_patrons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patrons and artist owners can read patron records"
  ON public.organization_patrons FOR SELECT TO authenticated
  USING (
    patron_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id
        AND (
          o.owner_id = (select auth.uid())
          OR (select public.has_role((select auth.uid()), 'admin'))
        )
    )
  );

CREATE INDEX organization_patrons_org_status_idx
  ON public.organization_patrons (organization_id, status, created_at DESC);
CREATE INDEX organization_patrons_patron_idx
  ON public.organization_patrons (patron_id, created_at DESC);

CREATE FUNCTION public.public_patron_count(_org_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.can_view_org(_org_id) THEN (
      SELECT count(*)::integer
      FROM public.organization_patrons
      WHERE organization_id = _org_id AND status = 'active'
    )
    ELSE 0
  END;
$$;

REVOKE ALL ON FUNCTION public.public_patron_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_patron_count(uuid) TO anon, authenticated, service_role;

COMMENT ON COLUMN public.organizations.patron_monthly_cents IS 'Artist-set net monthly Patron amount in USD cents.';
COMMENT ON COLUMN public.organizations.patron_yearly_cents IS 'Artist-set net yearly Patron amount in USD cents.';
COMMENT ON TABLE public.organization_patrons IS 'Recurring Patron subscriptions confirmed and maintained by payment webhooks; public access is count-only.';