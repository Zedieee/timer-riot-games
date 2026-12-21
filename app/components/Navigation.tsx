'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SiteThemeSwitch } from './SiteTheme';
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
  /** Highlight group on SEO timer pages not listed in the menu */
  activePathPrefixes?: string[];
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
        ],
      },
      {
        title: 'Teamfight Tactics',
        links: [
          { href: '/tft', label: 'TFT Timer', description: 'Current set countdown' },
        ],
      },
    ],
    activePathPrefixes: ['/lol-', '/tft', '/rank-rush'],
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
      { href: '/lp-cutoff/na/challenger', label: 'LP Cutoff', description: 'Challenger & GM cutoff by server' },
      { href: '/tft-lp-cutoff/na/challenger', label: 'TFT LP Cutoff', description: 'TFT Challenger & GM by server' },
      { href: '/lol-decay-calculator', label: 'LoL Decay Calculator' },
      { href: '/tft-decay-calculator', label: 'TFT Decay Calculator' },
      { href: '/tools/rank-calculator', label: 'Rank Climb Calculator' },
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
  if (group.activePathPrefixes?.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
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
            <p className="px-3 pb-2 text-xs font-medium text-site-dim">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={onNavigate}
                    className="block rounded-lg px-3 py-2 transition-colors hover:bg-site-contrast/5"
                  >
                    <span className="block text-sm font-medium text-site-text">{link.label}</span>
                    {link.description ? (
                      <span className="mt-0.5 block text-xs text-site-muted">{link.description}</span>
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
            className="block rounded-lg px-3 py-2 transition-colors hover:bg-site-contrast/5"
          >
            <span className="block text-sm font-medium text-site-text">{link.label}</span>
            {link.description ? (
              <span className="mt-0.5 block text-xs text-site-muted">{link.description}</span>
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
        className={`text-sm font-medium transition-colors ${
          active
            ? 'text-site-text underline decoration-site-accent decoration-2 underline-offset-[10px]'
            : 'text-site-muted hover:text-site-text'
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
        className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
          active
            ? 'text-site-text underline decoration-site-accent decoration-2 underline-offset-[10px]'
            : 'text-site-muted hover:text-site-text'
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
        <div className="absolute left-0 top-[calc(100%+0.75rem)] z-50 min-w-[18rem] rounded-2xl border border-site-contrast/10 bg-site-surface p-2 shadow-2xl shadow-black/50 sm:min-w-[28rem]">
          <DropdownPanel group={group} onNavigate={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}

export default function Navigation() {
  const pathname = usePathname();
  return <NavigationForPath key={pathname} pathname={pathname} />;
}

function NavigationForPath({ pathname }: { pathname: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>(null);

  return (
    <nav aria-label="Main navigation" className="sticky top-0 z-50 border-b border-site-contrast/10 bg-site-canvas/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-3 py-4 min-[390px]:px-5 sm:px-8">
        <div className="flex items-center justify-between gap-1 sm:gap-4">
          <Link href="/" className="font-display text-[clamp(1.35rem,6.6vw,1.7rem)] italic leading-none text-site-text">
            End of Season
          </Link>

          <div className="hidden items-center gap-6 text-sm lg:flex xl:gap-8">
            {navGroups.map((group) => (
              <DesktopNavItem key={group.id} group={group} />
            ))}
            <StripeDonateToggle label="Support" />
            <PageViews slug="home" />
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <SiteThemeSwitch />
            <button
              type="button"
              onClick={() => setMobileOpen((value) => !value)}
              className="grid size-11 place-items-center text-site-text transition-colors hover:text-site-accent lg:hidden"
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
        </div>

        {mobileOpen ? (
          <div className="mt-4 border-t border-site-contrast/10 pt-4 lg:hidden">
            <div className="flex flex-col gap-2">
              {navGroups.map((group) => {
                if (group.href) {
                  const active = isLinkActive(pathname, group.href);
                  return (
                    <Link
                      key={group.id}
                      href={group.href}
                      className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        active ? 'text-site-accent' : 'text-site-muted hover:text-site-text'
                      }`}
                    >
                      {group.label}
                    </Link>
                  );
                }

                const expanded = mobileSection === group.id;
                const active = isGroupActive(pathname, group);

                return (
                  <div key={group.id} className="rounded-xl border border-site-contrast/10">
                    <button
                      type="button"
                      onClick={() => setMobileSection(expanded ? null : group.id)}
                      aria-expanded={expanded}
                      className={`flex w-full items-center justify-between px-3 py-2 text-sm font-medium ${
                        active ? 'text-site-accent' : 'text-site-muted'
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
                      <div className="border-t border-site-contrast/10 bg-site-surface px-1 py-2">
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
