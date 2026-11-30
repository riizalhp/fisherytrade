import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import { saveMediaAsset } from '@fisherytrade/api';
import { hasAdminSession } from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  try {
    if (process.env.NODE_ENV === 'production' && !(await hasAdminSession())) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada file gambar yang diunggah.' },
        { status: 400 }
      );
    }

    const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/jpg'];
    if (!validMimes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|avif)$/i)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Format file tidak didukung. Harap unggah format JPG, PNG, WebP, atau AVIF.',
        },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: 'Ukuran file terlalu besar. Maksimum ukuran gambar adalah 10MB.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = path.extname(file.name) || '.webp';
    const baseName =
      path
        .basename(file.name, ext)
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'warehouse';
    const safeName = `${baseName}-${Date.now().toString(36)}${ext}`;

    const saved = await saveMediaAsset({
      folder: 'warehouses',
      filename: safeName,
      body: buffer,
      contentType: file.type || 'image/webp',
    });

    return NextResponse.json({
      success: true,
      url: saved.url,
      filename: saved.filename,
      storage: saved.storage,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengunggah foto gudang.';
    console.error('Upload warehouse image error in admin:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
