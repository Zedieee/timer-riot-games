import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  date: string;
  source: string;
  source_url: string;
  slug: string;
  image_url?: string;
  scraped_content?: string;
  created_at: string;
  views?: number;
}
