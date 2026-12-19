import { SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/seo/site';
import { JsonLdScript } from '@/lib/seo/json-ld';
import { FaqJsonLd, type FaqItem } from '@/lib/seo/faq-json-ld';

interface JsonLdProps {
  season: { year: number; summary: string };
  faqs: FaqItem[];
}

export default function JsonLd({ season, faqs }: JsonLdProps) {
  const structuredData = [
    // WebApplication
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: SITE_NAME,
      description: season.summary,
      url: absoluteUrl('/'),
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
      keywords: `League of Legends, LoL season end, ranked timer, LoL Ranked ${season.year}`,
    },
    // Organization
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl('/logo.png'),
      description: 'Your source for League of Legends season information, split end dates, news, and countdown timers.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_URL,
    },
  ];

  return (
    <>
      <JsonLdScript data={structuredData} />
      <FaqJsonLd items={faqs} />
    </>
  );
}
