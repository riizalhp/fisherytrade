import React from 'react';
import Link from 'next/link';
import { absoluteUrl } from '../lib/site';
import { JsonLd } from './JsonLd';

export interface Crumb {
  label: string;
  href: string;
}

/** Breadcrumb dengan schema BreadcrumbList. Item terakhir adalah halaman saat ini. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {items.map((item, i) => {
            const last = i === items.length - 1;
            return (
              <li key={item.href} className="flex items-center gap-2">
                {last ? (
                  <span aria-current="page" className="inline-flex min-h-11 sm:min-h-0 items-center py-2 sm:py-0 font-medium text-slate-900">
                    {item.label}
                  </span>
                ) : (
                  <>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-11 sm:min-h-0 items-center py-2 sm:py-0 underline-offset-4 hover:text-slate-900 hover:underline"
                    >
                      {item.label}
                    </Link>
                    <span aria-hidden="true" className="text-slate-400">/</span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: items.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: item.label,
            item: absoluteUrl(item.href),
          })),
        }}
      />
    </>
  );
}
