import SimpleTimer from '../components/SimpleTimer';
import { getSeasonData } from '../api/lib/getSeasonData';
import { getRegionalSeason, RANKED_REFERENCE_REGION } from '@/lib/riot/ranked-calendar';

export const dynamic = 'force-dynamic';

export default async function EmbedPage(props: {
  searchParams: Promise<{ transparent?: string | string[]; split?: string | string[] }>;
}) {
  const searchParams = await props.searchParams;
  const regional = getRegionalSeason(await getSeasonData(), RANKED_REFERENCE_REGION);
  const { endDate, splits } = regional.season;
  const now = new Date();
  // transparent=1 o transparent=true = transparente
  // transparent=0 o sin parámetro = con fondo
  const transparentParam = searchParams?.transparent;
  const transparent = transparentParam === '1' || transparentParam === 'true';

  // split=current  -> usar el split actual (según fecha de hoy)
  // split=1,2,3... -> usar ese split concreto si existe
  const splitParam = searchParams?.split;

  let selectedSplit;
  if (splits && typeof splitParam === 'string') {
    if (splitParam === 'current') {
      selectedSplit = splits.find((split) => {
        const start = new Date(split.startDate);
        const end = new Date(split.endDate);
        return now >= start && now < end;
      });

    } else if (/^\d+$/.test(splitParam)) {
      const splitNumber = parseInt(splitParam, 10);
      selectedSplit = splits.find((split) => split.splitNumber === splitNumber);
    }
  }
  const countdownEndDate = selectedSplit?.endDate ?? endDate;
  const usesRankedCutoff = !selectedSplit || selectedSplit.splitNumber === regional.cutoff?.finalSplit;

  return (
    <>
      <style>{`
        html, body {
          background: ${transparent ? 'transparent' : '#090B10'} !important;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }
        [data-site-announcement] { display: none !important; }
      `}</style>
      <div 
        className="flex items-center justify-center min-h-screen"
        style={{ 
          background: transparent ? 'transparent' : '#090B10',
        }}
      >
        <SimpleTimer
          endDate={countdownEndDate}
          initialNow={now.getTime()}
          transparent={transparent}
          splitNumber={selectedSplit?.splitNumber}
          closingStartsAt={usesRankedCutoff ? regional.cutoff?.closingStartsAt : undefined}
        />
      </div>
    </>
  );
}
