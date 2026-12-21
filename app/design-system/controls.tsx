'use client';

import { useId, type ComponentPropsWithRef, type ReactNode } from 'react';
import styles from './controls.module.css';

type ButtonProps = ComponentPropsWithRef<'button'> & {
  appearance?: 'primary' | 'secondary';
  loading?: boolean;
};

export function Button({
  appearance = 'primary', children, className, disabled, loading = false,
  onClick, type = 'button', ...props
}: ButtonProps) {
  return (
    <button {...props} className={[styles.button, className].filter(Boolean).join(' ')}
      type={type} data-appearance={appearance} disabled={disabled}
      aria-busy={loading || undefined} aria-disabled={loading || props['aria-disabled']}
      onClick={(event) => {
        if (loading || props['aria-disabled'] === true || props['aria-disabled'] === 'true') {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}>
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
}

type FieldCopy = {
  label: string;
  hint?: string;
  error?: string;
};

type FieldShellProps = FieldCopy & {
  id: string;
  hintId?: string;
  errorId?: string;
  required?: boolean;
  children: ReactNode;
};

function useFieldIds(id: string | undefined, hint?: string, error?: string, describedBy?: string) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? fieldId + '-hint' : undefined;
  const errorId = error ? fieldId + '-error' : undefined;
  return {
    id: fieldId,
    hintId,
    errorId,
    describedBy: [describedBy, errorId, hintId].filter(Boolean).join(' ') || undefined,
  };
}

function FieldShell({ id, hintId, errorId, label, hint, error, required, children }: FieldShellProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}{required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && <p id={errorId} className={styles.error}>{error}</p>}
      {hint && <p id={hintId} className={styles.hint}>{hint}</p>}
    </div>
  );
}

export function InputField({
  id, label, hint, error, className, required, ...props
}: ComponentPropsWithRef<'input'> & FieldCopy) {
  const ids = useFieldIds(id, hint, error, props['aria-describedby']);
  return (
    <FieldShell {...ids} label={label} hint={hint} error={error} required={required}>
      <input {...props} id={ids.id} required={required}
        className={[styles.control, className].filter(Boolean).join(' ')}
        aria-describedby={ids.describedBy} aria-invalid={error ? true : props['aria-invalid']} />
    </FieldShell>
  );
}

export function SelectField({
  id, label, hint, error, className, required, children, ...props
}: ComponentPropsWithRef<'select'> & FieldCopy) {
  const ids = useFieldIds(id, hint, error, props['aria-describedby']);
  return (
    <FieldShell {...ids} label={label} hint={hint} error={error} required={required}>
      <div className={styles.selectWrap}>
        <select {...props} id={ids.id} required={required}
          className={[styles.control, styles.select, className].filter(Boolean).join(' ')}
          aria-describedby={ids.describedBy} aria-invalid={error ? true : props['aria-invalid']}>
          {children}
        </select>
        <svg className={styles.chevron} aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
          <path d="m3.5 6 4.5 4.5L12.5 6" stroke="currentColor" strokeWidth="1.7"
            strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      </div>
    </FieldShell>
  );
}

export function ChoiceGroup<T extends string | number>({
  label, value, options, onChange, hideLabel = false,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string; disabled?: boolean }>;
  onChange: (value: T) => void;
  hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className={styles.choiceGroup}>
      <legend className={hideLabel ? 'sr-only' : styles.label}>{label}</legend>
      <div className={styles.choices}>
        {options.map((option) => (
          <label key={option.value} className={styles.choice}>
            <input className="sr-only" type="radio" name={name}
              value={option.value} checked={option.value === value} disabled={option.disabled}
              onChange={() => onChange(option.value)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
