import { notFound } from 'next/navigation';
import Navigation from '@/app/components/Navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

interface BlogArticle {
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
  views?: number;
}

async function getArticle(slug: string): Promise<BlogArticle | null> {
  try {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !data) {
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error fetching article:', error);
    return null;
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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticle(slug);
  
  if (!article) {
    return {
      title: 'Article Not Found',
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  // Imagen OG dinámica generada
  const ogImageUrl = `https://endofseasontracker.com/api/og?title=${encodeURIComponent(article.title)}&category=${article.category}`;

  return {
    title: `${article.title} - LoL News`,
    description: article.summary,
    robots: {
      index: false,
      follow: true,
    },
    openGraph: {
      title: article.title,
      description: article.summary,
      type: 'article',
      publishedTime: article.date,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: article.summary,
      images: [ogImageUrl],
    },
  };
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    notFound();
  }

  try {
    const currentViews = typeof article.views === 'number' ? article.views : 0;
    await supabase
      .from('news')
      .update({ views: currentViews + 1 })
      .eq('id', article.id);
  } catch (error) {
    console.error('Error incrementing article views:', error);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />

      <article className="max-w-4xl mx-auto px-6 sm:px-8 py-16">
        {/* Back Button */}
        <Link 
          href="/news"
          className="inline-flex items-center gap-2 text-[#C8AA6E] hover:text-[#F0E6D2] transition-colors mb-8 text-sm font-semibold"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to News
        </Link>

        {/* Category Badge */}
        <div className="mb-4">
          <span className={`${categoryColors[article.category]} text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider`}>
            {categoryLabels[article.category]}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-4xl sm:text-5xl font-bold text-[#F0E6D2] mb-4 tracking-tight leading-tight">
          {article.title}
        </h1>

        {/* Meta Info */}
        <div className="flex items-center gap-4 text-[#5B5A56] text-sm mb-8 pb-8 border-b border-[rgba(200,170,110,0.12)]">
          <time dateTime={article.date}>
            {new Date(article.date).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric'
            })}
          </time>
          <span>•</span>
          <span>{article.source}</span>
        </div>

        {/* Featured Image */}
        {article.image_url && (
          <div className="mb-12 rounded-xl overflow-hidden border border-[rgba(200,170,110,0.12)]">
            <img 
              src={article.image_url} 
              alt={article.title}
              className="w-full h-auto"
            />
          </div>
        )}

        {/* Summary */}
        <div className="text-xl text-[#A09B8C] leading-relaxed mb-12 font-medium">
          {article.summary}
        </div>

        {/* Content */}
        <div className="prose prose-invert prose-lg max-w-none">
          {article.content.includes('<div') || article.content.includes('<p>') ? (
            // Renderizar HTML si la noticia viene con HTML de DeepSeek
            <div dangerouslySetInnerHTML={{ __html: article.content }} />
          ) : (
            // Renderizar texto plano para noticias antiguas
            article.content.split('\n\n').map((paragraph, i) => (
              <p key={i} className="text-[#A09B8C] leading-relaxed mb-6 text-base">
                {paragraph}
              </p>
            ))
          )}
        </div>

        {/* Source Link */}
        <div className="mt-12 pt-8 border-t border-[rgba(200,170,110,0.12)]">
          <a 
            href={article.source_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#C8AA6E] hover:text-[#0BC6E3] transition-colors font-semibold"
          >
            Read original article at {article.source}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </article>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
