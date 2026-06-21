'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navigation from '../components/Navigation';

export default function UnsubscribeClient() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const prefill = searchParams.get('email');
    if (prefill) {
      setEmail(prefill);
    }
  }, [searchParams]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus('loading');

    try {
      const response = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(data.message || 'You have been unsubscribed.');
      } else {
        setStatus('error');
        setMessage(data.error || 'Something went wrong. Please try again.');
      }
    } catch {
      setStatus('error');
      setMessage('Connection error. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />

      <main className="max-w-lg mx-auto px-6 py-16">
        <div className="bg-[#111318] border border-[rgba(200,170,110,0.2)] rounded-xl p-8">
          <h1 className="text-2xl font-bold text-[#F0E6D2] mb-2">Unsubscribe</h1>
          <p className="text-[#A09B8C] text-sm mb-6">
            Stop receiving season end reminder emails from LoL Season Timer.
          </p>

          {status === 'success' ? (
            <div className="text-center py-4">
              <div className="text-3xl mb-3">✅</div>
              <p className="text-[#C8AA6E] font-semibold mb-4">{message}</p>
              <Link href="/" className="text-[#A09B8C] hover:text-[#C8AA6E] text-sm">
                ← Back to home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="your@email.com"
                required
                disabled={status === 'loading'}
                className="w-full bg-[#0A0E12] border border-[rgba(200,170,110,0.2)] rounded-lg px-4 py-3 text-[#F0E6D2] placeholder-[#5B5A56] focus:border-[#C8AA6E] focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full bg-[#C8AA6E] hover:bg-[#D4B574] disabled:bg-[#5B5A56] text-black font-bold px-6 py-3 rounded-lg transition-colors disabled:cursor-not-allowed"
              >
                {status === 'loading' ? 'Processing...' : 'Unsubscribe'}
              </button>
              {status === 'error' && (
                <p className="text-red-400 text-sm">{message}</p>
              )}
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
