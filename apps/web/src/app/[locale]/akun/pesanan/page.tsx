import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../../../lib/site';
import { formatDateTime, formatIdr } from '../../../../lib/format';
import { getAuthedApi } from '../../../../trpc/server';
import { requireUser } from '../../../../server/require-user';
import { Notice } from '../../../../components/PageShell';

export default async function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  await requireUser(loc, href(loc, '/akun/pesanan'));

  const loadOrders = async () => {
    try {
      return await (await getAuthedApi()).order.list();
    } catch (error) {
      console.error('Gagal memuat pesanan:', error);
      return null;
    }
  };

  const [t, tc, orders] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'Account' }),
    getTranslations({ locale: loc, namespace: 'Common' }),
    loadOrders(),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{t('ordersTitle')}</h1>
      {!orders ? (
        <div className="mt-4"><Notice tone="warning">{tc('loadError')}</Notice></div>
      ) : orders.length === 0 ? (
        <p className="mt-4 text-slate-600">{t('ordersEmpty')}</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">{t('orderNumber')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('orderDate')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('orderProgress')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('orderTotal')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3">
                    <Link href={href(loc, `/akun/pesanan/${o.id}`)} className="font-mono font-medium text-slate-900 underline-offset-4 hover:underline">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-600">{formatDateTime(o.lockedAt, loc)}</td>
                  <td className="px-4 py-3">{t(`order${o.status}`)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatIdr(o.totalAmount, loc)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
