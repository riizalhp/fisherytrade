import { z } from 'zod';
import { router, publicProcedure, adminProcedure } from '../trpc.js';
import {
  getCompanyHeroData,
  getCompanyHeroPreviewData,
  getCompanyHeroAdminData,
  saveCompanyHeroDraft,
  discardCompanyHeroDraft,
  publishCompanyHero,
  upsertCompanyHeroSettings,
  createCompanyHeroSlide,
  updateCompanyHeroSlide,
  deleteCompanyHeroSlide,
  reorderCompanyHeroSlides,
  toggleCompanyHeroSlideActive,
} from '../services/company-hero-storage.js';

const settingsInputSchema = z.object({
  titleId: z.string().trim().min(1, 'Judul Indonesia wajib diisi').max(200),
  titleEn: z.string().trim().min(1, 'Judul Inggris wajib diisi').max(200),
  subtitleId: z.string().trim().min(1, 'Deskripsi Indonesia wajib diisi').max(600),
  subtitleEn: z.string().trim().min(1, 'Deskripsi Inggris wajib diisi').max(600),
  showPrimaryBtn: z.boolean(),
  primaryBtnLabelId: z.string().trim().min(1).max(80),
  primaryBtnLabelEn: z.string().trim().min(1).max(80),
  primaryBtnUrl: z.string().trim().min(1).max(200),
  showSecondaryBtn: z.boolean(),
  secondaryBtnLabelId: z.string().trim().min(1).max(80),
  secondaryBtnLabelEn: z.string().trim().min(1).max(80),
  secondaryBtnUrl: z.string().trim().min(1).max(200),
  slideIntervalSec: z.number().int().min(2).max(30).default(6),
  maxActiveSlides: z.number().int().min(1).max(50).default(5),
  whatsappNumber: z.string().trim().min(6, 'Nomor WhatsApp tidak valid').max(24).default('6282241114959'),
});

const draftSlideSchema = z.object({
  id: z.string(),
  imageUrl: z.string().trim().min(1),
  altText: z.string().trim().max(200).optional(),
  isActive: z.boolean(),
  order: z.number().int(),
});

const draftPayloadSchema = z.object({
  settings: settingsInputSchema,
  slides: z.array(draftSlideSchema),
});

export const companyHeroRouter = router({
  get: publicProcedure.query(async () => {
    return await getCompanyHeroData();
  }),

  getPreview: publicProcedure.query(async () => {
    return await getCompanyHeroPreviewData();
  }),

  getAdmin: adminProcedure.query(async () => {
    return await getCompanyHeroAdminData();
  }),

  saveDraft: adminProcedure.input(draftPayloadSchema).mutation(async ({ input }) => {
    return await saveCompanyHeroDraft(input);
  }),

  discardDraft: adminProcedure.mutation(async () => {
    return await discardCompanyHeroDraft();
  }),

  publish: adminProcedure.input(draftPayloadSchema).mutation(async ({ input }) => {
    return await publishCompanyHero(input);
  }),

  updateSettings: adminProcedure.input(settingsInputSchema).mutation(async ({ input }) => {
    return await upsertCompanyHeroSettings(input);
  }),

  addSlide: adminProcedure
    .input(
      z.object({
        imageUrl: z.string().trim().min(1, 'URL gambar wajib diisi'),
        altText: z.string().trim().max(200).optional(),
        isActive: z.boolean().default(true),
        order: z.number().int().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await createCompanyHeroSlide(input);
    }),

  updateSlide: adminProcedure
    .input(
      z.object({
        id: z.string(),
        imageUrl: z.string().trim().min(1).optional(),
        altText: z.string().trim().max(200).optional(),
        isActive: z.boolean().optional(),
        order: z.number().int().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      return await updateCompanyHeroSlide(id, data);
    }),

  deleteSlide: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      return await deleteCompanyHeroSlide(input.id);
    }),

  reorderSlides: adminProcedure
    .input(z.object({ orderedIds: z.array(z.string()) }))
    .mutation(async ({ input }) => {
      return await reorderCompanyHeroSlides(input.orderedIds);
    }),

  toggleSlideActive: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      return await toggleCompanyHeroSlideActive(input.id);
    }),
});
