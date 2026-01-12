import SimpleTimer from '../components/SimpleTimer';
import { getSeasonData } from '../api/lib/getSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export default async function EmbedPage(props: {
  searchParams: Promise<{ transparent?: string; split?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { endDate, splits } = await getSeasonData();
  // transparent=1 o transparent=true = transparente
  // transparent=0 o sin parámetro = con fondo
  const transparentParam = searchParams?.transparent;
  const transparent = transparentParam === '1' || transparentParam === 'true';

  // split=current  -> usar el split actual (según fecha de hoy)
  // split=1,2,3... -> usar ese split concreto si existe
  const splitParam = searchParams?.split;

  let effectiveEndDate = endDate;

  if (splits && splits.length > 0 && splitParam) {
    const now = new Date();

    if (splitParam === 'current') {
      const current = splits.find((split) => {
        const start = new Date(split.startDate);
        const end = new Date(split.endDate);
        return now >= start && now < end;
      });

      if (current) {
        effectiveEndDate = current.endDate;
      }
    } else if (/^\d+$/.test(splitParam)) {
      const splitNumber = parseInt(splitParam, 10);
      const target = splits.find((split) => split.splitNumber === splitNumber);
      if (target) {
        effectiveEndDate = target.endDate;
      }
    }
  }

  return (
    <>
      <style>{`
        html, body {
          background: ${transparent ? 'transparent' : '#000000'} !important;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }
        ${transparent ? 'body { background: transparent !important; }' : ''}
      `}</style>
      <div 
        className="flex items-center justify-center min-h-screen"
        style={{ 
          background: transparent ? 'transparent' : 'linear-gradient(to bottom, #000000, #0A0E12)',
        }}
      >
        <SimpleTimer endDate={effectiveEndDate} transparent={transparent} />
      </div>
    </>
  );
}
