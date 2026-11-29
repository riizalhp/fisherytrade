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
    const replaceHeroDefault =
      formData.get('replaceHeroDefault') === 'true' || formData.get('target') === 'hero-default';

    if (!file) {
      return NextResponse.json({ success: false, error: 'Tidak ada file yang diunggah.' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (replaceHeroDefault) {
      const saved = await saveMediaAsset({
        folder: 'banners',
        filename: 'banner-hero-16-9.webp',
        body: buffer,
        contentType: file.type || 'image/webp',
        localSubdirOverride: '',
      });

      return NextResponse.json({
        success: true,
        url: saved.url,
        filename: saved.filename,
        isHeroDefault: true,
        storage: saved.storage,
      });
    }

    const ext = path.extname(file.name) || '.webp';
    const baseName = path
      .basename(file.name, ext)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-');
    const safeName = `${baseName}-${Date.now().toString(36)}${ext}`;

    const saved = await saveMediaAsset({
      folder: 'banners',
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
    const message = err instanceof Error ? err.message : 'Gagal mengunggah gambar banner.';
    console.error('Upload banner error in admin:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
