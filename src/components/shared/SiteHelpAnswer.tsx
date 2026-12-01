'use client';

import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { isInternalLink, siteLinkIcon } from '@/lib/site-help';

/** An answer about the website: only its own addresses become links, and images are dropped. */
export function SiteHelpAnswer({ markdown }: { markdown: string }) {
  return (
    <div className="space-y-2 break-words [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) =>
            isInternalLink(href) ? (
              <Link
                href={href}
                className="group my-1 inline-flex max-w-full items-center gap-2 rounded-full bg-primary-container py-1.5 pl-3 pr-2.5 align-middle text-sm font-semibold text-primary-on-container no-underline transition-opacity hover:opacity-85"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">{siteLinkIcon(href)}</span>
                <span className="min-w-0 truncate">{children}</span>
                <span aria-hidden="true" className="material-symbols-outlined text-[16px] transition-transform group-hover:translate-x-0.5">
                  arrow_forward
                </span>
              </Link>
            ) : (
              <span>{children}</span>
            ),
          img: () => null,
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
