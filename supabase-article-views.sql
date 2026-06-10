-- View counter for Sanity articles (slug-based)
-- Run in Supabase SQL Editor for project: grezhtipwloglcljiprl
-- Requires SUPABASE_SERVICE_ROLE_KEY in Vercel for writes via /api/news/views

CREATE TABLE IF NOT EXISTS article_views (
  slug TEXT PRIMARY KEY,
  views INTEGER DEFAULT 0 NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE article_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read article views" ON article_views;
CREATE POLICY "Public read article views"
  ON article_views FOR SELECT
  USING (true);

-- Writes use service role (bypasses RLS) in POST /api/news/views
