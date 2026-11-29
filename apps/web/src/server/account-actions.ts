'use server';

import { redirect } from 'next/navigation';
import { api, getAuthedApi, getSession } from '../trpc/server';
import { asLocale, href } from '../lib/site';
import { isCountryCode } from '../lib/countries';

const MAX_MESSAGE = 4000;

function str(formData: FormData, key: string, max = 500) {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

async function ensureSignedIn(locale: ReturnType<typeof asLocale>, nextPath: string) {
  const session = await getSession();
  if (!session?.user) redirect(`${href(locale, '/masuk')}?next=${encodeURIComponent(nextPath)}`);
  return session;
}

/** Membuka (atau melanjutkan) percakapan untuk produk + gudang, lalu mengirim pesan pertama. */
export async function startNegotiationAction(formData: FormData) {
  const locale = asLocale(str(formData, 'locale'));
  const slug = str(formData, 'produk', 200);
  const warehouseCode = str(formData, 'gudang', 40).toUpperCase();
  const message = str(formData, 'message', MAX_MESSAGE);
  const back = `${href(locale, '/akun/negosiasi/mulai')}?produk=${encodeURIComponent(slug)}${
    warehouseCode ? `&gudang=${encodeURIComponent(warehouseCode)}` : ''
  }`;
  await ensureSignedIn(locale, back);

  let conversationId: string;
  try {
    // ID produk dan gudang diambil dari server berdasarkan slug/kode, bukan dari isian form.
    const product = await api.product.bySlug({ slug });
    if (!product.isActive) redirect(`${back}&error=produk`);
    const warehouseId = warehouseCode
      ? product.stocks.find((s) => s.warehouse.code === warehouseCode)?.warehouse.id
      : undefined;

    const caller = await getAuthedApi();
    const conv = await caller.conversation.createOrGet({ productId: product.id, warehouseId });
    if (message) await caller.conversation.sendTextMessage({ conversationId: conv.id, content: message });
    conversationId = conv.id;
  } catch (error) {
    if (isRedirect(error)) throw error;
    console.error('Gagal memulai negosiasi:', error);
    redirect(`${back}&error=gagal`);
  }

  redirect(href(locale, `/akun/negosiasi/${conversationId}`));
}

export async function sendMessageAction(formData: FormData) {
  const locale = asLocale(str(formData, 'locale'));
  const conversationId = str(formData, 'conversationId', 64);
  const content = str(formData, 'content', MAX_MESSAGE);
  const thread = href(locale, `/akun/negosiasi/${conversationId}`);
  await ensureSignedIn(locale, thread);
  if (!content) redirect(`${thread}?error=kosong#tulis`);

  try {
    const caller = await getAuthedApi();
    await caller.conversation.sendTextMessage({ conversationId, content });
  } catch (error) {
    console.error('Gagal mengirim pesan:', error);
    redirect(`${thread}?error=kirim#tulis`);
  }
  redirect(`${thread}#akhir`);
}

export async function acceptOfferAction(formData: FormData) {
  const locale = asLocale(str(formData, 'locale'));
  const conversationId = str(formData, 'conversationId', 64);
  const messageId = str(formData, 'messageId', 64);
  const thread = href(locale, `/akun/negosiasi/${conversationId}`);
  await ensureSignedIn(locale, thread);

  let orderId: string;
  try {
    const caller = await getAuthedApi();
    const order = await caller.conversation.acceptOfferCard({ messageId });
    orderId = order.id;
  } catch (error) {
    console.error('Gagal menerima penawaran:', error);
    redirect(`${thread}?error=penawaran`);
  }
  redirect(href(locale, `/akun/pesanan/${orderId}`));
}

export async function saveCompanyAction(formData: FormData) {
  const locale = asLocale(str(formData, 'locale'));
  const page = href(locale, '/akun/profil');
  await ensureSignedIn(locale, page);

  const name = str(formData, 'name', 160);
  const country = str(formData, 'country', 2).toUpperCase();
  if (name.length < 2) redirect(`${page}?error=nama`);
  if (!isCountryCode(country)) redirect(`${page}?error=negara`);

  try {
    const caller = await getAuthedApi();
    await caller.account.saveCompany({
      name,
      country,
      businessType: str(formData, 'businessType', 80) || undefined,
      phone: str(formData, 'phone', 40) || undefined,
      address: str(formData, 'address', 500) || undefined,
    });
  } catch (error) {
    console.error('Gagal menyimpan perusahaan:', error);
    redirect(`${page}?error=gagal`);
  }
  redirect(`${page}?tersimpan=1`);
}

function isRedirect(error: unknown) {
  return typeof (error as { digest?: unknown })?.digest === 'string' && String((error as { digest: string }).digest).startsWith('NEXT_REDIRECT');
}
