'use client';

import ClimbCalculator from '@/app/components/ClimbCalculator';

export default function GamesCalculatorPage() {
  return (
    <ClimbCalculator
      mode="quick"
      title="Games Required Calculator"
      subtitle="Quick climb estimate with server cutoffs and your real LP gains. Load an account or enter rank manually."
      alternateHref="/tools/rank-calculator"
      alternateLabel="Need success chance and daily pace?"
    />
  );
}
