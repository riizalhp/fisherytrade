/**
 * Sertifikat dan data legalitas yang tampil di halaman Mutu & Sertifikasi (/mutu).
 *
 * ATURAN PUBLIKASI KETAT:
 * 1. Hanya tampilkan sertifikat dengan status === 'active' dan publicMetadataApproved === true,
 *    serta memiliki holderName, issuer, dan number yang sudah diverifikasi tim.
 * 2. Jangan pernah menampilkan placeholder, nomor fiktif, atau badge "Terverifikasi" untuk entri
 *    yang belum disetujui.
 * 3. Sertifikat fasilitas pihak ketiga harus mencantumkan holderName / facilityName yang sebenarnya.
 * 4. Tautan View/Download PDF hanya boleh tampil jika publicDocumentApproved === true dan URL tersedia.
 */
export type CertificateStatus =
  | 'unverified'
  | 'active'
  | 'expired'
  | 'suspended'
  | 'revoked'
  | 'unknown';

export interface Certification {
  id: string;
  name: string;
  holderName: string;
  issuer: string;
  number: string;
  facilityName?: string;
  scope?: string;
  /** Format YYYY-MM-DD, opsional. */
  issuedAt?: string;
  /** Format YYYY-MM-DD, opsional. */
  validUntil?: string;
  status: CertificateStatus;
  verifiedAt?: string;
  publicMetadataApproved: boolean;
  publicDocumentApproved?: boolean;
  publicDocumentUrl?: string;
  publicPreviewUrl?: string;
}

export const CERTIFICATIONS: Certification[] = [];

export const verifiedCertifications = (): Certification[] =>
  CERTIFICATIONS.filter(
    (c) =>
      c.status === 'active' &&
      c.publicMetadataApproved === true &&
      c.name.trim().length > 0 &&
      c.holderName.trim().length > 0 &&
      c.issuer.trim().length > 0 &&
      c.number.trim().length > 0
  );

/**
 * Informasi legalitas tambahan yang hanya dipublikasikan setelah verifikasi dan persetujuan resmi.
 * Kosongkan bila belum disetujui untuk publikasi (jangan isi tanda strip '-' atau data fiktif).
 * NPWP tidak diekspos secara penuh di halaman publik.
 */
export interface CompanyLegalityOverrides {
  nib?: string;
  businessActivities?: string;
  exportRegistration?: string;
}

export const COMPANY_LEGALITY_OVERRIDES: CompanyLegalityOverrides = {};
