'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, InputField, SelectField } from '../../design-system/controls';
import { Alert, Panel } from '../../design-system/feedback';
import layout from '../../design-system/legacy-layout.module.css';
import styles from './specimen.module.css';

const servers = { NA: 'North America', EUW: 'Europe West', LAN: 'Latin America North' };
type Server = keyof typeof servers;
type Goal = { server: string; current: string; target: string };
type GoalErrors = Partial<Record<keyof Goal, string>>;
const initialGoal: Goal = { server: '', current: '', target: '' };
const formatter = new Intl.NumberFormat('en-US');

function validate(goal: Goal) {
  const errors: GoalErrors = {};
  if (!Object.hasOwn(servers, goal.server)) errors.server = 'Choose a ranked server.';

  for (const field of ['current', 'target'] as const) {
    const value = Number(goal[field]);
    if (!goal[field].trim() || !Number.isSafeInteger(value) || value < 0) {
      errors[field] = 'Enter a whole number of 0 or more.';
    }
  }
  if (!errors.current && !errors.target && Number(goal.target) <= Number(goal.current)) {
    errors.target = 'Target LP must be higher than current LP.';
  }
  return errors;
}

export default function GoalPreview() {
  const [goal, setGoal] = useState<Goal>(initialGoal);
  const [errors, setErrors] = useState<GoalErrors>({});
  const [result, setResult] = useState<{ remaining: number; server: string } | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const focusRequest = useRef<keyof Goal | null>(null);
  const timer = useRef<number | null>(null);
  const hasErrors = Object.values(errors).some(Boolean);
  const pristine = !goal.server && !goal.current && !goal.target;

  useEffect(() => {
    if (!focusRequest.current) return;
    const control = formRef.current?.elements.namedItem(focusRequest.current);
    focusRequest.current = null;
    if (control instanceof HTMLElement) control.focus();
  }, [errors]);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  function update(field: keyof Goal, value: string) {
    const next = { ...goal, [field]: value };
    setGoal(next);
    setResult(null);
    if (hasErrors) setErrors(validate(next));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timer.current !== null) return;
    const nextErrors = validate(goal);
    focusRequest.current = (['server', 'current', 'target'] as const).find((field) => nextErrors[field]) ?? null;
    setErrors(nextErrors);
    setResult(null);
    if (focusRequest.current) return;

    setPending(true);
    // A short simulated delay lets the reviewer exercise the loading state.
    timer.current = window.setTimeout(() => {
      setResult({ remaining: Number(goal.target) - Number(goal.current), server: servers[goal.server as Server] });
      setPending(false);
      timer.current = null;
    }, 650);
  }

  function reset() {
    setGoal(initialGoal);
    setErrors({});
    setResult(null);
    const server = formRef.current?.elements.namedItem('server');
    if (server instanceof HTMLSelectElement) server.focus();
  }

  return (
    <div className={layout.grid + ' ' + styles.dashboard}>
      <section className={styles.goalColumn} aria-labelledby="goal-preview-title">
        <Panel className={styles.panel}>
          <h2 id="goal-preview-title">Ranked goal</h2>
          <p>Estimate your LP gap using the same controls as the prototypes.</p>
          <form ref={formRef} onSubmit={submit} noValidate className={styles.form}>
            {hasErrors && <Alert tone="error" announce="assertive">Review the highlighted fields.</Alert>}
            <fieldset disabled={pending} className={styles.fields}>
              <legend className="sr-only">Goal settings</legend>
              <SelectField label="Server" name="server" value={goal.server} required error={errors.server}
                onChange={(event) => update('server', event.target.value)}>
                <option value="">Select a server</option>
                {Object.entries(servers).map(([code, server]) => <option key={code} value={code}>{server} ({code})</option>)}
              </SelectField>
              <div className={styles.lpFields}>
                <InputField label="Current LP" name="current" type="number" min={0} step={1}
                  hint="Example: 400 LP" value={goal.current} required error={errors.current}
                  onChange={(event) => update('current', event.target.value)} />
                <InputField label="Target LP" name="target" type="number" min={0} step={1}
                  hint="Choose a value above your current LP." value={goal.target} required error={errors.target}
                  onChange={(event) => update('target', event.target.value)} />
              </div>
            </fieldset>
            <div className={styles.actions}>
              <Button type="submit" loading={pending}>Preview goal</Button>
              <Button appearance="secondary" disabled={pending || pristine} onClick={reset}>Reset</Button>
            </div>
          </form>
        </Panel>
      </section>

      <section className={styles.resultColumn} aria-labelledby="goal-estimate-title">
        <Panel className={styles.result}>
          <h2 id="goal-estimate-title">LP estimate</h2>
          <div role="status" aria-live="polite" aria-atomic="true">
            {pending ? <p>Calculating the LP gap…</p> : result ? (
              <>
                <p className={styles.resultValue}>{formatter.format(result.remaining)} <small>LP remaining</small></p>
                <p>Sample goal for {result.server}.</p>
              </>
            ) : <p>Choose a server and enter both LP values to preview your goal.</p>}
          </div>
        </Panel>
      </section>
    </div>
  );
}
