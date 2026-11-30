'use client';

import React from 'react';
import { ChevronRightIcon } from '@fisherytrade/ui/icons';

interface QualityDocSelectButtonProps {
  docKey: string;
  docTitle: string;
  label: string;
}

export function QualityDocSelectButton({
  docKey,
  docTitle,
  label,
}: QualityDocSelectButtonProps) {
  const handleSelect = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.dispatchEvent(
      new CustomEvent('ft:select-quality-doc', {
        detail: { docKey, docTitle },
      })
    );
    const target = document.getElementById('request-documents');
    if (target) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <a
      href="#request-documents"
      onClick={handleSelect}
      className="mt-2 inline-flex min-h-11 sm:min-h-8 items-center gap-1 text-xs font-semibold text-ocean-700 underline decoration-ocean-700/40 underline-offset-4 transition-colors hover:text-ocean-900 hover:decoration-ocean-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 rounded-sm"
    >
      {label}
      <ChevronRightIcon size={12} aria-hidden="true" />
    </a>
  );
}
