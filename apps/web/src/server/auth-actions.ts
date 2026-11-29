'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { appRouter, createTRPCContext } from '@fisherytrade/api';
import { auth, APIError, type User } from '@fisherytrade/auth';
import { prisma } from '@fisherytrade/db';
import { asLocale, href, safeNextPath } from '../lib/site';
import { isCountryCode } from '../lib/countries';

export interface AuthFormState {
  error?:
    | 'errInvalid'
    | 'errExists'
    | 'errPasswordShort'
    | 'errEmail'
    | 'errName'
    | 'errCompany'
    | 'errCountry'
    | 'errGeneric'
    | 'errOtpInvalid'
    | 'errOtpSend';
  field?: string;
  values?: Record<string, string>;
  /** 'otp' berarti formulir harus beralih ke langkah kode verifikasi. */
  status?: 'otp';
  email?: string;
  next?: string;
}

const OTP_RE = /^\d{6}$/;
type OtpType = 'email-verification';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function apiErrorCode(error: unknown): string {
  if (error instanceof APIError) {
    const body = error.body as { code?: string } | undefined;
    return body?.code ?? String(error.status);
  }
  return '';
}

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = asLocale(str(formData, 'locale'));
  const email = str(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const next = safeNextPath(str(formData, 'next'), href(locale, '/akun'));
  const values = { email };

  if (!EMAIL_RE.test(email)) return { error: 'errEmail', field: 'email', values };
  if (!password) return { error: 'errInvalid', field: 'password', values };

  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch (error) {
    const code = apiErrorCode(error);
    if (code.includes('INVALID') || code === 'UNAUTHORIZED') return { error: 'errInvalid', field: 'password', values };
    console.error('Gagal masuk:', code || error);
    return { error: 'errGeneric', values };
  }

  redirect(next);
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = asLocale(str(formData, 'locale'));
  const name = str(formData, 'name');
  const email = str(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const company = str(formData, 'company');
  const country = str(formData, 'country').toUpperCase();
  const next = safeNextPath(str(formData, 'next'), href(locale, '/akun'));
  const values = { name, email, company, country };

  if (!name) return { error: 'errName', field: 'name', values };
  if (!EMAIL_RE.test(email)) return { error: 'errEmail', field: 'email', values };
  if (password.length < 8) return { error: 'errPasswordShort', field: 'password', values };
  if (company.length < 2) return { error: 'errCompany', field: 'company', values };
  if (!isCountryCode(country)) return { error: 'errCountry', field: 'country', values };

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return { error: 'errExists', field: 'email', values };

  let user: User;
  try {
    const result = await auth.api.signUpEmail({
      body: { email, password, name },
      headers: await headers(),
    });
    user = result.user as unknown as User;
  } catch (error) {
    const code = apiErrorCode(error);
    if (code.includes('ALREADY_EXISTS')) return { error: 'errExists', field: 'email', values };
    if (code.includes('PASSWORD_TOO_SHORT')) return { error: 'errPasswordShort', field: 'password', values };
    if (code.includes('INVALID_EMAIL')) return { error: 'errEmail', field: 'email', values };
    console.error('Gagal mendaftar:', code || error);
    return { error: 'errGeneric', values };
  }

  // Akun sudah dibuat (belum masuk karena autoSignIn: false). Data perusahaan disimpan lewat API
  // dengan pengguna yang baru dibuat; bila gagal, pengguna tetap diminta melengkapinya setelah verifikasi.
  let companySaved = true;
  try {
    const caller = appRouter.createCaller(await createTRPCContext({ session: null, user }));
    await caller.account.saveCompany({ name: company, country });
  } catch (error) {
    companySaved = false;
    console.error('Gagal menyimpan perusahaan setelah daftar:', error);
  }

  const afterVerify = companySaved ? next : `${href(locale, '/akun/profil')}?perusahaan=gagal`;

  // Akun sudah dibuat tanpa sesi aktif. Minta kode konfirmasi email via OTP sebelum
  // pembeli otomatis masuk ke area akun, memakai SMTP yang sama dengan OTP Employr.
  try {
    await auth.api.sendVerificationOTP({
      body: { email, type: 'email-verification' },
      headers: await headers(),
    });
  } catch (error) {
    console.error('Gagal mengirim OTP pendaftaran:', apiErrorCode(error) || error);
    return { status: 'otp', email, next: afterVerify, values, error: 'errOtpSend' };
  }

  return { status: 'otp', email, next: afterVerify, values };
}

export async function verifySignUpOtpAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const locale = asLocale(str(formData, 'locale'));
  const email = str(formData, 'email').toLowerCase();
  const otp = str(formData, 'otp');
  const next = safeNextPath(str(formData, 'next'), href(locale, '/akun'));

  if (!OTP_RE.test(otp)) {
    return { status: 'otp', email, next, error: 'errOtpInvalid', field: 'otp' };
  }

  try {
    await auth.api.verifyEmailOTP({ body: { email, otp }, headers: await headers() });
  } catch (error) {
    const code = apiErrorCode(error);
    console.error('Gagal verifikasi OTP pendaftaran:', code || error);
    return { status: 'otp', email, next, error: 'errOtpInvalid', field: 'otp' };
  }

  redirect(next);
}

/** Kirim ulang kode dari halaman verifikasi. */
export async function resendOtpAction(email: string, type: OtpType): Promise<{ ok: boolean }> {
  const clean = email.trim().toLowerCase();
  if (!EMAIL_RE.test(clean)) return { ok: false };

  try {
    await auth.api.sendVerificationOTP({
      body: { email: clean, type },
      headers: await headers(),
    });
    return { ok: true };
  } catch (error) {
    console.error('Gagal mengirim ulang OTP:', apiErrorCode(error) || error);
    return { ok: false };
  }
}

export async function signOutAction(formData: FormData) {
  const locale = asLocale(str(formData, 'locale'));
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    console.error('Gagal keluar:', error);
  }
  redirect(href(locale));
}

export interface ForgotPasswordState {
  status?: 'idle' | 'success' | 'error';
  error?: 'errEmail' | 'errGeneric';
  field?: string;
  email?: string;
  devResetUrl?: string;
}

export interface ResetPasswordState {
  status?: 'idle' | 'success' | 'error';
  error?:
    | 'errPasswordShort'
    | 'errPasswordMismatch'
    | 'errTokenInvalid'
    | 'errGeneric';
  field?: string;
}

export async function requestPasswordResetAction(
  _prev: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const locale = asLocale(str(formData, 'locale'));
  const email = str(formData, 'email').toLowerCase();

  if (!EMAIL_RE.test(email)) {
    return { status: 'error', error: 'errEmail', field: 'email', email };
  }

  try {
    const webUrl =
      process.env.NEXT_PUBLIC_WEB_URL ||
      process.env.BETTER_AUTH_URL ||
      'http://localhost:4001';
    const redirectTo = `${webUrl}/${locale}/lupa-sandi`;

    await auth.api.requestPasswordReset({
      body: { email, redirectTo },
      headers: await headers(),
    });

    let devResetUrl: string | undefined;
    if (process.env.NODE_ENV !== 'production') {
      try {
        const { prisma } = await import('@fisherytrade/db');
        const user = await prisma.user.findUnique({ where: { email } });
        if (user) {
          const verification = await prisma.verification.findFirst({
            where: {
              value: user.id,
              identifier: { startsWith: 'reset-password:' },
            },
            orderBy: { createdAt: 'desc' },
          });
          if (verification) {
            const token = verification.identifier.replace('reset-password:', '');
            devResetUrl = `${webUrl}/${locale}/lupa-sandi?token=${token}`;
          }
        }
      } catch (err) {
        console.warn('Gagal membaca token verifikasi untuk dev helper:', err);
      }
    }

    return { status: 'success', email, devResetUrl };
  } catch (error) {
    const code = apiErrorCode(error);
    console.error('Gagal request reset sandi:', code || error);
    return { status: 'error', error: 'errGeneric', email };
  }
}

export async function resetPasswordAction(
  _prev: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const token = str(formData, 'token');
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');

  if (!token) {
    return { status: 'error', error: 'errTokenInvalid' };
  }
  if (password.length < 8) {
    return { status: 'error', error: 'errPasswordShort', field: 'password' };
  }
  if (password !== confirmPassword) {
    return {
      status: 'error',
      error: 'errPasswordMismatch',
      field: 'confirmPassword',
    };
  }

  try {
    await auth.api.resetPassword({
      body: { newPassword: password, token },
      headers: await headers(),
    });
    return { status: 'success' };
  } catch (error) {
    const code = apiErrorCode(error);
    console.error('Gagal reset sandi:', code || error);
    if (
      code.includes('INVALID_TOKEN') ||
      code.includes('EXPIRED') ||
      code.includes('USER_NOT_FOUND')
    ) {
      return { status: 'error', error: 'errTokenInvalid' };
    }
    if (code.includes('PASSWORD_TOO_SHORT')) {
      return { status: 'error', error: 'errPasswordShort', field: 'password' };
    }
    return { status: 'error', error: 'errGeneric' };
  }
}
