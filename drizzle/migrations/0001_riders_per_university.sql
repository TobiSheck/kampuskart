CREATE TABLE public.riders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text NOT NULL,
  company text NOT NULL DEFAULT '',
  vehicle_note text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX riders_university_id_idx ON public.riders (university_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.riders TO authenticated;
GRANT ALL ON public.riders TO service_role;

ALTER TABLE public.riders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Operator manages riders" ON public.riders
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'operator'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'operator'::public.app_role)));

ALTER TABLE public.orders
  ADD COLUMN rider_id uuid REFERENCES public.riders(id) ON DELETE SET NULL,
  ADD COLUMN rider_name text,
  ADD COLUMN rider_phone text;
CREATE INDEX orders_rider_id_idx ON public.orders (rider_id);