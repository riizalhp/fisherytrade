'use client';

import React, { FormEvent, Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from '@fisherytrade/ui';
import { EyeIcon, ShieldCheckIcon } from '@fisherytrade/ui/icons';

// TODO: Sementara menggunakan login username/password biasa.
// Kembalikan ke login Google OAuth setelah akses sementara selesai.
function LoginFormCard() {
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const rawNext = searchParams.get('next') || '/';
  const nextPath =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')
      ? rawNext
      : '/';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const result = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Login gagal. Periksa kembali username dan password.');
      }

      window.location.replace(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal. Coba kembali.');
      setLoading(false);
    }
  };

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
          Masuk menggunakan username dan password admin.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="admin-username" className="text-xs font-semibold text-slate-700">
              Username
            </Label>
            <Input
              id="admin-username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password" className="text-xs font-semibold text-slate-700">
              Password
            </Label>
            <div className="relative">
              <Input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                tabIndex={-1}
              >
                <EyeIcon size={16} />
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 font-semibold"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </Button>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-500">
            <ShieldCheckIcon size={14} className="text-[var(--ocean-600)]" />
            <span>Akses Internal FisheryTrade</span>
          </div>
        </form>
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
