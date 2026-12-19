import { RANKED_2026_REWARDS, RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import type { FaqItem } from '@/lib/seo/faq-json-ld';

export function homeFaqItems(cutoffSummary: string): FaqItem[] {
  return [
    {
      question: 'When does the LoL ranked season end?',
      answer: cutoffSummary,
    },
    {
      question: 'Do ranks reset every split?',
      answer: RANKED_YEAR_PROGRESS,
    },
    {
      question: 'How do I qualify for Ranked 2026 rewards?',
      answer: RANKED_2026_REWARDS.eligibility,
    },
    {
      question: 'Can I still earn rewards if I decay before season end?',
      answer: `Yes, if you meet the reward requirements. ${RANKED_2026_REWARDS.chromas} ${RANKED_2026_REWARDS.annualPeak}`,
    },
    {
      question: 'When will Ranked 2026 rewards arrive?',
      answer: RANKED_2026_REWARDS.delivery,
    },
    {
      question: 'What is the Victorious skin for Worlds 2026?',
      answer: `${RANKED_2026_REWARDS.skin} is the Worlds 2026 skin.`,
    },
    {
      question: 'Is this website affiliated with Riot Games?',
      answer:
        'No, LoL Season Timer is an independent, fan-created tool designed to help the League of Legends community track season deadlines. We are not affiliated with, endorsed by, sponsored by, or officially connected to Riot Games, Inc. League of Legends, LoL, and all associated logos and trademarks are property of Riot Games, Inc. We simply provide a convenient countdown service for players.',
    },
    {
      question: 'How accurate is the countdown timer?',
      answer: 'The timer uses your device clock and the published deadline for the selected server. Riot’s Ranked 2026 announcements differ on the exact second, so the timer marks the final minute as closing.',
    },
    {
      question: 'Can I embed this timer on my stream or website?',
      answer:
        'Yes! We offer an embeddable version of the timer specifically designed for content creators, streamers, and community websites. The embed option provides a clean, customizable countdown widget that automatically updates without requiring refreshes. You can adjust the colors, size, and display options to match your stream overlay or website design. Check our Tools page for embed instructions and customization options.',
    },
    {
      question: "What's the difference between ranked solo/duo and flex queue?",
      answer: "Solo/Duo and Flex have separate ladders. For Worlds 2026, wins from both queues count toward the same Victorious skin objective.",
    },
  ];
}
