import Navigation from '../components/Navigation';
import { supabase } from '@/lib/supabase';

export const revalidate = 0; // No cachear, siempre fresh
export const dynamic = 'force-dynamic'; // Forzar dynamic rendering

interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  date: string;
  source: string;
  source_url: string;
}

async function getNews(): Promise<NewsArticle[]> {
  try {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('date', { ascending: false })
      .limit(20);

    if (error) {
      console.log('Supabase error:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.log('Error fetching news:', error);
    return [];
  }
}

const categoryColors = {
  riot: 'bg-[#C8AA6E]',
  esports: 'bg-[#0BC6E3]',
  streamers: 'bg-purple-500',
  patches: 'bg-emerald-500',
};

const categoryLabels = {
  riot: 'Riot Games',
  esports: 'Esports',
  streamers: 'Streamers',
  patches: 'Patches',
};

export const metadata = {
  title: "LoL News - Latest League of Legends Updates",
  description: "Stay updated with the latest League of Legends news, esports, streamers, and game updates.",
};

export default async function NewsPage() {
  const news = await getNews();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />

      <main className="max-w-6xl mx-auto px-6 sm:px-8 py-16">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-[#F0E6D2] mb-4 tracking-tight">LoL News</h1>
          <p className="text-[#A09B8C] text-lg">
            Latest updates on Riot Games, esports, streamers, and game patches
          </p>
        </div>

        {news.length === 0 ? (
          <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-12 text-center">
            <p className="text-[#A09B8C] text-lg mb-4">No news available yet</p>
            <p className="text-[#5B5A56] text-sm">News will be generated automatically. Check back soon!</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {news.map((article: NewsArticle) => (
              <article 
                key={article.id} 
                className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8 hover:border-[rgba(200,170,110,0.25)] transition-colors"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <span className={`${categoryColors[article.category]} text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider`}>
                      {categoryLabels[article.category]}
                    </span>
                    <span className="text-[#5B5A56] text-sm">
                      {new Date(article.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-[#F0E6D2] mb-3 tracking-tight">
                  {article.title}
                </h2>

                <p className="text-[#A09B8C] text-[0.9375rem] leading-relaxed mb-4">
                  {article.summary}
                </p>

                <div className="text-[#A09B8C] text-sm leading-relaxed">
                  {article.content.split('\n\n').map((paragraph, i) => (
                    <p key={i} className="mb-3">{paragraph}</p>
                  ))}
                </div>

                <div className="mt-6 pt-4 border-t border-[rgba(200,170,110,0.12)]">
                  <a 
                    href={article.source_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[#C8AA6E] hover:text-[#0BC6E3] text-xs transition-colors inline-flex items-center gap-1"
                  >
                    Source: {article.source}
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
