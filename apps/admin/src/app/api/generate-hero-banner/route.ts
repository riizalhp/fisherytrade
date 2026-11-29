import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { api } from '@/trpc/server';
import { revalidatePath } from 'next/cache';
import { hasAdminSession } from '@/lib/admin-auth';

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

export async function POST(req: NextRequest) {
  try {
    if (process.env.NODE_ENV === 'production' && !(await hasAdminSession())) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const root = getRepoRoot();
    const scriptPath = path.join(root, 'scripts', 'generate_hero_banner.py');

    if (!fs.existsSync(scriptPath)) {
      return NextResponse.json(
        { success: false, error: 'Skrip pembuat gambar banner tidak ditemukan.' },
        { status: 500 }
      );
    }

    const isCreatingNewSlide = Boolean(body.saveAsNewBanner);
    const outputFilename = isCreatingNewSlide
      ? `hero-composed-${Date.now().toString(36)}.webp`
      : 'banner-hero-16-9.webp';

    const config = {
      badgeText: body.badgeText || 'PLATFORM EKSPOR RESMI INDONESIA',
      titleLine1: body.titleLine1 || 'EKSPOR PRODUK PERIKANAN',
      titleLine2: body.titleLine2 || 'INDONESIA KE SELURUH DUNIA',
      subtitleLine1: body.subtitleLine1 || 'Direct Supply Cold Storage · Sertifikasi HACCP & Ekspor Resmi',
      subtitleLine2: body.subtitleLine2 || 'Jaminan Rantai Dingin Terintegrasi (-20°C) Siap Muat ke Pasar Global',
      btnPrimary: body.btnPrimary || 'EKSPOR SEKARANG →',
      btnSecondary: body.btnSecondary || 'STOK DINGIN READY',
      metaText: body.metaText || 'Stok Aktif: 48.500+ kg Tersedia di 4 Fasilitas Cold Storage Berizin',
      bgPath: body.bgPath || 'apps/web/public/images/hero-processing-room.webp',
      fishPath: body.fishPath || 'apps/web/public/images/products/02-cakalang-utuh-beku.webp',
      outputFilename,
    };

    const configJson = JSON.stringify(config);

    // Run python script
    const { stdout, stderr } = await execFileAsync('python', [scriptPath, '--config', configJson]);

    if (stderr) {
      console.warn('generate_hero_banner python stderr:', stderr);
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
      // Create new banner in storage
      createdBanner = await api.banner.create({
        titleId: `${config.titleLine1} ${config.titleLine2}`.trim(),
        titleEn: body.titleEn || `${config.titleLine1} ${config.titleLine2}`.trim(),
        subtitleId: `${config.subtitleLine1} · ${config.subtitleLine2}`.trim(),
        subtitleEn: body.subtitleEn || undefined,
        badge: config.badgeText,
        badgeEn: body.badgeEn || undefined,
        imageUrl: parsedResult.publicUrl || `/images/banners/${outputFilename}`,
        targetUrl: body.targetUrl || '/produk',
        isActive: true,
        openNewTab: false,
      });
    }

    revalidatePath('/banners');

    return NextResponse.json({
      success: true,
      publicUrl: parsedResult.publicUrl,
      outputFilename,
      isNewSlide: isCreatingNewSlide,
      banner: createdBanner,
      message: isCreatingNewSlide
        ? 'Banner hero baru berhasil dibuat dan disimpan sebagai slide.'
        : 'Gambar banner hero default berhasil diperbarui dan diterapkan ke beranda.',
    });
  } catch (err: any) {
    console.error('Failed to generate hero banner in admin:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal merender gambar banner hero.' },
      { status: 500 }
    );
  }
}
