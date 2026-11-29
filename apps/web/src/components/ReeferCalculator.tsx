'use client';

import React, { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { PackageIcon } from '@fisherytrade/ui/icons';

// Perkiraan umum muatan bersih kontainer reefer. Bukan batas resmi pelayaran.
const CONTAINERS = {
  '20ft': { min: 12000, max: 14500, safe: 15000, sliderMin: 1000, sliderMax: 16000, start: 13000 },
  '40ft': { min: 24000, max: 26500, safe: 27000, sliderMin: 5000, sliderMax: 28000, start: 25000 },
} as const;

type ContainerKey = keyof typeof CONTAINERS;

export function ReeferCalculator({ locale }: { locale: string }) {
  const t = useTranslations('Calculator');
  const id = useId();
  const [type, setType] = useState<ContainerKey>('40ft');
  const [weight, setWeight] = useState<number>(CONTAINERS['40ft'].start);
  const [carton, setCarton] = useState<number>(10);

  const spec = CONTAINERS[type];
  const nf = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'id-ID');
  const kg = (v: number) => `${nf.format(v)} kg`;
  const cartons = carton > 0 ? Math.floor(weight / carton) : 0;
  const pct = Math.min(Math.round((weight / spec.safe) * 100), 100);
  const status = weight < spec.min ? 'under' : weight > spec.max ? 'over' : 'optimal';

  const statusStyle = {
    optimal: { bar: 'bg-emerald-600', badge: 'border-emerald-200 bg-emerald-50 text-emerald-900', text: t('statusOptimal') },
    under: { bar: 'bg-amber-500', badge: 'border-amber-200 bg-amber-50 text-amber-900', text: t('statusUnder') },
    over: { bar: 'bg-red-600', badge: 'border-red-200 bg-red-50 text-red-900', text: t('statusOver') },
  }[status];

  const field =
    'mt-1 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-base tabular-nums focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20';

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      <div className="space-y-6 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6 lg:col-span-7">
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">{t('containerType')}</legend>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(Object.keys(CONTAINERS) as ContainerKey[]).map((key) => (
              <label
                key={key}
                className={`flex min-h-11 cursor-pointer flex-col rounded-lg border p-3 ${
                  type === key ? 'border-ocean-600 bg-ocean-50' : 'border-slate-200 bg-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`${id}-type`}
                    value={key}
                    checked={type === key}
                    onChange={() => {
                      setType(key);
                      setWeight(CONTAINERS[key].start);
                    }}
                    className="h-4 w-4 accent-ocean-600"
                  />
                  <span className="font-medium text-slate-900">{key === '20ft' ? t('c20') : t('c40')}</span>
                </span>
                <span className="ml-6 text-xs text-slate-600">{key === '20ft' ? t('c20Cap') : t('c40Cap')}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-weight`} className="block text-sm font-medium text-slate-700">{t('weight')}</label>
            <input
              id={`${id}-weight`}
              type="number"
              inputMode="numeric"
              min={0}
              step={100}
              value={weight}
              onChange={(e) => setWeight(Math.max(0, Number(e.target.value) || 0))}
              className={field}
            />
          </div>
          <div>
            <label htmlFor={`${id}-carton`} className="block text-sm font-medium text-slate-700">{t('cartonWeight')}</label>
            <input
              id={`${id}-carton`}
              type="number"
              inputMode="decimal"
              min={1}
              step={0.5}
              value={carton}
              onChange={(e) => setCarton(Math.max(0, Number(e.target.value) || 0))}
              className={field}
            />
          </div>
        </div>

        <div>
          <input
            type="range"
            aria-label={t('weight')}
            min={spec.sliderMin}
            max={spec.sliderMax}
            step={500}
            value={Math.min(Math.max(weight, spec.sliderMin), spec.sliderMax)}
            onChange={(e) => setWeight(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-ocean-600"
          />
          <div className="mt-1 flex justify-between text-xs tabular-nums text-slate-500">
            <span>{t('min', { kg: kg(spec.min) })}</span>
            <span>{t('max', { kg: kg(spec.max) })}</span>
          </div>
        </div>
      </div>

      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5" aria-live="polite">
        <h2 className="text-lg font-semibold text-slate-900">{t('summary')}</h2>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <PackageIcon size={16} aria-hidden="true" />
            {t('cartons')}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{nf.format(cartons)}</p>
          <p className="text-xs tabular-nums text-slate-500">
            {kg(weight)} ÷ {kg(carton)}
          </p>
        </div>
        <div>
          <div className="flex justify-between text-sm text-slate-700">
            <span>{t('utilization')}</span>
            <span className="font-semibold tabular-nums">{pct}%</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full ${statusStyle.bar}`} style={{ width: `${pct}%` }} />
          </div>
          <p className={`mt-3 inline-flex rounded-md border px-2.5 py-1 text-sm ${statusStyle.badge}`}>{statusStyle.text}</p>
        </div>
        <p className="text-xs leading-5 text-slate-500">{t('note')}</p>
        <a
          href={`/${locale}/produk?stok=1`}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ocean-600 px-4 text-sm font-semibold text-white hover:bg-ocean-700"
        >
          {t('cta')}
        </a>
      </div>
    </div>
  );
}
