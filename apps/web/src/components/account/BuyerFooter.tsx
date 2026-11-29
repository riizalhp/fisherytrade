import React from 'react';
import Link from 'next/link';
import { asLocale, site } from '../../lib/site';

export function BuyerFooter({ locale }: { locale: string }) {
  const loc = asLocale(locale);
  const isEn = loc === 'en';

  return (
    <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2 text-center sm:text-left">
          <span className="font-medium text-slate-700">
            © {new Date().getFullYear()} {site.legalName || site.name}.
          </span>
          <span className="hidden sm:inline text-slate-300">·</span>
          <span className="text-slate-500">
            {isEn ? 'B2B Buyer Workspace' : 'Portal Kerja Pembeli Bisnis'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-slate-600">
          <Link
            href={`/${loc}/faq`}
            className="hover:text-ocean-700 underline-offset-4 hover:underline transition-colors"
          >
            {isEn ? 'Buyer FAQ' : 'Bantuan & FAQ'}
          </Link>
          <span className="text-slate-300">·</span>
          <Link
            href={`/${loc}/kontak`}
            className="hover:text-ocean-700 underline-offset-4 hover:underline transition-colors"
          >
            {isEn ? 'Contact Support' : 'Kontak Layanan'}
          </Link>
          <span className="text-slate-300">·</span>
          <Link
            href={`/${loc}/cara-membeli`}
            className="hover:text-ocean-700 underline-offset-4 hover:underline transition-colors"
          >
            {isEn ? 'Order Guide' : 'Panduan Transaksi'}
          </Link>
        </div>
      </div>
    </footer>
  );
}
