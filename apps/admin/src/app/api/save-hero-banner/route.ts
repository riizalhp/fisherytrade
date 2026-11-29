import { NextRequest, NextResponse } from 'next/server';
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
        { success: false, error: 'Tidak ada file gambar yang dikirim.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const saved = await saveMediaAsset({
      folder: 'banners',
      filename: 'banner-hero-16-9.webp',
      body: buffer,
      contentType: file.type || 'image/webp',
      localSubdirOverride: '',
    });

    const timestamp = Date.now();

    return NextResponse.json({
      success: true,
      message: 'Banner hero 16:9 berhasil diperbarui!',
      url: `${saved.url}?v=${timestamp}`,
      updatedAt: timestamp,
      storage: saved.storage,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan banner.';
    console.error('Error saving hero banner in admin:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
