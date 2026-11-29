import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CheckIcon } from '@fisherytrade/ui/icons';
import { asLocale, href } from '../../../../../lib/site';
import { formatDateTime, formatIdr, formatKg } from '../../../../../lib/format';
import { getAuthedApi } from '../../../../../trpc/server';
import { requireUser } from '../../../../../server/require-user';
import { Notice } from '../../../../../components/PageShell';

const FLOW = ['DRAFT', 'AWAITING_PAYMENT', 'PAID', 'PREPARING', 'SHIPPED', 'COMPLETED'] as const;

export default async function OrderDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const loc = asLocale(locale);
  await requireUser(loc, href(loc, `/akun/pesanan/${id}`));
  const t = await getTranslations({ locale: loc, namespace: 'Account' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  let order: any = null;
  let failed = false;
  try {
    order = await (await getAuthedApi()).order.getById({ id });
  } catch (err: any) {
    if (err?.code !== 'NOT_FOUND' && err?.code !== 'FORBIDDEN') {
      failed = true;
      console.error('Gagal memuat pesanan:', err);
    }
  }

  const back = (
    <Link href={href(loc, '/akun/pesanan')} className="text-sm text-ocean-700 underline underline-offset-4">
      {t('orderBack')}
    </Link>
  );
  if (!order) {
    return (
      <div className="space-y-4">
        {back}
        <Notice tone="warning">{failed ? tc('loadError') : t('notFound')}</Notice>
      </div>
    );
  }

  const current = FLOW.indexOf(order.status);

  return (
    <div className="space-y-8">
      <div>
        {back}
        <h1 className="mt-3 font-mono text-2xl font-bold text-slate-900">{order.orderNumber}</h1>
        <p className="text-sm tabular-nums text-slate-600">
          {t('orderDate')}: {formatDateTime(order.lockedAt, loc)}
        </p>
      </div>

      <section aria-labelledby="status">
        <h2 id="status" className="text-lg font-semibold text-slate-900">{t('orderProgress')}</h2>
        {order.status === 'CANCELLED' ? (
          <div className="mt-3"><Notice tone="warning">{t('orderCancelled')}</Notice></div>
        ) : (
          // Tahap selesai: centang, tahap aktif: lingkaran berisi, tahap mendatang: lingkaran kosong (DESIGN.md).
          <ol className="mt-4 space-y-3">
            {FLOW.map((step, i) => {
              const done = i < current || (i === current && step === 'COMPLETED');
              const active = i === current && !done;
              return (
                <li key={step} aria-current={active ? 'step' : undefined} className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                      done ? 'border-emerald-600 bg-emerald-600 text-white' : active ? 'border-ocean-600 bg-ocean-600' : 'border-slate-300 bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {done && <CheckIcon size={14} />}
                  </span>
                  <span className={`text-sm ${active ? 'font-semibold text-slate-900' : done ? 'text-slate-700' : 'text-slate-500'}`}>
                    {t(`order${step}`)}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby="rincian">
        <h2 id="rincian" className="text-lg font-semibold text-slate-900">{t('orderItems')}</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">{t('startProduct')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('offerWarehouse')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('offerQty')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('offerPrice')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('offerTotal')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((it: any) => (
                <tr key={it.id}>
                  <td className="px-4 py-3 font-medium">{loc === 'en' ? it.product.nameEn : it.product.nameId}</td>
                  <td className="px-4 py-3 text-slate-600">{it.warehouse.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatKg(it.quantityKg, loc)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatIdr(it.pricePerKg, loc)}{tc('perKg')}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatIdr(it.subtotal, loc)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200">
                <th scope="row" colSpan={4} className="px-4 py-3 text-right font-semibold">{t('orderTotal')}</th>
                <td className="px-4 py-3 text-right font-bold tabular-nums">{formatIdr(order.totalAmount, loc)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        {order.invoice && (
          <Link href={href(loc, `/akun/invoice/${order.invoice.id}`)} className="inline-flex min-h-11 items-center rounded-md bg-ocean-600 px-4 text-sm font-semibold text-white hover:bg-ocean-700">
            {t('openInvoice')}
          </Link>
        )}
        {order.conversationId && (
          <Link href={href(loc, `/akun/negosiasi/${order.conversationId}`)} className="inline-flex min-h-11 items-center rounded-md border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            {t('openChat')}
          </Link>
        )}
      </div>
    </div>
  );
}
