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
      <div className="bg-[#111318] border border-[rgba(200,170,110,0.2)] rounded-xl p-6 text-center">
        <div className="text-2xl mb-2">✅</div>
        <p className="text-[#C8AA6E] font-semibold">{message}</p>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-[#111318] to-[#1a1f28] border border-[rgba(200,170,110,0.2)] rounded-xl p-6 sm:p-8">
      <div className="flex items-start gap-3 mb-4">
        <div className="text-3xl">🔔</div>
        <div>
          <h3 className="text-xl font-bold text-[#F0E6D2] mb-2">
            Get Season End Reminder
          </h3>
          <p className="text-[#A09B8C] text-sm leading-relaxed">
            We&apos;ll send you an email reminder when the season is about to end. Never miss your ranked rewards again!
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
          disabled={status === 'loading'}
          className="flex-1 bg-[#0A0E12] border border-[rgba(200,170,110,0.2)] rounded-lg px-4 py-3 text-[#F0E6D2] placeholder-[#5B5A56] focus:border-[#C8AA6E] focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="bg-[#C8AA6E] hover:bg-[#D4B574] disabled:bg-[#5B5A56] text-black font-bold px-6 py-3 rounded-lg transition-colors disabled:cursor-not-allowed whitespace-nowrap"
        >
          {status === 'loading' ? 'Subscribing...' : 'Notify Me'}
        </button>
      </form>

      {status === 'error' && (
        <p className="mt-3 text-red-400 text-sm">{message}</p>
      )}

      <p className="mt-3 text-[#5B5A56] text-xs">
        No spam. Just one reminder before season ends. Unsubscribe anytime.
      </p>
    </div>
  );
}
