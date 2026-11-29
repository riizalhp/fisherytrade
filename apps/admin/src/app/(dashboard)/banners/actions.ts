'use server';

import { api } from '@/trpc/server';
import { revalidatePath } from 'next/cache';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';

const execFileAsync = promisify(execFile);

function getRepoRoot(): string {
  let curr = process.cwd();
  while (curr !== path.dirname(curr)) {
    if (fs.existsSync(path.join(curr, 'pnpm-workspace.yaml'))) {
      return curr;
    }
    curr = path.dirname(curr);
  }
  return process.cwd();
}

export interface BannerInput {
  titleId: string;
  titleEn: string;
  subtitleId?: string;
  subtitleEn?: string;
  badge?: string;
  badgeEn?: string;
  imageUrl: string;
  targetUrl: string;
  isActive?: boolean;
  order?: number;
  openNewTab?: boolean;
}

export interface HeroComposerInput {
  badgeText?: string;
  titleLine1?: string;
  titleLine2?: string;
  subtitleLine1?: string;
  subtitleLine2?: string;
  btnPrimary?: string;
  btnSecondary?: string;
  metaText?: string;
  bgPath?: string;
  fishPath?: string;
  saveAsNewBanner?: boolean;
}

export async function createBannerAction(input: BannerInput) {
  try {
    const banner = await api.banner.create({
      titleId: input.titleId.trim(),
      titleEn: input.titleEn.trim(),
      subtitleId: input.subtitleId?.trim() || undefined,
      subtitleEn: input.subtitleEn?.trim() || undefined,
      badge: input.badge?.trim() || undefined,
      badgeEn: input.badgeEn?.trim() || undefined,
      imageUrl: input.imageUrl.trim(),
      targetUrl: input.targetUrl?.trim() ?? '',
      isActive: input.isActive ?? true,
      order: input.order,
      openNewTab: input.openNewTab ?? false,
    });

    revalidatePath('/banners');
    return { success: true, banner };
  } catch (err: any) {
    console.error('Failed to create banner in admin:', err);
    return {
      success: false,
      error: err?.message || 'Gagal menambahkan banner baru.',
    };
  }
}

export async function updateBannerAction(id: string, input: Partial<BannerInput>) {
  try {
    const banner = await api.banner.update({
      id,
      titleId: input.titleId?.trim(),
      titleEn: input.titleEn?.trim(),
      subtitleId: input.subtitleId?.trim(),
      subtitleEn: input.subtitleEn?.trim(),
      badge: input.badge?.trim(),
      badgeEn: input.badgeEn?.trim(),
      imageUrl: input.imageUrl?.trim(),
      targetUrl: input.targetUrl?.trim(),
      isActive: input.isActive,
      order: input.order,
      openNewTab: input.openNewTab,
    });

    revalidatePath('/banners');
    return { success: true, banner };
  } catch (err: any) {
    console.error('Failed to update banner in admin:', err);
    return {
      success: false,
      error: err?.message || 'Gagal memperbarui data banner.',
    };
  }
}

export async function deleteBannerAction(id: string) {
  try {
    await api.banner.delete({ id });
    revalidatePath('/banners');
    return { success: true };
  } catch (err: any) {
    console.error('Failed to delete banner in admin:', err);
    return {
      success: false,
      error: err?.message || 'Gagal menghapus banner.',
    };
  }
}

export async function reorderBannersAction(orderedIds: string[]) {
  try {
    const banners = await api.banner.reorder({ orderedIds });
    revalidatePath('/banners');
    return { success: true, banners };
  } catch (err: any) {
    console.error('Failed to reorder banners in admin:', err);
    return {
      success: false,
      error: err?.message || 'Gagal mengubah urutan banner.',
    };
  }
}

export async function toggleBannerActiveAction(id: string) {
  try {
    const banner = await api.banner.toggleActive({ id });
    revalidatePath('/banners');
    return { success: true, banner };
  } catch (err: any) {
    console.error('Failed to toggle banner status in admin:', err);
    return {
      success: false,
      error: err?.message || 'Gagal mengubah status banner.',
    };
  }
}

export async function generateHeroBannerAction(input: HeroComposerInput) {
  try {
    const root = getRepoRoot();
    const scriptPath = path.join(root, 'scripts', 'generate_hero_banner.py');

    if (!fs.existsSync(scriptPath)) {
      return {
        success: false,
        error: 'Skrip pembuat gambar banner tidak ditemukan.',
      };
    }

    const isCreatingNewSlide = Boolean(input.saveAsNewBanner);
    const outputFilename = isCreatingNewSlide
      ? `hero-composed-${Date.now().toString(36)}.webp`
      : 'banner-hero-16-9.webp';

    const config = {
      badgeText: input.badgeText || 'PLATFORM EKSPOR RESMI INDONESIA',
      titleLine1: input.titleLine1 || 'EKSPOR PRODUK PERIKANAN',
      titleLine2: input.titleLine2 || 'INDONESIA KE SELURUH DUNIA',
      subtitleLine1: input.subtitleLine1 || 'Direct Supply Cold Storage · Sertifikasi HACCP & Ekspor Resmi',
      subtitleLine2: input.subtitleLine2 || 'Jaminan Rantai Dingin Terintegrasi (-20°C) Siap Muat ke Pasar Global',
      btnPrimary: input.btnPrimary || 'EKSPOR SEKARANG →',
      btnSecondary: input.btnSecondary || 'STOK DINGIN READY',
      metaText: input.metaText || 'Stok Aktif: 48.500+ kg Tersedia di 4 Fasilitas Cold Storage Berizin',
      bgPath: input.bgPath || 'apps/web/public/images/hero-processing-room.webp',
      fishPath: input.fishPath || 'apps/web/public/images/products/02-cakalang-utuh-beku.webp',
      outputFilename,
    };

    const { stdout, stderr } = await execFileAsync('python', [scriptPath, '--config', JSON.stringify(config)]);

    if (stderr) {
      console.warn('generate_hero_banner stderr:', stderr);
    }

    let parsedResult: any = {};
    try {
      parsedResult = JSON.parse(stdout.trim());
    } catch {
      parsedResult = {
        success: true,
        publicUrl: isCreatingNewSlide ? `/images/banners/${outputFilename}` : '/images/banner-hero-16-9.webp',
      };
    }

    let createdBanner = null;
    if (isCreatingNewSlide) {
      createdBanner = await api.banner.create({
        titleId: `${config.titleLine1} ${config.titleLine2}`.trim(),
        titleEn: `${config.titleLine1} ${config.titleLine2}`.trim(),
        subtitleId: `${config.subtitleLine1} · ${config.subtitleLine2}`.trim(),
        badge: config.badgeText,
        imageUrl: parsedResult.publicUrl || `/images/banners/${outputFilename}`,
        targetUrl: '/produk',
        isActive: true,
        openNewTab: false,
      });
    }

    revalidatePath('/banners');

    return {
      success: true,
      publicUrl: parsedResult.publicUrl,
      outputFilename,
      banner: createdBanner,
      message: isCreatingNewSlide
        ? 'Banner hero baru berhasil dibuat dan ditambahkan ke daftar slide.'
        : 'Gambar banner hero default berhasil diperbarui dan diterapkan ke beranda.',
    };
  } catch (err: any) {
    console.error('Failed to generate hero banner in server action:', err);
    return {
      success: false,
      error: err?.message || 'Gagal merender gambar banner.',
    };
  }
}
