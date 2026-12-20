import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import designTokens from '../../../design-system/competitive-legacy.module.css';
import layout from '../../../design-system/legacy-layout.module.css';
import review from '../../prototype.module.css';
import { previewPath, themes } from '../../variants';
import FeedbackPreview from '../feedback-preview';
import styles from '../specimen.module.css';

export const metadata: Metadata = {
  title: 'Competitive Legacy · Panels and feedback',
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return themes.map((theme) => ({ theme }));
}

export default async function FeedbackPage({ params }: { params: Promise<{ theme: string }> }) {
  const { theme: requested } = await params;
  const theme = themes.find((option) => option === requested);
  if (!theme) notFound();

  return (
    <div className={review.reviewShell}>
      <header className={review.reviewBar}>
        <div className={review.reviewLabel}><Link href="/design-review">‹ All previews</Link><strong>Competitive Legacy</strong></div>
        <div className={review.reviewControls}>
          <nav className={review.reviewSegment} aria-label="Feedback theme">
            {themes.map((option) => <Link key={option} href={'/design-review/feedback/' + option}
              aria-current={theme === option ? 'page' : undefined}>{option === 'light' ? 'Light' : 'Dark'}</Link>)}
          </nav>
          <nav className={review.reviewSegment} aria-label="Related previews">
            <Link href={previewPath('a', 'cutoff', theme)}>LP cutoff</Link>
            <Link href={'/design-review/controls/' + theme}>Controls</Link>
          </nav>
        </div>
        <span className={review.sampleLabel}>Sample data</span>
      </header>

      <div className={layout.frame + ' ' + review.viewport}>
        <main className={designTokens.scope + ' ' + styles.specimen} data-theme={theme}>
          <div className={layout.container + ' ' + styles.container}>
            <header className={styles.heading}>
              <h1>Panels and feedback</h1>
              <p className={layout.reading}>Explore the states of a ranked LP cutoff panel.</p>
            </header>
            <FeedbackPreview />
          </div>
        </main>
      </div>
    </div>
  );
}
