'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

// Bump this id whenever you want a previously-dismissed banner to show again.
const ANNOUNCEMENT_ID = 'lp-cutoff-launch';
const STORAGE_KEY = `announcement-dismissed:${ANNOUNCEMENT_ID}`;

export default function AnnouncementBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      dismissed = false;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of client-only storage on mount
    setVisible(!dismissed);
  }, []);

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors (private mode, etc.)
    }
  }

  if (!visible) return null;

  return (
    <div className="relative border-b border-[rgba(200,170,110,0.18)] bg-gradient-to-r from-[#0B0E13] via-[#161208] to-[#0B0E13]">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-6 py-2.5 sm:px-8">
        <Link
          href="/lp-cutoff/na/challenger"
          className="group flex flex-1 items-center justify-center gap-x-3 gap-y-1 text-center text-sm flex-wrap"
        >
          <span className="inline-flex items-center rounded-full bg-[#C8AA6E] px-2 py-0.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-black">
            New
          </span>
          <span className="font-semibold text-[#F0E6D2]">
            LP Cutoff Tracker — see the live Challenger &amp; Grandmaster LP cutoff for every server
          </span>
          <span className="font-semibold text-[#C8AA6E] underline-offset-2 group-hover:underline">
            Check it now →
          </span>
        </Link>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="shrink-0 rounded-md p-1 text-[#A09B8C] transition-colors hover:bg-[rgba(200,170,110,0.1)] hover:text-[#F0E6D2]"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
