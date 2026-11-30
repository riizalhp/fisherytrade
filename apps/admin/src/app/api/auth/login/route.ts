import { NextResponse } from 'next/server';
import { prisma } from '@fisherytrade/db';
import { recordAuthEvent } from '@fisherytrade/api';
import {
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  getAdminRequestOrigin,
  getClientMeta,
  getSessionSecret,
  getTemporaryAdminCredentials,
  safeEqual,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

// TODO: Sementara diaktifkan untuk login username/password (admin / admin123).
// Kembalikan ke mode Google OAuth (410) setelah akses sementara selesai.
export async function POST(request: Request) {
  const secret = getSessionSecret();
  if (!secret) {
    return NextResponse.json(
      { success: false, error: 'Konfigurasi sesi admin di server belum lengkap.' },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const rawUsername = body && typeof body === 'object' ? (body as Record<string, unknown>).username : undefined;
  const rawPassword = body && typeof body === 'object' ? (body as Record<string, unknown>).password : undefined;

  const username = typeof rawUsername === 'string' ? rawUsername.trim() : '';
  const password = typeof rawPassword === 'string' ? rawPassword : '';

  const credentials = getTemporaryAdminCredentials();
  const { ip, userAgent } = getClientMeta(request);

  const usernameValid = Boolean(username) && safeEqual(username, credentials.username);
  const passwordValid = Boolean(password) && safeEqual(password, credentials.password);

  if (!usernameValid || !passwordValid) {
    await recordAuthEvent({
      db: prisma,
      ip,
      userAgent,
      email: username || null,
      success: false,
      failureReason: 'Username atau password admin tidak cocok',
    }).catch(() => {});

    return NextResponse.json(
      { success: false, error: 'Username atau password salah.' },
      { status: 401 }
    );
  }

  const fallbackEmail = 'admin@fisherytrade.id';
  const fallbackName = 'Admin FisheryTrade';
  let userId = 'temp-admin';
  let email = fallbackEmail;
  let name = fallbackName;

  try {
    const dbUser = await prisma.user.upsert({
      where: { email: fallbackEmail },
      update: {
        role: 'ADMIN',
        emailVerified: true,
        name: fallbackName,
      },
      create: {
        email: fallbackEmail,
        name: fallbackName,
        role: 'ADMIN',
        emailVerified: true,
      },
      select: { id: true, email: true, name: true },
    });

    userId = dbUser.id;
    email = dbUser.email;
    name = dbUser.name || fallbackName;

    await recordAuthEvent({
      db: prisma,
      ip,
      userAgent,
      email,
      actorId: userId,
      actorRole: 'ADMIN',
      success: true,
    }).catch(() => {});
  } catch (err) {
    console.warn('[ADMIN_TEMP_LOGIN] Gagal menyinkronkan user ke DB, memakai sesi lokal:', err);
  }

  const session = createAdminSession({
    userId,
    email,
    name,
    picture: null,
    authMethod: 'credentials',
  });

  const isHttps = getAdminRequestOrigin(request).startsWith('https://');
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, session.token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: session.maxAge,
  });

  return response;
}
