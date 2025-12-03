export default function JsonLd() {
  const structuredData = [
    // WebApplication
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'LoL Season Timer',
      description: 'Live countdown timer for League of Legends Season 2025. Track when the ranked season ends.',
      url: 'https://timer-riot-games.vercel.app',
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
      keywords: 'League of Legends, LoL season end, ranked timer, season countdown, LoL 2025',
    },
    // Organization
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'LoL Timer',
      url: 'https://timer-riot-games.vercel.app',
      logo: 'https://timer-riot-games.vercel.app/icon.png',
      description: 'Your source for League of Legends season information, news, and countdown timers.',
      sameAs: [
        'https://twitter.com/loltimer', // Añadir cuando tengas
      ],
    },
    // WebSite con SearchAction
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'LoL Season Timer',
      url: 'https://timer-riot-games.vercel.app',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: 'https://timer-riot-games.vercel.app/news?search={search_term_string}',
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
