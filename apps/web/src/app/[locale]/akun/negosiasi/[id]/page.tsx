import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../../../../lib/site';
import { formatDateTime, formatIdr, formatKg } from '../../../../../lib/format';
import { getAuthedApi } from '../../../../../trpc/server';
import { getProducts, getWarehouses } from '../../../../../server/catalog';
import { requireUser } from '../../../../../server/require-user';
import { acceptOfferAction, sendMessageAction } from '../../../../../server/account-actions';
import { Notice } from '../../../../../components/PageShell';
import { AutoRefresh } from '../../../../../components/account/AutoRefresh';

export default async function ThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale, id } = await params;
  const { error } = await searchParams;
  const loc = asLocale(locale);
  const session = await requireUser(loc, href(loc, `/akun/negosiasi/${id}`));
  const t = await getTranslations({ locale: loc, namespace: 'Account' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  let conv: any = null;
  let failed = false;
  try {
    conv = await (await getAuthedApi()).conversation.getById({ id });
  } catch (err: any) {
    if (err?.code !== 'NOT_FOUND' && err?.code !== 'FORBIDDEN') {
      failed = true;
      console.error('Gagal memuat percakapan:', err);
    }
  }

  const back = (
    <Link href={href(loc, '/akun')} className="text-sm text-ocean-700 underline underline-offset-4">
      {t('threadBack')}
    </Link>
  );

  if (!conv) {
    return (
      <div className="space-y-4">
        {back}
        <Notice tone="warning">{failed ? tc('loadError') : t('notFound')}</Notice>
      </div>
    );
  }

  // Nama produk/gudang di kartu penawaran bisa berbeda dari topik percakapan.
  const [products, warehouses] = await Promise.all([getProducts(), getWarehouses()]);
  const productName = (pid?: string | null) => {
    const p = products.data.find((x) => x.id === pid);
    return p ? (loc === 'en' ? p.nameEn : p.nameId) : '-';
  };
  const warehouseName = (wid?: string | null) => warehouses.data.find((w) => w.id === wid)?.name ?? '-';
  const title = (loc === 'en' ? conv.product?.nameEn : conv.product?.nameId) ?? t('generalTopic');

  const errorText =
    error === 'penawaran' ? t('errOffer') : error === 'kirim' ? t('errSend') : error === 'kosong' ? t('errEmpty') : null;

  return (
    <div className="flex min-h-[60vh] flex-col">
      <AutoRefresh />
      {back}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          {conv.warehouse && <p className="text-sm text-slate-600">{conv.warehouse.name} · {conv.warehouse.city}</p>}
        </div>
        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{t(`status${conv.status}`)}</span>
      </div>

      {errorText && (
        <div className="mt-4">
          <Notice tone="warning">{errorText}</Notice>
        </div>
      )}

      <ol className="flex-1 space-y-4 py-6" aria-live="polite">
        {conv.messages.length === 0 && <li className="text-slate-600">{t('noMessages')}</li>}
        {conv.messages.map((m: any) => {
          const mine = m.senderId === session.user.id && m.type !== 'SYSTEM';
          const who = m.type === 'SYSTEM' ? t('system') : mine ? t('you') : t('sales');
          const time = formatDateTime(m.createdAt, loc);

          if (m.type === 'SYSTEM') {
            return (
              <li key={m.id} className="mx-auto max-w-lg rounded-lg bg-slate-100 px-4 py-2 text-center text-sm text-slate-700">
                {m.content}
                <span className="mt-0.5 block text-xs text-slate-500">{time}</span>
              </li>
            );
          }

          if (m.type === 'OFFER_CARD') {
            return (
              <li key={m.id} className="max-w-lg rounded-xl border-2 border-ocean-600 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900">{t('offerTitle')}</p>
                  <span className="rounded bg-ocean-50 px-2 py-0.5 text-xs font-medium text-ocean-900">{t(`offer${m.offerStatus ?? 'PENDING'}`)}</span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <dt className="text-slate-500">{t('startProduct')}</dt>
                  <dd className="text-right font-medium">{productName(m.offerProductId)}</dd>
                  <dt className="text-slate-500">{t('offerWarehouse')}</dt>
                  <dd className="text-right font-medium">{warehouseName(m.offerWarehouseId)}</dd>
                  <dt className="text-slate-500">{t('offerQty')}</dt>
                  <dd className="text-right font-medium tabular-nums">{m.offerQuantityKg != null ? formatKg(m.offerQuantityKg, loc) : '-'}</dd>
                  <dt className="text-slate-500">{t('offerPrice')}</dt>
                  <dd className="text-right font-medium tabular-nums">{m.offerPricePerKg != null ? `${formatIdr(m.offerPricePerKg, loc)}${tc('perKg')}` : '-'}</dd>
                  <dt className="font-semibold text-slate-900">{t('offerTotal')}</dt>
                  <dd className="text-right font-bold tabular-nums text-slate-900">{m.offerTotalPrice != null ? formatIdr(m.offerTotalPrice, loc) : '-'}</dd>
                </dl>
                {m.content && <p className="mt-3 text-sm text-slate-600">{m.content}</p>}
                {m.offerStatus === 'PENDING' && (
                  <form action={acceptOfferAction} className="mt-4">
                    <input type="hidden" name="locale" value={loc} />
                    <input type="hidden" name="conversationId" value={conv.id} />
                    <input type="hidden" name="messageId" value={m.id} />
                    <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ocean-600 px-4 text-sm font-semibold text-white hover:bg-ocean-700">
                      {t('offerAccept')}
                    </button>
                    <p className="mt-2 text-xs text-slate-500">{t('offerAcceptNote')}</p>
                  </form>
                )}
                <p className="mt-2 text-xs text-slate-500">{who} · {time}</p>
              </li>
            );
          }

          return (
            <li key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-xl px-4 py-2.5 sm:max-w-lg ${mine ? 'bg-ocean-50 text-slate-900' : 'border border-slate-200 bg-white text-slate-900'}`}>
                <p className="whitespace-pre-wrap break-words text-base leading-6">{m.content}</p>
                <p className="mt-1 text-xs text-slate-500">{who} · {time}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <div id="akhir" />

      {conv.status !== 'CLOSED' && (
        <form id="tulis" action={sendMessageAction} className="sticky bottom-0 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] pt-4">
          <input type="hidden" name="locale" value={loc} />
          <input type="hidden" name="conversationId" value={conv.id} />
          <label htmlFor="thread-message" className="block text-sm font-medium text-slate-800">{t('messageLabel')}</label>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-end">
            <textarea
              id="thread-message"
              name="content"
              rows={2}
              maxLength={4000}
              required
              placeholder={t('messagePlaceholder')}
              className="min-h-12 w-full rounded-md border border-slate-300 px-3 py-2 text-base focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20"
            />
            <button type="submit" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-md bg-ocean-600 px-5 text-sm font-semibold text-white hover:bg-ocean-700">
              {t('send')}
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">{t('refreshNote')}</p>
        </form>
      )}
    </div>
  );
}
