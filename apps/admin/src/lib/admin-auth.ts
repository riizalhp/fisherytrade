import { cache } from 'react';
import { createHmac, randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_SESSION_COOKIE = 'fisherytrade_admin_session';
export const ADMIN_OAUTH_STATE_COOKIE = 'fisherytrade_admin_oauth_state';

const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 jam
const OAUTH_STATE_TTL_SECONDS = 60 * 10; // 10 menit

export interface AdminSession {
  userId: string;
  email: string;
  name: string;
  picture: string | null;
  authMethod?: 'google' | 'credentials';
  exp: number;
}

interface OAuthStatePayload {
  state: string;
  codeVerifier: string;
  next: string;
  exp: number;
}

export function getSessionSecret(): string {
  if (process.env.ADMIN_SESSION_SECRET?.trim()) {
    return process.env.ADMIN_SESSION_SECRET.trim();
  }
  if (process.env.NODE_ENV !== 'production') {
    return 'fisherytrade-local-development-session-secret';
  }
  return '';
}

export function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  return {
    clientId,
    clientSecret,
    configured: Boolean(clientId && clientSecret),
  };
}

/**
 * Daftar email Google yang diizinkan masuk ke panel admin.
 * Fail-closed: jika kosong, tidak ada akun Google yang boleh masuk.
 */
export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_ALLOWED_EMAILS || '';
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.includes('@'))
    )
  );
}

export function isAllowedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const allowed = getAllowedAdminEmails();
  return allowed.includes(normalized);
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Kredensial login biasa sementara sebelum dikembalikan ke Google OAuth.
 */
export function getTemporaryAdminCredentials() {
  return {
    username: process.env.ADMIN_TEMP_USERNAME?.trim() || 'admin',
    password: process.env.ADMIN_TEMP_PASSWORD?.trim() || 'admin123',
  };
}

export function safeNextPath(value: unknown, fallback = '/'): string {
  if (typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }
  return value;
}

export function getClientMeta(request: Request) {
  const ip =
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    null;
  const userAgent = request.headers.get('user-agent') ?? null;
  return { ip, userAgent };
}

/**
 * Menentukan origin publik admin secara aman di balik reverse proxy (Caddy/Cloudflare) maupun lokal.
 */
export function getAdminRequestOrigin(request: Request): string {
  const explicit = process.env.ADMIN_AUTH_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || request.headers.get('host')?.trim();
  if (host && !host.startsWith('0.0.0.0')) {
    const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
    const proto =
      request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
      (isLocal ? 'http' : 'https');
    return `${proto}://${host}`;
  }

  const domain = process.env.ADMIN_DOMAIN?.trim();
  if (domain && process.env.NODE_ENV === 'production') {
    return `https://${domain}`;
  }

  return new URL(request.url).origin;
}

function signToken(payloadObject: object): { token: string; secret: string } {
  const secret = getSessionSecret();
  if (!secret) throw new Error('ADMIN_SESSION_SECRET belum dikonfigurasi.');
  const payload = Buffer.from(JSON.stringify(payloadObject)).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return { token: `${payload}.${signature}`, secret };
}

function verifyToken<T extends { exp?: number }>(token?: string | null): T | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;

  const expected = createHmac('sha256', secret).update(payload).digest();
  let supplied: Buffer;
  try {
    supplied = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T;
    if (!decoded.exp || decoded.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function createPkcePair() {
  const state = randomBytes(32).toString('base64url');
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  return { state, codeVerifier, codeChallenge };
}

export function createOAuthStateCookie(input: { state: string; codeVerifier: string; next: string }) {
  const payload: OAuthStatePayload = {
    state: input.state,
    codeVerifier: input.codeVerifier,
    next: safeNextPath(input.next),
    exp: Math.floor(Date.now() / 1000) + OAUTH_STATE_TTL_SECONDS,
  };
  const { token } = signToken(payload);
  return { token, maxAge: OAUTH_STATE_TTL_SECONDS };
}

export function verifyOAuthStateCookie(token?: string | null, expectedState?: string | null): OAuthStatePayload | null {
  if (!token || !expectedState) return null;
  const decoded = verifyToken<OAuthStatePayload>(token);
  if (!decoded?.state || !decoded.codeVerifier) return null;
  const left = Buffer.from(decoded.state);
  const right = Buffer.from(expectedState);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return decoded;
}

export function createAdminSession(input: {
  userId: string;
  email: string;
  name: string;
  picture?: string | null;
  authMethod?: 'google' | 'credentials';
}) {
  const payload: AdminSession = {
    userId: input.userId,
    email: input.email.trim().toLowerCase(),
    name: input.name,
    picture: input.picture ?? null,
    authMethod: input.authMethod ?? 'google',
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const { token } = signToken(payload);
  return { token, maxAge: SESSION_TTL_SECONDS };
}

export function verifyAdminSession(token?: string | null): AdminSession | null {
  const decoded = verifyToken<AdminSession>(token);
  if (!decoded?.userId || !decoded.email) return null;
  // Login sementara via username/password tidak memakai allowlist email Google.
  if (decoded.authMethod === 'credentials') {
    return decoded;
  }
  // Re-verifikasi terhadap allowlist agar jika email dicabut dari env, sesi lama langsung tidak berlaku.
  if (!isAllowedAdminEmail(decoded.email)) return null;
  return decoded;
}

export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  const cookieStore = await cookies();
  return verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
});

export async function hasAdminSession(): Promise<boolean> {
  const session = await getAdminSession();
  return Boolean(session);
}
