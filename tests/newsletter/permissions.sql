-- Run only in the disposable cluster created by access.test.ts.
\set ON_ERROR_STOP on
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;

\ir ../../supabase-newsletter-setup.sql
\ir check-access.sql

-- Reproduce the legacy permissions with an existing opt-out.
INSERT INTO public.newsletter_subscribers (email, unsubscribed_at)
VALUES ('old@example.invalid', now());
GRANT ALL ON public.newsletter_subscribers TO PUBLIC, anon, authenticated, service_role;
CREATE POLICY "Allow public insert" ON public.newsletter_subscribers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow service role select" ON public.newsletter_subscribers FOR SELECT USING (true);
CREATE POLICY "Allow public select own email" ON public.newsletter_subscribers FOR SELECT USING (true);

\ir ../../supabase/migrations/20261218092930_newsletter_subscriber_access.sql
\ir check-access.sql

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.newsletter_subscribers
    WHERE email = 'old@example.invalid' AND unsubscribed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Existing opt-out was lost';
  END IF;
END $$;
