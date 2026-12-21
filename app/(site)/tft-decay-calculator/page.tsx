import DecayCalculator from '@/app/components/DecayCalculator';

export default function TftDecayCalculatorPage() {
  return (
    <DecayCalculator
      initialQueueMode="tft"
      allowedQueueModes={['tft']}
      title="TFT Decay Calculator"
      subtitle="Free TFT ranked decay tracker for Master, Grandmaster, and Challenger — banked games and daily LP loss."
      badge="Master+"
    />
  );
}