import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, publicProcedure, adminProcedure } from '../trpc.js';
import { logActivity } from '../services/logger.js';
import { createPreviewToken, verifyPreviewToken } from '../services/preview-token.js';
import {
  landingPageDocumentSchema,
  siteProfileInputSchema,
} from '../services/landing-page-schema.js';
import {
  discardLandingPageDraft,
  getLandingPageAdminData,
  getLandingPagePreviewData,
  getLandingPagePublicData,
  publishLandingPage,
  saveLandingPageDraft,
} from '../services/landing-page-storage.js';
import { getSiteProfileData, updateSiteProfileData } from '../services/site-profile-storage.js';

export const landingPageRouter = router({
  getPublic: publicProcedure.query(async () => {
    return await getLandingPagePublicData();
  }),

  getSiteProfile: publicProcedure.query(async () => {
    return await getSiteProfileData();
  }),

  getPreview: publicProcedure
    .input(z.object({ token: z.string().optional() }).optional())
    .query(async ({ input, ctx }) => {
      const isAdmin = ctx.user?.role === 'ADMIN';
      const hasValidToken = verifyPreviewToken(input?.token, 'landing-page');

      if (!isAdmin && !hasValidToken) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Token pratinjau tidak valid atau kedaluwarsa.',
        });
      }

      return await getLandingPagePreviewData();
    }),

  getAdmin: adminProcedure.query(async () => {
    return await getLandingPageAdminData();
  }),

  createPreviewToken: adminProcedure.mutation(() => {
    return { token: createPreviewToken('landing-page', 900) };
  }),

  saveDraft: adminProcedure
    .input(z.object({ document: landingPageDocumentSchema }))
    .mutation(async ({ input, ctx }) => {
      const data = await saveLandingPageDraft(input.document, ctx.user.id);
      await logActivity(ctx, {
        category: 'SYSTEM_OPS',
        severity: 'INFO',
        action: 'LANDING_PAGE_DRAFT_SAVED',
        summary: 'Draft landing page disimpan.',
        targetType: 'LandingPageConfig',
        targetId: 'company-landing',
      }).catch(() => {});
      return data;
    }),

  discardDraft: adminProcedure.mutation(async ({ ctx }) => {
    const data = await discardLandingPageDraft(ctx.user.id);
    await logActivity(ctx, {
      category: 'SYSTEM_OPS',
      severity: 'INFO',
      action: 'LANDING_PAGE_DRAFT_DISCARDED',
      summary: 'Draft landing page dibatalkan ke versi live.',
      targetType: 'LandingPageConfig',
      targetId: 'company-landing',
    }).catch(() => {});
    return data;
  }),

  publish: adminProcedure
    .input(
      z.object({
        document: landingPageDocumentSchema,
        expectedVersion: z.number().int().min(1).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const data = await publishLandingPage(input.document, {
        expectedVersion: input.expectedVersion,
        actorId: ctx.user.id,
      });
      await logActivity(ctx, {
        category: 'SYSTEM_OPS',
        severity: 'NOTICE',
        action: 'LANDING_PAGE_PUBLISHED',
        summary: `Landing page diterbitkan ke web (versi ${data.version}).`,
        targetType: 'LandingPageConfig',
        targetId: 'company-landing',
        details: { version: data.version, sectionsOrder: data.published.sectionsOrder },
      }).catch(() => {});
      return data;
    }),

  updateSiteProfile: adminProcedure
    .input(siteProfileInputSchema)
    .mutation(async ({ input, ctx }) => {
      const profile = await updateSiteProfileData(input, ctx.user.id);
      await logActivity(ctx, {
        category: 'SYSTEM_OPS',
        severity: 'NOTICE',
        action: 'SITE_PROFILE_UPDATED',
        summary: 'Profil kontak & legalitas situs diperbarui.',
        targetType: 'SiteProfileSetting',
        targetId: 'default',
      }).catch(() => {});
      return profile;
    }),
});
