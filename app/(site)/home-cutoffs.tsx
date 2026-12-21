import Image from 'next/image';
import Link from 'next/link';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';
import styles from './home.module.css';

const tiers = ['challenger', 'grandmaster'] as const;
const number = new Intl.NumberFormat('en-US');

export function HomeCutoffCards({ values }: { values?: readonly (number | undefined)[] }) {
  return (
    <div className={styles.cutoffCards}>
      {tiers.map((tier, index) => {
        const value = values?.[index];
        return (
          <Link key={tier} href={'/lp-cutoff/na/' + tier} className={styles.cutoffCard}>
            <Image src={'/ranked-emblems/' + tier + '.png'} width={60} height={60} alt="" />
            <span>
              <span className={styles.tierName}>{tier === 'challenger' ? 'Challenger' : 'Grandmaster'}</span>
              <strong>{value === undefined ? 'View cutoff' : <>{number.format(value)} <small>LP</small></>}</strong>
            </span>
            <span className={styles.cardArrow} aria-hidden="true">→</span>
          </Link>
        );
      })}
    </div>
  );
}

export async function HomeCutoffs() {
  const values = await Promise.all(tiers.map(async (tier) => {
    try {
      const { snapshots } = await getCutoffSnapshots('NA', tier, 1);
      return snapshots.at(-1)?.cutoffLp;
    } catch {
      return undefined;
    }
  }));
  return <HomeCutoffCards values={values} />;
}
