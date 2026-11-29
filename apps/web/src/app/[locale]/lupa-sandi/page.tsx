import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { prisma } from '@fisherytrade/db';
import { asLocale, href } from '../../../lib/site';
import { getSession } from '../../../trpc/server';
import {
  ForgotPasswordForm,
  ResetPasswordForm,
  InvalidTokenNotice,
} from '../../../components/auth/AuthForms';
import { AuthSplitShell } from '../../../components/auth/AuthSplitShell';

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { token } = await searchParams;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return {
    title: token ? t('resetTitle') : t('forgotTitle'),
    robots: { index: false, follow: false },
  };
}

export default async function ForgotPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const { token, error } = await searchParams;

  // Jika sudah masuk, arahkan langsung ke akun buyer
  const session = await getSession();
  if (session?.user) redirect(href(loc, '/akun'));

  const t = await getTranslations({ locale: loc, namespace: 'Auth' });

  // Validasi token jika ada di query
  let isTokenValid = Boolean(token);
  if (token) {
    if (error === 'INVALID_TOKEN') {
      isTokenValid = false;
    } else {
      try {
        const verification = await prisma.verification.findFirst({
          where: {
            identifier: `reset-password:${token}`,
            expiresAt: { gt: new Date() },
          },
        });
        if (!verification) {
          isTokenValid = false;
        }
      } catch (err) {
        console.warn('Gagal memverifikasi token reset kata sandi:', err);
      }
    }
  }

  const isResetMode = Boolean(token && isTokenValid);
  const isInvalidTokenMode = Boolean(error === 'INVALID_TOKEN' || (token && !isTokenValid));

  return (
    <AuthSplitShell locale={loc} maxWidth="sm">
      {!isInvalidTokenMode && (
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-pretty">
            {isResetMode ? t('resetPasswordTitle') : t('forgotTitle')}
          </h1>
          <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-slate-500 text-pretty">
            {isResetMode ? t('resetPasswordSubtitle') : t('forgotSubtitle')}
          </p>
        </div>
      )}

      {isInvalidTokenMode ? (
        <InvalidTokenNotice locale={loc} />
      ) : isResetMode ? (
        <ResetPasswordForm locale={loc} token={token!} />
      ) : (
        <ForgotPasswordForm locale={loc} />
      )}
    </AuthSplitShell>
  );
}
