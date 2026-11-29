import React from 'react';
import { JsonLd } from './JsonLd';

export interface FaqItem {
  q: string;
  a: string;
}

/** Daftar tanya jawab yang bisa dibuka satu per satu, dengan schema FAQPage opsional. */
export function FaqList({ items, withSchema = true }: { items: FaqItem[]; withSchema?: boolean }) {
  return (
    <>
      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {items.map((item) => (
          <details key={item.q} className="group transition-colors">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-semibold text-brand-navy transition-colors hover:bg-slate-50/80 focus-visible:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
              <h3 className="text-base font-semibold text-brand-navy transition-colors group-hover:text-brand-teal text-balance">
                {item.q}
              </h3>
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-brand-teal transition-all duration-200 group-hover:bg-brand-tint group-open:rotate-45"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                >
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </span>
            </summary>
            <div className="px-5 pb-5 pt-1">
              <p className="max-w-[65ch] text-base leading-relaxed text-brand-mutedText text-pretty">
                {item.a}
              </p>
            </div>
          </details>
        ))}
      </div>
      {withSchema && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: items.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a },
            })),
          }}
        />
      )}
    </>
  );
}
