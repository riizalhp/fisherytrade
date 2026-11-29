import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { asLocale } from '../../../lib/site';
import { getAuthedApi, getSession } from '../../../trpc/server';
import { Container } from '../../../components/PageShell';
import { AccountNav } from '../../../components/account/AccountNav';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: { default: t('accountTitle'), template: `%s | ${t('accountTitle')}` }, robots: { index: false, follow: false } };
}

export default async function AccountLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const session = await getSession();

  let user: { name: string; company: string | null } | null = null;
  if (session?.user) {
    try {
      const me = await (await getAuthedApi()).account.me();
      user = { name: session.user.name || session.user.email, company: me?.company?.name ?? null };
    } catch {
      user = { name: session.user.name || session.user.email, company: null };
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full bg-slate-50/70 py-3 sm:py-8 min-h-[calc(100vh-4rem)]">
      <Container className="w-full min-w-0 max-w-7xl px-3 sm:px-6 lg:px-8">
        {session?.user ? (
          <div className="w-full min-w-0 max-w-full flex flex-col lg:grid lg:grid-cols-[16rem_1fr] gap-3 sm:gap-6 items-start">
            <AccountNav locale={loc} user={user} />
            <div className="w-full min-w-0 max-w-full bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-6 lg:p-7 shadow-xs">
              {children}
            </div>
          </div>
        ) : (
          <div className="w-full min-w-0 max-w-full bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-6 lg:p-7 shadow-xs">
            {children}
          </div>
        )}
      </Container>
    </div>
  );
}
