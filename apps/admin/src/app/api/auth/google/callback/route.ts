import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@fisherytrade/db';
import { logSecurityAlert, recordAuthEvent } from '@fisherytrade/api';
import {
  ADMIN_OAUTH_STATE_COOKIE,
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  getAdminRequestOrigin,
  getClientMeta,
  getGoogleOAuthConfig,
  isAllowedAdminEmail,
  safeNextPath,
  verifyOAuthStateCookie,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

function redirectWithClearedState(url: string) {
  const response = NextResponse.redirect(url);
  response.cookies.set(ADMIN_OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const origin = getAdminRequestOrigin(request);
  const oauth = getGoogleOAuthConfig();
  const { ip, userAgent } = getClientMeta(request);

  if (!oauth.configured) {
    return redirectWithClearedState(`${origin}/login?error=oauth_not_configured`);
  }

  const oauthError = request.nextUrl.searchParams.get('error');
  if (oauthError) {
    const code = oauthError === 'access_denied' ? 'oauth_cancelled' : 'oauth_failed';
    return redirectWithClearedState(`${origin}/login?error=${code}`);
  }

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const rawStateCookie = request.cookies.get(ADMIN_OAUTH_STATE_COOKIE)?.value;
  const verifiedState = verifyOAuthStateCookie(rawStateCookie, state);

  if (!code || !verifiedState) {
    return redirectWithClearedState(`${origin}/login?error=invalid_state`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: oauth.clientId,
        client_secret: oauth.clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: verifiedState.codeVerifier,
      }),
      cache: 'no-store',
    });

    if (!tokenRes.ok) {
      return redirectWithClearedState(`${origin}/login?error=oauth_failed`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return redirectWithClearedState(`${origin}/login?error=oauth_failed`);
    }

    const userinfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      cache: 'no-store',
    });

    if (!userinfoRes.ok) {
      return redirectWithClearedState(`${origin}/login?error=oauth_failed`);
    }

    const userinfo = (await userinfoRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    const normalizedEmail = userinfo.email?.trim().toLowerCase() || '';
    if (!normalizedEmail || userinfo.email_verified !== true) {
      await recordAuthEvent({
        db: prisma,
        ip,
        userAgent,
        email: normalizedEmail || null,
        success: false,
        failureReason: 'Email Google belum terverifikasi',
      }).catch(() => {});
      return redirectWithClearedState(`${origin}/login?error=email_unverified`);
    }

    if (!isAllowedAdminEmail(normalizedEmail)) {
      await recordAuthEvent({
        db: prisma,
        ip,
        userAgent,
        email: normalizedEmail,
        success: false,
        failureReason: 'Email Google tidak terdaftar di allowlist admin',
      }).catch(() => {});

      await logSecurityAlert(
        { db: prisma, user: null, clientIp: ip, userAgent },
        {
          severity: 'WARNING',
          action: 'UNAUTHORIZED_ADMIN_GOOGLE_LOGIN',
          summary: `Percobaan login admin via Google oleh email non-terdaftar '${normalizedEmail}' ditolak.`,
          targetType: 'ADMIN_AUTH',
          targetId: normalizedEmail,
          threatScore: 65,
          details: { email: normalizedEmail, ip, userAgent },
        }
      ).catch(() => {});

      return redirectWithClearedState(`${origin}/login?error=unauthorized_email`);
    }

    const displayName = userinfo.name?.trim() || normalizedEmail.split('@')[0] || 'Admin FisheryTrade';
    const picture = userinfo.picture?.trim() || null;

    const dbUser = await prisma.user.upsert({
      where: { email: normalizedEmail },
      update: {
        role: 'ADMIN',
        emailVerified: true,
        name: displayName,
        ...(picture ? { image: picture } : {}),
      },
      create: {
        email: normalizedEmail,
        name: displayName,
        image: picture,
        role: 'ADMIN',
        emailVerified: true,
      },
      select: { id: true, email: true, name: true, image: true },
    });

    await recordAuthEvent({
      db: prisma,
      ip,
      userAgent,
      email: dbUser.email,
      actorId: dbUser.id,
      actorRole: 'ADMIN',
      success: true,
    }).catch(() => {});

    const session = createAdminSession({
      userId: dbUser.id,
      email: dbUser.email,
      name: dbUser.name || displayName,
      picture: dbUser.image || picture,
    });

    const nextPath = safeNextPath(verifiedState.next, '/');
    const response = redirectWithClearedState(`${origin}${nextPath}`);
    response.cookies.set(ADMIN_SESSION_COOKIE, session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: session.maxAge,
    });
    return response;
  } catch (err) {
    console.error('[ADMIN_GOOGLE_OAUTH] Callback error:', err);
    return redirectWithClearedState(`${origin}/login?error=oauth_failed`);
  }
}
