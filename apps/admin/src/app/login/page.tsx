'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@fisherytrade/ui';
import { ShieldCheckIcon } from '@fisherytrade/ui/icons';

const ERROR_MESSAGES: Record<string, string> = {
  unauthorized_email:
    'Akun Google ini tidak terdaftar sebagai admin FisheryTrade.',
  email_unverified: 'Email pada akun Google ini belum terverifikasi.',
  oauth_not_configured: 'Konfigurasi login Google di server belum lengkap.',
  allowlist_empty: 'Daftar email admin di server belum diatur.',
  invalid_state: 'Sesi login Google kedaluwarsa. Silakan coba masuk lagi.',
  oauth_cancelled: 'Proses masuk dengan Google dibatalkan.',
  oauth_failed: 'Gagal memverifikasi akun Google. Silakan coba lagi.',
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function LoginFormCard() {
  const searchParams = useSearchParams();
  const [redirecting, setRedirecting] = useState(false);

  const errorCode = searchParams.get('error') || '';
  const nextPath = searchParams.get('next') || '';
  const errorMessage = errorCode ? ERROR_MESSAGES[errorCode] || ERROR_MESSAGES.oauth_failed : '';

  const googleLoginHref =
    nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
      ? `/api/auth/google?next=${encodeURIComponent(nextPath)}`
      : '/api/auth/google';

  return (
    <Card className="w-full max-w-md shadow-xl border-slate-200 bg-white">
      <CardHeader className="text-center pb-4">
        <div className="mx-auto flex justify-center mb-3">
          <img
            src="/logo-tulisan.png"
            alt="FisheryTrade Admin"
            className="h-10 max-w-[220px] w-auto object-contain"
          />
        </div>
        <CardTitle className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Login Admin Operasional
        </CardTitle>
        <CardDescription className="text-xs text-slate-500 mt-1">
          Masuk menggunakan akun Google yang sudah terdaftar.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
          >
            {errorMessage}
          </div>
        )}

        <a
          href={googleLoginHref}
          onClick={() => setRedirecting(true)}
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xs hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100 transition-colors min-h-[46px]"
        >
          <GoogleIcon />
          <span>{redirecting ? 'Mengalihkan ke Google...' : 'Masuk dengan Google'}</span>
        </a>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-500">
          <ShieldCheckIcon size={14} className="text-[var(--ocean-600)]" />
          <span>Akses Internal FisheryTrade</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex h-full min-h-full w-full items-center justify-center p-4 sm:p-6 bg-slate-50 antialiased overflow-y-auto">
      <Suspense
        fallback={
          <div className="text-xs text-slate-500">Memuat halaman login...</div>
        }
      >
        <LoginFormCard />
      </Suspense>
    </div>
  );
}
