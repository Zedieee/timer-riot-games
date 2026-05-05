'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import StripeDonateToggle from './StripeDonateToggle';
import PageViews from './PageViews';

export default function Navigation() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  
  const isActive = (path: string) => pathname === path;
  
  const links = [
    { href: '/', label: 'Home' },
    { href: '/tft', label: 'TFT Timer' },
    { href: '/news', label: 'News' },
    { href: '/tools', label: 'Tools' },
    { href: '/guides', label: 'Guides' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
    { href: '/privacy', label: 'Privacy' },
    { href: '/terms', label: 'Terms' },
    { href: '/embed/config', label: 'Embed' },
  ];
  
  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-black/40 border-b border-[rgba(200,170,110,0.12)]">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-4">
        <div className="flex justify-between items-center">
          <Link href="/" className="text-lg font-extrabold tracking-tight text-[#C8AA6E]">
            EndOfSeasonTracker
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex gap-8 items-center text-sm">
            {links.map((link) => (
              <Link 
                key={link.href}
                href={link.href}
                className={`font-semibold transition-colors ${
                  isActive(link.href) 
                    ? 'text-[#C8AA6E]' 
                    : 'text-[#A09B8C] hover:text-[#F0E6D2]'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <StripeDonateToggle label="Support" />
            <PageViews slug="home" />
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden text-[#C8AA6E] hover:text-[#F0E6D2] transition-colors"
            aria-label="Toggle menu"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              {isOpen ? (
                <path d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-[rgba(200,170,110,0.12)] pt-4">
            <div className="flex flex-col gap-4">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className={`font-semibold transition-colors text-sm ${
                    isActive(link.href)
                      ? 'text-[#C8AA6E]'
                      : 'text-[#A09B8C] hover:text-[#F0E6D2]'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-2 flex items-center justify-between gap-3">
                <StripeDonateToggle label="Support" />
                <PageViews slug="home" />
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
