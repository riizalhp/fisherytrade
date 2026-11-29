import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial data for FisheryTrade...');

  // 1. Gudang / Cold Storage
  const warehouses = [
    {
      code: 'JKT-01',
      name: 'Cold Storage Muara Baru',
      city: 'Jakarta Utara',
      province: 'DKI Jakarta',
      address: 'Kawasan Pelabuhan Perikanan Samudera Nizam Zachman, Muara Baru',
    },
    {
      code: 'LMG-01',
      name: 'Cold Storage Lamongan',
      city: 'Lamongan',
      province: 'Jawa Timur',
      address: 'Kawasan Industri Perikanan Brondong, Lamongan',
    },
    {
      code: 'DPS-01',
      name: 'Cold Storage Benoa',
      city: 'Denpasar',
      province: 'Bali',
      address: 'Pelabuhan Benoa, Denpasar Selatan',
    },
    {
      code: 'BTG-01',
      name: 'Cold Storage Bitung',
      city: 'Bitung',
      province: 'Sulawesi Utara',
      address: 'Kawasan Pelabuhan Perikanan Samudera Bitung',
    },
  ];

  for (const wh of warehouses) {
    await prisma.warehouse.upsert({
      where: { code: wh.code },
      update: wh,
      create: wh,
    });
  }
  console.log('Warehouses seeded.');

  // 2. Initial Products (Bilingual ID/EN)
  const products = [
    {
      sku: 'SKU-TUNA-LOIN-AAA',
      slug: 'frozen-yellowfin-tuna-loin-grade-aaa',
      nameId: 'Tuna Loin Beku Grade AAA',
      nameEn: 'Frozen Yellowfin Tuna Loin Grade AAA',
      species: 'Thunnus albacares (Yellowfin Tuna)',
      scientificName: 'Thunnus albacares',
      form: 'Loin (Skinless, Boneless)',
      grade: 'Grade AAA (Sashimi Quality)',
      packaging: 'IVP 10kg master carton',
      minOrderKg: 100,
      refPriceIdr: 125000,
      refPriceUsd: 8.0,
      images: ['/images/products/08-yellowfin-tuna-loin-beku.webp'],
      descriptionId: 'Tuna sirip kuning kualitas ekspor, diproses cepat dengan standar pembekuan IQF -40°C.',
      descriptionEn: 'Export quality yellowfin tuna, processed rapidly with IQF freezing standard at -40°C.',
    },
    {
      sku: 'SKU-VANAME-HL-2630',
      slug: 'frozen-vannamei-shrimp-headless-26-30',
      nameId: 'Udang Vaname Headless Size 26/30',
      nameEn: 'Frozen Vannamei Shrimp Headless Size 26/30',
      species: 'Litopenaeus vannamei',
      scientificName: 'Litopenaeus vannamei',
      form: 'Headless Shell-On (HLSO)',
      grade: 'Grade A',
      packaging: 'Block frozen 1.8kg x 6 inner carton',
      minOrderKg: 200,
      refPriceIdr: 95000,
      refPriceUsd: 6.1,
      images: ['/images/products/06-udang-vaname-beku-fresh.webp'],
      descriptionId: 'Udang vaname tambak intensif segar langsung dibekukan, bebas antibiotik.',
      descriptionEn: 'Fresh intensive pond-raised vannamei shrimp directly frozen, antibiotic-free.',
    },
    {
      sku: 'SKU-CAKALANG-WR-1-2',
      slug: 'frozen-skipjack-tuna-whole-round-1-2kg',
      nameId: 'Cakalang Beku Whole Round 1-2 kg',
      nameEn: 'Frozen Skipjack Tuna Whole Round 1-2 kg',
      species: 'Katsuwonus pelamis',
      scientificName: 'Katsuwonus pelamis',
      form: 'Whole Round',
      grade: 'Grade A (Canning / Tataki)',
      packaging: 'Bulk blast frozen 25kg woven bag',
      minOrderKg: 500,
      refPriceIdr: 32000,
      refPriceUsd: 2.05,
      images: ['/images/products/02-cakalang-utuh-beku.webp'],
      descriptionId: 'Tangkapan purse seine laut Banda & Bitung, dibekukan di atas kapal.',
      descriptionEn: 'Purse seine catch from Banda & Bitung sea, brine frozen on board.',
    },
    {
      sku: 'SKU-OCTOPUS-BALL-500',
      slug: 'frozen-octopus-ball-type-500-1000g',
      nameId: 'Gurita Beku Ball Type 500-1000g',
      nameEn: 'Frozen Octopus Ball Type 500-1000g',
      species: 'Octopus cyanea',
      scientificName: 'Octopus cyanea',
      form: 'Gutted, Beak off, Eyes off (Ball shape)',
      grade: 'Grade A',
      packaging: 'IQF 10kg master carton',
      minOrderKg: 100,
      refPriceIdr: 78000,
      refPriceUsd: 5.0,
      images: [] /* belum ada foto gurita; foto cumi tidak dipakai agar tidak menyesatkan */,
      descriptionId: 'Gurita karang bersih bentuk bulat, tekstur kenyal dan rasa manis alami.',
      descriptionEn: 'Cleaned reef octopus in ball shape, firm texture and natural sweet taste.',
    },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: { sku: prod.sku },
      update: prod,
      create: prod,
    });
  }
  console.log('Products seeded.');

  // 3. User Admin & Demo Buyer Company
  const company = await prisma.company.upsert({
    where: { id: 'comp-demo-tokyo-01' },
    update: {},
    create: {
      id: 'comp-demo-tokyo-01',
      name: 'Tokyo Marine Trading Co., Ltd.',
      country: 'JP',
      address: 'Chuo City, Tsukiji 4-chome, Tokyo',
      phone: '+81-3-5555-0199',
      businessType: 'Importer & Seafood Distributor',
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@fisherytrade.com' },
    update: { role: 'ADMIN' },
    create: {
      email: 'admin@fisherytrade.com',
      name: 'FisheryTrade Head Admin',
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'buyer.tokyo@marinetrading.jp' },
    update: { role: 'BUYER', companyId: company.id },
    create: {
      email: 'buyer.tokyo@marinetrading.jp',
      name: 'Kenji Takahashi',
      role: 'BUYER',
      companyId: company.id,
    },
  });

  console.log('Users and company seeded.');

  // 4. Warehouse Stocks
  const allProds = await prisma.product.findMany();
  const allWhs = await prisma.warehouse.findMany();
  const whMap = new Map(allWhs.map((w) => [w.code, w.id]));
  const prodMap = new Map(allProds.map((p) => [p.sku, p.id]));

  const stockEntries = [
    { sku: 'SKU-TUNA-LOIN-AAA', whCode: 'DPS-01', kg: 4500 },
    { sku: 'SKU-TUNA-LOIN-AAA', whCode: 'JKT-01', kg: 2800 },
    { sku: 'SKU-CAKALANG-WR-1-2', whCode: 'BTG-01', kg: 18500 },
    { sku: 'SKU-CAKALANG-WR-1-2', whCode: 'JKT-01', kg: 7200 },
    { sku: 'SKU-VANAME-HL-2630', whCode: 'LMG-01', kg: 6400 },
    { sku: 'SKU-VANAME-HL-2630', whCode: 'JKT-01', kg: 3100 },
    { sku: 'SKU-OCTOPUS-BALL-500', whCode: 'JKT-01', kg: 3800 },
    { sku: 'SKU-OCTOPUS-BALL-500', whCode: 'BTG-01', kg: 2200 },
  ];

  for (const entry of stockEntries) {
    const productId = prodMap.get(entry.sku);
    const warehouseId = whMap.get(entry.whCode);
    if (productId && warehouseId) {
      await prisma.warehouseStock.upsert({
        where: { productId_warehouseId: { productId, warehouseId } },
        update: { availableStockKg: entry.kg },
        create: { productId, warehouseId, availableStockKg: entry.kg },
      });
    }
  }
  console.log('Warehouse stocks seeded.');

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
