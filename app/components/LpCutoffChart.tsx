import type { CutoffSnapshot } from '@/lib/cutoff/summarize';

interface LpCutoffChartProps {
  series: CutoffSnapshot[];
  title: string;
}

const W = 760;
const H = 340;
const PAD_L = 52;
const PAD_R = 24;
const PAD_T = 28;
const PAD_B = 40;

function formatDayLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

export default function LpCutoffChart({ series, title }: LpCutoffChartProps) {
  if (series.length < 2) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-[rgba(200,170,110,0.12)] bg-[#111318] text-sm text-[#A09B8C]">
        Collecting data — the chart appears once we have a couple of daily readings.
      </div>
    );
  }

  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const times = series.map((p) => new Date(p.capturedAt).getTime());
  const lps = series.map((p) => p.cutoffLp);

  const tMin = Math.min(...times);
  const tMax = Math.max(...times);
  const rawMin = Math.min(...lps);
  const rawMax = Math.max(...lps);
  const span = Math.max(1, rawMax - rawMin);
  const lpMin = Math.floor(rawMin - span * 0.12);
  const lpMax = Math.ceil(rawMax + span * 0.12);

  const x = (t: number) => PAD_L + ((t - tMin) / Math.max(1, tMax - tMin)) * innerW;
  const y = (lp: number) =>
    PAD_T + (1 - (lp - lpMin) / Math.max(1, lpMax - lpMin)) * innerH;

  const linePoints = series
    .map((p) => `${x(new Date(p.capturedAt).getTime()).toFixed(1)},${y(p.cutoffLp).toFixed(1)}`)
    .join(' ');

  const areaPoints = `${PAD_L},${PAD_T + innerH} ${linePoints} ${PAD_L + innerW},${PAD_T + innerH}`;

  const yTicks = 4;
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) =>
    Math.round(lpMin + ((lpMax - lpMin) * i) / yTicks)
  );

  const xTickCount = Math.min(6, series.length);
  const xTickIndices = Array.from({ length: xTickCount }, (_, i) =>
    Math.round((i * (series.length - 1)) / (xTickCount - 1))
  );

  const last = series[series.length - 1];
  const first = series[0];
  const mid = series[Math.floor(series.length / 2)];

  const labelPoints = [first, mid, last];

  return (
    <figure className="rounded-xl border border-[rgba(200,170,110,0.12)] bg-[#111318] p-4 sm:p-6">
      <figcaption className="mb-4 text-center text-base font-bold uppercase tracking-tight text-[#F0E6D2]">
        {title}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="lpArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C8AA6E" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#C8AA6E" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTickValues.map((value) => (
          <g key={value}>
            <line
              x1={PAD_L}
              x2={PAD_L + innerW}
              y1={y(value)}
              y2={y(value)}
              stroke="rgba(200,170,110,0.10)"
              strokeWidth={1}
            />
            <text
              x={PAD_L - 10}
              y={y(value) + 4}
              textAnchor="end"
              className="fill-[#5B5A56]"
              fontSize={12}
            >
              {value}
            </text>
          </g>
        ))}

        {xTickIndices.map((index) => (
          <text
            key={index}
            x={x(times[index])}
            y={H - 12}
            textAnchor="middle"
            className="fill-[#5B5A56]"
            fontSize={12}
          >
            {formatDayLabel(series[index].capturedAt)}
          </text>
        ))}

        <polygon points={areaPoints} fill="url(#lpArea)" />
        <polyline
          points={linePoints}
          fill="none"
          stroke="#E6C84F"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {labelPoints.map((point) => {
          const px = x(new Date(point.capturedAt).getTime());
          const py = y(point.cutoffLp);
          const label = `${point.cutoffLp} LP`;
          const boxW = label.length * 7.5 + 14;
          const boxX = Math.min(Math.max(px - boxW / 2, 2), W - boxW - 2);
          const boxY = Math.max(py - 30, 2);
          return (
            <g key={point.capturedAt}>
              <rect
                x={boxX}
                y={boxY}
                width={boxW}
                height={20}
                rx={5}
                fill="#0A0E12"
                stroke="rgba(200,170,110,0.4)"
              />
              <text
                x={boxX + boxW / 2}
                y={boxY + 14}
                textAnchor="middle"
                className="fill-[#F0E6D2]"
                fontSize={12}
                fontWeight={700}
              >
                {label}
              </text>
              <circle cx={px} cy={py} r={3.5} fill="#E6C84F" />
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
