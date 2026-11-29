import { SITE_NAME, SITE_URL } from '@/lib/seo/site';
import type { FaqItem } from '@/lib/seo/faq-json-ld';

interface JsonLdProps {
  seasonName: string;
  startDate: string;
  faqs: FaqItem[];
}

export default function JsonLd({ seasonName, startDate, faqs }: JsonLdProps) {
  const seasonYear = new Date(startDate).getUTCFullYear();

  const structuredData = [
    // WebApplication
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: SITE_NAME,
      description: `Live countdown timer for the current League of Legends ranked season (${seasonName}). Track when the season and its splits end, including Season ${seasonYear} Split 1, Split 2, and Split 3.`,
      url: SITE_URL,
      applicationCategory: 'Utility',
      operatingSystem: 'Web Browser',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      about: {
        '@type': 'VideoGame',
        name: 'League of Legends',
        publisher: {
          '@type': 'Organization',
          name: 'Riot Games',
        },
      },
      keywords: `League of Legends, LoL season end, ranked timer, season countdown, LoL ${seasonYear}, LoL Season ${seasonYear}, LoL Season ${seasonYear} Split 1, LoL Season ${seasonYear} Split 2, LoL Season ${seasonYear} Split 3`,
    },
    // Organization
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
      description: 'Your source for League of Legends season information, split end dates, news, and countdown timers.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_URL,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
