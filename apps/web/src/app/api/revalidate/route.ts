import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { getRevalidateSecret } from '@fisherytrade/api';

function isAuthorized(provided: string | null, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const expected = getRevalidateSecret();
  const provided =
    req.headers.get('x-revalidate-secret') ||
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    null;

  if (!isAuthorized(provided, expected)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  let tags = ['landing-page'];
  let paths = ['/id/perusahaan', '/en/perusahaan'];

  try {
    const body = (await req.json()) as { tags?: unknown; paths?: unknown };
    if (Array.isArray(body?.tags)) {
      const cleanTags = body.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0);
      if (cleanTags.length > 0) tags = cleanTags;
    }
    if (Array.isArray(body?.paths)) {
      const cleanPaths = body.paths.filter(
        (p): p is string => typeof p === 'string' && p.startsWith('/') && !p.startsWith('//')
      );
      if (cleanPaths.length > 0) paths = cleanPaths;
    }
  } catch {
    // Gunakan default tags & paths bila body kosong
  }

  for (const tag of tags) {
    revalidateTag(tag);
  }
  for (const p of paths) {
    revalidatePath(p);
  }

  return NextResponse.json({ ok: true, revalidated: { tags, paths } });
}
