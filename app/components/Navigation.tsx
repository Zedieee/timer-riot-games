'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import StripeDonateToggle from './StripeDonateToggle';
import PageViews from './PageViews';

type NavLink = {
  href: string;
  label: string;
  description?: string;
};

type NavSection = {
  title: string;
  links: NavLink[];
};

type NavGroup = {
  id: string;
  label: string;
  href?: string;
  sections?: NavSection[];
  links?: NavLink[];
};

const navGroups: NavGroup[] = [
  {
    id: 'season',
    label: 'Season Tracker',
    sections: [
      {
        title: 'League of Legends',
        links: [
          { href: '/', label: 'Main Countdown', description: 'Live ranked season timer' },
          { href: '/lol-season-end', label: 'Season End' },
          { href: '/lol-ranked-reset', label: 'Ranked Reset' },
          { href: '/rank-rush', label: 'Rank Rush Guide' },
          { href: '/lol-split-1-end', label: 'Split 1 End' },
          { href: '/lol-split-2-end', label: 'Split 2 End' },
          { href: '/lol-split-3-end', label: 'Split 3 End' },
          { href: '/lol-season-end-na', label: 'NA Region' },
          { href: '/lol-season-end-euw', label: 'EUW Region' },
          { href: '/lol-season-end-lan', label: 'LAN Region' },
        ],
      },
      {
        title: 'Teamfight Tactics',
        links: [
          { href: '/tft', label: 'TFT Timer', description: 'Current set countdown' },
          { href: '/tft-set-end', label: 'Set End' },
          { href: '/tft-next-set', label: 'Next Set' },
        ],
      },
    ],
  },
  {
    id: 'news',
    label: 'News',
    href: '/news',
  },
  {
    id: 'tools',
    label: 'Tools',
    links: [
      { href: '/tools', label: 'All Tools', description: 'Browse every calculator' },
      { href: '/lol-decay-calculator', label: 'Decay Calculator' },
      { href: '/tools/rank-calculator', label: 'Rank Climb Calculator' },
      { href: '/tools/games-calculator', label: 'Games Calculator' },
    ],
  },
  {
    id: 'guides',
    label: 'Guides',
    href: '/guides',
  },
  {
    id: 'more',
    label: 'More',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/embed/config', label: 'Embed Widget' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
];

function flattenGroupLinks(group: NavGroup): NavLink[] {
  if (group.href) return [{ href: group.href, label: group.label }];
  if (group.links) return group.links;
  return group.sections?.flatMap((section) => section.links) ?? [];
}

function isLinkActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isGroupActive(pathname: string, group: NavGroup): boolean {
  return flattenGroupLinks(group).some((link) => isLinkActive(pathname, link.href));
}

function DropdownPanel({
  group,
  onNavigate,
}: {
  group: NavGroup;
  onNavigate?: () => void;
}) {
  if (group.sections) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 p-1">
        {group.sections.map((section) => (
          <div key={section.title}>
            <p className="px-3 pb-2 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[#C8AA6E]/80">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={onNavigate}
                    className="block rounded-lg px-3 py-2 transition-colors hover:bg-[rgba(200,170,110,0.08)]"
                  >
                    <span className="block text-sm font-semibold text-[#F0E6D2]">{link.label}</span>
                    {link.description ? (
                      <span className="mt-0.5 block text-xs text-[#A09B8C]">{link.description}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  return (
    <ul className="space-y-0.5 p-1">
      {group.links?.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            onClick={onNavigate}
            className="block rounded-lg px-3 py-2 transition-colors hover:bg-[rgba(200,170,110,0.08)]"
          >
            <span className="block text-sm font-semibold text-[#F0E6D2]">{link.label}</span>
            {link.description ? (
              <span className="mt-0.5 block text-xs text-[#A09B8C]">{link.description}</span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function DesktopNavItem({ group }: { group: NavGroup }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = isGroupActive(pathname, group);

  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  if (group.href) {
    return (
      <Link
        href={group.href}
        className={`font-semibold transition-colors ${
          active ? 'text-[#C8AA6E]' : 'text-[#A09B8C] hover:text-[#F0E6D2]'
        }`}
      >
        {group.label}
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
          active ? 'text-[#C8AA6E]' : 'text-[#A09B8C] hover:text-[#F0E6D2]'
        }`}
      >
        {group.label}
        <svg
          className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open ? (
        <div className="absolute left-0 top-[calc(100%+0.75rem)] z-50 min-w-[18rem] rounded-xl border border-[rgba(200,170,110,0.16)] bg-[#0A0E12]/98 p-2 shadow-2xl shadow-black/40 backdrop-blur-xl sm:min-w-[28rem]">
          <DropdownPanel group={group} onNavigate={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}

export default function Navigation() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMobileSection(null);
  }, [pathname]);

  return (
    <nav className="sticky top-0 z-50 border-b border-[rgba(200,170,110,0.12)] bg-black/40 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-6 py-4 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0 text-lg font-extrabold tracking-tight text-[#C8AA6E]">
            EndOfSeasonTracker
          </Link>

          <div className="hidden items-center gap-6 text-sm lg:flex xl:gap-8">
            {navGroups.map((group) => (
              <DesktopNavItem key={group.id} group={group} />
            ))}
            <StripeDonateToggle label="Support" />
            <PageViews slug="home" />
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="text-[#C8AA6E] transition-colors hover:text-[#F0E6D2] lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              {mobileOpen ? (
                <path d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {mobileOpen ? (
          <div className="mt-4 border-t border-[rgba(200,170,110,0.12)] pt-4 lg:hidden">
            <div className="flex flex-col gap-2">
              {navGroups.map((group) => {
                if (group.href) {
                  const active = isLinkActive(pathname, group.href);
                  return (
                    <Link
                      key={group.id}
                      href={group.href}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        active ? 'text-[#C8AA6E]' : 'text-[#A09B8C] hover:text-[#F0E6D2]'
                      }`}
                    >
                      {group.label}
                    </Link>
                  );
                }

                const expanded = mobileSection === group.id;
                const active = isGroupActive(pathname, group);

                return (
                  <div key={group.id} className="rounded-lg border border-[rgba(200,170,110,0.08)]">
                    <button
                      type="button"
                      onClick={() => setMobileSection(expanded ? null : group.id)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-sm font-semibold ${
                        active ? 'text-[#C8AA6E]' : 'text-[#A09B8C]'
                      }`}
                    >
                      {group.label}
                      <svg
                        className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                    {expanded ? (
                      <div className="border-t border-[rgba(200,170,110,0.08)] px-1 py-2">
                        <DropdownPanel group={group} onNavigate={() => setMobileOpen(false)} />
                      </div>
                    ) : null}
                  </div>
                );
              })}

              <div className="mt-2 flex items-center justify-between gap-3 px-3">
                <StripeDonateToggle label="Support" />
                <PageViews slug="home" />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
