'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRightIcon, SendIcon } from '@fisherytrade/ui/icons';

export interface CompanyInquiryFormProps {
  locale: 'id' | 'en';
  whatsappNumber: string;
  salesEmail?: string;
  productSuggestions?: string[];
  labels: {
    title: string;
    intro: string;
    company: string;
    companyPlaceholder: string;
    email: string;
    emailPlaceholder: string;
    country: string;
    countryPlaceholder: string;
    product: string;
    productPlaceholder: string;
    grade: string;
    gradePlaceholder: string;
    volume: string;
    volumePlaceholder: string;
    message: string;
    messagePlaceholder: string;
    sendWhatsapp: string;
    sendEmail: string;
    register: string;
    errRequired: string;
    errEmail: string;
    errVolume: string;
  };
}

export function CompanyInquiryForm({
  locale,
  whatsappNumber,
  salesEmail,
  productSuggestions = [],
  labels,
}: CompanyInquiryFormProps) {
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('');
  const [product, setProduct] = useState('');
  const [grade, setGrade] = useState('');
  const [volume, setVolume] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const validate = (): boolean => {
    if (!company.trim() || !email.trim() || !country.trim() || !product.trim()) {
      setError(labels.errRequired);
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(labels.errEmail);
      return false;
    }
    if (volume.trim()) {
      const num = Number(volume);
      if (!Number.isFinite(num) || num <= 0) {
        setError(labels.errVolume);
        return false;
      }
    }
    setError(null);
    return true;
  };

  const buildBody = () => {
    const lines = [
      locale === 'en' ? 'Hello FisheryTrade Sales Team,' : 'Halo Tim Sales FisheryTrade,',
      '',
      `${labels.company}: ${company.trim()}`,
      `${labels.email}: ${email.trim()}`,
      `${labels.country}: ${country.trim()}`,
      `${labels.product}: ${product.trim()}`,
    ];
    if (grade.trim()) lines.push(`${labels.grade}: ${grade.trim()}`);
    if (volume.trim()) lines.push(`${labels.volume}: ${volume.trim()} kg`);
    if (message.trim()) lines.push(`${labels.message}: ${message.trim()}`);
    return lines.join('\n');
  };

  const handleWhatsappSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const digits = whatsappNumber.replace(/\D/g, '') || '6282241114959';
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(buildBody())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleEmailClick = () => {
    if (!salesEmail || !validate()) return;
    const subject = encodeURIComponent(
      `[FisheryTrade Inquiry] ${product.trim()} — ${company.trim()}`
    );
    const body = encodeURIComponent(buildBody());
    window.location.href = `mailto:${salesEmail}?subject=${subject}&body=${body}`;
  };

  const inputClass =
    'mt-1 block h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-teal focus:outline-none focus:ring-2 focus:ring-brand-teal/20';

  const labelClass = 'block text-xs font-semibold text-slate-700';

  return (
    <form
      onSubmit={handleWhatsappSubmit}
      noValidate
      className="rounded-[10px] border border-slate-200 bg-white p-5 text-slate-900 shadow-sm sm:p-6"
    >
      <h3 className="text-lg font-bold text-brand-navy">{labels.title}</h3>
      <p className="mt-1 text-xs leading-5 text-slate-600">{labels.intro}</p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="inq-company" className={labelClass}>
            {labels.company} <span className="text-red-600">*</span>
          </label>
          <input
            id="inq-company"
            type="text"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder={labels.companyPlaceholder}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="inq-email" className={labelClass}>
            {labels.email} <span className="text-red-600">*</span>
          </label>
          <input
            id="inq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={labels.emailPlaceholder}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="inq-country" className={labelClass}>
            {labels.country} <span className="text-red-600">*</span>
          </label>
          <input
            id="inq-country"
            type="text"
            required
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder={labels.countryPlaceholder}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="inq-product" className={labelClass}>
            {labels.product} <span className="text-red-600">*</span>
          </label>
          <input
            id="inq-product"
            type="text"
            required
            list="inq-product-list"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            placeholder={labels.productPlaceholder}
            className={inputClass}
          />
          {productSuggestions.length > 0 && (
            <datalist id="inq-product-list">
              {productSuggestions.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          )}
        </div>

        <div>
          <label htmlFor="inq-grade" className={labelClass}>
            {labels.grade}
          </label>
          <input
            id="inq-grade"
            type="text"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            placeholder={labels.gradePlaceholder}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="inq-volume" className={labelClass}>
            {labels.volume}
          </label>
          <input
            id="inq-volume"
            type="number"
            min={1}
            step={1}
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            placeholder={labels.volumePlaceholder}
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="inq-message" className={labelClass}>
            {labels.message}
          </label>
          <textarea
            id="inq-message"
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={labels.messagePlaceholder}
            className="mt-1 block w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-teal focus:outline-none focus:ring-2 focus:ring-brand-teal/20"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <button
          type="submit"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-brand-teal px-5 text-sm font-semibold text-white transition-colors hover:bg-ocean-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
        >
          <SendIcon size={16} aria-hidden="true" />
          {labels.sendWhatsapp}
        </button>

        {salesEmail && (
          <button
            type="button"
            onClick={handleEmailClick}
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
          >
            {labels.sendEmail}
          </button>
        )}
      </div>

      <p className="mt-3 text-center text-xs text-slate-500">
        <Link
          href={`/${locale}/daftar`}
          className="inline-flex min-h-11 items-center gap-1 font-semibold text-ocean-700 underline underline-offset-4 hover:text-ocean-800"
        >
          {labels.register}
          <ChevronRightIcon size={12} aria-hidden="true" />
        </Link>
      </p>
    </form>
  );
}
