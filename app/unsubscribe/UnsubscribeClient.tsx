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
    <div className="min-h-screen bg-[#090B10]">
      <Navigation />

      <main className="max-w-lg mx-auto px-6 py-16">
        <div className="bg-[#12151C] border border-white/10 rounded-xl p-8">
          <h1 className="text-2xl font-bold text-[#EDE8DC] mb-2">Unsubscribe</h1>

          {status === 'success' ? (
            <div className="text-center py-4">
              <div className="text-3xl mb-3">✅</div>
              <p className="text-[#E0C17A] font-semibold mb-4">{message}</p>
              <Link href="/" className="text-[#9C978E] hover:text-[#E0C17A] text-sm">
                ← Back to home
              </Link>
            </div>
          ) : !hasSignedLink ? (
            <div className="space-y-4">
              <p className="text-[#9C978E] text-sm leading-relaxed">
                To unsubscribe, use the secure link at the bottom of our newsletter emails.
              </p>
              <p className="text-[#6E6A63] text-xs leading-relaxed">
                For your security, we do not accept manual email entries on this page.
              </p>
              <Link
                href="/"
                className="inline-block text-[#E0C17A] hover:text-[#D4B574] text-sm"
              >
                ← Back to home
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-[#9C978E] text-sm leading-relaxed">
                Confirm that you want to stop receiving season end reminders for:
              </p>
              <p className="text-[#EDE8DC] font-semibold text-center py-2">{maskedEmail}</p>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={status === 'loading'}
                className="w-full rounded-full bg-[#E0C17A] px-6 py-3 font-semibold text-[#090B10] transition-colors hover:bg-[#EDE8DC] disabled:cursor-not-allowed disabled:bg-[#6E6A63]"
              >
                {status === 'loading' ? 'Processing...' : 'Confirm unsubscribe'}
              </button>
              {status === 'error' && (
                <p className="text-red-400 text-sm">{message}</p>
              )}
              <Link href="/" className="inline-block text-[#9C978E] hover:text-[#E0C17A] text-sm">
                ← Back to home
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
