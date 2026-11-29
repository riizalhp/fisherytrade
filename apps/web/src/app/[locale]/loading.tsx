import React from 'react';

export default function Loading() {
  return (
    <div className="w-full animate-pulse" aria-busy="true" aria-label="Memuat konten...">
      {/* Header Skeleton */}
      <div className="border-b border-slate-200 bg-slate-50 py-8 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="h-9 w-64 sm:w-96 rounded-lg bg-slate-200" />
          <div className="h-5 w-48 sm:w-80 rounded bg-slate-200/80" />
        </div>
      </div>

      {/* Content Skeleton */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Top Controls / Filter Bar Skeleton */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pb-6 border-b border-slate-100">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="flex gap-3 w-full sm:w-auto">
            <div className="h-10 w-32 rounded-lg bg-slate-200" />
            <div className="h-10 w-32 rounded-lg bg-slate-200" />
          </div>
        </div>

        {/* Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
            >
              <div className="aspect-[4/3] w-full rounded-xl bg-slate-200" />
              <div className="h-4 w-20 rounded bg-slate-200" />
              <div className="h-6 w-3/4 rounded bg-slate-200" />
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="h-4 w-1/2 rounded bg-slate-200" />
                <div className="h-5 w-2/3 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
