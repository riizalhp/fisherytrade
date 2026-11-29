import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_OAUTH_STATE_COOKIE,
  createOAuthStateCookie,
  createPkcePair,
  getAdminRequestOrigin,
  getAllowedAdminEmails,
  getGoogleOAuthConfig,
  getSessionSecret,
  safeNextPath,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const origin = getAdminRequestOrigin(request);
  const oauth = getGoogleOAuthConfig();

  if (!oauth.configured || !getSessionSecret()) {
    return NextResponse.redirect(`${origin}/login?error=oauth_not_configured`);
  }

  if (getAllowedAdminEmails().length === 0) {
    return NextResponse.redirect(`${origin}/login?error=allowlist_empty`);
  }

  const next = safeNextPath(request.nextUrl.searchParams.get('next'), '/');
  const { state, codeVerifier, codeChallenge } = createPkcePair();
  const stateCookie = createOAuthStateCookie({ state, codeVerifier, next });

  const redirectUri = `${origin}/api/auth/google/callback`;
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', oauth.clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('prompt', 'select_account');

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set(ADMIN_OAUTH_STATE_COOKIE, stateCookie.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: stateCookie.maxAge,
  });
  return response;
}
