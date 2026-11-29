'use server';

import { api } from '@/trpc/server';

export interface IssueInvoiceInput {
  orderId: string;
  paymentMethod?: 'QRIS_STATIC' | 'BANK_TRANSFER';
  dueDays?: number;
  notes?: string;
}

export async function issueInvoiceAction(input: IssueInvoiceInput) {
  try {
    const invoice = await api.invoice.issue({
      orderId: input.orderId,
      paymentMethod: input.paymentMethod || 'BANK_TRANSFER',
      dueDays: input.dueDays ?? 3,
      notes: input.notes,
    });
    return { success: true, invoice };
  } catch (err: any) {
    console.error('Failed to issue invoice in DB:', err);
    return {
      success: false,
      error: err?.message || 'Gagal menerbitkan invoice di server database.',
    };
  }
}

export async function verifyPaymentProofAction(proofId: string) {
  try {
    const result = await api.invoice.verifyProof({ proofId });
    return { success: true, result };
  } catch (err: any) {
    console.error('Failed to verify proof in DB:', err);
    return {
      success: false,
      error: err?.message || 'Gagal memverifikasi bukti bayar.',
    };
  }
}

export async function rejectPaymentProofAction(proofId: string, reason: string) {
  try {
    const result = await api.invoice.rejectProof({ proofId, reason });
    return { success: true, result };
  } catch (err: any) {
    console.error('Failed to reject proof in DB:', err);
    return {
      success: false,
      error: err?.message || 'Gagal menolak bukti bayar.',
    };
  }
}
