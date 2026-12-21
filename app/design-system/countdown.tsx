import styles from './countdown.module.css';
import type { countdownState } from './countdown-state';
import type { Ref } from 'react';

export function CountdownDigits({ units, className, ref }: {
  units: ReturnType<typeof countdownState>['units'];
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} role="timer" aria-live="off" className={className}>
      {units.map(({ label, value }) => {
        const formatted = String(value).padStart(2, '0');
        return (
          <div key={label}>
            <strong>
              <span className="sr-only">{formatted}</span>
              <span aria-hidden="true" className={styles.clockValue}>
                {Array.from(formatted, (digit, index) => <span key={index}>{digit}</span>)}
              </span>
            </strong>
            <span>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function CountdownProgress({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.progress}>
      <span>{label}</span>
      <span aria-hidden="true">{value}%</span>
      <progress aria-label={label} value={value} max={100} />
    </div>
  );
}
