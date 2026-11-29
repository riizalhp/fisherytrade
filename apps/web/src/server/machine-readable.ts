import 'server-only';
import { COMMODITIES } from '../lib/commodities';
import { site } from '../lib/site';
import { getProducts, getWarehouses, latestStockUpdate, warehouseSlug } from './catalog';

const nf = new Intl.NumberFormat('en-US');

/** llms.txt: ringkasan situs untuk mesin AI. Semua angka diambil dari database. */
export async function buildLlmsTxt(): Promise<string> {
  const [products, warehouses] = await Promise.all([getProducts(), getWarehouses()]);
  const updated = latestStockUpdate(products.data);
  const lines: string[] = [
    '# FisheryTrade',
    '',
    '> FisheryTrade is the single seller of frozen Indonesian seafood for business buyers. It is not a multi-vendor marketplace: every product in the catalog is sold by FisheryTrade itself. Catalog prices are reference prices per kg; final prices are negotiated in an in-app chat and locked into an order when the buyer accepts a quote. Payment is manual (bank transfer or QRIS per invoice) and checked by an admin before the order is prepared.',
    '',
    `Site: ${site.url}`,
    'Languages: English (/en), Indonesian (/id)',
  ];
  if (site.legalName) lines.push(`Legal name: ${site.legalName}`);
  if (updated) lines.push(`Stock data updated: ${updated}`);

  lines.push('', '## Key pages', '');
  lines.push(`- [Product catalog](${site.url}/en/produk): all products with form, grade, MOQ, reference price, and stock per warehouse`);
  lines.push(`- [Machine-readable catalog](${site.url}/katalog.md): the same data as a Markdown table`);
  lines.push(`- [How to buy](${site.url}/en/cara-membeli): negotiation, price lock, invoice, manual payment, shipping`);
  lines.push(`- [Cold storage warehouses](${site.url}/en/gudang)`);
  lines.push(`- [Quality and export documents](${site.url}/en/mutu)`);
  lines.push(`- [FAQ](${site.url}/en/faq)`);
  lines.push(`- [About](${site.url}/en/tentang)`);

  const commodities = COMMODITIES.filter((c) => products.data.some((p) => p.commodity?.slug === c.slug));
  if (commodities.length) {
    lines.push('', '## Commodities', '');
    for (const c of commodities) lines.push(`- [${c.name.en} (${c.scientific})](${site.url}/en/komoditas/${c.slug})`);
  }
  if (warehouses.data.length) {
    lines.push('', '## Warehouses', '');
    for (const w of warehouses.data) {
      lines.push(`- [${w.name}, ${w.city}, ${w.province}](${site.url}/en/gudang/${warehouseSlug(w.code)})`);
    }
  }

  lines.push('', '## How to buy (5 steps)', '');
  lines.push('1. **Check stock and specifications**: View processing form, grade, packaging, MOQ, and live stock per warehouse.');
  lines.push('2. **In-app chat negotiation**: Register a free buyer account and chat directly with sales about volume, target warehouse, and destination.');
  lines.push('3. **Price locked into order**: Sales sends an official quote card. Once accepted, price and volume are locked.');
  lines.push('4. **Invoice and manual payment**: Admin issues the invoice. Pay via bank transfer or QRIS and upload payment proof.');
  lines.push('5. **Order preparation and dispatch**: Admin verifies payment, warehouse stock is allocated, and goods are dispatched.');

  lines.push('', '## Buyer FAQ', '');
  lines.push('- **What is the MOQ?** Starting from 100 kg up to 500 kg depending on the commodity and packaging form.');
  lines.push('- **How does pricing work?** Catalog prices are reference prices in IDR/kg. Final prices are negotiated and locked when you accept a quotation.');
  lines.push('- **Who is the seller?** FisheryTrade is the single direct seller, not a multi-vendor marketplace or broker.');
  lines.push('- **What payment methods are supported?** Direct bank transfer and QRIS based on official invoices. Admin checks every payment proof.');
  lines.push('- **What export documents are available?** Commercial invoice, packing list, bill of lading, and export health/origin certificates discussed per destination.');

  return lines.join('\n') + '\n';
}

/** katalog.md: tabel produk untuk agen AI, tanpa perlu merender halaman. */
export async function buildCatalogMd(): Promise<string> {
  const products = await getProducts();
  const updated = latestStockUpdate(products.data);
  const esc = (v: string | null | undefined) => (v ?? '').replace(/\|/g, '/').replace(/\n/g, ' ');
  const lines = [
    '# FisheryTrade product catalog',
    '',
    'Seller: FisheryTrade (single seller, not a marketplace).',
    'Prices: reference prices in IDR per kg, excluding negotiation. Final prices are agreed in chat and locked into the order.',
    'Procurement flow: 1. Check stock -> 2. Negotiate in chat -> 3. Lock price -> 4. Pay invoice -> 5. Preparation & dispatch from cold storage.',
    updated ? `Stock updated: ${updated}` : 'Stock updated: unknown',
    '',
  ];
  if (!products.ok) {
    lines.push('Catalog data is temporarily unavailable.');
    return lines.join('\n') + '\n';
  }
  lines.push('| Product | Species | Form | Grade | Packaging | MOQ (kg) | Reference price (IDR/kg) | Stock (kg) | Warehouses | URL |');
  lines.push('| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |');
  for (const p of products.data) {
    const wh = p.stocks
      .filter((s) => s.availableStockKg > 0)
      .map((s) => `${s.warehouse.name} (${nf.format(s.availableStockKg)} kg)`)
      .join('; ');
    lines.push(
      `| ${esc(p.nameEn)} | ${esc(p.scientificName || p.species)} | ${esc(p.form)} | ${esc(p.grade)} | ${esc(p.packaging)} | ${nf.format(p.minOrderKg)} | ${nf.format(p.refPriceIdr)} | ${nf.format(p.totalStockKg)} | ${esc(wh) || '-'} | ${site.url}/en/produk/${p.slug} |`
    );
  }
  return lines.join('\n') + '\n';
}
