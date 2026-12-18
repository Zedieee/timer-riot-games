-- Standalone SQL Editor setup. Keep these statements in sync with the
-- newsletter access migration for installations that use Supabase CLI.
BEGIN;

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  subscribed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  source TEXT DEFAULT 'homepage',
  unsubscribed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_newsletter_email ON public.newsletter_subscribers(email);

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Allow service role select" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Allow public select own email" ON public.newsletter_subscribers;

-- Only the server's Supabase service_role bypasses RLS for newsletter requests.
-- Signup, reactivation, soft unsubscribe and campaigns need these operations.
REVOKE ALL PRIVILEGES ON TABLE public.newsletter_subscribers
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.newsletter_subscribers TO service_role;

COMMIT;
