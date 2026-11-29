import React from 'react';
import { getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../../../lib/site';
import { countryOptions } from '../../../../lib/countries';
import { CountrySelect } from '../../../../components/auth/CountrySelect';
import { getAuthedApi } from '../../../../trpc/server';
import { requireUser } from '../../../../server/require-user';
import { saveCompanyAction } from '../../../../server/account-actions';
import { Notice } from '../../../../components/PageShell';

export default async function CompanyProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tersimpan?: string; error?: string; perusahaan?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const loc = asLocale(locale);
  const session = await requireUser(loc, href(loc, '/akun/profil'));
  const t = await getTranslations({ locale: loc, namespace: 'Account' });
  const ta = await getTranslations({ locale: loc, namespace: 'Auth' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  let me: any = null;
  try {
    me = await (await getAuthedApi()).account.me();
  } catch (error) {
    console.error('Gagal memuat profil:', error);
  }
  const company = me?.company ?? null;

  const errorText =
    sp.error === 'nama' ? ta('errCompany') : sp.error === 'negara' ? ta('errCountry') : sp.error ? tc('loadError') : sp.perusahaan === 'gagal' ? ta('errCompanyAfterSignup') : null;

  const field =
    'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 text-base focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20';
  const label = 'block text-sm font-medium text-slate-800';

  return (
    <div className="max-w-2xl pb-10 sm:pb-0">
      <h1 className="text-2xl font-bold text-slate-900">{t('companyTitle')}</h1>
      <p className="mt-2 text-slate-600">{t('companyIntro')}</p>

      <div className="mt-4 space-y-3">
        {sp.tersimpan && <Notice tone="success">{t('saved')}</Notice>}
        {errorText && <Notice tone="warning">{errorText}</Notice>}
      </div>

      <p className="mt-6 text-sm text-slate-600">
        {t('accountEmail')}: <span className="font-medium text-slate-900">{session.user.email}</span>
      </p>

      <form action={saveCompanyAction} className="mt-4 space-y-5">
        <input type="hidden" name="locale" value={loc} />
        <div>
          <label htmlFor="co-name" className={label}>{t('companyName')}</label>
          <input id="co-name" name="name" required minLength={2} maxLength={160} autoComplete="organization" defaultValue={company?.name ?? ''} className={`${field} h-12`} />
        </div>
        <div>
          <label htmlFor="co-country" className={label}>{ta('country')}</label>
          <CountrySelect
            id="co-country"
            name="country"
            countries={countryOptions(loc)}
            defaultValue={company?.country ?? ''}
            required
            placeholder={ta('chooseCountry')}
            locale={loc}
          />
        </div>
        <div>
          <label htmlFor="co-type" className={label}>{t('businessType')}</label>
          <input id="co-type" name="businessType" maxLength={80} placeholder={t('businessTypePlaceholder')} defaultValue={company?.businessType ?? ''} className={`${field} h-12`} />
        </div>
        <div>
          <label htmlFor="co-phone" className={label}>{t('phone')}</label>
          <input id="co-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" defaultValue={company?.phone ?? ''} className={`${field} h-12`} />
        </div>
        <div>
          <label htmlFor="co-address" className={label}>{t('address')}</label>
          <textarea id="co-address" name="address" rows={3} maxLength={500} autoComplete="street-address" defaultValue={company?.address ?? ''} className={`${field} py-2`} />
        </div>
        <button type="submit" className="inline-flex min-h-12 w-full sm:w-auto justify-center items-center rounded-xl bg-ocean-600 px-6 text-sm sm:text-base font-semibold text-white hover:bg-ocean-700 active:scale-[0.98] transition-all">
          {t('save')}
        </button>
      </form>
    </div>
  );
}
