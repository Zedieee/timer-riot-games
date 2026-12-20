import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import styles from './feedback.module.css';

type FeedbackTone = 'info' | 'success' | 'warning' | 'error';

export function Panel({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={[styles.panel, className].filter(Boolean).join(' ')} />;
}

export function Badge({ tone = 'neutral', children }: {
  tone?: FeedbackTone | 'neutral' | 'game';
  children: ReactNode;
}) {
  return <span className={styles.badge} data-tone={tone}>{children}</span>;
}

export function Alert({ tone = 'info', title, announce, children }: {
  tone?: FeedbackTone;
  title?: string;
  announce?: 'polite' | 'assertive';
  children: ReactNode;
}) {
  const role = announce === 'assertive' ? 'alert' : announce === 'polite' ? 'status' : undefined;
  return (
    <div className={styles.alert} data-tone={tone} role={role}>
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={[styles.skeleton, className].filter(Boolean).join(' ')} />;
}

export function EmptyState({ title, description, action }: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
