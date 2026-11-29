import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../../../../lib/site';
import { formatDateTime, formatIdr } from '../../../../../lib/format';
import { getAuthedApi } from '../../../../../trpc/server';
import { requireUser } from '../../../../../server/require-user';
import { Notice } from '../../../../../components/PageShell';

export default async function InvoiceDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const loc = asLocale(locale);
  await requireUser(loc, href(loc, `/akun/invoice/${id}`));
  const t = await getTranslations({ locale: loc, namespace: 'Account' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  let invoice: any = null;
  let failed = false;
  try {
    invoice = await (await getAuthedApi()).invoice.getById({ id });
  } catch (err: any) {
    if (err?.code !== 'NOT_FOUND' && err?.code !== 'FORBIDDEN') {
      failed = true;
      console.error('Gagal memuat invoice:', err);
    }
  }

  const back = (
    <Link href={href(loc, '/akun/invoice')} className="text-sm text-ocean-700 underline underline-offset-4">
      {t('invoiceBack')}
    </Link>
  );
  if (!invoice) {
    return (
      <div className="space-y-4">
        {back}
        <Notice tone="warning">{failed ? tc('loadError') : t('notFound')}</Notice>
      </div>
    );
  }

  const unpaid = invoice.status === 'UNPAID';

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        {back}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-bold text-slate-900">{invoice.invoiceNumber}</h1>
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${invoice.status === 'PAID' ? 'bg-emerald-50 text-emerald-900' : unpaid ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>
            {t(`invoice${invoice.status}`)}
          </span>
        </div>
        <p className="text-sm text-slate-600">
          {t('orderNumber')}:{' '}
          <Link href={href(loc, `/akun/pesanan/${invoice.orderId}`)} className="font-mono underline underline-offset-4">
            {invoice.order.orderNumber}
          </Link>
        </p>
      </div>

      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
        {[
          [t('invoiceAmount'), formatIdr(invoice.amount, loc)],
          [t('invoiceUniqueCode'), String(invoice.uniqueCode)],
          [t('invoiceMethod'), t(`method${invoice.paymentMethod}`)],
          ...(invoice.dueAt ? [[t('invoiceDue'), formatDateTime(invoice.dueAt, loc)]] : []),
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-medium tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 bg-slate-50 px-4 py-3">
          <dt className="font-semibold text-slate-900">{t('invoiceTotal')}</dt>
          <dd className="text-lg font-bold tabular-nums text-slate-900">{formatIdr(invoice.totalAmount, loc)}</dd>
        </div>
      </dl>

      {unpaid && <Notice>{t('payInstruction')}</Notice>}

      <section aria-labelledby="bukti">
        <h2 id="bukti" className="text-lg font-semibold text-slate-900">{t('proofsTitle')}</h2>
        {invoice.paymentProofs.length === 0 ? (
          <p className="mt-2 text-slate-600">{t('proofsEmpty')}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {invoice.paymentProofs.map((p: any) => (
              <li key={p.id} className="rounded-lg border border-slate-200 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="tabular-nums text-slate-600">{formatDateTime(p.createdAt, loc)}</span>
                  <span className="font-medium">{t(`proof${p.status}`)}</span>
                </div>
                {p.status === 'REJECTED' && p.rejectionReason && (
                  <p className="mt-1 text-red-800">{t('proofReason', { reason: p.rejectionReason })}</p>
                )}
              </li>
            ))}
          </ul>
        )}
        {unpaid && (
          <div className="mt-4">
            <Notice tone="warning">{t('proofUploadPending')}</Notice>
          </div>
        )}
      </section>

      {invoice.order.conversationId && (
        <Link href={href(loc, `/akun/negosiasi/${invoice.order.conversationId}`)} className="inline-flex min-h-11 items-center rounded-md border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">
          {t('openChat')}
        </Link>
      )}
    </div>
  );
}
