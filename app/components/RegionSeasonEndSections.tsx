import Link from 'next/link';
import type { FaqItem } from '@/lib/seo/faq-json-ld';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import type { RegionCode } from '@/lib/seo/season-landing';

const regionLabels: Record<RegionCode, string> = {
  na: 'North America (NA)',
  euw: 'Europe West (EUW)',
  lan: 'Latin America North (LAN)',
};

const otherRegions: Record<RegionCode, { code: RegionCode; href: string; label: string }[]> = {
  na: [
    { code: 'euw', href: '/lol-season-end-euw', label: 'EUW' },
    { code: 'lan', href: '/lol-season-end-lan', label: 'LAN' },
  ],
  euw: [
    { code: 'na', href: '/lol-season-end-na', label: 'NA' },
    { code: 'lan', href: '/lol-season-end-lan', label: 'LAN' },
  ],
  lan: [
    { code: 'na', href: '/lol-season-end-na', label: 'NA' },
    { code: 'euw', href: '/lol-season-end-euw', label: 'EUW' },
  ],
};

interface RegionSeasonEndSectionsProps {
  region: RegionCode;
  endLabel: string;
  localTimeLabel: string;
  seasonName: string;
  faqItems: FaqItem[];
}

export default function RegionSeasonEndSections({
  region,
  endLabel,
  localTimeLabel,
  seasonName,
  faqItems,
}: RegionSeasonEndSectionsProps) {
  const regionLabel = regionLabels[region];

  return (
    <>
      <FaqJsonLd items={faqItems} />

      <section className="mt-8 bg-[#12151C] border border-white/10 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">Quick answers</h2>
        <ul className="grid md:grid-cols-3 gap-4 text-sm text-[#9C978E]">
          <li className="bg-[#090B10] border border-white/10 rounded-lg p-4">
            {regionLabel} season ends: {endLabel}
          </li>
          <li className="bg-[#090B10] border border-white/10 rounded-lg p-4">
            Local reset time: {localTimeLabel}
          </li>
          <li className="bg-[#090B10] border border-white/10 rounded-lg p-4">
            Current season: {seasonName}
          </li>
        </ul>
      </section>

      <div className="mt-12 grid md:grid-cols-2 gap-8">
        <section className="bg-[#12151C] border border-white/10 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">
            {regionLabel} reset timing
          </h2>
          <p className="text-[#9C978E] text-[0.95rem] leading-relaxed mb-3">
            Riot uses one global season end date for all servers. On {regionLabel}, the countdown
            hits zero at <strong className="text-[#EDE8DC] font-semibold">{localTimeLabel}</strong>.
            Queue lock and reward cutoff follow Riot&apos;s official schedule for that date.
          </p>
          <p className="text-[#9C978E] text-[0.95rem] leading-relaxed">
            Need the global overview? See the{' '}
            <Link href="/lol-season-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
              main season end countdown
            </Link>{' '}
            or the{' '}
            <Link href="/lol-ranked-reset" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
              ranked reset timer
            </Link>
            .
          </p>
        </section>

        <section className="bg-[#12151C] border border-white/10 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">Before the timer hits zero</h2>
          <ul className="space-y-3 text-[#9C978E] text-[0.95rem]">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">
              Lock Gold+ in Solo/Duo or Flex for Victorious rewards.
            </li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">
              Finish split milestones before the active split ends.
            </li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">
              Use the{' '}
              <Link href="/rank-rush" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
                Rank Rush checklist
              </Link>{' '}
              for a last-week climb plan.
            </li>
          </ul>
        </section>
      </div>

      <section className="mt-12 bg-[#12151C] border border-white/10 rounded-xl p-8">
        <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">FAQ</h2>
        <div className="space-y-5">
          {faqItems.map((item) => (
            <div key={item.question}>
              <h3 className="text-base font-semibold text-[#EDE8DC] mb-2">{item.question}</h3>
              <p className="text-[#9C978E] text-[0.95rem] leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 bg-[#12151C] border border-white/10 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">Other regions</h2>
        <p className="text-sm text-[#9C978E] leading-relaxed">
          {otherRegions[region].map((other, index) => (
            <span key={other.href}>
              {index > 0 ? ' or ' : 'Switch to '}
              <Link href={other.href} className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
                {other.label}
              </Link>
            </span>
          ))}
          . For all regions, use the{' '}
          <Link href="/lol-season-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
            global countdown
          </Link>
          .
        </p>
      </section>
    </>
  );
}
