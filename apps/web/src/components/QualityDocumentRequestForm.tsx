'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRightIcon, SendIcon } from '@fisherytrade/ui/icons';
import { COUNTRIES } from '../lib/countries';

export interface QualityDocOption {
  id: string;
  label: string;
}

export interface QualityDocumentRequestFormProps {
  locale: 'id' | 'en';
  whatsappNumber: string;
  salesEmail?: string;
  contactHref: string;
  productSuggestions?: string[];
  docOptions: QualityDocOption[];
  labels: {
    company: string;
    companyPlaceholder: string;
    email: string;
    emailPlaceholder: string;
    country: string;
    countryPlaceholder: string;
    product: string;
    productPlaceholder: string;
    docsLegend: string;
    docsHint: string;
    otherLabel: string;
    otherPlaceholder: string;
    notes: string;
    notesPlaceholder: string;
    submitWhatsapp: string;
    submitEmail: string;
    directSales: string;
    privacy: string;
    channelNote: string;
    preparedNotice: string;
    channelWhatsapp: string;
    channelEmail: string;
    errCompany: string;
    errEmail: string;
    errCountry: string;
    errProduct: string;
    errDocs: string;
    errOther: string;
    errFail: string;
    preselectedNotice: string;
  };
}

export function QualityDocumentRequestForm({
  locale,
  whatsappNumber,
  salesEmail,
  contactHref,
  productSuggestions = [],
  docOptions,
  labels,
}: QualityDocumentRequestFormProps) {
  const [companyName, setCompanyName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');
  const [seafoodProduct, setSeafoodProduct] = useState('');
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [otherDocDetails, setOtherDocDetails] = useState('');
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [preparedChannel, setPreparedChannel] = useState<string | null>(null);
  const [preselectMessage, setPreselectMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const applyDocSelection = (rawKey: string, docTitle?: string) => {
    const [baseId, otherText] = rawKey.split(':');
    const validId = docOptions.some((opt) => opt.id === baseId) ? baseId : 'other';

    setSelectedDocs((prev) => (prev.includes(validId) ? prev : [...prev, validId]));

    if (validId === 'other' && (otherText || docTitle)) {
      const labelToAdd = (otherText || docTitle || '').trim();
      if (labelToAdd) {
        setOtherDocDetails((prev) => {
          const existing = prev
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          if (existing.some((item) => item.toLowerCase() === labelToAdd.toLowerCase())) {
            return prev;
          }
          return existing.length > 0 ? `${existing.join(', ')}, ${labelToAdd}` : labelToAdd;
        });
      }
    }

    const displayDoc =
      otherText ||
      docTitle ||
      docOptions.find((opt) => opt.id === validId)?.label ||
      validId;

    setPreselectMessage(labels.preselectedNotice.replace('__DOC__', displayDoc));
    setError(null);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialDoc = params.get('doc');
    if (initialDoc) {
      applyDocSelection(initialDoc);
    }

    const onSelectDoc = (event: Event) => {
      const custom = event as CustomEvent<{ docKey?: string; docTitle?: string }>;
      if (custom.detail?.docKey) {
        applyDocSelection(custom.detail.docKey, custom.detail.docTitle);
      }
    };

    window.addEventListener('ft:select-quality-doc', onSelectDoc);
    return () => window.removeEventListener('ft:select-quality-doc', onSelectDoc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleDoc = (id: string) => {
    setError(null);
    setPreparedChannel(null);
    setSelectedDocs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const hasOther = selectedDocs.includes('other');

  const validate = (): boolean => {
    const trimmedCompany = companyName.trim();
    const trimmedEmail = businessEmail.trim();
    const trimmedCountry = destinationCountry.trim();
    const trimmedProduct = seafoodProduct.trim();

    if (!trimmedCompany || trimmedCompany.length > 120) {
      setError(labels.errCompany);
      return false;
    }
    if (!trimmedEmail || trimmedEmail.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(labels.errEmail);
      return false;
    }
    if (!trimmedCountry || trimmedCountry.length > 100) {
      setError(labels.errCountry);
      return false;
    }
    if (!trimmedProduct || trimmedProduct.length > 150) {
      setError(labels.errProduct);
      return false;
    }
    if (selectedDocs.length === 0) {
      setError(labels.errDocs);
      return false;
    }
    if (hasOther && !otherDocDetails.trim()) {
      setError(labels.errOther);
      return false;
    }
    setError(null);
    return true;
  };

  const buildRequestBody = (): string => {
    const docLabels = selectedDocs.map((id) => {
      const found = docOptions.find((opt) => opt.id === id);
      if (id === 'other' && otherDocDetails.trim()) {
        return `${found?.label ?? 'Other Documents'}: ${otherDocDetails.trim()}`;
      }
      return found?.label ?? id;
    });

    const lines = [
      locale === 'en'
        ? 'Hello FisheryTrade Team — Quality & Compliance Document Request'
        : 'Halo Tim FisheryTrade — Permintaan Dokumen Mutu & Kepatuhan',
      '',
      `${labels.company}: ${companyName.trim()}`,
      `${labels.email}: ${businessEmail.trim()}`,
      `${labels.country}: ${destinationCountry.trim()}`,
      `${labels.product}: ${seafoodProduct.trim()}`,
      `${labels.docsLegend}: ${docLabels.join('; ')}`,
    ];

    if (additionalRequirements.trim()) {
      lines.push(`${labels.notes}: ${additionalRequirements.trim()}`);
    }

    return lines.join('\n');
  };

  const handleWhatsappSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;
    setIsSubmitting(true);
    try {
      const digits = whatsappNumber.replace(/\D/g, '') || '6282241114959';
      const url = `https://wa.me/${digits}?text=${encodeURIComponent(buildRequestBody())}`;
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.href = url;
      }
      setPreparedChannel(labels.channelWhatsapp);
    } catch {
      setError(labels.errFail);
    } finally {
      setTimeout(() => setIsSubmitting(false), 600);
    }
  };

  const handleEmailSubmit = () => {
    if (!salesEmail || isSubmitting || !validate()) return;
    setIsSubmitting(true);
    try {
      const subject = encodeURIComponent(
        `[FisheryTrade Document Request] ${seafoodProduct.trim()} — ${companyName.trim()}`
      );
      const body = encodeURIComponent(buildRequestBody());
      window.location.href = `mailto:${salesEmail}?subject=${subject}&body=${body}`;
      setPreparedChannel(labels.channelEmail);
    } catch {
      setError(labels.errFail);
    } finally {
      setTimeout(() => setIsSubmitting(false), 600);
    }
  };

  const inputClass =
    'mt-1.5 block h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-teal focus:outline-none focus:ring-2 focus:ring-brand-teal/25';

  const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-700';

  return (
    <form
      onSubmit={handleWhatsappSubmit}
      noValidate
      className="rounded-[10px] border border-slate-200 bg-white p-5 sm:p-8 shadow-sm"
    >
      {preselectMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 rounded-[10px] border border-ocean-200 bg-ocean-50 px-4 py-3 text-xs font-medium text-ocean-900"
        >
          {preselectMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {preparedChannel && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 rounded-[10px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
        >
          {labels.preparedNotice.replace('__CHANNEL__', preparedChannel)}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left column: Buyer & shipment details */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qc-company" className={labelClass}>
                {labels.company} <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <input
                id="qc-company"
                name="companyName"
                type="text"
                required
                maxLength={120}
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={labels.companyPlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="qc-email" className={labelClass}>
                {labels.email} <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <input
                id="qc-email"
                name="businessEmail"
                type="email"
                required
                maxLength={150}
                value={businessEmail}
                onChange={(e) => {
                  setBusinessEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={labels.emailPlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="qc-country" className={labelClass}>
                {labels.country} <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <input
                id="qc-country"
                name="destinationCountry"
                type="text"
                required
                maxLength={100}
                list="qc-country-list"
                value={destinationCountry}
                onChange={(e) => {
                  setDestinationCountry(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={labels.countryPlaceholder}
                className={inputClass}
              />
              <datalist id="qc-country-list">
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="qc-product" className={labelClass}>
                {labels.product} <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <input
                id="qc-product"
                name="seafoodProduct"
                type="text"
                required
                maxLength={150}
                list="qc-product-list"
                value={seafoodProduct}
                onChange={(e) => {
                  setSeafoodProduct(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={labels.productPlaceholder}
                className={inputClass}
              />
              {productSuggestions.length > 0 && (
                <datalist id="qc-product-list">
                  {productSuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="qc-notes" className={labelClass}>
              {labels.notes}
            </label>
            <textarea
              id="qc-notes"
              name="additionalRequirements"
              rows={4}
              maxLength={1000}
              value={additionalRequirements}
              onChange={(e) => setAdditionalRequirements(e.target.value)}
              placeholder={labels.notesPlaceholder}
              className="mt-1.5 block w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-teal focus:outline-none focus:ring-2 focus:ring-brand-teal/25"
            />
          </div>

          <p className="text-xs leading-5 text-slate-500">{labels.privacy}</p>
        </div>

        {/* Right column: Single-column document checklist */}
        <div className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-8">
          <fieldset>
            <legend className={labelClass}>
              {labels.docsLegend} <span className="text-red-600" aria-hidden="true">*</span>
            </legend>
            <p className="mt-1 text-xs leading-5 text-slate-500">{labels.docsHint}</p>

            <div className="mt-3 divide-y divide-slate-100 rounded-[10px] border border-slate-200 bg-slate-50/50">
              {docOptions.map((opt) => {
                const checked = selectedDocs.includes(opt.id);
                const checkboxId = `qc-doc-${opt.id}`;
                return (
                  <label
                    key={opt.id}
                    htmlFor={checkboxId}
                    className={`flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2 text-sm transition-colors hover:bg-white ${
                      checked ? 'bg-ocean-50/70 font-medium text-brand-navy' : 'text-slate-700'
                    }`}
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDoc(opt.id)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-brand-teal focus:ring-2 focus:ring-brand-teal"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>

            {hasOther && (
              <div className="mt-3">
                <label htmlFor="qc-other-docs" className={labelClass}>
                  {labels.otherLabel} <span className="text-red-600" aria-hidden="true">*</span>
                </label>
                <input
                  id="qc-other-docs"
                  type="text"
                  required
                  maxLength={200}
                  value={otherDocDetails}
                  onChange={(e) => {
                    setOtherDocDetails(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={labels.otherPlaceholder}
                  className={inputClass}
                />
              </div>
            )}
          </fieldset>
        </div>
      </div>

      {/* Submit row */}
      <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-xs leading-5 text-slate-500">{labels.channelNote}</p>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center shrink-0">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-teal px-6 text-sm font-semibold text-white transition-colors hover:bg-ocean-700 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
          >
            <SendIcon size={16} aria-hidden="true" />
            {labels.submitWhatsapp}
          </button>

          {salesEmail ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleEmailSubmit}
              className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
            >
              {labels.submitEmail}
            </button>
          ) : (
            <Link
              href={contactHref}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
            >
              {labels.directSales}
              <ChevronRightIcon size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </form>
  );
}
