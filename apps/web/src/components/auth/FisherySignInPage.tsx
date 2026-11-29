'use client';

import React, { useState, useActionState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { signInAction, type AuthFormState } from '../../server/auth-actions';
import { AuthImageSlider } from './AuthImageSlider';

interface FisherySignInPageProps {
  locale: string;
  next?: string;
  title?: string;
  subtitle?: string;
}

export function FisherySignInPage({
  locale,
  next = '',
  title = 'Masuk ke Akun Pembeli',
  subtitle = 'Kelola pesanan komoditas, penawaran harga, dan pelacakan pengiriman dingin.',
}: FisherySignInPageProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [state, action, pending] = useActionState(signInAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.field || !formRef.current) return;
    formRef.current.querySelector<HTMLElement>(`[name="${state.field}"]`)?.focus();
  }, [state]);

  const q = next ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <div className="min-h-screen w-full bg-slate-900 flex flex-col md:flex-row">
      {/* Left Panel - Visual Fishery Trade Hero Slider */}
      <AuthImageSlider locale={locale} />

      {/* Right Panel - Form Masuk */}
      <div className="flex-1 flex items-center justify-center bg-white px-6 py-12 lg:px-12">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Back Button */}
          <div className="md:hidden">
            <Link
              href={`/${locale}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-ocean-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Beranda
            </Link>
          </div>

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {subtitle}
            </p>
          </div>

          {/* Alert Error jika ada */}
          {state.error && !state.field && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {state.error}
            </div>
          )}

          {/* Form */}
          <form ref={formRef} action={action} className="space-y-5" noValidate>
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="next" value={next} />

            {/* Email */}
            <div>
              <label
                htmlFor="input-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Alamat Email Bisnis
              </label>
              <input
                id="input-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={state.values?.email}
                placeholder="nama@perusahaan.com"
                className={`w-full px-4 py-3 border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ocean-600/20 transition-all ${
                  state.field === 'email'
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-slate-300 focus:border-ocean-600'
                }`}
              />
              {state.field === 'email' && (
                <p className="mt-1 text-sm text-red-600">{state.error}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="input-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Kata Sandi
                </label>
                <Link
                  href={`/${locale}/lupa-sandi`}
                  className="text-xs font-semibold text-ocean-600 hover:text-ocean-700"
                >
                  Lupa kata sandi?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="input-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Masukkan kata sandi"
                  className={`w-full px-4 py-3 pr-12 border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ocean-600/20 transition-all ${
                    state.field === 'password'
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-slate-300 focus:border-ocean-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 rounded-full"
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {state.field === 'password' && (
                <p className="mt-1 text-sm text-red-600">{state.error}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={pending}
              className="w-full bg-ocean-600 hover:bg-ocean-700 text-white py-3.5 px-4 rounded-xl font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-ocean-600/30 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {pending ? 'Memverifikasi...' : 'Masuk ke Portal Buyer'}
            </button>

            {/* Link Daftar */}
            <p className="text-center text-sm text-slate-600 pt-2">
              Belum memiliki akun buyer?{' '}
              <Link
                href={`/${locale}/daftar${q}`}
                className="font-semibold text-ocean-600 hover:text-ocean-700 underline underline-offset-4"
              >
                Daftar sekarang
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
