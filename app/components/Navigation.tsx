'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navigation() {
  const pathname = usePathname();
  
  const isActive = (path: string) => pathname === path;
  
  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-black/40 border-b border-[rgba(200,170,110,0.12)]">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-4">
        <div className="flex justify-between items-center">
          <Link href="/" className="text-lg font-extrabold tracking-tight text-[#C8AA6E]">
            LoL Season Timer
          </Link>
          <div className="flex gap-8 text-sm">
            <Link 
              href="/" 
              className={`font-semibold transition-colors ${
                isActive('/') 
                  ? 'text-[#C8AA6E]' 
                  : 'text-[#A09B8C] hover:text-[#F0E6D2]'
              }`}
            >
              Home
            </Link>
            <Link 
              href="/news" 
              className={`font-semibold transition-colors ${
                isActive('/news') 
                  ? 'text-[#C8AA6E]' 
                  : 'text-[#A09B8C] hover:text-[#F0E6D2]'
              }`}
            >
              News
            </Link>
            <Link 
              href="/about" 
              className={`font-semibold transition-colors ${
                isActive('/about') 
                  ? 'text-[#C8AA6E]' 
                  : 'text-[#A09B8C] hover:text-[#F0E6D2]'
              }`}
            >
              About
            </Link>
            <Link 
              href="/contact" 
              className={`font-semibold transition-colors ${
                isActive('/contact') 
                  ? 'text-[#C8AA6E]' 
                  : 'text-[#A09B8C] hover:text-[#F0E6D2]'
              }`}
            >
              Contact
            </Link>
            <Link 
              href="/privacy" 
              className={`font-semibold transition-colors ${
                isActive('/privacy') 
                  ? 'text-[#C8AA6E]' 
                  : 'text-[#A09B8C] hover:text-[#F0E6D2]'
              }`}
            >
              Privacy
            </Link>
            <Link 
              href="/embed/config" 
              className={`font-semibold transition-colors ${
                isActive('/embed/config') 
                  ? 'text-[#C8AA6E]' 
                  : 'text-[#A09B8C] hover:text-[#F0E6D2]'
              }`}
            >
              Embed
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
