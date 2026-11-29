'use client';

import React, { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  Eye,
  EyeOff,
  MailCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import {
  signInAction,
  signUpAction,
  verifySignUpOtpAction,
  resendOtpAction,
  requestPasswordResetAction,
  resetPasswordAction,
  type AuthFormState,
  type ForgotPasswordState,
  type ResetPasswordState,
} from '../../server/auth-actions';
import { CountrySelect } from './CountrySelect';

const fieldBase =
  'h-11 w-full rounded-[10px] border bg-white px-3.5 text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ocean-600/20 transition-all';
const fieldOk = 'border-slate-300 focus:border-ocean-600';
const fieldErr = 'border-red-500 focus:border-red-600';
const label = 'block text-xs font-medium text-slate-700 mb-1.5';
const submit =
  'inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-ocean-600 px-5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-ocean-700 active:bg-ocean-800 focus:outline-none focus:ring-2 focus:ring-ocean-600/30 transition-all disabled:cursor-not-allowed disabled:opacity-60';
const eyeButton =
  'absolute right-0 top-0 bottom-0 flex w-11 items-center justify-center rounded-r-[10px] text-slate-400 transition-colors hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600';
const otpInput =
  'h-12 w-full rounded-[10px] border border-slate-300 bg-white text-center text-lg font-bold tracking-[0.45em] text-slate-900 placeholder:text-slate-300 placeholder:tracking-normal placeholder:font-normal placeholder:text-xs focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20';

/** Memindahkan fokus ke kolom bermasalah setelah server mengembalikan error. */
function useFocusError(state: AuthFormState, formRef: React.RefObject<HTMLFormElement | null>) {
  useEffect(() => {
    if (!state.field || !formRef.current) return;
    formRef.current.querySelector<HTMLElement>(`[name="${state.field}"]`)?.focus();
  }, [state]);
}

function ErrorText({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-red-600">
      {text}
    </p>
  );
}

/**
 * Langkah verifikasi kode email pada pendaftaran akun buyer.
 * Kode dikirim oleh server lewat SMTP.
 */
function OtpStep({
  locale,
  email,
  next,
  initialError,
}: {
  locale: string;
  email: string;
  next?: string;
  initialError?: AuthFormState['error'];
}) {
  const t = useTranslations('Auth');
  const [state, formAction, pending] = useActionState(verifySignUpOtpAction, {
    status: 'otp' as const,
    email,
    next,
    error: initialError,
  });
  const [resending, startResend] = useTransition();
  const [resent, setResent] = useState(false);
  const [resendFailed, setResendFailed] = useState(false);

  const err = state.error ? t(state.error) : undefined;

  const handleResend = () => {
    setResent(false);
    setResendFailed(false);
    startResend(async () => {
      const result = await resendOtpAction(email, 'email-verification');
      setResent(result.ok);
      setResendFailed(!result.ok);
    });
  };

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next ?? ''} />

      {err && !state.field && (
        <div role="alert" className="rounded-[10px] border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {err}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-[10px] border border-ocean-100 bg-ocean-50/70 p-4">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white text-ocean-700 shadow-xs">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {t('otpSignupNote')}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {t('otpIntro', { email })}
          </p>
        </div>
      </div>

      <div>
        <label htmlFor="auth-otp" className={label}>
          {t('otpLabel')}
        </label>
        <input
          id="auth-otp"
          name="otp"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          maxLength={6}
          required
          autoFocus
          placeholder={t('otpPlaceholder')}
          aria-invalid={state.field === 'otp' || undefined}
          aria-describedby={state.field === 'otp' ? 'auth-otp-err' : 'auth-otp-hint'}
          className={otpInput}
        />
        {state.field === 'otp' ? (
          <ErrorText id="auth-otp-err" text={err} />
        ) : (
          <p id="auth-otp-hint" className="mt-2 text-xs text-slate-500">
            {t('otpExpiry')}
          </p>
        )}
      </div>

      <button type="submit" disabled={pending} className={submit}>
        {pending ? t('processing') : t('otpSubmit')}
      </button>

      <div className="flex flex-col items-center gap-2 pt-1 text-xs text-slate-600">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="inline-flex min-h-11 items-center font-semibold text-ocean-600 underline underline-offset-4 hover:text-ocean-700 disabled:opacity-60"
        >
          {resending ? t('processing') : t('otpResend')}
        </button>
        <p aria-live="polite" className="text-center">
          {resent && <span className="font-medium text-emerald-700">{t('otpResent')}</span>}
          {resendFailed && <span className="font-medium text-red-600">{t('errOtpSend')}</span>}
          {!resent && !resendFailed && <span className="text-slate-500">{t('otpSpam')}</span>}
        </p>
      </div>
    </form>
  );
}

export function LoginForm({ locale, next }: { locale: string; next: string }) {
  const t = useTranslations('Auth');
  const [state, action, pending] = useActionState(signInAction, {});
  const [showPassword, setShowPassword] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusError(state, formRef);
  const err = state.error ? t(state.error) : undefined;
  const q = next ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <form ref={formRef} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />

      {err && !state.field && (
        <div role="alert" className="rounded-[10px] border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {err}
        </div>
      )}

      {/* Email */}
      <div>
        <label htmlFor="login-email" className={label}>
          {t('email')}
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="nama@perusahaan.com"
          defaultValue={state.values?.email}
          aria-invalid={state.field === 'email' || undefined}
          aria-describedby={state.field === 'email' ? 'login-email-err' : undefined}
          className={`${fieldBase} ${state.field === 'email' ? fieldErr : fieldOk}`}
        />
        {state.field === 'email' && <ErrorText id="login-email-err" text={err} />}
      </div>

      {/* Password */}
      <div>
        <label htmlFor="login-password" className={label}>
          {t('password')}
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            placeholder="Masukkan kata sandi"
            aria-invalid={state.field === 'password' || undefined}
            aria-describedby={state.field === 'password' ? 'login-password-err' : undefined}
            className={`${fieldBase} pr-11 ${state.field === 'password' ? fieldErr : fieldOk}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className={eyeButton}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {state.field === 'password' && <ErrorText id="login-password-err" text={err} />}
      </div>

      {/* Remember Me & Forgot Password */}
      <div className="flex items-center justify-between pt-0.5">
        <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            name="rememberMe"
            defaultChecked
            className="h-3.5 w-3.5 rounded border-slate-300 text-ocean-600 focus:ring-ocean-600"
          />
          <span>{t('rememberMe')}</span>
        </label>
        <Link
          href={`/${locale}/lupa-sandi`}
          className="inline-flex min-h-11 items-center text-xs font-medium text-ocean-700 hover:underline underline-offset-2"
        >
          {t('forgot')}
        </Link>
      </div>

      {/* Submit Button */}
      <button type="submit" disabled={pending} className={submit}>
        {pending ? t('processing') : t('submitLogin')}
      </button>

      {/* Switch to Register */}
      <div className="pt-2 text-center text-xs text-slate-500">
        {t('noAccount')}{' '}
        <Link
          href={`/${locale}/daftar${q}`}
          className="font-semibold text-ocean-700 hover:underline underline-offset-2"
        >
          {t('registerLink')}
        </Link>
      </div>
    </form>
  );
}

export function RegisterForm({
  locale,
  next,
  countries,
}: {
  locale: string;
  next: string;
  countries: Array<{ code: string; name: string; alpha2?: string }>;
}) {
  const t = useTranslations('Auth');
  const [state, action, pending] = useActionState(signUpAction, {});
  const [showPassword, setShowPassword] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusError(state, formRef);
  const err = state.error ? t(state.error) : undefined;
  const v = state.values ?? {};
  const q = next ? `?next=${encodeURIComponent(next)}` : '';

  if (state.status === 'otp' && state.email) {
    return (
      <OtpStep
        locale={locale}
        email={state.email}
        next={state.next ?? next}
        initialError={state.error}
      />
    );
  }

  const input = (
    name: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    labelText: string,
    hint?: string
  ) => {
    const invalid = state.field === name;
    const describedBy = [hint ? `reg-${name}-hint` : '', invalid ? `reg-${name}-err` : ''].filter(Boolean).join(' ') || undefined;
    return (
      <div>
        <label htmlFor={`reg-${name}`} className={label}>{labelText}</label>
        <input
          id={`reg-${name}`}
          name={name}
          required
          defaultValue={name === 'password' ? undefined : v[name]}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={`${fieldBase} ${invalid ? fieldErr : fieldOk}`}
          {...props}
        />
        {hint && <p id={`reg-${name}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
        {invalid && <ErrorText id={`reg-${name}-err`} text={err} />}
      </div>
    );
  };

  return (
    <form ref={formRef} action={action} className="space-y-3.5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />

      {err && !state.field && (
        <div role="alert" className="rounded-[10px] border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {err}
        </div>
      )}

      {/* Nama Lengkap */}
      {input('name', { type: 'text', autoComplete: 'name', placeholder: 'cth. Bambang Pratama' }, t('name'))}

      {/* Email */}
      {input('email', { type: 'email', autoComplete: 'email', placeholder: 'nama@perusahaan.com' }, t('email'))}

      {/* Password with inline hint and eye toggle */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700">
            {t('password')}
          </label>
          <span id="reg-password-hint" className="text-[11px] font-normal text-slate-400">
            {t('passwordHint')}
          </span>
        </div>
        <div className="relative">
          <input
            id="reg-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="Minimal 8 karakter"
            aria-invalid={state.field === 'password' || undefined}
            aria-describedby="reg-password-hint reg-password-err"
            className={`${fieldBase} pr-11 ${state.field === 'password' ? fieldErr : fieldOk}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className={eyeButton}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {state.field === 'password' && <ErrorText id="reg-password-err" text={err} />}
      </div>

      {/* Perusahaan & Negara */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-company" className={label}>
            {t('company')}
          </label>
          <input
            id="reg-company"
            name="company"
            type="text"
            autoComplete="organization"
            required
            placeholder="cth. PT Samudera Perkasa"
            defaultValue={v.company}
            aria-invalid={state.field === 'company' || undefined}
            aria-describedby={state.field === 'company' ? 'reg-company-err' : undefined}
            className={`${fieldBase} ${state.field === 'company' ? fieldErr : fieldOk}`}
          />
          {state.field === 'company' && <ErrorText id="reg-company-err" text={err} />}
        </div>

        <div>
          <label htmlFor="reg-country" className={label}>
            {t('country')}
          </label>
          <CountrySelect
            id="reg-country"
            name="country"
            countries={countries}
            defaultValue={v.country ?? ''}
            required
            invalid={state.field === 'country'}
            describedBy={state.field === 'country' ? 'reg-country-err' : undefined}
            placeholder={t('chooseCountry')}
            locale={locale}
          />
          {state.field === 'country' && <ErrorText id="reg-country-err" text={err} />}
        </div>
      </div>

      {/* Submit Button */}
      <button type="submit" disabled={pending} className={`${submit} mt-1`}>
        {pending ? t('processing') : t('submitRegister')}
      </button>

      <p className="text-center text-[11px] leading-relaxed text-slate-400">
        {t('registerOtpNotice')}
      </p>

      {/* Switch to Login */}
      <div className="pt-1 text-center text-xs text-slate-500">
        {t('haveAccount')}{' '}
        <Link
          href={`/${locale}/masuk${q}`}
          className="font-semibold text-ocean-700 hover:underline underline-offset-2"
        >
          {t('loginLink')}
        </Link>
      </div>
    </form>
  );
}

export function ForgotPasswordForm({ locale }: { locale: string }) {
  const t = useTranslations('Auth');
  const [state, action, pending] = useActionState(requestPasswordResetAction, {});
  const [submittedEmail, setSubmittedEmail] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const err = state.error ? t(state.error) : undefined;

  if (state.status === 'success') {
    return (
      <div className="space-y-6 text-left">
        <div className="flex h-14 w-14 items-center justify-center rounded-[10px] bg-ocean-50 text-ocean-600 border border-ocean-100 shadow-sm">
          <MailCheck className="h-7 w-7 text-ocean-600" />
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {t('forgotSuccessTitle')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {t('forgotSuccessText')}
          </p>
          {state.email && (
            <div className="mt-3 inline-block rounded-[10px] bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 border border-slate-200">
              {state.email}
            </div>
          )}
        </div>

        {/* Local Developer Test Helper (Only shown in dev mode when token is generated) */}
        {state.devResetUrl && (
          <div className="rounded-[10px] border border-amber-200 bg-amber-50 p-4 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <span className="inline-block h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              {t('devHelperTitle')}
            </div>
            <p className="text-amber-800">
              {t('devHelperText')}
            </p>
            <Link
              href={state.devResetUrl}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition-colors shadow-sm"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {t('devHelperAction')}
              <ExternalLink className="h-3 w-3 ml-0.5" />
            </Link>
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Link
            href={`/${locale}/masuk`}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[10px] bg-ocean-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-ocean-700 transition-all text-center"
          >
            {t('backToLogin')}
          </Link>
          <button
            type="button"
            onClick={() => {
              if (emailInputRef.current) emailInputRef.current.value = submittedEmail;
              formRef.current?.requestSubmit();
            }}
            disabled={pending}
            className="inline-flex min-h-12 items-center justify-center rounded-[10px] border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            {pending ? t('processing') : t('resendAction')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={(e) => {
        const formData = new FormData(e.currentTarget);
        setSubmittedEmail(String(formData.get('email') || ''));
      }}
      className="space-y-5"
      noValidate
    >
      <input type="hidden" name="locale" value={locale} />

      {err && !state.field && (
        <div role="alert" className="rounded-[10px] border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {err}
        </div>
      )}

      {/* Email Input */}
      <div>
        <label htmlFor="forgot-email" className={label}>
          {t('email')}
        </label>
        <input
          ref={emailInputRef}
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          autoFocus
          placeholder="nama@perusahaan.com"
          defaultValue={state.email}
          aria-invalid={state.field === 'email' || undefined}
          aria-describedby={state.field === 'email' ? 'forgot-email-err' : undefined}
          className={`${fieldBase} ${state.field === 'email' ? fieldErr : fieldOk}`}
        />
        {state.field === 'email' && <ErrorText id="forgot-email-err" text={err} />}
      </div>

      {/* Submit Button */}
      <button type="submit" disabled={pending} className={submit}>
        {pending ? t('processing') : t('submitForgot')}
      </button>

      {/* Back to Login */}
      <div className="pt-2 text-center text-sm text-slate-600">
        <Link
          href={`/${locale}/masuk`}
          className="inline-flex items-center gap-1.5 font-semibold text-ocean-600 hover:text-ocean-700 underline underline-offset-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('backToLogin')}
        </Link>
      </div>
    </form>
  );
}

export function ResetPasswordForm({ locale, token }: { locale: string; token: string }) {
  const t = useTranslations('Auth');
  const [state, action, pending] = useActionState(resetPasswordAction, {});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const err = state.error ? t(state.error) : undefined;

  if (state.status === 'success') {
    return (
      <div className="space-y-6 text-left">
        <div className="flex h-14 w-14 items-center justify-center rounded-[10px] bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm">
          <CheckCircle2 className="h-7 w-7 text-emerald-600" />
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {t('resetSuccessTitle')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {t('resetSuccessText')}
          </p>
        </div>

        <div className="pt-2">
          <Link
            href={`/${locale}/masuk`}
            className={`${submit} text-center`}
          >
            {t('signInNow')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="token" value={token} />

      {err && !state.field && (
        <div role="alert" className="rounded-[10px] border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p>{err}</p>
              {state.error === 'errTokenInvalid' && (
                <Link
                  href={`/${locale}/lupa-sandi`}
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-red-700 underline underline-offset-4 text-xs"
                >
                  {t('requestNewLink')} &rarr;
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Password */}
      <div>
        <label htmlFor="reset-password" className={label}>
          {t('newPassword')}
        </label>
        <div className="relative">
          <input
            id="reset-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Minimal 8 karakter"
            aria-invalid={state.field === 'password' || undefined}
            aria-describedby="reset-password-hint reset-password-err"
            className={`${fieldBase} pr-12 ${state.field === 'password' ? fieldErr : fieldOk}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className={eyeButton}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        <p id="reset-password-hint" className="mt-1 text-xs text-slate-500">
          {t('passwordHint')}
        </p>
        {state.field === 'password' && <ErrorText id="reset-password-err" text={err} />}
      </div>

      {/* Confirm New Password */}
      <div>
        <label htmlFor="reset-confirm-password" className={label}>
          {t('confirmPassword')}
        </label>
        <div className="relative">
          <input
            id="reset-confirm-password"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Ulangi kata sandi baru"
            aria-invalid={state.field === 'confirmPassword' || undefined}
            aria-describedby="reset-confirm-password-err"
            className={`${fieldBase} pr-12 ${state.field === 'confirmPassword' ? fieldErr : fieldOk}`}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className={eyeButton}
            aria-label={showConfirmPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          >
            {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        {state.field === 'confirmPassword' && <ErrorText id="reset-confirm-password-err" text={err} />}
      </div>

      {/* Submit Button */}
      <button type="submit" disabled={pending} className={submit}>
        {pending ? t('processing') : t('submitResetPassword')}
      </button>

      {/* Back to Login */}
      <div className="pt-2 text-center text-sm text-slate-600">
        <Link
          href={`/${locale}/masuk`}
          className="inline-flex items-center gap-1.5 font-semibold text-ocean-600 hover:text-ocean-700 underline underline-offset-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('backToLogin')}
        </Link>
      </div>
    </form>
  );
}

export function InvalidTokenNotice({ locale }: { locale: string }) {
  const t = useTranslations('Auth');

  return (
    <div className="space-y-6 text-left">
      <div className="flex h-14 w-14 items-center justify-center rounded-[10px] bg-amber-50 text-amber-600 border border-amber-200 shadow-sm">
        <AlertTriangle className="h-7 w-7 text-amber-600" />
      </div>

      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          {t('invalidTokenTitle')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {t('invalidTokenText')}
        </p>
      </div>

      <div className="pt-2 flex flex-col sm:flex-row gap-3">
        <Link
          href={`/${locale}/lupa-sandi`}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[10px] bg-ocean-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-ocean-700 transition-all text-center"
        >
          {t('requestNewLink')}
        </Link>
        <Link
          href={`/${locale}/masuk`}
          className="inline-flex min-h-12 items-center justify-center rounded-[10px] border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all text-center"
        >
          {t('backToLogin')}
        </Link>
      </div>
    </div>
  );
}
