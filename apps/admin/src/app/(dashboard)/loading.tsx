import React from 'react';

export default function AdminLoading() {
  return (
    <div
      className="space-y-8 animate-pulse w-full"
      aria-busy="true"
      aria-label="Memuat data admin..."
    >
      {/* Title & Action Button Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="h-8 w-48 rounded-lg bg-slate-200" />
        </div>
        <div className="h-10 w-36 rounded-lg bg-slate-200 shrink-0" />
      </div>

      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs"
          >
            <div className="flex justify-between items-center">
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-lg bg-slate-100" />
            </div>
            <div className="h-8 w-28 rounded-lg bg-slate-200" />
            <div className="h-3 w-36 rounded bg-slate-200/70" />
          </div>
        ))}
      </div>

      {/* Tables Section Skeleton (2 Cards Side-by-Side to prevent CLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs"
          >
            <div className="flex justify-between items-center p-5 border-b border-slate-100">
              <div className="space-y-1.5">
                <div className="h-5 w-48 rounded bg-slate-200" />
                <div className="h-3 w-32 rounded bg-slate-200/70" />
              </div>
              <div className="h-4 w-20 rounded bg-slate-200" />
            </div>
            <div className="p-4 space-y-3">
              <div className="h-8 w-full rounded bg-slate-100" />
              <div className="h-10 w-full rounded bg-slate-50" />
              <div className="h-10 w-full rounded bg-slate-50" />
              <div className="h-10 w-full rounded bg-slate-50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
