'use server';

import { api } from '@/trpc/server';
import type { CompanyHeroDraft, CompanyHeroDraftSlide } from '@fisherytrade/api';
import { revalidatePath } from 'next/cache';

export interface CompanyHeroSettingsInput {
  titleId: string;
  titleEn: string;
  subtitleId: string;
  subtitleEn: string;
  showPrimaryBtn: boolean;
  primaryBtnLabelId: string;
  primaryBtnLabelEn: string;
  primaryBtnUrl: string;
  showSecondaryBtn: boolean;
  secondaryBtnLabelId: string;
  secondaryBtnLabelEn: string;
  secondaryBtnUrl: string;
  slideIntervalSec: number;
  maxActiveSlides: number;
  whatsappNumber: string;
}

export interface AutoTranslateFlags {
  title?: boolean;
  subtitle?: boolean;
  primaryBtn?: boolean;
  secondaryBtn?: boolean;
}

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

async function applyAutoTranslate(
  input: CompanyHeroSettingsInput,
  flags?: AutoTranslateFlags
): Promise<CompanyHeroSettingsInput> {
  if (!flags) return input;

  const [titleEn, subtitleEn, primaryBtnLabelEn, secondaryBtnLabelEn] = await Promise.all([
    flags.title ? translateIdToEn(input.titleId) : Promise.resolve(input.titleEn),
    flags.subtitle ? translateIdToEn(input.subtitleId) : Promise.resolve(input.subtitleEn),
    flags.primaryBtn
      ? translateIdToEn(input.primaryBtnLabelId)
      : Promise.resolve(input.primaryBtnLabelEn),
    flags.secondaryBtn
      ? translateIdToEn(input.secondaryBtnLabelId)
      : Promise.resolve(input.secondaryBtnLabelEn),
  ]);

  return {
    ...input,
    titleEn,
    subtitleEn,
    primaryBtnLabelEn,
    secondaryBtnLabelEn,
  };
}

export async function translateHeroFieldsAction(fields: {
  titleId: string;
  subtitleId: string;
  primaryBtnLabelId: string;
  secondaryBtnLabelId: string;
}) {
  try {
    const [titleEn, subtitleEn, primaryBtnLabelEn, secondaryBtnLabelEn] = await Promise.all([
      translateIdToEn(fields.titleId),
      translateIdToEn(fields.subtitleId),
      translateIdToEn(fields.primaryBtnLabelId),
      translateIdToEn(fields.secondaryBtnLabelId),
    ]);

    return {
      success: true as const,
      translated: { titleEn, subtitleEn, primaryBtnLabelEn, secondaryBtnLabelEn },
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Gagal menerjemahkan teks ke bahasa Inggris.';
    return { success: false as const, error: message };
  }
}

export async function saveCompanyHeroDraftAction(
  payload: { settings: CompanyHeroSettingsInput; slides: CompanyHeroDraftSlide[] },
  options?: { autoTranslateFields?: AutoTranslateFlags }
) {
  try {
    const settings = await applyAutoTranslate(payload.settings, options?.autoTranslateFields);
    const draftPayload: CompanyHeroDraft = {
      settings,
      slides: payload.slides,
    };
    const data = await api.companyHero.saveDraft(draftPayload);
    revalidatePath('/company-hero');
    return { success: true as const, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan draft hero.';
    return { success: false as const, error: message };
  }
}

export async function discardCompanyHeroDraftAction() {
  try {
    const data = await api.companyHero.discardDraft();
    revalidatePath('/company-hero');
    return { success: true as const, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membatalkan draft.';
    return { success: false as const, error: message };
  }
}

export async function publishCompanyHeroAction(
  payload: { settings: CompanyHeroSettingsInput; slides: CompanyHeroDraftSlide[] },
  options?: { autoTranslateFields?: AutoTranslateFlags }
) {
  try {
    const settings = await applyAutoTranslate(payload.settings, options?.autoTranslateFields);
    const publishPayload: CompanyHeroDraft = {
      settings,
      slides: payload.slides,
    };
    const data = await api.companyHero.publish(publishPayload);
    revalidatePath('/company-hero');
    return { success: true as const, data };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menerbitkan perubahan hero.';
    return { success: false as const, error: message };
  }
}
