import Image from 'next/image';
import type { ReactNode } from 'react';
import layout from '../design-system/legacy-layout.module.css';
import styles from './PageMasthead.module.css';

export default function PageMasthead({ kicker, title, children }: {
  kicker: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={styles.hero}>
      <Image src="/design-review/arena.webp" alt="" fill sizes="100vw" loading="eager" />
      <div className={layout.container}>
        <p>{kicker}</p>
        <h1>{title}</h1>
        {children && <div>{children}</div>}
      </div>
    </header>
  );
}
