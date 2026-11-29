'use server';

import { api } from '@/trpc/server';
import { revalidatePath } from 'next/cache';

export interface CreateBuyerInput {
  name: string;
  country: string;
  businessType?: string;
  address?: string;
  phone?: string;
  contactName?: string;
  contactEmail?: string;
}

export interface UpdateBuyerInput {
  id: string;
  name?: string;
  country?: string;
  businessType?: string;
  address?: string;
  phone?: string;
  contactName?: string;
  contactEmail?: string;
}

function formatActionError(err: any, defaultMsg: string): string {
  const msg = typeof err?.message === 'string' ? err.message : '';
  if (
    msg.includes('Transaction already closed') ||
    msg.includes('timeout') ||
    msg.includes('expired transaction')
  ) {
    return 'Waktu transaksi database habis (timeout). Silakan periksa koneksi tunnel database dan coba lagi.';
  }
  if (
    msg.includes("Can't reach database server") ||
    msg.includes('Connection reset') ||
    msg.includes('ECONNREFUSED')
  ) {
    return 'Koneksi database terputus (tunnel SSH reset/terputus). Pastikan perintah pnpm db:tunnel berjalan.';
  }
  return msg || defaultMsg;
}

export async function createBuyerAction(input: CreateBuyerInput) {
  try {
    const buyer = await api.buyer.create({
      name: input.name,
      country: input.country || 'ID',
      businessType: input.businessType,
      address: input.address,
      phone: input.phone,
      contactName: input.contactName,
      contactEmail: input.contactEmail,
    });

    revalidatePath('/buyers');
    return { success: true, buyer };
  } catch (err: any) {
    console.error('Failed to create buyer:', err);
    return {
      success: false,
      error: formatActionError(err, 'Gagal mendaftarkan perusahaan buyer.'),
    };
  }
}

export async function updateBuyerAction(input: UpdateBuyerInput) {
  try {
    const buyer = await api.buyer.update({
      id: input.id,
      data: {
        name: input.name,
        country: input.country,
        businessType: input.businessType,
        address: input.address,
        phone: input.phone,
        contactName: input.contactName,
        contactEmail: input.contactEmail,
      },
    });

    revalidatePath('/buyers');
    return { success: true, buyer };
  } catch (err: any) {
    console.error('Failed to update buyer:', err);
    return {
      success: false,
      error: formatActionError(err, 'Gagal memperbarui data buyer.'),
    };
  }
}

export async function deleteBuyerAction(id: string) {
  try {
    const result = await api.buyer.delete({ id });
    revalidatePath('/buyers');
    return { success: true, id: result.id };
  } catch (err: any) {
    console.error('Failed to delete buyer:', err);
    return {
      success: false,
      error: formatActionError(err, 'Gagal menghapus data buyer.'),
    };
  }
}
