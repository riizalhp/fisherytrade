import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../../../lib/site';
import { formatIdr } from '../../../../lib/format';
import { getAuthedApi } from '../../../../trpc/server';
import { requireUser } from '../../../../server/require-user';
import { Notice } from '../../../../components/PageShell';

export default async function InvoicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  await requireUser(loc, href(loc, '/akun/invoice'));

  // Tidak ada endpoint daftar invoice untuk buyer; ringkasan invoice ikut di daftar order.
  const loadInvoices = async (): Promise<
    Array<{ id: string; invoiceNumber: string; status: string; totalAmount: number; orderNumber: string }> | null
  > => {
    try {
      const orders = await (await getAuthedApi()).order.list();
      return orders
        .filter((o) => o.invoice)
        .map((o) => ({
          id: o.invoice!.id,
          invoiceNumber: o.invoice!.invoiceNumber,
          status: o.invoice!.status,
          totalAmount: o.invoice!.totalAmount,
          orderNumber: o.orderNumber,
        }));
    } catch (error) {
      console.error('Gagal memuat invoice:', error);
      return null;
    }
  };

  const [t, tc, rows] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'Account' }),
    getTranslations({ locale: loc, namespace: 'Common' }),
    loadInvoices(),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{t('invoicesTitle')}</h1>
      {!rows ? (
        <div className="mt-4"><Notice tone="warning">{tc('loadError')}</Notice></div>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-slate-600">{t('invoicesEmpty')}</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">{t('invoiceNumber')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('orderNumber')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('orderProgress')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('invoiceTotal')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <Link href={href(loc, `/akun/invoice/${r.id}`)} className="font-mono font-medium text-slate-900 underline-offset-4 hover:underline">
                      {r.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{r.orderNumber}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${r.status === 'PAID' ? 'bg-emerald-50 text-emerald-900' : r.status === 'UNPAID' ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>
                      {t(`invoice${r.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatIdr(r.totalAmount, loc)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
