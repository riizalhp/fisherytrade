import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import {
  DEFAULT_LANDING_PAGE_DOCUMENT,
  DEFAULT_SITE_PROFILE,
  verifyPreviewToken,
  type LandingPagePublicData,
  type SiteProfileData,
} from '@fisherytrade/api';
import { api } from '../trpc/server';

const getCachedPublicLanding = unstable_cache(
  async (): Promise<LandingPagePublicData> => {
    return api.landingPage.getPublic();
  },
  ['landing-page-public-v1'],
  { tags: ['landing-page'], revalidate: 60 }
);

const getCachedSiteProfile = unstable_cache(
  async (): Promise<SiteProfileData> => {
    return api.landingPage.getSiteProfile();
  },
  ['site-profile-v1'],
  { tags: ['landing-page', 'site-profile'], revalidate: 60 }
);

export const getSiteProfile = cache(async (): Promise<SiteProfileData> => {
  try {
    return await getCachedSiteProfile();
  } catch (err) {
    console.error('Gagal memuat profil situs:', err);
    return DEFAULT_SITE_PROFILE;
  }
});

export const getLandingPage = cache(
  async (options?: { preview?: string; token?: string }): Promise<LandingPagePublicData> => {
    try {
      const wantsDraft = options?.preview === 'draft';
      if (wantsDraft && verifyPreviewToken(options?.token, 'landing-page')) {
        return await api.landingPage.getPreview({ token: options?.token });
      }
      if (options?.preview === '1') {
        return await api.landingPage.getPublic();
      }
      return await getCachedPublicLanding();
    } catch (err) {
      console.error('Gagal memuat konfigurasi landing page:', err);
      return {
        document: DEFAULT_LANDING_PAGE_DOCUMENT,
        siteProfile: await getSiteProfile(),
        version: 1,
        publishedAt: null,
      };
    }
  }
);
