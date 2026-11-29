import type { Locale } from './site';

const numberLocale = (locale: Locale) => (locale === 'en' ? 'en-US' : 'id-ID');

export function formatKg(value: number, locale: Locale): string {
  return `${new Intl.NumberFormat(numberLocale(locale)).format(value)} kg`;
}

export function formatIdr(value: number, locale: Locale): string {
  return `Rp ${new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 0 }).format(value)}`;
}

export function formatUsd(value: number, locale: Locale): string {
  return `US$ ${new Intl.NumberFormat(numberLocale(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

/** Tanggal dan jam dalam zona Asia/Jakarta, dengan label zona. */
export function formatDateTime(value: Date | string, locale: Locale): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const text = new Intl.DateTimeFormat(numberLocale(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  return `${text} WIB`;
}

export function formatList(items: string[], locale: Locale): string {
  return new Intl.ListFormat(locale === 'en' ? 'en' : 'id', { style: 'long', type: 'conjunction' }).format(items);
}

export function formatDate(value: Date | string, locale: Locale): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat(numberLocale(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}
