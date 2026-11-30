import { prisma } from '@fisherytrade/db';
import { deleteFromSeaweed } from './storage.js';
import { triggerWebRevalidation } from './revalidate-web.js';

export interface CompanyHeroSettings {
  id: string;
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
  updatedAt: string;
}

export interface CompanyHeroSlide {
  id: string;
  imageUrl: string;
  altText?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyHeroData {
  settings: CompanyHeroSettings;
  slides: CompanyHeroSlide[];
}

export interface CompanyHeroDraftSlide {
  id: string;
  imageUrl: string;
  altText?: string;
  isActive: boolean;
  order: number;
}

export interface CompanyHeroDraft {
  settings: Omit<CompanyHeroSettings, 'id' | 'updatedAt'>;
  slides: CompanyHeroDraftSlide[];
}

export interface CompanyHeroAdminData {
  published: CompanyHeroData;
  draft: CompanyHeroDraft | null;
  hasDraft: boolean;
}

export type UpdateCompanyHeroSettingsInput = Partial<
  Omit<CompanyHeroSettings, 'id' | 'updatedAt'>
>;

export interface CreateCompanyHeroSlideInput {
  imageUrl: string;
  altText?: string;
  isActive?: boolean;
  order?: number;
}

export type UpdateCompanyHeroSlideInput = Partial<CreateCompanyHeroSlideInput>;

export const DEFAULT_COMPANY_HERO_SETTINGS: CompanyHeroSettings = {
  id: 'default',
  titleId: 'Hasil laut beku Indonesia, dikirim langsung dari cold storage kami',
  titleEn: 'Frozen Indonesian seafood, shipped directly from our own cold storage',
  subtitleId:
    'FisheryTrade membeli, membekukan, menyimpan, dan mengirim sendiri produk yang dijual. Satu penjual, stok milik sendiri, satu rantai pengawasan dari pendaratan sampai pelabuhan ekspor.',
  subtitleEn:
    'FisheryTrade buys, freezes, stores, and ships the seafood it sells. One seller, own stock, one chain of custody from landing to export port.',
  showPrimaryBtn: true,
  primaryBtnLabelId: 'Lihat katalog',
  primaryBtnLabelEn: 'Browse the catalog',
  primaryBtnUrl: '/produk',
  showSecondaryBtn: true,
  secondaryBtnLabelId: 'Daftar sebagai buyer',
  secondaryBtnLabelEn: 'Register as a buyer',
  secondaryBtnUrl: '/daftar',
  slideIntervalSec: 6,
  maxActiveSlides: 5,
  whatsappNumber: '6282241114959',
  updatedAt: new Date(0).toISOString(),
};

function toSettings(row: {
  id: string;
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
  updatedAt: Date;
}): CompanyHeroSettings {
  return {
    id: row.id,
    titleId: row.titleId,
    titleEn: row.titleEn,
    subtitleId: row.subtitleId,
    subtitleEn: row.subtitleEn,
    showPrimaryBtn: row.showPrimaryBtn,
    primaryBtnLabelId: row.primaryBtnLabelId,
    primaryBtnLabelEn: row.primaryBtnLabelEn,
    primaryBtnUrl: row.primaryBtnUrl,
    showSecondaryBtn: row.showSecondaryBtn,
    secondaryBtnLabelId: row.secondaryBtnLabelId,
    secondaryBtnLabelEn: row.secondaryBtnLabelEn,
    secondaryBtnUrl: row.secondaryBtnUrl,
    slideIntervalSec: row.slideIntervalSec,
    maxActiveSlides: row.maxActiveSlides,
    whatsappNumber: row.whatsappNumber,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toSlide(row: {
  id: string;
  imageUrl: string;
  altText: string | null;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}): CompanyHeroSlide {
  return {
    id: row.id,
    imageUrl: row.imageUrl,
    altText: row.altText ?? undefined,
    isActive: row.isActive,
    order: row.order,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function normalizeWhatsapp(raw?: string): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return DEFAULT_COMPANY_HERO_SETTINGS.whatsappNumber;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

function normalizeDraft(draft: CompanyHeroDraft): CompanyHeroDraft {
  const maxActive = Math.max(1, Math.min(50, draft.settings.maxActiveSlides || 5));
  let activeUsed = 0;

  const normalizedSlides = draft.slides.map((slide, idx) => {
    let isActive = slide.isActive;
    if (isActive) {
      if (activeUsed < maxActive) {
        activeUsed += 1;
      } else {
        isActive = false;
      }
    }
    return {
      id: slide.id,
      imageUrl: slide.imageUrl,
      altText: slide.altText || undefined,
      isActive,
      order: idx + 1,
    };
  });

  return {
    settings: {
      ...draft.settings,
      maxActiveSlides: maxActive,
      slideIntervalSec: Math.max(2, Math.min(30, draft.settings.slideIntervalSec || 6)),
      whatsappNumber: normalizeWhatsapp(draft.settings.whatsappNumber),
    },
    slides: normalizedSlides,
  };
}

function parseDraftJson(raw: string | null | undefined): CompanyHeroDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CompanyHeroDraft;
    if (parsed && parsed.settings && Array.isArray(parsed.slides)) {
      return normalizeDraft(parsed);
    }
    return null;
  } catch {
    return null;
  }
}

async function getMaxActiveSlides(): Promise<number> {
  const setting = await prisma.companyHeroSetting.findUnique({
    where: { id: 'default' },
    select: { maxActiveSlides: true },
  });
  return setting?.maxActiveSlides ?? DEFAULT_COMPANY_HERO_SETTINGS.maxActiveSlides;
}

export async function getCompanyHeroData(): Promise<CompanyHeroData> {
  const [settingRow, slideRows] = await Promise.all([
    prisma.companyHeroSetting.findUnique({ where: { id: 'default' } }),
    prisma.companyHeroSlide.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  return {
    settings: settingRow ? toSettings(settingRow) : DEFAULT_COMPANY_HERO_SETTINGS,
    slides: slideRows.map(toSlide),
  };
}

export async function getCompanyHeroPreviewData(): Promise<CompanyHeroData> {
  const [settingRow, slideRows] = await Promise.all([
    prisma.companyHeroSetting.findUnique({ where: { id: 'default' } }),
    prisma.companyHeroSlide.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  const draft = parseDraftJson(settingRow?.draftJson);
  if (!draft) {
    return {
      settings: settingRow ? toSettings(settingRow) : DEFAULT_COMPANY_HERO_SETTINGS,
      slides: slideRows.map(toSlide),
    };
  }

  const nowIso = (settingRow?.updatedAt ?? new Date()).toISOString();
  return {
    settings: {
      id: 'default',
      ...draft.settings,
      updatedAt: nowIso,
    },
    slides: draft.slides.map((s) => ({
      ...s,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
  };
}

export async function getCompanyHeroAdminData(): Promise<CompanyHeroAdminData> {
  const [settingRow, slideRows] = await Promise.all([
    prisma.companyHeroSetting.findUnique({ where: { id: 'default' } }),
    prisma.companyHeroSlide.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  const published: CompanyHeroData = {
    settings: settingRow ? toSettings(settingRow) : DEFAULT_COMPANY_HERO_SETTINGS,
    slides: slideRows.map(toSlide),
  };
  const draft = parseDraftJson(settingRow?.draftJson);

  return {
    published,
    draft,
    hasDraft: Boolean(draft),
  };
}

export async function saveCompanyHeroDraft(
  draftInput: CompanyHeroDraft
): Promise<CompanyHeroAdminData> {
  const normalized = normalizeDraft(draftInput);
  const existing = await prisma.companyHeroSetting.findUnique({ where: { id: 'default' } });
  const base = existing ? toSettings(existing) : DEFAULT_COMPANY_HERO_SETTINGS;

  await prisma.companyHeroSetting.upsert({
    where: { id: 'default' },
    create: {
      id: 'default',
      titleId: base.titleId,
      titleEn: base.titleEn,
      subtitleId: base.subtitleId,
      subtitleEn: base.subtitleEn,
      showPrimaryBtn: base.showPrimaryBtn,
      primaryBtnLabelId: base.primaryBtnLabelId,
      primaryBtnLabelEn: base.primaryBtnLabelEn,
      primaryBtnUrl: base.primaryBtnUrl,
      showSecondaryBtn: base.showSecondaryBtn,
      secondaryBtnLabelId: base.secondaryBtnLabelId,
      secondaryBtnLabelEn: base.secondaryBtnLabelEn,
      secondaryBtnUrl: base.secondaryBtnUrl,
      slideIntervalSec: base.slideIntervalSec,
      maxActiveSlides: base.maxActiveSlides,
      whatsappNumber: base.whatsappNumber,
      draftJson: JSON.stringify(normalized),
    },
    update: {
      draftJson: JSON.stringify(normalized),
    },
  });

  return getCompanyHeroAdminData();
}

export async function discardCompanyHeroDraft(): Promise<CompanyHeroAdminData> {
  const existing = await prisma.companyHeroSetting.findUnique({
    where: { id: 'default' },
    select: { id: true, draftJson: true },
  });

  if (existing?.draftJson) {
    const draft = parseDraftJson(existing.draftJson);
    const liveSlides = await prisma.companyHeroSlide.findMany({ select: { imageUrl: true } });
    const liveUrls = new Set(liveSlides.map((s) => s.imageUrl));

    await prisma.companyHeroSetting.update({
      where: { id: 'default' },
      data: { draftJson: null },
    });

    if (draft) {
      for (const slide of draft.slides) {
        if (slide.imageUrl.startsWith('/api/media/') && !liveUrls.has(slide.imageUrl)) {
          const key = slide.imageUrl.replace(/^\/api\/media\//, '');
          await deleteFromSeaweed(key);
        }
      }
    }
  }

  return getCompanyHeroAdminData();
}

export async function publishCompanyHero(
  input: CompanyHeroDraft
): Promise<CompanyHeroAdminData> {
  const normalized = normalizeDraft(input);
  const existingSlides = await prisma.companyHeroSlide.findMany({
    select: { imageUrl: true },
  });

  await prisma.$transaction(async (tx) => {
    await tx.companyHeroSetting.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...normalized.settings,
        draftJson: null,
      },
      update: {
        ...normalized.settings,
        draftJson: null,
      },
    });

    await tx.companyHeroSlide.deleteMany({});
    if (normalized.slides.length > 0) {
      await tx.companyHeroSlide.createMany({
        data: normalized.slides.map((s, idx) => ({
          imageUrl: s.imageUrl,
          altText: s.altText ?? null,
          isActive: s.isActive,
          order: idx + 1,
        })),
      });
    }
  });

  const nextUrls = new Set(normalized.slides.map((s) => s.imageUrl));
  for (const old of existingSlides) {
    if (old.imageUrl.startsWith('/api/media/') && !nextUrls.has(old.imageUrl)) {
      const key = old.imageUrl.replace(/^\/api\/media\//, '');
      await deleteFromSeaweed(key);
    }
  }

  await triggerWebRevalidation(['landing-page'], ['/id/perusahaan', '/en/perusahaan']);

  return getCompanyHeroAdminData();
}

export async function upsertCompanyHeroSettings(
  input: UpdateCompanyHeroSettingsInput
): Promise<CompanyHeroData> {
  const existing = await prisma.companyHeroSetting.findUnique({ where: { id: 'default' } });
  const base = existing ? toSettings(existing) : DEFAULT_COMPANY_HERO_SETTINGS;

  const row = await prisma.companyHeroSetting.upsert({
    where: { id: 'default' },
    create: {
      id: 'default',
      titleId: input.titleId ?? base.titleId,
      titleEn: input.titleEn ?? base.titleEn,
      subtitleId: input.subtitleId ?? base.subtitleId,
      subtitleEn: input.subtitleEn ?? base.subtitleEn,
      showPrimaryBtn: input.showPrimaryBtn ?? base.showPrimaryBtn,
      primaryBtnLabelId: input.primaryBtnLabelId ?? base.primaryBtnLabelId,
      primaryBtnLabelEn: input.primaryBtnLabelEn ?? base.primaryBtnLabelEn,
      primaryBtnUrl: input.primaryBtnUrl ?? base.primaryBtnUrl,
      showSecondaryBtn: input.showSecondaryBtn ?? base.showSecondaryBtn,
      secondaryBtnLabelId: input.secondaryBtnLabelId ?? base.secondaryBtnLabelId,
      secondaryBtnLabelEn: input.secondaryBtnLabelEn ?? base.secondaryBtnLabelEn,
      secondaryBtnUrl: input.secondaryBtnUrl ?? base.secondaryBtnUrl,
      slideIntervalSec: input.slideIntervalSec ?? base.slideIntervalSec,
      maxActiveSlides: input.maxActiveSlides ?? base.maxActiveSlides,
      whatsappNumber:
        input.whatsappNumber !== undefined
          ? normalizeWhatsapp(input.whatsappNumber)
          : base.whatsappNumber,
    },
    update: {
      titleId: input.titleId,
      titleEn: input.titleEn,
      subtitleId: input.subtitleId,
      subtitleEn: input.subtitleEn,
      showPrimaryBtn: input.showPrimaryBtn,
      primaryBtnLabelId: input.primaryBtnLabelId,
      primaryBtnLabelEn: input.primaryBtnLabelEn,
      primaryBtnUrl: input.primaryBtnUrl,
      showSecondaryBtn: input.showSecondaryBtn,
      secondaryBtnLabelId: input.secondaryBtnLabelId,
      secondaryBtnLabelEn: input.secondaryBtnLabelEn,
      secondaryBtnUrl: input.secondaryBtnUrl,
      slideIntervalSec: input.slideIntervalSec,
      maxActiveSlides: input.maxActiveSlides,
      whatsappNumber:
        input.whatsappNumber !== undefined ? normalizeWhatsapp(input.whatsappNumber) : undefined,
    },
  });

  const activeSlides = await prisma.companyHeroSlide.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    select: { id: true },
  });

  if (activeSlides.length > row.maxActiveSlides) {
    const excessIds = activeSlides.slice(row.maxActiveSlides).map((s) => s.id);
    await prisma.companyHeroSlide.updateMany({
      where: { id: { in: excessIds } },
      data: { isActive: false },
    });
  }

  const allSlides = await prisma.companyHeroSlide.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });

  return {
    settings: toSettings(row),
    slides: allSlides.map(toSlide),
  };
}

export async function createCompanyHeroSlide(
  input: CreateCompanyHeroSlideInput
): Promise<CompanyHeroSlide> {
  const [aggregate, activeCount, maxActive] = await Promise.all([
    prisma.companyHeroSlide.aggregate({ _max: { order: true } }),
    prisma.companyHeroSlide.count({ where: { isActive: true } }),
    getMaxActiveSlides(),
  ]);

  const order = input.order ?? (aggregate._max.order ?? 0) + 1;
  const wantsActive = input.isActive ?? true;
  const effectiveActive = wantsActive && activeCount < maxActive;

  const row = await prisma.companyHeroSlide.create({
    data: {
      imageUrl: input.imageUrl,
      altText: input.altText ?? null,
      isActive: effectiveActive,
      order,
    },
  });

  return toSlide(row);
}

export async function updateCompanyHeroSlide(
  id: string,
  input: UpdateCompanyHeroSlideInput
): Promise<CompanyHeroSlide> {
  const existing = await prisma.companyHeroSlide.findUnique({ where: { id } });
  if (!existing) {
    throw new Error(`Company hero slide with ID ${id} not found`);
  }

  if (input.isActive === true && !existing.isActive) {
    const [activeCount, maxActive] = await Promise.all([
      prisma.companyHeroSlide.count({ where: { isActive: true } }),
      getMaxActiveSlides(),
    ]);
    if (activeCount >= maxActive) {
      throw new Error(
        `Maksimal ${maxActive} gambar aktif sudah tercapai. Nonaktifkan gambar lain atau naikkan batas di pengaturan.`
      );
    }
  }

  const row = await prisma.companyHeroSlide.update({
    where: { id },
    data: {
      imageUrl: input.imageUrl,
      altText: input.altText,
      isActive: input.isActive,
      order: input.order,
    },
  });

  return toSlide(row);
}

export async function deleteCompanyHeroSlide(id: string): Promise<boolean> {
  const existing = await prisma.companyHeroSlide.findUnique({
    where: { id },
    select: { id: true, imageUrl: true },
  });
  if (!existing) return false;

  await prisma.companyHeroSlide.delete({ where: { id } });

  const rest = await prisma.companyHeroSlide.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  await prisma.$transaction(
    rest.map((slide, index) =>
      prisma.companyHeroSlide.update({ where: { id: slide.id }, data: { order: index + 1 } })
    )
  );

  if (
    existing.imageUrl.startsWith('/api/media/') &&
    !rest.some((slide) => slide.imageUrl === existing.imageUrl)
  ) {
    const key = existing.imageUrl.replace(/^\/api\/media\//, '');
    await deleteFromSeaweed(key);
  }

  return true;
}

export async function reorderCompanyHeroSlides(
  orderedIds: string[]
): Promise<CompanyHeroSlide[]> {
  const slides = await prisma.companyHeroSlide.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  const slideMap = new Map(slides.map((s) => [s.id, s]));
  const reordered: string[] = [];

  orderedIds.forEach((id) => {
    if (slideMap.has(id)) {
      reordered.push(id);
      slideMap.delete(id);
    }
  });
  slideMap.forEach((_, id) => reordered.push(id));

  await prisma.$transaction(
    reordered.map((id, index) =>
      prisma.companyHeroSlide.update({ where: { id }, data: { order: index + 1 } })
    )
  );

  const updated = await prisma.companyHeroSlide.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  return updated.map(toSlide);
}

export async function toggleCompanyHeroSlideActive(id: string): Promise<CompanyHeroSlide> {
  const existing = await prisma.companyHeroSlide.findUnique({ where: { id } });
  if (!existing) {
    throw new Error(`Company hero slide with ID ${id} not found`);
  }

  const nextActive = !existing.isActive;
  if (nextActive) {
    const [activeCount, maxActive] = await Promise.all([
      prisma.companyHeroSlide.count({ where: { isActive: true } }),
      getMaxActiveSlides(),
    ]);
    if (activeCount >= maxActive) {
      throw new Error(
        `Maksimal ${maxActive} gambar aktif sudah tercapai. Nonaktifkan gambar lain atau naikkan batas di pengaturan.`
      );
    }
  }

  const row = await prisma.companyHeroSlide.update({
    where: { id },
    data: { isActive: nextActive },
  });

  return toSlide(row);
}
