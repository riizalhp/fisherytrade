/**
 * Sertifikat yang tampil di halaman Mutu & Sertifikasi.
 *
 * Isi HANYA sertifikat yang dokumennya sudah dipegang tim, lengkap dengan nomor dan penerbit.
 * Entri tanpa nomor tidak dirender. Klaim yang sebelumnya tertulis di situs dan masih perlu
 * dibuktikan (lihat docs/plans/2026-11-20-rancangan-landing-page-dan-navigasi.md bagian 13):
 * SKP/HACCP, registrasi US FDA Food Facility, nomor approval unit pengolahan Uni Eropa,
 * registrasi GACC Cina, dan kepatuhan Kementerian Kesehatan Jepang.
 *
 * Contoh entri:
 * { name: 'Sertifikat Kelayakan Pengolahan (SKP)', issuer: 'Kementerian Kelautan dan Perikanan', number: '...', validUntil: '2027-12-31' }
 */
export interface Certification {
  name: string;
  issuer: string;
  number: string;
  /** Format YYYY-MM-DD, opsional. */
  validUntil?: string;
}

export const CERTIFICATIONS: Certification[] = [];

export const verifiedCertifications = () => CERTIFICATIONS.filter((c) => c.number.trim().length > 0);
