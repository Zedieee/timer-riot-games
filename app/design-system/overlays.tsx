'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './controls';
import styles from './overlays.module.css';

export function Dialog({ label, title, children, className, placement = 'center' }: {
  label: string;
  title: string;
  children: ReactNode;
  className?: string;
  placement?: 'center' | 'drawer';
}) {
  const titleId = useId();
  const dialogId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    dialog.current?.close();
  }

  return (
    <div className={className}>
      <Button ref={trigger} appearance="secondary" aria-haspopup="dialog" aria-controls={dialogId}
        onClick={() => dialog.current?.showModal()}>{label}</Button>
      <dialog ref={dialog} id={dialogId} aria-labelledby={titleId} className={styles.dialog}
        data-placement={placement} onClose={(event) => {
          const active = document.activeElement;
          // Let native restoration stand and avoid pulling focus from the next control.
          if (!active || active === document.body || event.currentTarget.contains(active)) {
            trigger.current?.focus();
          }
        }}>
        <div className={styles.dialogHeading}>
          <h2 id={titleId}>{title}</h2>
          <Button appearance="secondary" onClick={close}>Close</Button>
        </div>
        {children}
      </dialog>
    </div>
  );
}

export function Tooltip({ label, children }: { label: string; children: string }) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = (hovered || focused) && !dismissed;

  useEffect(() => {
    if (!visible) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') setDismissed(true);
    }
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [visible]);

  return (
    <span className={styles.tooltipAnchor}
      onPointerEnter={(event) => {
        if (event.pointerType === 'touch') return;
        setHovered(true);
        setDismissed(false);
      }}
      onPointerLeave={() => setHovered(false)}>
      <Button appearance="secondary" className={styles.tooltipTrigger} aria-label={label} aria-describedby={id}
        onFocus={() => { setFocused(true); setDismissed(false); }}
        onBlur={() => setFocused(false)}
        onClick={(event) => { event.currentTarget.focus(); setDismissed(false); }}>?</Button>
      <span role="tooltip" id={id} hidden={!visible} className={styles.tooltip}>{children}</span>
    </span>
  );
}
