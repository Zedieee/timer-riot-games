'use client';

import { useState } from 'react';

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
      <div className="border-t border-white/10 py-12">
        <p className="text-sm text-[#EDE8DC]">{message}</p>
      </div>
    );
  }

  return (
    <div className="border-t border-white/10 py-12">
      <h3 className="mb-2 text-2xl font-semibold tracking-tight text-[#EDE8DC]">
        Get Season End Reminder
      </h3>
      <p className="mb-5 max-w-[52ch] text-sm leading-relaxed text-[#9C978E]">
        We&apos;ll send you an email reminder when the season is about to end. Never miss your ranked rewards again!
      </p>

      <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-3 sm:flex-row">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
          disabled={status === 'loading'}
          className="flex-1 rounded-full border border-white/10 bg-[#12151C] px-4 py-3 text-sm text-[#EDE8DC] placeholder:text-[#6E6A63] focus:border-[#E0C17A] focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="whitespace-nowrap rounded-full bg-[#E0C17A] px-6 py-3 text-sm font-semibold text-[#090B10] transition-colors hover:bg-[#F4EFE4] disabled:cursor-not-allowed disabled:bg-[#6E6A63]"
        >
          {status === 'loading' ? 'Subscribing...' : 'Notify Me'}
        </button>
      </form>

      {status === 'error' && (
        <p className="mt-3 text-red-400 text-sm">{message}</p>
      )}

      <p className="mt-3 text-xs text-[#6E6A63]">
        No spam. Just one reminder before season ends. Unsubscribe anytime.
      </p>
    </div>
  );
}
