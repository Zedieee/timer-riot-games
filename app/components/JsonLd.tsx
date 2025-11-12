export default function JsonLd() {
  const structuredData = {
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
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
