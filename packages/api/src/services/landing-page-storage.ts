import { TRPCError } from '@trpc/server';
import { prisma, type Prisma } from '@fisherytrade/db';
import { deleteFromSeaweed } from './storage.js';
import { getSiteProfileData } from './site-profile-storage.js';
import { triggerWebRevalidation } from './revalidate-web.js';
import {
  buildDefaultLandingDocumentFromHero,
  collectLandingMediaUrls,
  normalizeLandingPageDocument,
  parseLandingPageDocument,
  type LandingHeroSlide,
  type LandingPageDocument,
  type SiteProfileData,
} from './landing-page-schema.js';

export interface LandingPagePublicData {
  document: LandingPageDocument;
  siteProfile: SiteProfileData;
  version: number;
  publishedAt: string | null;
}

export interface LandingPageAdminData {
  published: LandingPageDocument;
  draft: LandingPageDocument | null;
  hasDraft: boolean;
  version: number;
  publishedAt: string | null;
  siteProfile: SiteProfileData;
}

const CONFIG_ID = 'company-landing';

async function loadLegacyHeroFallback() {
  const [heroSetting, heroSlides] = await Promise.all([
    prisma.companyHeroSetting.findUnique({ where: { id: 'default' } }),
    prisma.companyHeroSlide.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] }),
  ]);

  const mappedSlides: LandingHeroSlide[] = heroSlides.map((s) => ({
    id: s.id,
    imageUrl: s.imageUrl,
    altText: s.altText ?? undefined,
    isActive: s.isActive,
    order: s.order,
  }));

  return { heroSetting, heroSlides: mappedSlides };
}

async function resolvePublishedDocument(publishedJson: unknown): Promise<LandingPageDocument> {
  const parsed = parseLandingPageDocument(publishedJson);
  if (parsed) return parsed;

  const { heroSetting, heroSlides } = await loadLegacyHeroFallback();
  return buildDefaultLandingDocumentFromHero(heroSetting, heroSlides);
}

export async function getLandingPagePublicData(): Promise<LandingPagePublicData> {
  const [row, siteProfile] = await Promise.all([
    prisma.landingPageConfig.findUnique({ where: { id: CONFIG_ID } }),
    getSiteProfileData(),
  ]);

  const document = await resolvePublishedDocument(row?.publishedJson);

  return {
    document,
    siteProfile,
    version: row?.version ?? 1,
    publishedAt: row?.publishedAt ? row.publishedAt.toISOString() : null,
  };
}

export async function getLandingPagePreviewData(): Promise<LandingPagePublicData> {
  const [row, siteProfile] = await Promise.all([
    prisma.landingPageConfig.findUnique({ where: { id: CONFIG_ID } }),
    getSiteProfileData(),
  ]);

  const draft = parseLandingPageDocument(row?.draftJson);
  const document = draft ?? (await resolvePublishedDocument(row?.publishedJson));

  return {
    document,
    siteProfile,
    version: row?.version ?? 1,
    publishedAt: row?.publishedAt ? row.publishedAt.toISOString() : null,
  };
}

export async function getLandingPageAdminData(): Promise<LandingPageAdminData> {
  const [row, siteProfile] = await Promise.all([
    prisma.landingPageConfig.findUnique({ where: { id: CONFIG_ID } }),
    getSiteProfileData(),
  ]);

  const published = await resolvePublishedDocument(row?.publishedJson);
  const draft = parseLandingPageDocument(row?.draftJson);

  return {
    published,
    draft,
    hasDraft: Boolean(draft),
    version: row?.version ?? 1,
    publishedAt: row?.publishedAt ? row.publishedAt.toISOString() : null,
    siteProfile,
  };
}

export async function saveLandingPageDraft(
  input: LandingPageDocument,
  actorId?: string | null
): Promise<LandingPageAdminData> {
  const normalized = normalizeLandingPageDocument(input);

  await prisma.landingPageConfig.upsert({
    where: { id: CONFIG_ID },
    create: {
      id: CONFIG_ID,
      draftJson: normalized as unknown as Prisma.InputJsonValue,
      updatedById: actorId ?? null,
    },
    update: {
      draftJson: normalized as unknown as Prisma.InputJsonValue,
      updatedById: actorId ?? null,
    },
  });

  return getLandingPageAdminData();
}

export async function discardLandingPageDraft(
  actorId?: string | null
): Promise<LandingPageAdminData> {
  const [existing, heroSlides] = await Promise.all([
    prisma.landingPageConfig.findUnique({ where: { id: CONFIG_ID } }),
    prisma.companyHeroSlide.findMany({ select: { imageUrl: true } }),
  ]);

  if (existing?.draftJson) {
    const draftDoc = parseLandingPageDocument(existing.draftJson);
    const publishedDoc = await resolvePublishedDocument(existing.publishedJson);
    const keepUrls = collectLandingMediaUrls(publishedDoc);
    for (const s of heroSlides) {
      if (s.imageUrl.startsWith('/api/media/')) keepUrls.add(s.imageUrl);
    }

    await prisma.landingPageConfig.update({
      where: { id: CONFIG_ID },
      data: {
        draftJson: null as unknown as Prisma.InputJsonValue,
        updatedById: actorId ?? null,
      },
    });

    if (draftDoc) {
      const draftUrls = collectLandingMediaUrls(draftDoc);
      for (const mediaUrl of draftUrls) {
        if (!keepUrls.has(mediaUrl)) {
          const key = mediaUrl.replace(/^\/api\/media\//, '');
          await deleteFromSeaweed(key).catch(() => {});
        }
      }
    }
  }

  return getLandingPageAdminData();
}

export async function publishLandingPage(
  input: LandingPageDocument,
  options?: { expectedVersion?: number; actorId?: string | null }
): Promise<LandingPageAdminData> {
  const normalized = normalizeLandingPageDocument(input);
  const [existingConfig, existingHeroSlides, siteProfile] = await Promise.all([
    prisma.landingPageConfig.findUnique({ where: { id: CONFIG_ID } }),
    prisma.companyHeroSlide.findMany({ select: { imageUrl: true } }),
    getSiteProfileData(),
  ]);

  const previousDoc = await resolvePublishedDocument(existingConfig?.publishedJson);
  const previousUrls = collectLandingMediaUrls(previousDoc);
  for (const s of existingHeroSlides) {
    if (s.imageUrl.startsWith('/api/media/')) previousUrls.add(s.imageUrl);
  }

  await prisma.$transaction(async (tx) => {
    const current = await tx.landingPageConfig.findUnique({ where: { id: CONFIG_ID } });
    if (
      options?.expectedVersion !== undefined &&
      current &&
      current.version !== options.expectedVersion
    ) {
      throw new TRPCError({
        code: 'CONFLICT',
        message:
          'Landing page baru saja diterbitkan oleh admin lain. Muat ulang halaman agar perubahan terbaru tidak tertimpa.',
      });
    }

    const nextVersion = (current?.version ?? 0) + 1;
    const now = new Date();

    await tx.landingPageConfig.upsert({
      where: { id: CONFIG_ID },
      create: {
        id: CONFIG_ID,
        publishedJson: normalized as unknown as Prisma.InputJsonValue,
        draftJson: null as unknown as Prisma.InputJsonValue,
        version: nextVersion,
        publishedAt: now,
        updatedById: options?.actorId ?? null,
      },
      update: {
        publishedJson: normalized as unknown as Prisma.InputJsonValue,
        draftJson: null as unknown as Prisma.InputJsonValue,
        version: nextVersion,
        publishedAt: now,
        updatedById: options?.actorId ?? null,
      },
    });

    // Sinkronkan juga ke tabel legacy CompanyHeroSetting & Slide agar modul /company-hero tetap selaras
    const h = normalized.hero;
    await tx.companyHeroSetting.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        titleId: h.title.id,
        titleEn: h.title.en,
        subtitleId: h.subtitle.id,
        subtitleEn: h.subtitle.en,
        showPrimaryBtn: h.showPrimaryBtn,
        primaryBtnLabelId: h.primaryBtnLabel.id,
        primaryBtnLabelEn: h.primaryBtnLabel.en,
        primaryBtnUrl: h.primaryBtnUrl,
        showSecondaryBtn: h.showSecondaryBtn,
        secondaryBtnLabelId: h.secondaryBtnLabel.id,
        secondaryBtnLabelEn: h.secondaryBtnLabel.en,
        secondaryBtnUrl: h.secondaryBtnUrl,
        slideIntervalSec: h.slideIntervalSec,
        maxActiveSlides: h.maxActiveSlides,
        whatsappNumber: siteProfile.whatsappNumber,
        draftJson: null,
      },
      update: {
        titleId: h.title.id,
        titleEn: h.title.en,
        subtitleId: h.subtitle.id,
        subtitleEn: h.subtitle.en,
        showPrimaryBtn: h.showPrimaryBtn,
        primaryBtnLabelId: h.primaryBtnLabel.id,
        primaryBtnLabelEn: h.primaryBtnLabel.en,
        primaryBtnUrl: h.primaryBtnUrl,
        showSecondaryBtn: h.showSecondaryBtn,
        secondaryBtnLabelId: h.secondaryBtnLabel.id,
        secondaryBtnLabelEn: h.secondaryBtnLabel.en,
        secondaryBtnUrl: h.secondaryBtnUrl,
        slideIntervalSec: h.slideIntervalSec,
        maxActiveSlides: h.maxActiveSlides,
        draftJson: null,
      },
    });

    await tx.companyHeroSlide.deleteMany({});
    if (h.slides.length > 0) {
      await tx.companyHeroSlide.createMany({
        data: h.slides.map((s, idx) => ({
          imageUrl: s.imageUrl,
          altText: s.altText ?? null,
          isActive: s.isActive,
          order: idx + 1,
        })),
      });
    }
  });

  const nextUrls = collectLandingMediaUrls(normalized);
  for (const oldUrl of previousUrls) {
    if (!nextUrls.has(oldUrl)) {
      const key = oldUrl.replace(/^\/api\/media\//, '');
      await deleteFromSeaweed(key).catch(() => {});
    }
  }

  await triggerWebRevalidation(['landing-page'], ['/id/perusahaan', '/en/perusahaan']);

  return getLandingPageAdminData();
}
