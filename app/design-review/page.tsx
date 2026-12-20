import type { Metadata } from 'next';
import Link from 'next/link';
import { directions, directionsInfo, previewPath, screens, themes } from './variants';
import styles from './prototype.module.css';

export const metadata: Metadata = {
  title: 'End of Season · Design review',
  robots: { index: false, follow: false },
};

export default function DesignReview() {
  return (
    <main className={styles.reviewIndex}>
      <div className={styles.reviewInner}>
        <p className={styles.brand}>End of Season<span>.</span></p>
        <h1>Design review</h1>
        <p>Compare the home and LP cutoff with the same sample data. Each preview adapts to your screen.</p>
        <Link className={styles.tokenLink} href="/design-review/tokens/dark">Review Competitive Legacy tokens</Link>
        {' '}
        <Link className={styles.tokenLink} href="/design-review/controls/dark">Review form controls</Link>
        {' '}
        <Link className={styles.tokenLink} href="/design-review/feedback/dark">Review panels and feedback</Link>
        <div className={styles.reviewChoices}>
          {directions.map((direction) => (
            <section key={direction}>
              <div className={styles.indexArt} data-direction={direction}>
                <span>Direction {direction.toUpperCase()}</span>
              </div>
              <h2>{directionsInfo[direction].name}</h2>
              <p>{directionsInfo[direction].description}</p>
              <div className={styles.indexLinks}>
                {screens.map((screen) => (
                  <div key={screen}>
                    <strong>{screen === 'home' ? 'Home' : 'LP cutoff'}</strong>
                    {themes.map((theme) => (
                      <Link key={theme} href={previewPath(direction, screen, theme)}>
                        {theme === 'light' ? 'Light' : 'Dark'}
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
