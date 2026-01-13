-- Add a simple views counter to the news table
ALTER TABLE public.news
ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0;

-- Optional: index to quickly sort by most viewed + recent
CREATE INDEX IF NOT EXISTS news_views_date_idx
ON public.news (views DESC, date DESC);
