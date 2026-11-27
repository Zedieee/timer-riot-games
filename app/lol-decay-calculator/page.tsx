import DecayCalculator from '@/app/components/DecayCalculator';

export default function LolDecayCalculatorPage() {
  return (
    <DecayCalculator
      initialQueueMode="solo"
      allowedQueueModes={['solo', 'flex']}
      title="LoL Decay Calculator"
      subtitle="Track banked days and LP decay risk in Solo/Duo or Flex — Diamond, Master, Grandmaster, and Challenger."
      badge="Diamond+"
    />
  );
}