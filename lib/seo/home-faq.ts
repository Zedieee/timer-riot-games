import type { FaqItem } from '@/lib/seo/faq-json-ld';

/** Visible homepage FAQ. The end date is the only part that follows season data. */
export function homeFaqItems(endLabel: string): FaqItem[] {
  return [
    {
      question: 'When does the LoL ranked season end?',
      answer: `The current ranked season is scheduled to end on ${endLabel}. The live countdown at the top of the page updates every second so you can see exactly how long is left before the ranked reset and reward distribution.`,
    },
    {
      question: 'Do ranks reset every split?',
      answer:
        'Each split triggers a soft reset that partially shifts your LP, but the full season reset happens at the end of the season. Split milestones reset so you can earn fresh rewards. The main countdown defaults to the full season, but you can click a split name on the progress bar to focus the timer on that split.',
    },
    {
      question: 'What happens to rewards at the reset?',
      answer:
        'Rewards are distributed based on your highest rank during the season with Honor Level 2+. Victorious skin, border, and icons arrive a few weeks after the cutoff. If you decayed from Platinum to Gold, you still earn Platinum rewards as long as you maintained honor requirements.',
    },
    {
      question: 'Can I still earn rewards if I decay before season end?',
      answer:
        "Yes! Rewards are based on your highest rank achieved during the season, not your ending rank. If you reached Platinum but decayed to Gold due to inactivity, you'll still receive Platinum rewards. However, you must maintain Honor Level 2 or above to be eligible. Players who were chat restricted, banned, or have low honor levels may not receive any rewards regardless of their rank.",
    },
    {
      question: 'How long does it take to receive season rewards?',
      answer:
        "Riot Games typically distributes end-of-season rewards within 2-4 weeks after the season concludes. The distribution happens in waves across different regions and rank tiers. You'll receive an in-client notification when your rewards are ready, including your Victorious skin, borders, icons, and any other earned cosmetics. If you haven't received rewards within a month and you're eligible, contact Riot Support.",
    },
    {
      question: 'What is the Victorious skin for this season?',
      answer:
        "Riot Games typically announces the Victorious skin champion 2-4 weeks before the season ends. The champion is usually selected based on their impact during the season's competitive meta and must have been released at least 1 year prior. The Victorious skin is only available through ranked rewards and cannot be purchased, crafted, or obtained through any other means after the season ends, making it a prestigious and exclusive reward.",
    },
    {
      question: 'Is this website affiliated with Riot Games?',
      answer:
        'No, LoL Season Timer is an independent, fan-created tool designed to help the League of Legends community track season deadlines. We are not affiliated with, endorsed by, sponsored by, or officially connected to Riot Games, Inc. League of Legends, LoL, and all associated logos and trademarks are property of Riot Games, Inc. We simply provide a convenient countdown service for players.',
    },
    {
      question: 'How accurate is the countdown timer?',
      answer:
        'Our timer is synchronized with the official season end date announced by Riot Games and updates in real-time using your device\'s system clock. The accuracy is within one second. However, in rare cases, Riot may extend or adjust the season end date due to server issues, major bugs, or other unforeseen circumstances. We monitor official Riot announcements and update our timer immediately if any changes are announced.',
    },
    {
      question: 'Can I embed this timer on my stream or website?',
      answer:
        'Yes! We offer an embeddable version of the timer specifically designed for content creators, streamers, and community websites. The embed option provides a clean, customizable countdown widget that automatically updates without requiring refreshes. You can adjust the colors, size, and display options to match your stream overlay or website design. Check our Tools page for embed instructions and customization options.',
    },
    {
      question: "What's the difference between ranked solo/duo and flex queue?",
      answer:
        "League of Legends features two separate ranked ladders: Solo/Duo Queue and Flex Queue. Solo/Duo allows you to queue alone or with one other player and is considered the primary competitive ladder by most players and professional scouts. Flex Queue allows groups of 1, 2, 3, or 5 players and has its own separate ranking system. Both queues have their own season-end rewards, so you can earn rewards from both if you reach Gold or higher in each. Most players prioritize Solo/Duo as it's seen as a more accurate measure of individual skill.",
    },
  ];
}
