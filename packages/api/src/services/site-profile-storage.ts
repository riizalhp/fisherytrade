import { prisma } from '@fisherytrade/db';
import {
  DEFAULT_SITE_PROFILE,
  normalizeWhatsappNumber,
  type SiteProfileData,
  type UpdateSiteProfileInput,
} from './landing-page-schema.js';
import { triggerWebRevalidation } from './revalidate-web.js';

function getEnvFallbackProfile(): SiteProfileData {
  return {
    id: 'default',
    brandName: 'FisheryTrade',
    legalName: process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME?.trim() || '',
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || '',
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || '',
    whatsappNumber: normalizeWhatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER),
    address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS?.trim() || '',
    linkedinUrl: process.env.NEXT_PUBLIC_LINKEDIN_URL?.trim() || '',
    updatedAt: DEFAULT_SITE_PROFILE.updatedAt,
  };
}

export async function getSiteProfileData(): Promise<SiteProfileData> {
  const [row, heroRow] = await Promise.all([
    prisma.siteProfileSetting.findUnique({ where: { id: 'default' } }),
    prisma.companyHeroSetting.findUnique({
      where: { id: 'default' },
      select: { whatsappNumber: true, updatedAt: true },
    }),
  ]);

  const fallback = getEnvFallbackProfile();
  if (!row) {
    return {
      ...fallback,
      whatsappNumber: heroRow?.whatsappNumber
        ? normalizeWhatsappNumber(heroRow.whatsappNumber)
        : fallback.whatsappNumber,
      updatedAt: (heroRow?.updatedAt ?? new Date(0)).toISOString(),
    };
  }

  return {
    id: row.id,
    brandName: row.brandName || fallback.brandName,
    legalName: row.legalName || fallback.legalName,
    email: row.email || fallback.email,
    phone: row.phone || fallback.phone,
    whatsappNumber: normalizeWhatsappNumber(row.whatsappNumber || heroRow?.whatsappNumber || fallback.whatsappNumber),
    address: row.address || fallback.address,
    linkedinUrl: row.linkedinUrl || fallback.linkedinUrl,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function updateSiteProfileData(
  input: UpdateSiteProfileInput,
  actorId?: string | null
): Promise<SiteProfileData> {
  const normalizedWa = normalizeWhatsappNumber(input.whatsappNumber);

  const row = await prisma.$transaction(async (tx) => {
    const saved = await tx.siteProfileSetting.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        brandName: input.brandName.trim() || 'FisheryTrade',
        legalName: input.legalName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        whatsappNumber: normalizedWa,
        address: input.address.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
        updatedById: actorId ?? null,
      },
      update: {
        brandName: input.brandName.trim() || 'FisheryTrade',
        legalName: input.legalName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        whatsappNumber: normalizedWa,
        address: input.address.trim(),
        linkedinUrl: input.linkedinUrl.trim(),
        updatedById: actorId ?? null,
      },
    });

    // Jaga kompatibilitas dengan kolom whatsappNumber di CompanyHeroSetting bila sudah ada
    await tx.companyHeroSetting.updateMany({
      where: { id: 'default' },
      data: { whatsappNumber: normalizedWa },
    });

    return saved;
  });

  await triggerWebRevalidation(['landing-page', 'site-profile'], ['/id/perusahaan', '/en/perusahaan']);

  return {
    id: row.id,
    brandName: row.brandName,
    legalName: row.legalName,
    email: row.email,
    phone: row.phone,
    whatsappNumber: row.whatsappNumber,
    address: row.address,
    linkedinUrl: row.linkedinUrl,
    updatedAt: row.updatedAt.toISOString(),
  };
}
