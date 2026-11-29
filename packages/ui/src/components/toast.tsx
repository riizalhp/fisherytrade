'use client';

import * as React from 'react';
import { cn } from '../lib/utils.js';
import { CheckIcon, CloseIcon, AlertCircleIcon, InfoIcon } from '../icons/CustomIcons.js';

export interface ToastProps {
  open?: boolean;
  type?: 'success' | 'error' | 'info';
  title?: string;
  message?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  onClose?: () => void;
  duration?: number;
  position?: 'top-right' | 'top-center' | 'bottom-right';
  className?: string;
  children?: React.ReactNode;
}

export function Toast({
  open = true,
  type = 'success',
  title,
  message,
  action,
  onClose,
  duration,
  position = 'top-right',
  className,
  children,
}: ToastProps) {
  React.useEffect(() => {
    if (!open || !duration || !onClose) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [open, duration, onClose]);

  if (!open) return null;

  const positionStyles = {
    'top-right': 'top-20 right-4 left-4 sm:left-auto sm:right-6',
    'top-center': 'top-20 left-1/2 -translate-x-1/2 w-[calc(100vw-2rem)] sm:w-auto',
    'bottom-right': 'bottom-6 right-4 left-4 sm:left-auto sm:right-6',
  }[position];

  return (
    <div
      role="status"
      aria-live="polite"
      data-component="floating-toast"
      className={cn(
        'fixed z-50 flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_12px_32px_-4px_rgba(15,23,42,0.12),0_4px_12px_-2px_rgba(15,23,42,0.08)] sm:max-w-md w-auto animate-in fade-in slide-in-from-top-3 sm:slide-in-from-right-4 duration-250 ease-out pointer-events-auto',
        positionStyles,
        className
      )}
    >
      {/* Icon Badge */}
      <div
        className={cn(
          'h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs',
          type === 'success' && 'bg-emerald-50 text-emerald-600 border border-emerald-200/80',
          type === 'error' && 'bg-rose-50 text-rose-600 border border-rose-200/80',
          type === 'info' && 'bg-[var(--ocean-50)] text-[var(--ocean-600)] border border-[var(--ocean-200)]/80'
        )}
      >
        {type === 'success' && <CheckIcon size={18} />}
        {type === 'error' && <AlertCircleIcon size={18} />}
        {type === 'info' && <InfoIcon size={18} />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pr-1">
        {title && (
          <div className="text-xs font-bold text-slate-900 tracking-tight mb-0.5">
            {title}
          </div>
        )}
        <div className="text-xs sm:text-sm font-medium text-slate-700 leading-snug break-words">
          {message || children}
        </div>
      </div>

      {/* Action */}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[var(--ocean-50)] text-[var(--ocean-700)] hover:bg-[var(--ocean-100)] border border-[var(--ocean-200)] transition-colors"
        >
          {action.label}
        </button>
      )}

      {/* Close button */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <CloseIcon size={14} />
        </button>
      )}
    </div>
  );
}
