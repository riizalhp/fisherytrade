'use server';

import { revalidatePath } from 'next/cache';
import type { LandingPageDocument, UpdateSiteProfileInput } from '@fisherytrade/api';
import { api } from '@/trpc/server';

async function translateIdToEn(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return '';

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=en&dt=t&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Layanan terjemahan mengembalikan status ${res.status}`);
  }

  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Format respons terjemahan tidak dikenali');
  }

  const translated = (data[0] as Array<unknown>)
    .map((segment) => (Array.isArray(segment) && typeof segment[0] === 'string' ? segment[0] : ''))
    .join('')
    .trim();

  return translated || trimmed;
}

export async function translateTextsAction(items: Array<{ key: string; text: string }>) {
  try {
    const entries = await Promise.all(
      items.map(async (item) => [item.key, await translateIdToEn(item.text)] as const)
    );
    return {
      success: true as const,
      translated: Object.fromEntries(entries),
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Gagal menerjemahkan teks ke bahasa Inggris.';
    return { success: false as const, error: message };
  }
}

export async function saveLandingDraftAction(document: LandingPageDocument) {
  try {
    const data = await api.landingPage.saveDraft({ document });
    revalidatePath('/landing-page');
    revalidatePath('/company-hero');
    return { success: true as const, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan draft landing page.';
    return { success: false as const, error: message };
  }
}

export async function discardLandingDraftAction() {
  try {
    const data = await api.landingPage.discardDraft();
    revalidatePath('/landing-page');
    revalidatePath('/company-hero');
    return { success: true as const, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membatalkan draft.';
    return { success: false as const, error: message };
  }
}

export async function publishLandingPageAction(
  document: LandingPageDocument,
  expectedVersion?: number
) {
  try {
    const data = await api.landingPage.publish({ document, expectedVersion });
    revalidatePath('/landing-page');
    revalidatePath('/company-hero');
    return { success: true as const, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menerbitkan landing page.';
    return { success: false as const, error: message };
  }
}

export async function updateSiteProfileAction(input: UpdateSiteProfileInput) {
  try {
    const siteProfile = await api.landingPage.updateSiteProfile(input);
    revalidatePath('/landing-page');
    revalidatePath('/company-hero');
    return { success: true as const, siteProfile };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan profil kontak situs.';
    return { success: false as const, error: message };
  }
}

export async function createLandingPreviewTokenAction() {
  try {
    const res = await api.landingPage.createPreviewToken();
    return { success: true as const, token: res.token };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membuat token pratinjau.';
    return { success: false as const, error: message };
  }
}
