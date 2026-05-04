# Supabase Setup Instructions

> **Nota:** La generación de noticias ahora corre en un servicio externo (Render). Este repo solo muestra noticias guardadas en Supabase.

## 1. Create a Supabase Account
1. Go to https://supabase.com
2. Sign up for a free account
3. Create a new project

## 2. Create the News Table

Run this SQL in the Supabase SQL Editor:

```sql
-- Create news table
CREATE TABLE news (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('riot', 'esports', 'streamers', 'patches')),
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  source TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for date sorting
CREATE INDEX idx_news_date ON news(date DESC);

-- Create index for category filtering
CREATE INDEX idx_news_category ON news(category);

-- Enable Row Level Security (RLS)
ALTER TABLE news ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public read access
CREATE POLICY "Public read access" ON news
  FOR SELECT
  USING (true);

-- Create policy to allow authenticated insert (for API)
CREATE POLICY "Service role insert access" ON news
  FOR INSERT
  WITH CHECK (true);
```

## 3. Get API Credentials

1. Go to Project Settings → API
2. Copy these values:
   - **Project URL** → This is your `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → This is your `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 4. Configure Environment Variables

Add these to your `.env.local` file:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here

# Cron Security (generate a random string)
CRON_SECRET=your_random_secret_here

# Base URL
NEXT_PUBLIC_BASE_URL=https://timer-riot-games.vercel.app
```

## 5. Deploy to Vercel

1. Push changes to GitHub
2. In Vercel dashboard, add the environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `DEEPSEEK_API_KEY`
   - `CRON_SECRET`
   - `NEXT_PUBLIC_BASE_URL`

3. Vercel will automatically deploy with the cron jobs configured

## 6. News Generation (External)

La generación y scraping de noticias se ejecutan en el servicio externo. Revisa el código extraído en `news-creation-service.md` y configura allí las variables y el scheduler.

## 7. Automatic Updates

El cron de noticias ya no está en Vercel. Configúralo en el servicio externo.

## Features

### Categories
- **Riot Games** (gold badge) - Official announcements, company news
- **Esports** (cyan badge) - Tournaments, matches, team updates  
- **Streamers** (purple badge) - Content creators, streamers
- **Patches** (emerald badge) - Game updates, champion changes

### Display
- Responsive card-based layout
- Category badges with color coding
- Date formatting
- Source attribution
- Automatic refresh every hour (ISR)

## Costs
- **Supabase**: FREE (up to 500MB database, 2GB bandwidth)
- **DeepSeek API**: Very cheap (~$0.001 per request)
- **Vercel Cron**: FREE (included in all plans)

Total: ~$0-5/month depending on usage
