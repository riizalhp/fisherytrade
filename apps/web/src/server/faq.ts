import 'server-only';
import { getTranslations } from 'next-intl/server';
import type { FaqItem } from '../components/FaqList';
import type { Locale } from '../lib/site';
import { formatKg, formatList } from '../lib/format';
import type { CatalogProduct, WarehouseInfo } from './catalog';

export type FaqKey = 'moq' | 'price' | 'pay' | 'stock' | 'docs' | 'where' | 'account' | 'seller';

/** Jawaban FAQ yang memuat angka diambil dari data katalog, bukan ditulis tetap. */
export async function buildFaq(
  locale: Locale,
  keys: FaqKey[],
  data: { products: CatalogProduct[]; warehouses: WarehouseInfo[] }
): Promise<FaqItem[]> {
  const t = await getTranslations({ locale, namespace: 'Faq.items' });
  const minMoq = data.products.length ? Math.min(...data.products.map((p) => p.minOrderKg)) : null;
  const warehouseNames = data.warehouses.map((w) => `${w.name} (${w.city})`);

  return keys.map((key) => {
    switch (key) {
      case 'moq':
        return { q: t('moqQ'), a: minMoq != null ? t('moqA', { kg: formatKg(minMoq, locale) }) : t('moqANoData') };
      case 'where':
        return {
          q: t('whereQ'),
          a: warehouseNames.length ? t('whereA', { list: formatList(warehouseNames, locale) }) : t('whereANoData'),
        };
      default:
        return { q: t(`${key}Q`), a: t(`${key}A`) };
    }
  });
}
