BEGIN;
DO $$
DECLARE
  subscriber_table regclass := 'public.newsletter_subscribers';
  client_role text;
BEGIN
  FOREACH client_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF has_any_column_privilege(client_role, subscriber_table, 'SELECT,INSERT,UPDATE,REFERENCES')
       OR has_table_privilege(client_role, subscriber_table, 'DELETE,TRUNCATE,TRIGGER') THEN
      RAISE EXCEPTION 'Unexpected direct subscriber permission for %', client_role;
    END IF;
  END LOOP;
  IF has_table_privilege('service_role', subscriber_table, 'DELETE,TRUNCATE,REFERENCES,TRIGGER') THEN
    RAISE EXCEPTION 'Excess service permissions';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = subscriber_table)
     OR EXISTS (SELECT 1 FROM pg_policy WHERE polrelid = subscriber_table) THEN
    RAISE EXCEPTION 'Expected RLS with no client policies';
  END IF;
END $$;

SET LOCAL ROLE service_role;
INSERT INTO public.newsletter_subscribers (email, source, subscribed_at)
VALUES ('new@example.invalid', 'homepage', now());
UPDATE public.newsletter_subscribers SET unsubscribed_at = now() WHERE email = 'new@example.invalid';
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.newsletter_subscribers
    WHERE email = 'new@example.invalid' AND unsubscribed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Service could not subscribe and unsubscribe';
  END IF;
END $$;
RESET ROLE;

-- Even if future code grants SELECT again, RLS must still hide the fixture.
GRANT SELECT ON public.newsletter_subscribers TO anon, authenticated;
SET LOCAL ROLE anon;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.newsletter_subscribers) THEN
    RAISE EXCEPTION 'Anonymous client can list subscribers';
  END IF;
END $$;
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.newsletter_subscribers) THEN
    RAISE EXCEPTION 'Signed-in client can list subscribers';
  END IF;
END $$;
ROLLBACK;
