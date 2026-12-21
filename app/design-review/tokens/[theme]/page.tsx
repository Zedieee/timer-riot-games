import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import designTokens from '../../../design-system/competitive-legacy.module.css';
import layout from '../../../design-system/legacy-layout.module.css';
import review from '../../prototype.module.css';
import { previewPath, themes } from '../../variants';
import styles from '../specimen.module.css';

export const metadata: Metadata = {
  title: 'Competitive Legacy · Design tokens',
  robots: { index: false, follow: false },
};

const palettes = [
  {
    title: 'Surfaces and text',
    tokens: [
      ['Canvas', 'canvas'], ['Panel', 'surface'], ['Raised surface', 'surface-raised'],
      ['Divider', 'border'], ['Primary text', 'text'], ['Secondary text', 'text-muted'],
    ],
  },
  {
    title: 'Games and feedback',
    tokens: [
      ['League of Legends', 'lol'], ['Teamfight Tactics', 'tft'], ['Information', 'info'],
      ['Success', 'success'], ['Warning', 'warning'], ['Error', 'error'],
    ],
  },
];
const spacing = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20];

export function generateStaticParams() {
  return themes.map((theme) => ({ theme }));
}

export default async function TokenSpecimen({ params }: { params: Promise<{ theme: string }> }) {
  const { theme: requested } = await params;
  const theme = themes.find((option) => option === requested);
  if (!theme) notFound();

  return (
    <div className={review.reviewShell}>
      <header className={review.reviewBar}>
        <div className={review.reviewLabel}><Link href="/design-review">‹ All previews</Link><strong>Competitive Legacy</strong></div>
        <div className={review.reviewControls}>
          <nav className={review.reviewSegment} aria-label="Token theme">
            {themes.map((option) => <Link key={option} href={'/design-review/tokens/' + option}
              aria-current={theme === option ? 'page' : undefined}>{option === 'light' ? 'Light' : 'Dark'}</Link>)}
          </nav>
          <nav className={review.reviewSegment} aria-label="Open a prototype">
            <Link href={previewPath('a', 'home', theme)}>Home</Link>
            <Link href={previewPath('a', 'cutoff', theme)}>LP cutoff</Link>
          </nav>
        </div>
      </header>

      <div className={layout.frame + ' ' + review.viewport}>
        <main className={designTokens.scope + ' ' + styles.specimen} data-theme={theme}>
          <div className={layout.container + ' ' + styles.container}>
            <header className={styles.heading}>
              <p>End of Season Tracker</p>
              <h1>Competitive Legacy</h1>
              <p>Design tokens for surfaces, typography, ranked data and feedback.</p>
            </header>

            {palettes.map((group) => (
              <section key={group.title} className={styles.section}>
                <h2>{group.title}</h2>
                <ul className={styles.swatches}>
                  {group.tokens.map(([label, token]) => (
                    <li key={token}>
                      <span aria-hidden="true" className={styles.swatch}
                        style={{ backgroundColor: 'var(--color-' + token + ')' }} />
                      <strong>{label}</strong>
                      <code>{'--color-' + token}</code>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section id="typography" className={styles.section}>
              <h2>Typography</h2>
              <div className={styles.typeGrid}>
                <div className={styles.panel}>
                  <p className={styles.serifSample}>Ranked season countdown</p>
                  <code>Instrument Serif · Headings and countdown</code>
                </div>
                <div className={styles.panel}>
                  <p className={styles.dataSample}>1,354 <span>LP</span></p>
                  <code>Outfit · Controls, text and statistics</code>
                </div>
              </div>
              <div className={styles.typeGrid + ' ' + styles.typeNotes}>
                <div className={styles.panel}>
                  <p className={styles.headingSample}>Season overview</p>
                  <code>--text-section-title</code>
                </div>
                <div className={styles.panel}>
                  <p className={styles.bodySample}>Track your time left and compare the LP cutoffs for your server.</p>
                  <code>--text-body</code>
                </div>
              </div>
            </section>

            <section id="layout" className={styles.section} aria-labelledby="grid-title">
              <h2 id="grid-title">Grid and containers</h2>
              <p className={layout.reading + ' ' + styles.layoutDescription}>
                The grid follows the width of the preview. It uses 4 columns on mobile, 8 from 768 px and 12 from 1024 px.
              </p>
              <div className={layout.grid + ' ' + styles.ruler} data-layout="ruler" aria-hidden="true">
                {Array.from({ length: 12 }, (_, column) => <span key={column} />)}
              </div>
              <dl className={styles.containerRoles}>
                <div><dt>Page container</dt><dd>Up to 1440 px, with fluid side gutters.</dd></div>
                <div><dt>Reading container</dt><dd>Up to 72 ch for longer paragraphs.</dd></div>
              </dl>
            </section>

            <div className={styles.detailGrid}>
              <section className={styles.section}>
                <h2>Spacing</h2>
                <ul className={styles.spacing}>
                  {spacing.map((step) => (
                    <li key={step}><code>{'--space-' + step}</code>
                      <span aria-hidden="true" style={{ width: 'var(--space-' + step + ')' }} />
                      <span>{step * 4} px</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className={styles.section}>
                <h2>Borders and elevation</h2>
                <div className={styles.radii}>
                  <div className={styles.controlRadius}><span>Control</span><code>--radius-control</code><code>--color-control-border</code></div>
                  <div className={styles.panelRadius}><span>Panel</span><code>--radius-panel</code></div>
                  <div className={styles.pillRadius}><span>Status</span><code>--radius-pill</code></div>
                </div>
                <div className={styles.elevation}><strong>Panel shadow</strong><code>--shadow-panel</code></div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
