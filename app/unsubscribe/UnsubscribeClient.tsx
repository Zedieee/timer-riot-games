'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navigation from '../components/Navigation';

export default function UnsubscribeClient() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const email = searchParams.get('email')?.trim().toLowerCase() ?? '';
  const token = searchParams.get('token')?.trim() ?? '';
  const hasSignedLink = Boolean(email && token);

  const maskedEmail = useMemo(() => {
    if (!email.includes('@')) {
      return '';
    }

    const [localPart, domain] = email.split('@');
    if (!localPart || !domain) {
      return email;
    }

    if (localPart.length <= 2) {
      return `${localPart[0] ?? '*'}***@${domain}`;
    }

    return `${localPart.slice(0, 2)}***@${domain}`;
  }, [email]);

  const handleConfirm = async () => {
    if (!hasSignedLink) {
      return;
    }

    setStatus('loading');

    try {
      const response = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(data.message || 'You have been unsubscribed.');
      } else {
        setStatus('error');
        setMessage(data.error || 'This unsubscribe link is invalid or expired.');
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

          {status === 'success' ? (
            <div className="text-center py-4">
              <div className="text-3xl mb-3">✅</div>
              <p className="text-[#C8AA6E] font-semibold mb-4">{message}</p>
              <Link href="/" className="text-[#A09B8C] hover:text-[#C8AA6E] text-sm">
                ← Back to home
              </Link>
            </div>
          ) : !hasSignedLink ? (
            <div className="space-y-4">
              <p className="text-[#A09B8C] text-sm leading-relaxed">
                To unsubscribe, use the secure link at the bottom of our newsletter emails.
              </p>
              <p className="text-[#5B5A56] text-xs leading-relaxed">
                For your security, we do not accept manual email entries on this page.
              </p>
              <Link
                href="/"
                className="inline-block text-[#C8AA6E] hover:text-[#D4B574] text-sm"
              >
                ← Back to home
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-[#A09B8C] text-sm leading-relaxed">
                Confirm that you want to stop receiving season end reminders for:
              </p>
              <p className="text-[#F0E6D2] font-semibold text-center py-2">{maskedEmail}</p>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={status === 'loading'}
                className="w-full bg-[#C8AA6E] hover:bg-[#D4B574] disabled:bg-[#5B5A56] text-black font-bold px-6 py-3 rounded-lg transition-colors disabled:cursor-not-allowed"
              >
                {status === 'loading' ? 'Processing...' : 'Confirm unsubscribe'}
              </button>
              {status === 'error' && (
                <p className="text-red-400 text-sm">{message}</p>
              )}
              <Link href="/" className="inline-block text-[#A09B8C] hover:text-[#C8AA6E] text-sm">
                ← Back to home
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
