export type LandingLocale = 'id' | 'en';

export interface LocalizedText {
  id: string;
  en: string;
}

export type LandingSectionKey =
  | 'hero'
  | 'whoWeAre'
  | 'ourDifference'
  | 'featuredCatalog'
  | 'ourJourney'
  | 'visionMission'
  | 'digitalApproach'
  | 'ourCommitment'
  | 'contactCta';

export type LandingIconName =
  | 'handshake'
  | 'warehouse'
  | 'snowflake'
  | 'messages'
  | 'package'
  | 'shield'
  | 'truck'
  | 'check';

export interface LandingHeroSlide {
  id: string;
  imageUrl: string;
  altText?: string;
  isActive: boolean;
  order: number;
}

export interface LandingAnnouncementConfig {
  enabled: boolean;
  text: LocalizedText;
  linkLabel: LocalizedText;
  linkUrl: string;
}

export interface LandingSeoConfig {
  title: LocalizedText;
  description: LocalizedText;
  ogImageUrl: string;
}

export interface LandingHeroSectionConfig {
  enabled: boolean;
  mediaMode: 'slideshow' | 'video';
  videoUrl: string;
  posterUrl: string;
  eyebrow: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  showPrimaryBtn: boolean;
  primaryBtnLabel: LocalizedText;
  primaryBtnUrl: string;
  showSecondaryBtn: boolean;
  secondaryBtnLabel: LocalizedText;
  secondaryBtnUrl: string;
  showStats: boolean;
  statWarehousesLabel: LocalizedText;
  statProductsLabel: LocalizedText;
  statModelLabel: LocalizedText;
  statModelValue: LocalizedText;
  slideIntervalSec: number;
  maxActiveSlides: number;
  slides: LandingHeroSlide[];
}

export interface LandingWhoWeAreConfig {
  enabled: boolean;
  eyebrow: LocalizedText;
  title: LocalizedText;
  paragraphs: LocalizedText[];
  imageUrl: string;
  imageAlt: LocalizedText;
  imageCaption: LocalizedText;
  primaryBtnLabel: LocalizedText;
  primaryBtnUrl: string;
  secondaryBtnLabel: LocalizedText;
  secondaryBtnUrl: string;
}

export interface LandingPillarItem {
  id: string;
  icon: LandingIconName;
  title: LocalizedText;
  desc: LocalizedText;
}

export interface LandingOurDifferenceConfig {
  enabled: boolean;
  eyebrow: LocalizedText;
  title: LocalizedText;
  intro: LocalizedText;
  items: LandingPillarItem[];
}

export interface LandingFeaturedCatalogConfig {
  enabled: boolean;
  eyebrow: LocalizedText;
  title: LocalizedText;
  intro: LocalizedText;
  maxItems: number;
  showWarehouses: boolean;
}

export interface LandingJourneyStep {
  id: string;
  num: string;
  title: LocalizedText;
  desc: LocalizedText;
  imageUrl: string;
  imageAlt: LocalizedText;
}

export interface LandingOurJourneyConfig {
  enabled: boolean;
  eyebrow: LocalizedText;
  title: LocalizedText;
  intro: LocalizedText;
  steps: LandingJourneyStep[];
}

export interface LandingMissionItem {
  id: string;
  text: LocalizedText;
}

export interface LandingVisionMissionConfig {
  enabled: boolean;
  visionEyebrow: LocalizedText;
  visionTitle: LocalizedText;
  visionQuote: LocalizedText;
  missionEyebrow: LocalizedText;
  missions: LandingMissionItem[];
}

export interface LandingDigitalApproachConfig {
  enabled: boolean;
  eyebrow: LocalizedText;
  title: LocalizedText;
  bodies: LocalizedText[];
  cards: LandingPillarItem[];
}

export interface LandingCommitmentPillar {
  id: string;
  title: LocalizedText;
  desc: LocalizedText;
  imageUrl: string;
  imageAlt: LocalizedText;
}

export interface LandingOurCommitmentConfig {
  enabled: boolean;
  eyebrow: LocalizedText;
  title: LocalizedText;
  qualityLinkLabel: LocalizedText;
  qualityLinkUrl: string;
  pillars: LandingCommitmentPillar[];
}

export interface LandingContactCtaConfig {
  enabled: boolean;
  eyebrow: LocalizedText;
  title: LocalizedText;
  desc: LocalizedText;
  primaryBtnLabel: LocalizedText;
  primaryBtnUrl: string;
  secondaryBtnLabel: LocalizedText;
  secondaryBtnUrl: string;
  whatsappBtnLabel: LocalizedText;
  whatsappPrefill: LocalizedText;
  showInquiryForm: boolean;
  inquiryTitle: LocalizedText;
  inquiryIntro: LocalizedText;
}

export interface LandingPageDocument {
  schemaVersion: 1;
  sectionsOrder: LandingSectionKey[];
  announcement: LandingAnnouncementConfig;
  seo: LandingSeoConfig;
  hero: LandingHeroSectionConfig;
  whoWeAre: LandingWhoWeAreConfig;
  ourDifference: LandingOurDifferenceConfig;
  featuredCatalog: LandingFeaturedCatalogConfig;
  ourJourney: LandingOurJourneyConfig;
  visionMission: LandingVisionMissionConfig;
  digitalApproach: LandingDigitalApproachConfig;
  ourCommitment: LandingOurCommitmentConfig;
  contactCta: LandingContactCtaConfig;
}

export interface SiteProfileData {
  id: string;
  brandName: string;
  legalName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  linkedinUrl: string;
  updatedAt: string;
}

export type UpdateSiteProfileInput = Omit<SiteProfileData, 'id' | 'updatedAt'>;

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
