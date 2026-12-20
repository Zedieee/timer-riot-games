import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import layout from '../design-system/legacy-layout.module.css';
import styles from './CompetitiveHero.module.css';

export default function CompetitiveHero({ title, summary, action, children, size = 'display', game = 'lol' }: {
  title: ReactNode;
  summary: string;
  action: { href: string; label: string };
  children: ReactNode;
  size?: 'display' | 'landing';
  game?: 'lol' | 'tft';
}) {
  const tft = game === 'tft';
  return (
    <section className={styles.hero} aria-labelledby="competitive-hero-title" data-size={size} data-game={game}>
      <Image src={tft ? '/tft-arena.webp' : '/design-review/arena.webp'} alt="" fill sizes="100vw" loading="eager" className={styles.image} />
      <div className={layout.container + ' ' + styles.grid}>
        <div>
          <p className={styles.gameLabel}>{tft ? 'Teamfight Tactics' : 'League of Legends'}</p>
          <h1 id="competitive-hero-title">{title}</h1>
          <p className={styles.description}>{summary}</p>
          <Link href={action.href} className={styles.link}>{action.label} <span aria-hidden="true">→</span></Link>
        </div>
        <div className={styles.panel}>{children}</div>
      </div>
    </section>
  );
}
