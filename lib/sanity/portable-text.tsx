'use client';

import { PortableText, type PortableTextComponents } from '@portabletext/react';
import type { PortableTextBlock } from '@portabletext/types';
import Link from 'next/link';

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => (
      <p className="text-site-muted leading-relaxed mb-6 text-base">{children}</p>
    ),
    h2: ({ children }) => (
      <h2 className="text-site-text text-2xl sm:text-3xl font-bold mt-10 mb-4 tracking-tight">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-site-text text-xl font-bold mt-8 mb-3 tracking-tight">{children}</h3>
    ),
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-site-accent pl-5 my-8 text-site-text italic">
        {children}
      </blockquote>
    ),
    // Fallback for legacy blocks saved with style:"bullet" or style:"number"
    // (the AI used to emit those instead of the correct listItem structure).
    bullet: ({ children }) => (
      <li className="text-site-muted leading-relaxed ml-6 list-disc">{children}</li>
    ),
    number: ({ children }) => (
      <li className="text-site-muted leading-relaxed ml-6 list-decimal">{children}</li>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="list-disc pl-6 mb-6 space-y-2 text-site-muted">{children}</ul>
    ),
    number: ({ children }) => (
      <ol className="list-decimal pl-6 mb-6 space-y-2 text-site-muted">{children}</ol>
    ),
  },
  listItem: {
    bullet: ({ children }) => <li className="leading-relaxed">{children}</li>,
    number: ({ children }) => <li className="leading-relaxed">{children}</li>,
  },
  marks: {
    strong: ({ children }) => (
      <strong className="text-site-text font-semibold">{children}</strong>
    ),
    em: ({ children }) => <em className="text-site-accent not-italic">{children}</em>,
    link: ({ value, children }) => {
      const href = value?.href || '#';
      const isExternal = href.startsWith('http');

      if (isExternal) {
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-site-accent hover:text-site-info underline underline-offset-2"
          >
            {children}
          </a>
        );
      }

      return (
        <Link href={href} className="text-site-accent hover:text-site-info underline underline-offset-2">
          {children}
        </Link>
      );
    },
  },
};

interface ArticlePortableTextProps {
  value: PortableTextBlock[];
}

export default function ArticlePortableText({ value }: ArticlePortableTextProps) {
  return <PortableText value={value} components={components} />;
}
