import React from 'react';

/** Lebar konten standar: gutter 16/24/32 px, maksimal 1280 px (DESIGN.md). */
export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

export function PageHeader({
  title,
  intro,
  eyebrow,
  children,
}: {
  title: string;
  intro?: string;
  eyebrow?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-200 bg-slate-50">
      <Container className="py-8 sm:py-10">
        {children}
        {eyebrow && <p className="mt-4 text-sm font-medium text-ocean-700">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl font-bold leading-9 tracking-tight text-slate-900 sm:text-4xl sm:leading-[2.75rem] text-balance">
          {title}
        </h1>
        {intro && <p className="mt-3 max-w-[65ch] text-base leading-6 text-slate-600 text-pretty">{intro}</p>}
      </Container>
    </div>
  );
}

export function SectionTitle({ title, intro, id }: { title: string; intro?: string; id?: string }) {
  return (
    <div className="max-w-3xl">
      <h2 id={id} className="text-xl font-bold leading-7 text-brand-navy sm:text-2xl sm:leading-8 text-balance">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-[65ch] text-base leading-6 text-brand-mutedText text-pretty">{intro}</p>}
    </div>
  );
}

export function Notice({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'warning' | 'success' }) {
  const styles = {
    neutral: 'border-slate-200 bg-slate-50 text-slate-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  }[tone];
  return <div className={`rounded-lg border px-4 py-3 text-sm ${styles}`}>{children}</div>;
}
