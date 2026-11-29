'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin Dashboard Error:', error);
  }, [error]);

  return (
    <div className="flex min-h-[480px] w-full items-center justify-center p-4">
      <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 mb-4">
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="2"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
        </div>

        <h2 className="font-display text-lg font-bold text-slate-900">
          Data Operasional Belum Tersedia
        </h2>

        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          Terjadi kendala saat menghubungkan sistem ke basis data operasional.
          Silakan coba muat ulang konsol atau periksa koneksi jaringan server.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-ocean-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-ocean-700 active:scale-[0.98] transition-all min-h-[44px]"
          >
            Coba Muat Ulang
          </button>
          <Link
            href="/stocks"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all min-h-[44px]"
          >
            Stok Gudang
          </Link>
        </div>
      </div>
    </div>
  );
}
