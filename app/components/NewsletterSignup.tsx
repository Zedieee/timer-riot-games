'use client';

import { useState } from 'react';
import { Button, InputField } from '../design-system/controls';

export default function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage('🎉 Subscribed! We\'ll notify you before season ends.');
        setEmail('');
      } else {
        setStatus('error');
        setMessage(data.error || 'Something went wrong. Try again.');
      }
    } catch {
      setStatus('error');
      setMessage('Connection error. Please try again.');
    }
  };

  if (status === 'success') {
    return (
      <div className="border-t border-site-contrast/10 py-12">
        <p className="text-sm text-site-text" role="status">{message}</p>
      </div>
    );
  }

  return (
    <div className="border-t border-site-contrast/10 py-12">
      <h2 className="mb-2 text-2xl font-semibold tracking-tight text-site-text">
        Get Season End Reminder
      </h2>
      <p className="mb-5 max-w-[52ch] text-sm leading-relaxed text-site-muted">
        We&apos;ll send you an email reminder when the season is about to end. Never miss your ranked rewards again!
      </p>

      <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <InputField
            label="Email address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            disabled={status === 'loading'}
          />
        </div>
        <Button type="submit" loading={status === 'loading'}>
          {status === 'loading' ? 'Subscribing...' : 'Notify Me'}
        </Button>
      </form>

      {status === 'error' && (
        <p className="mt-3 text-site-error text-sm" role="alert">{message}</p>
      )}

      <p className="mt-3 text-xs text-site-dim">
        No spam. Just one reminder before season ends. Unsubscribe anytime.
      </p>
    </div>
  );
}
