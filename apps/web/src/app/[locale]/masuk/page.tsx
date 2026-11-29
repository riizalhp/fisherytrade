import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { asLocale, href, safeNextPath } from '../../../lib/site';
import { getSession } from '../../../trpc/server';
import { LoginForm } from '../../../components/auth/AuthForms';
import { AuthSplitShell } from '../../../components/auth/AuthSplitShell';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: t('loginTitle'), robots: { index: false, follow: false } };
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const { next } = await searchParams;
  const nextPath = safeNextPath(next, '');

  const session = await getSession();
  if (session?.user) redirect(nextPath || href(loc, '/akun'));

  const t = await getTranslations({ locale: loc, namespace: 'Auth' });

  return (
    <AuthSplitShell locale={loc} maxWidth="sm">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-pretty">
          {t('loginTitle')}
        </h1>
        <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-slate-500 text-pretty">
          {t('loginIntro')}
        </p>
      </div>

      <LoginForm locale={loc} next={nextPath} />
    </AuthSplitShell>
  );
}
