'use client';

import ClimbCalculator from '@/app/components/ClimbCalculator';

export default function RankCalculatorPage() {
  return (
    <ClimbCalculator
      mode="full"
      title="Rank Climb Calculator"
      subtitle="Load your Riot account, pick a server, and see how many games you need — using live Grandmaster and Challenger LP cutoffs for that region."
      alternateHref="/tools/games-calculator"
      alternateLabel="Prefer a quicker estimate without a deadline?"
    />
  );
}
