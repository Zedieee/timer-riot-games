interface TftJsonLdProps {
  seasonName: string;
  startDate: string;
  endDate: string;
}

export default function TftJsonLd({ seasonName, startDate, endDate }: TftJsonLdProps) {
  const seasonYear = new Date(startDate).getUTCFullYear();

  const formattedSeasonEnd = new Date(endDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'TFT Set Timer',
      description: `Live countdown timer for the current Teamfight Tactics ranked set (${seasonName}). Track exactly when the TFT set ends to plan your climb and rewards for ${seasonYear}.`,
      url: 'https://endofseasontracker.com/tft',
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
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `When does the current TFT set (${seasonName}) end?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `The current Teamfight Tactics set (${seasonName}) is scheduled to end on ${formattedSeasonEnd}. This page provides a live countdown so you always know exactly when the TFT set finishes.`,
          },
        },
      ],
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
