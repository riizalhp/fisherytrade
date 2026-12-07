export { appRouter, type AppRouter } from './root.js';
export {
  createTRPCContext,
  router,
  publicProcedure,
  protectedProcedure,
  adminProcedure,
  buyerProcedure,
  type TRPCContext,
} from './trpc.js';
export {
  logActivity,
  logSecurityAlert,
  recordAuthEvent,
  detectSuspiciousPayload,
  type LogActivityInput,
  type RecordAuthEventOptions,
} from './services/logger.js';
export type { Banner, CreateBannerInput, UpdateBannerInput } from './services/banner-storage.js';
export type {
  CompanyHeroSettings,
  CompanyHeroSlide,
  CompanyHeroData,
  CompanyHeroDraftSlide,
  CompanyHeroDraft,
  CompanyHeroAdminData,
  UpdateCompanyHeroSettingsInput,
  CreateCompanyHeroSlideInput,
  UpdateCompanyHeroSlideInput,
} from './services/company-hero-storage.js';
export {
  LANDING_SECTION_KEYS,
  LANDING_ICON_NAMES,
  DEFAULT_LANDING_PAGE_DOCUMENT,
  DEFAULT_SITE_PROFILE,
  landingPageDocumentSchema,
  siteProfileInputSchema,
  normalizeLandingPageDocument,
  normalizeSectionOrder,
  parseLandingPageDocument,
  buildDefaultLandingDocumentFromHero,
  collectLandingMediaUrls,
  isSafeHref,
  sanitizeHref,
  normalizeWhatsappNumber,
  type LandingSectionKey,
  type LandingIconName,
  type LandingPageDocument,
  type LandingHeroSlide,
  type SiteProfileData,
  type UpdateSiteProfileInput,
} from './services/landing-page-schema.js';
export type {
  LandingPagePublicData,
  LandingPageAdminData,
} from './services/landing-page-storage.js';
export { createPreviewToken, verifyPreviewToken } from './services/preview-token.js';
export { getRevalidateSecret, triggerWebRevalidation } from './services/revalidate-web.js';
export {
  isSeaweedEnabled,
  getSeaweedFilerUrl,
  getSeaweedNamespace,
  sanitizeMediaSegments,
  uploadToSeaweed,
  fetchFromSeaweed,
  deleteFromSeaweed,
  readMediaResponse,
  saveMediaAsset,
  inferContentType,
  type MediaFolder,
} from './services/storage.js';
export {
  DEFAULT_STORAGE_TYPES,
  STORAGE_CONDITION_PRESETS,
  normalizeStorageTypes,
  classifyStorageTone,
  isStorageCompatible,
  hasCaseInsensitiveDuplicate,
  matchesStorageFilter,
  assertInboundStorageCompatibility,
  prepareWarehouseStorageData,
  type StorageTone,
} from './services/storage-types.js';


