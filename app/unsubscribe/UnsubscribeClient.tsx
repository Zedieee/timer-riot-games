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
    <div className="min-h-screen bg-site-canvas">
      <Navigation />

      <main className="max-w-lg mx-auto px-6 py-16">
        <div className="bg-site-surface border border-site-contrast/10 rounded-xl p-8">
          <h1 className="text-2xl font-bold text-site-text mb-2">Unsubscribe</h1>

          {status === 'success' ? (
            <div className="text-center py-4">
              <div className="text-3xl mb-3">✅</div>
              <p className="text-site-accent font-semibold mb-4">{message}</p>
              <Link href="/" className="text-site-muted hover:text-site-accent text-sm">
                ← Back to home
              </Link>
            </div>
          ) : !hasSignedLink ? (
            <div className="space-y-4">
              <p className="text-site-muted text-sm leading-relaxed">
                To unsubscribe, use the secure link at the bottom of our newsletter emails.
              </p>
              <p className="text-site-dim text-xs leading-relaxed">
                For your security, we do not accept manual email entries on this page.
              </p>
              <Link
                href="/"
                className="inline-block text-site-accent hover:text-site-accent text-sm"
              >
                ← Back to home
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-site-muted text-sm leading-relaxed">
                Confirm that you want to stop receiving season end reminders for:
              </p>
              <p className="text-site-text font-semibold text-center py-2">{maskedEmail}</p>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={status === 'loading'}
                className="w-full rounded-full bg-site-accent px-6 py-3 font-semibold text-site-on-accent transition-colors hover:bg-site-text disabled:cursor-not-allowed disabled:bg-site-dim"
              >
                {status === 'loading' ? 'Processing...' : 'Confirm unsubscribe'}
              </button>
              {status === 'error' && (
                <p className="text-site-error text-sm">{message}</p>
              )}
              <Link href="/" className="inline-block text-site-muted hover:text-site-accent text-sm">
                ← Back to home
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
