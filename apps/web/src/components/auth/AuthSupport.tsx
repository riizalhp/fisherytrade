import React from 'react';
import { getTranslations } from 'next-intl/server';
import { MessageCircle } from 'lucide-react';
import { asLocale, formatPhone, site, whatsappUrl } from '../../lib/site';
import { getCompanyHero } from '../../server/company-hero';

/**
 * Jalur bantuan di halaman masuk/daftar. Pembeli B2B yang gagal masuk butuh
 * kontak manusia, bukan hanya tautan lupa kata sandi.
 */
export async function AuthSupport({ locale }: { locale: string }) {
  const [t, heroData] = await Promise.all([
    getTranslations({ locale: asLocale(locale), namespace: 'Auth' }),
    getCompanyHero(),
  ]);
  const waNumber = heroData.settings.whatsappNumber || site.whatsapp;

  return (
    <div className="flex items-center justify-between gap-3 rounded-[10px] border border-slate-200 bg-slate-50/80 px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-800">{t('supportTitle')}</p>
        <p className="mt-0.5 truncate text-[11px] text-slate-500">
          {formatPhone(waNumber)} · {t('supportHours')}
        </p>
      </div>
      <a
        href={whatsappUrl(t('supportMessage'), waNumber)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        WhatsApp
      </a>
    </div>
  );
}
