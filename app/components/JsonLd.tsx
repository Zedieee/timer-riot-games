interface JsonLdSplit {
  splitNumber: number;
  splitName: string | null;
  startDate: string;
  endDate: string;
}

interface JsonLdProps {
  seasonName: string;
  startDate: string;
  endDate: string;
  splits?: JsonLdSplit[];
}

export default function JsonLd({ seasonName, startDate, endDate, splits }: JsonLdProps) {
  const seasonYear = new Date(startDate).getUTCFullYear();

  const formattedSeasonEnd = new Date(endDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const splitFaqEntities = (splits || []).map((split) => {
    const end = new Date(split.endDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const splitLabel = split.splitName
      ? `${seasonName} Split ${split.splitNumber} (${split.splitName})`
      : `${seasonName} Split ${split.splitNumber}`;

    return {
      '@type': 'Question',
      name: `When does LoL ${splitLabel} end?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `LoL ${splitLabel} ends on ${end}. This timer tracks the exact countdown until the split finishes so you know how long you have left for ranked rewards.`,
      },
    };
  });

  const structuredData = [
    // WebApplication
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'LoL Season Timer',
      description: `Live countdown timer for the current League of Legends ranked season (${seasonName}). Track when the season and its splits end, including Season ${seasonYear} Split 1, Split 2, and Split 3.`,
      url: 'https://endofseasontracker.com',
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
      name: 'LoL Timer',
      url: 'https://endofseasontracker.com',
      logo: 'https://endofseasontracker.com/icon.png',
      description: 'Your source for League of Legends season information, split end dates, news, and countdown timers.',
      sameAs: [
        'https://twitter.com/loltimer', // Añadir cuando tengas
      ],
    },
    // WebSite con SearchAction
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'LoL Season Timer',
      url: 'https://endofseasontracker.com',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: 'https://endofseasontracker.com/news?search={search_term_string}',
        },
        'query-input': 'required name=search_term_string',
      },
    },
    // FAQ específico de fechas de fin de temporada y splits
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `When does the LoL ${seasonName} ranked season end?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `The current League of Legends ranked season (${seasonName}) is scheduled to end on ${formattedSeasonEnd}. This site provides a live countdown so you always know exactly how much time you have left.`,
          },
        },
        ...splitFaqEntities,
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
