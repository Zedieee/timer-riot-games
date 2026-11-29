import { absoluteUrl } from '@/lib/seo/site';

interface TftJsonLdProps {
  seasonName: string;
  startDate: string;
}

export default function TftJsonLd({ seasonName, startDate }: TftJsonLdProps) {
  const seasonYear = new Date(startDate).getUTCFullYear();

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'TFT Set Timer',
      description: `Live countdown timer for the current Teamfight Tactics ranked set (${seasonName}). Track exactly when the TFT set ends to plan your climb and rewards for ${seasonYear}.`,
      url: absoluteUrl('/tft'),
      applicationCategory: 'Utility',
      operatingSystem: 'Web Browser',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      about: {
        '@type': 'VideoGame',
        name: 'Teamfight Tactics',
        publisher: {
          '@type': 'Organization',
          name: 'Riot Games',
        },
      },
      keywords: `Teamfight Tactics, TFT set end, TFT set end date, TFT ranked timer, TFT ${seasonYear}, TFT ${seasonName}, Teamfight Tactics Lore & Legends`,
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
