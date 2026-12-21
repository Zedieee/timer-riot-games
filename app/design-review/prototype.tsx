'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { previewPath, type Direction, type Game, type Region, type Screen, type Theme, type Tier } from './variants';
import { RankedPreviewCountdown } from './ranked-preview-countdown';
import type { PreviewClock } from './ranked-preview-clock';
import designTokens from '../design-system/competitive-legacy.module.css';
import { ChoiceGroup, SelectField } from '../design-system/controls';
import { HistoryFigure, Stat, Trend } from '../design-system/data-display';
import { Dialog, Tooltip } from '../design-system/overlays';
import { SiteNavigation } from '../design-system/site-navigation';
import { Badge } from '../design-system/feedback';
import layout from '../design-system/legacy-layout.module.css';
import styles from './prototype.module.css';

const regions = {
  NA: { label: 'North America', zone: 'PT', offset: 8, challenger: 1354, grandmaster: 812 },
  EUW: { label: 'Europe West', zone: 'CET', offset: -1, challenger: 1462, grandmaster: 875 },
  LAN: { label: 'Latin America North', zone: 'CST', offset: 6, challenger: 1027, grandmaster: 643 },
};
type Range = 7 | 14 | 30;
const brackets = [{ value: 'ranked', label: 'Ranked' }, { value: 'master', label: 'Master+' }] as const;
const games = [{ value: 'LoL', label: 'LoL' }, { value: 'TFT', label: 'TFT' }] as const;
const historyRanges = ([7, 14, 30] as const).map((days) => ({ value: days, label: days + 'd' }));
const formatter = new Intl.NumberFormat('en-US');
const timeline = [
  { title: 'Season 1', date: 'Jan – Apr', state: 'Complete' },
  { title: 'Season 2', date: 'Apr – Aug', state: 'Complete' },
  { title: 'Season 3', date: 'Aug – Jan', state: 'In progress' },
];
const historyOffsets = [-230, -205, -214, -179, -187, -153, -144, -161, -115, -125,
  -99, -128, -113, -92, -86, -113, -68, -81, -58, -84, -53, -45, -57, -27, -31, -15, -27, -24, -9, 0];
const demoNow = Date.UTC(2026, 11, 19, 23, 35, 15);
const day = 86_400_000;
const hour = 3_600_000;
const historyDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function cutoffPath(direction: Direction, theme: Theme, region: Region, tier: Tier = 'Challenger') {
  return previewPath(direction, 'cutoff', theme) + '?region=' + region + '&tier=' + tier.toLowerCase();
}

function PreviewSelect({ direction, label, id, ...props }: ComponentProps<'select'> & {
  direction: Direction; label: string; id: string;
}) {
  if (direction === 'a') return <SelectField {...props} label={label} id={id} />;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <select {...props} id={id} />
    </div>
  );
}

function RegionControl({ direction, value, onChange, id }: {
  direction: Direction; value: Region; onChange: (value: Region) => void; id: string;
}) {
  return (
    <PreviewSelect direction={direction} label="Server" id={id} value={value}
      onChange={(event) => onChange(event.target.value as Region)}>
      {Object.entries(regions).map(([key, region]) => (
        <option key={key} value={key}>{region.label} ({key})</option>
      ))}
    </PreviewSelect>
  );
}

function PreviewChoices<T extends string | number>({ direction, label, options, value, onChange, hideLabel }: {
  direction: Direction; label: string; options: ReadonlyArray<{ value: T; label: string }>;
  value: T; onChange: (value: T) => void; hideLabel?: boolean;
}) {
  if (direction === 'a') {
    return <ChoiceGroup label={label} options={options} value={value} onChange={onChange} hideLabel={hideLabel} />;
  }
  return (
    <div className={hideLabel ? undefined : styles.field}>
      {!hideLabel && <span>{label}</span>}
      <div role="group" aria-label={label} className={styles.segment}>
        {options.map((option) => (
          <button key={option.value} type="button" aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
    </div>
  );
}

function CutoffEmblem({ tier, size = 64 }: { tier: Tier; size?: number }) {
  return <Image src={'/ranked-emblems/' + tier.toLowerCase() + '.png'} alt=""
    width={size} height={size} className={styles.emblem} />;
}

function Timer({ direction, region, onRegion }: { direction: Direction; region: Region; onRegion: (region: Region) => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [bracket, setBracket] = useState<'ranked' | 'master'>('ranked');
  const master = bracket === 'master';
  useEffect(() => {
    const start = Date.now();
    const interval = window.setInterval(() => setElapsed(Date.now() - start), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const close = Date.UTC(2027, 0, 6, 23, 59, 59) + regions[region].offset * hour
    - (master ? 15 * 60 * 1000 : 0);
  const seconds = Math.ceil(Math.max(0, close - demoNow - elapsed) / 1000);
  const units = [
    { label: 'Days', value: Math.floor(seconds / 86400) },
    { label: 'Hours', value: Math.floor(seconds / 3600) % 24 },
    { label: 'Minutes', value: Math.floor(seconds / 60) % 60 },
    { label: 'Seconds', value: seconds % 60 },
  ];

  return (
    <section className={styles.timer} aria-labelledby="countdown-title">
      <div className={styles.timerHeading}>
        <div><span className={styles.signal} /> <span id="countdown-title">Ranked closes in</span></div>
        <span className={styles.regionCode}>{region}</span>
      </div>
      <div role="timer" aria-live="off" className={styles.digits}>
        {units.map((unit) => {
          const value = String(unit.value).padStart(2, '0');
          return (
            <div key={unit.label}>
              <strong>
                <span className="sr-only">{value}</span>
                <span aria-hidden="true" className={styles.clockValue}>
                  {Array.from(value, (digit, place) => <span key={place}>{digit}</span>)}
                </span>
              </strong>
              <span>{unit.label}</span>
            </div>
          );
        })}
      </div>
      <div className={styles.timerControls}>
        <RegionControl direction={direction} id="timer-server" value={region} onChange={onRegion} />
        <PreviewChoices direction={direction} label="Ranked bracket" options={brackets}
          value={bracket} onChange={setBracket} />
      </div>
      <p className={styles.timerDate}>Jan 6, 2027 · {master ? '23:44' : '23:59'} {regions[region].zone}</p>
    </section>
  );
}

function Home({ direction, theme, region, initialRegion, clock, splitMotion, onRegion }: {
  direction: Direction; theme: Theme; region: Region; initialRegion: Region; clock: PreviewClock; splitMotion: boolean;
  onRegion: (value: Region) => void;
}) {
  const grid = direction === 'a' ? ' ' + layout.grid : '';
  return (
    <>
      <div className={styles.hero}>
        <div className={styles.heroArt} aria-hidden="true" />
        <div className={layout.container + ' ' + styles.heroInner + grid} data-layout="hero">
          <div className={styles.heroIntro}>
            <p className={styles.gameLabel}><span />League of Legends</p>
            <h1>{direction === 'a' ? <>Ranked season<br />countdown</> : <>When does ranked<br />season end?</>}</h1>
            <p className={styles.heroDescription}>Check when ranked closes on your server and how much time you have left to climb.</p>
            <Link className={styles.heroLink} href={cutoffPath(direction, theme, region)}>View LP cutoffs <span aria-hidden="true">→</span></Link>
          </div>
          {direction === 'a' ? (
            <RankedPreviewCountdown region={region} initialRegion={initialRegion} clock={clock} splitMotion={splitMotion}
              serverControl={<RegionControl direction="a" id="timer-server" value={region} onChange={onRegion} />} />
          ) : <Timer direction={direction} region={region} onRegion={onRegion} />}
        </div>
      </div>
      <div className={layout.container + ' ' + styles.content + grid} data-layout="home-content">
        {direction === 'c' && <section className={styles.timeline} aria-labelledby="timeline-title">
          <div className={styles.sectionHeading}><h2 id="timeline-title">2026 ranked timeline</h2><span>Jan 2026 – Jan 2027</span></div>
          <div className={styles.timelineGrid}>
            {timeline.map((step) => (
              <div key={step.title} data-current={step.state === 'In progress'}>
                <div className={styles.timelineTrack} aria-hidden="true" />
                <div className={styles.timelineLabel}><strong>{step.title}</strong><span>{step.state}</span></div>
                <span>{step.date}</span>
              </div>
            ))}
          </div>
        </section>}
        <section className={styles.ladder} aria-labelledby="ladder-title">
          <div className={styles.sectionHeading}><h2 id="ladder-title">LP cutoffs</h2><span>{regions[region].label}</span></div>
          <div className={styles.tierCards + grid} data-layout="tier-cards">
            {(['Challenger', 'Grandmaster'] as const).map((tier) => (
              <Link key={tier} href={cutoffPath(direction, theme, region, tier)}
                className={styles.tierCard}>
                <CutoffEmblem tier={tier} />
                <div><span>{tier}</span><strong>{formatter.format(regions[region][tier === 'Challenger' ? 'challenger' : 'grandmaster'])} <small>LP</small></strong></div>
                <span className={styles.cardArrow} aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </section>
        <section className={styles.tools} aria-label="More ranked tools">
          <Link href="/lol-decay-calculator"><strong>Decay calculator</strong><span>Check how long your ranked LP is protected.</span></Link>
          <Link href="/tools/rank-calculator"><strong>Rank climb calculator</strong><span>Estimate the games you need for your next rank.</span></Link>
          <Link href="/embed/config"><strong>Countdown widget</strong><span>Add the season clock to OBS or your site.</span></Link>
        </section>
      </div>
    </>
  );
}

function HistoryChart({ observations }: { observations: { lp: number; date: string }[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const readings = observations.map((observation) => observation.lp);
  const low = Math.floor((Math.min(...readings) - 7) / 25) * 25;
  const high = Math.ceil((Math.max(...readings) + 7) / 25) * 25;
  const ticks = [high, Math.round(high - (high - low) / 3), Math.round(low + (high - low) / 3), low];
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const context = element.getContext('2d');
    if (!context) return;

    function draw() {
      if (!element || !context) return;
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      element.width = width * ratio;
      element.height = height * ratio;
      context.scale(ratio, ratio);
      const color = getComputedStyle(element).getPropertyValue('--color-chart').trim();
      const points = observations.map((point, index) => [
        5 + index / (observations.length - 1) * (width - 10),
        (1 - (point.lp - low) / (high - low)) * height,
      ]);
      const gradient = context.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, color + '47');
      gradient.addColorStop(1, color + '00');
      context.beginPath();
      points.forEach(([x, y], index) => index === 0 ? context.moveTo(x, y) : context.lineTo(x, y));
      context.lineJoin = 'round';
      context.lineWidth = 2.5;
      context.strokeStyle = color;
      context.stroke();
      const [endX, endY] = points.at(-1)!;
      context.lineTo(endX, height);
      context.lineTo(points[0][0], height);
      context.closePath();
      context.fillStyle = gradient;
      context.fill();
      context.beginPath();
      context.arc(endX, endY, 4, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    }

    const observer = new ResizeObserver(draw);
    observer.observe(element);
    draw();
    return () => observer.disconnect();
  }, [high, low, observations]);

  const first = observations[0];
  const last = observations.at(-1)!;
  return (
    <figure className={styles.chartFigure}>
      <div className={styles.chartGrid}>
        <div className={styles.yTicks} aria-hidden="true">{ticks.map((tick) => <span key={tick}>{formatter.format(tick)}</span>)}</div>
        <div className={styles.chartSurface}>
          <canvas ref={canvas} role="img" aria-label={'LP cutoff rose from ' + formatter.format(first.lp) + ' to ' + formatter.format(last.lp) + ' in this sample period.'} />
        </div>
        <div className={styles.xTicks} aria-hidden="true">
          <span>{first.date}</span><span>{observations[Math.floor(observations.length / 2)].date}</span><span>{last.date}</span>
        </div>
      </div>
      <details className={styles.readings}>
        <summary>View data table</summary>
        <div>
          <table>
            <thead><tr><th scope="col">Date</th><th scope="col">Cutoff LP</th></tr></thead>
            <tbody>{observations.slice().reverse().map((point) => (
              <tr key={point.date}><td>{point.date}</td><td>{formatter.format(point.lp)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function Cutoff({ direction, region, onRegion, game, onGame, tier, onTier }: {
  direction: Direction;
  region: Region; onRegion: (value: Region) => void;
  game: Game; onGame: (value: Game) => void;
  tier: Tier; onTier: (value: Tier) => void;
}) {
  const [range, setRange] = useState<Range>(30);
  const [sample, setSample] = useState('rising');
  const base = regions[region][tier === 'Challenger' ? 'challenger' : 'grandmaster'];
  const cutoff = game === 'LoL' ? base : Math.round(base * 0.53);
  const players = game === 'LoL' ? (tier === 'Challenger' ? 300 : 700) : (tier === 'Challenger' ? 250 : 500);
  const observations = historyOffsets.map((offset, index) => {
    const change = game === 'LoL' ? offset : Math.round(offset * 0.65);
    return {
      lp: cutoff + (sample === 'flat' ? 0 : sample === 'falling' ? -change : change),
      date: historyDate.format(demoNow - (historyOffsets.length - index - 1) * day),
    };
  });
  const history = sample === 'empty' ? [] : observations.slice(sample === 'single' ? -1 : -range);
  const prior = history.at(-3);
  const delta = prior ? cutoff - prior.lp : null;
  const grid = direction === 'a' ? ' ' + layout.grid : '';

  return (
    <div className={layout.container + ' ' + styles.cutoffPage} data-game={game}>
      <header className={styles.cutoffHeader}>
        <div className={styles.cutoffIntro}>
          <p className={styles.gameLabel}><span />{game === 'LoL' ? 'League of Legends' : 'Teamfight Tactics'}</p>
          <h1>LP cutoff tracker</h1>
          <p>See where the top ranks start and the LP you need to beat the current cutoff.</p>
        </div>
      </header>
      <div className={styles.cutoffLayout + grid} data-layout="cutoff">
        <aside className={styles.filters} aria-label="Cutoff filters">
          <PreviewChoices direction={direction} label="Game" options={games} value={game} onChange={onGame} />
          <RegionControl direction={direction} id="cutoff-server" value={region} onChange={onRegion} />
          <PreviewSelect direction={direction} label="Rank" id="cutoff-rank" value={tier}
            onChange={(event) => onTier(event.target.value as Tier)}>
            <option>Challenger</option><option>Grandmaster</option>
          </PreviewSelect>
        </aside>
        <div className={styles.cutoffMain}>
          {direction === 'a' ? (
            <section aria-label="Latest competitive cutoff">
              <dl className={styles.metrics + ' ' + styles.legacyStats}>
                <Stat label="Estimated cutoff" emphasis>{formatter.format(cutoff)} <small>LP</small></Stat>
                <Stat label="Target to beat">{formatter.format(cutoff + 1)} <small>LP</small></Stat>
                <Stat label="48-hour change">{delta === null ? <small>Unavailable</small> : <Trend change={delta} />}</Stat>
                <Stat label={tier + ' players'}>{formatter.format(players)}</Stat>
              </dl>
            </section>
          ) : <section className={styles.metrics} aria-label="Latest competitive cutoff">
            <div className={styles.primaryMetric}>
              <CutoffEmblem tier={tier} size={86} />
              <div><span>Estimated cutoff</span><strong>{formatter.format(cutoff)} <small>LP</small></strong></div>
            </div>
            <div className={styles.metric}><span>Target to beat</span><strong>{formatter.format(cutoff + 1)} <small>LP</small></strong></div>
            <div className={styles.metric}><span>48-hour change</span><strong className={styles.positive}>+{delta} <small>LP</small></strong></div>
            <div className={styles.metric}><span>{tier} players</span><strong>{formatter.format(players)}</strong></div>
          </section>}
          <section className={styles.history} aria-labelledby="history-title">
            <div className={styles.historyHeading}>
              <div>
                <div className={styles.historyTitle}>
                  <h2 id="history-title">Cutoff history</h2>
                  {direction === 'a' && <Tooltip label="About cutoff history">Each point is the LP of the last occupied place at the time of the reading.</Tooltip>}
                </div>
                <p>{regions[region].label} · {tier}</p>
              </div>
              <PreviewChoices direction={direction} label="History range" hideLabel options={historyRanges}
                value={range} onChange={setRange} />
            </div>
            {direction === 'a' ? (
              <>
                <div className={styles.sampleSeries}>
                  <SelectField label="Sample series" value={sample} onChange={(event) => setSample(event.target.value)}>
                    <option value="rising">Rising</option>
                    <option value="falling">Falling</option>
                    <option value="flat">Flat</option>
                    <option value="single">One reading</option>
                    <option value="empty">No readings</option>
                  </SelectField>
                </div>
                <HistoryFigure observations={history} />
              </>
            ) : <HistoryChart observations={history} />}
          </section>
          <div className={styles.cutoffNote}>
            {direction === 'a' ? <Badge>Sample capture · Dec 19 at 23:35 UTC</Badge>
              : <span>Sample capture · Dec 19 at 23:35 UTC</span>}
            {direction === 'a' ? (
              <Dialog label="How is the cutoff estimated?" title="How the cutoff works">
                <p>The cutoff estimates the LP of the last occupied spot. The target to beat it is one LP higher. Riot applies its own promotion requirements.</p>
              </Dialog>
            ) : (
              <details><summary>How is the cutoff estimated?</summary>
                <p className={layout.reading}>The cutoff estimates the LP of the last occupied spot. The target to beat it is one LP higher. Riot applies its own promotion requirements.</p>
              </details>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Prototype({ direction, screen, theme, directionName, initialRegion, initialTier, initialGame, initialMobile, clock, splitMotion }: {
  direction: Direction; screen: Screen; theme: Theme; directionName: string;
  initialRegion: Region; initialTier: Tier; initialGame: Game; initialMobile: boolean; clock: PreviewClock; splitMotion: boolean;
}) {
  const [region, setRegion] = useState(initialRegion);
  const [tier, setTier] = useState(initialTier);
  const [game, setGame] = useState(initialGame);
  const [mobile, setMobile] = useState(initialMobile);
  function routeFor(nextDirection: Direction, nextScreen: Screen, nextTheme: Theme, nextClock = clock, nextSplitMotion = splitMotion) {
    const query = new URLSearchParams();
    if (region !== 'NA') query.set('region', region);
    if (tier !== 'Challenger') query.set('tier', tier.toLowerCase());
    if (game !== 'LoL') query.set('game', 'tft');
    if (mobile) query.set('viewport', 'mobile');
    if (nextDirection === 'a' && nextScreen === 'home' && nextClock !== 'default') query.set('clock', nextClock);
    if (nextDirection === 'a' && nextScreen === 'home' && nextSplitMotion) query.set('splitMotion', 'gsap');
    return previewPath(nextDirection, nextScreen, nextTheme) + (query.size ? '?' + query : '');
  }
  return (
    <div className={styles.reviewShell}>
      <header className={styles.reviewBar}>
        <div className={styles.reviewLabel}><Link href="/design-review">‹ All previews</Link><strong>{directionName}</strong></div>
        <div className={styles.reviewControls}>
          <nav aria-label="Design direction" className={styles.reviewSegment}>
            {(['a', 'c'] as const).map((choice) => <Link key={choice} href={routeFor(choice, screen, theme)}
              aria-current={direction === choice ? 'page' : undefined}>{choice.toUpperCase()}</Link>)}
          </nav>
          <nav aria-label="Screen" className={styles.reviewSegment}>
            {(['home', 'cutoff'] as const).map((choice) => <Link key={choice} href={routeFor(direction, choice, theme)}
              aria-current={screen === choice ? 'page' : undefined}>{choice === 'home' ? 'Home' : 'LP cutoff'}</Link>)}
          </nav>
          <nav aria-label="Theme" className={styles.reviewSegment}>
            {(['light', 'dark'] as const).map((choice) => <Link key={choice} href={routeFor(direction, screen, choice)}
              aria-current={theme === choice ? 'page' : undefined}>{choice === 'light' ? 'Light' : 'Dark'}</Link>)}
          </nav>
          <button type="button" aria-pressed={mobile} className={styles.mobileSwitch} onClick={() => setMobile(!mobile)}>
            {mobile ? 'Full width' : 'Mobile view'}
          </button>
          {direction === 'a' && <Link className={styles.mobileSwitch} href={'/design-review/tokens/' + theme}>Tokens</Link>}
          {direction === 'a' && <Link className={styles.mobileSwitch} href={'/design-review/controls/' + theme}>Controls</Link>}
          {direction === 'a' && screen === 'home' && (
            <Link className={styles.mobileSwitch} href={routeFor('a', 'home', theme, clock === 'default' ? 'split-3' : 'default')}>
              {clock === 'default' ? 'Preview closing' : 'Reset sample clock'}
            </Link>
          )}
          {direction === 'a' && screen === 'home' && (
            <Link className={styles.mobileSwitch} href={routeFor('a', 'home', theme, clock, !splitMotion)}>
              {splitMotion ? 'Disable GSAP pilot' : 'Enable GSAP pilot'}
            </Link>
          )}
        </div>
        <span className={styles.sampleLabel}>Sample data</span>
      </header>
      <div className={layout.frame + ' ' + styles.viewport} data-mobile={mobile}>
        <div className={designTokens.scope + ' ' + styles.preview} data-direction={direction} data-theme={theme}>
          {direction === 'a' ? (
            <SiteNavigation homeHref={routeFor(direction, 'home', theme)} mainId="prototype-content"
              destinations={[
                { label: 'Season tracker', href: routeFor(direction, 'home', theme), current: screen === 'home' },
                { label: 'LP cutoff', href: routeFor(direction, 'cutoff', theme), current: screen === 'cutoff' },
                { label: 'Tools', href: '/tools' },
              ]} />
          ) : <header className={layout.container + ' ' + styles.siteHeader}>
            <Link className={styles.brand} href={routeFor(direction, 'home', theme)}>End of Season<span>.</span></Link>
            <nav aria-label="Prototype navigation">
              <Link href={routeFor(direction, 'home', theme)} aria-current={screen === 'home' ? 'page' : undefined}>Season tracker</Link>
              <Link href={routeFor(direction, 'cutoff', theme)} aria-current={screen === 'cutoff' ? 'page' : undefined}>LP cutoff</Link>
              <Link href="/tools" className={styles.headerTools}>Tools</Link>
            </nav>
          </header>}
          <main id="prototype-content" tabIndex={-1}>
            {screen === 'home'
              ? <Home direction={direction} theme={theme} region={region} initialRegion={initialRegion} clock={clock} splitMotion={splitMotion} onRegion={setRegion} />
              : <Cutoff direction={direction} region={region} onRegion={setRegion} tier={tier} onTier={setTier} game={game} onGame={setGame} />}
          </main>
          <footer className={layout.container + ' ' + styles.siteFooter}><span>End of Season Tracker</span><Link href="/design-review">Design review</Link></footer>
        </div>
      </div>
    </div>
  );
}
