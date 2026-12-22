'use client';
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import { getSeries, trace, type Reading } from '@/lib/cutoff/chart';
import s from './TradingPlot.module.css';

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fmt = (lp: number) => lp.toLocaleString('en-US');
const time = (ms: number) => new Date(ms).toISOString().slice(11, 16);
const stamp = (ms: number) => date.format(ms) + ' · ' + time(ms) + ' UTC';

export default function TradingPlot({ rows, days }: { rows: Reading[]; days: number }) {
  const [detail, setDetail] = useState(false);
  const { hours, lines, points, low, high, ticks } = useMemo(
    () => getSeries(rows, days, detail),
    [rows, days, detail],
  );
  const gradient = useId();
  const historical = rows.some((row) => row[2] === null);
  const [selected, setSelected] = useState<number | null>(null);
  const [replay, setReplay] = useState(0);
  const plot = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(1, entry.contentRect.width)));
    observer.observe(plot.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = layer.current;
    if (!node || points.length < 2) return;
    const query = window.matchMedia('(prefers-reduced-motion: no-preference)');
    if (!query.matches) return;
    let cancelled = false;
    let revert: (() => void) | undefined;
    function cancel() {
      cancelled = true;
      revert?.();
    }
    query.addEventListener('change', cancel);
    function animate() {
      if (!node || cancelled) return;
      void import('gsap')
        .then(({ gsap }) => {
          if (cancelled || !query.matches) return;
          const tween = gsap.fromTo(
            node,
            { clipPath: 'inset(0 100% 0 0)' },
            {
              clipPath: 'inset(0 0% 0 0)',
              duration: 0.85,
              ease: 'power2.inOut',
              clearProps: 'clipPath',
            },
          );
          revert = () => tween.revert();
        })
        .catch(() => {
          /* The static SVG remains available. */
        });
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        animate();
      }
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      query.removeEventListener('change', cancel);
      cancel();
    };
  }, [points, replay]);

  const start = rows[0][0],
    end = rows[rows.length - 1][0];
  const h = width < 520 ? 216 : 270;
  const x = (ms: number) => (end === start ? width / 2 : ((ms - start) / (end - start)) * width);
  const y = (lp: number) => ((ticks[ticks.length - 1] - lp) / (ticks[ticks.length - 1] - ticks[0])) * h;
  const last = points.length - 1;
  const idx = Math.min(selected ?? last, last);
  const [ms, value, target] = points[idx];
  const percent = (v: number) => (v / width) * 100 + '%';
  const px = x(ms),
    py = y(value);
  const count = end === start ? 0 : width < 520 ? 2 : 5;
  const axisLabel = end - start < 86400000 ? time : (t: number) => date.format(t);
  const current = points[last];
  const change = current[1] - points[0][1];
  function inspect(e: PointerEvent<HTMLDivElement>) {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons) return;
    const cursor = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const time = start + ((end - start) * cursor) / width;
    if (
      lines.some(
        (line, i) =>
          i > 0 &&
          time < line[0][0] &&
          time > lines[i - 1].at(-1)![0] &&
          line[0][0] - lines[i - 1].at(-1)![0] > 7200000,
      )
    ) {
      setSelected(null);
      return;
    }
    let a = 0,
      b = last;
    while (a < b) {
      const m = Math.floor((a + b) / 2);
      if (points[m][0] < time) a = m + 1;
      else b = m;
    }
    setSelected(a > 0 && time - points[a - 1][0] < points[a][0] - time ? a - 1 : a);
  }
  return (
    <figure className={s.chart}>
      <figcaption className="sr-only">
        {rows.length} readings. Low {low} LP. High {high} LP.
      </figcaption>
      <div className={s.stats}>
        <div>
          <strong>{fmt(current[1])} LP</strong>
          {!historical && rows.length > 1 && (
            <b title="Change since first reading">
              {change > 0 ? '+' : ''}
              {change} LP
            </b>
          )}
          <p>{stamp(current[0])}</p>
        </div>
        <div>
          Low<span>{fmt(low)}</span>
        </div>
        <div>
          High<span>{fmt(high)}</span>
        </div>
      </div>
      <div className={s.wrap}>
        <div
          ref={plot}
          style={{ height: h }}
          className={s.plot}
          role="slider"
          aria-label="Inspect cutoff"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={idx}
          aria-valuetext={
            stamp(ms) +
            ' ' +
            value +
            ' LP, ' +
            (target === null ? 'earlier calculation' : 'target ' + target + ' LP')
          }
          onPointerDown={(e) => {
            e.currentTarget.focus({ preventScroll: true });
            e.currentTarget.setPointerCapture(e.pointerId);
            inspect(e);
          }}
          onPointerMove={inspect}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setSelected(null);
          }}
          onPointerCancel={() => setSelected(null)}
          onBlur={() => setSelected(null)}
          onKeyDown={(e) => {
            const next: Record<string, number> = {
              ArrowLeft: idx - 1,
              ArrowRight: idx + 1,
              ArrowDown: idx - 1,
              ArrowUp: idx + 1,
              Home: 0,
              End: last,
            };
            if (e.key === 'Escape') setSelected(null);
            if (e.key in next) {
              e.preventDefault();
              setSelected(Math.min(last, Math.max(0, next[e.key])));
            }
          }}
        >
          {ticks.map((t) => (
            <div className={s.grid} key={t} style={{ top: y(t) }}>
              {Math.abs(y(t) - y(current[1])) > 20 && <span>{fmt(t)}</span>}
            </div>
          ))}
          {Array.from({ length: count + 1 }, (_, i) => (
            <div key={i} className={s.date} style={{ left: (i / (count || 1)) * 100 + '%', height: h }}>
              <span style={{ transform: 'translateX(-' + (i / (count || 1)) * 100 + '%)' }}>
                {axisLabel(start + ((end - start) * i) / (count || 1))}
              </span>
            </div>
          ))}
          {lines.slice(1).map((line, i) => {
            const prev = lines[i].at(-1)![0];
            return line[0][0] - prev > 7200000 ? (
              <div
                className={s.gap}
                key={i}
                style={{ left: percent(x(prev)), width: percent(x(line[0][0]) - x(prev)) }}
              >
                {x(line[0][0]) - x(prev) > 52 ? 'No data' : ''}
              </div>
            ) : (
              <div key={i} className={s.boundary} style={{ left: percent(x(line[0][0])) }} />
            );
          })}
          <div className={s.layer} ref={layer}>
            <svg
              width="100%"
              height={h}
              viewBox={'0 0 ' + width + ' ' + h}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={gradient} x2="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity={0.38} />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              {lines.map((line, i) => {
                if (line.length === 1)
                  return <circle key={i} cx={x(line[0][0])} cy={y(line[0][1])} r="3" fill="currentColor" />;
                const path = trace(line.map((r) => [x(r[0]), y(r[1])]));
                return (
                  <g key={i} opacity={line[0][2] === null ? 0.68 : 1}>
                    <path d={path + 'V' + h + 'H' + x(line[0][0]) + 'Z'} fill={'url(#' + gradient + ')'} />
                    <path
                      d={path}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.35}
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
          <div className={s.price} style={{ top: y(current[1]) }}>
            <span>{fmt(current[1])}</span>
          </div>
          {selected !== null && <div className={s.vertical} style={{ left: percent(px) }} />}
          <div className={s.dot} style={{ left: percent(px), top: py }} />
          {selected !== null && (
            <div
              className={s.tip}
              style={{
                left: Math.max(0, Math.min(width - 156, px + (px > width / 2 ? -169 : 13))),
                top: py > 104 ? py - 97 : py + 13,
              }}
            >
              {stamp(ms)}
              <strong>{fmt(value)} LP</strong>
              {target === null ? 'Earlier calculation' : 'Target ' + fmt(target) + ' LP'}
            </div>
          )}
        </div>
      </div>
      <footer>
        <div className={s.keys}>
          {historical && <span className={s.dim}>Earlier calculation</span>}
          {rows.some((r) => r[2] !== null) && <span>Current calculation</span>}
        </div>
        <div>
          {points.length > 1 && (
            <button type="button" className={s.replay} onClick={() => setReplay((n) => n + 1)}>
              ↻ Replay
            </button>
          )}
          {rows.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setDetail(!detail);
              }}
            >
              {detail ? 'Show trend' : 'All ' + fmt(rows.length) + ' readings'}
            </button>
          )}
        </div>
      </footer>
      {rows.length === 1 ? (
        <p>One reading available. The trend appears after the next capture.</p>
      ) : (
        <p>
          {detail ? 'All readings' : 'Trend · Last reading every ' + hours + 'h'} · Hover, tap or use ← → to
          inspect LP.
        </p>
      )}
      {historical && <p>The muted segments show historical readings recorded under earlier calculations.</p>}
    </figure>
  );
}
