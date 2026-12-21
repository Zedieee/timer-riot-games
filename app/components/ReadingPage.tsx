import type { ReactNode } from 'react';
import layout from '../design-system/legacy-layout.module.css';
import PageMasthead from './PageMasthead';
import styles from './ReadingPage.module.css';

export default function ReadingPage({ title, kicker, children, subtitle }: {
  title: string;
  kicker: string;
  children: ReactNode;
  subtitle?: string;
}) {
  return (
    <main className={styles.page}>
      <PageMasthead title={title} kicker={kicker}>{subtitle}</PageMasthead>
      <div className={layout.container + ' ' + styles.reading}>{children}</div>
    </main>
  );
}
