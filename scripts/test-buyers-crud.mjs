import { chromium } from 'playwright';

async function testBuyersCrud() {
  console.log('--- STARTING BUYERS CRUD VERIFICATION ---');
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  const page = await browser.newPage();

  // Set viewport
  await page.setViewportSize({ width: 1280, height: 800 });

  // 1. Navigate to http://localhost:4000/buyers
  console.log('1. Navigating to http://localhost:4000/buyers...');
  await page.goto('http://localhost:4000/buyers', { waitUntil: 'networkidle' });

  // Verify page title
  const titleText = await page.textContent('h1');
  console.log('Page Title:', titleText);

  // Take screenshot of initial state
  await page.screenshot({ path: 'output/buyers-initial.png' });

  // 2. Click "Tambah Buyer Baru"
  console.log('2. Opening "Tambah Buyer Baru" Modal...');
  await page.click('button:has-text("Tambah Buyer Baru")');
  await page.waitForSelector('text=Daftarkan Buyer Baru', { state: 'visible' });

  // Fill in create form
  const testCompanyName = `PT Laut Nusantara ${Date.now()}`;
  console.log(`3. Filling form for "${testCompanyName}"...`);
  await page.fill('input[placeholder="Contoh: Tokyo Marine Trading Co., Ltd."]', testCompanyName);
  await page.selectOption('select >> nth=0', 'ID');
  await page.fill('input[placeholder="Kota, Alamat Kantor / Gudang Logistik"]', 'Jl. Pelabuhan Ratu No. 88, Sukabumi');
  await page.fill('input[placeholder="+81-3-5555-0199 atau 08123456789"]', '081298765432');
  await page.fill('input[placeholder="Contoh: Kenji Takahashi"]', 'Budi Santoso');
  await page.fill('input[placeholder="buyer@perusahaan.com"]', `budi.${Date.now()}@lautnusantara.id`);

  // Submit create
  console.log('4. Submitting Create Buyer Form...');
  await page.click('button:has-text("Simpan Buyer")');

  // Wait for company to appear in table
  await page.waitForSelector(`text=${testCompanyName}`, { state: 'visible', timeout: 10000 });
  console.log(`✓ Buyer "${testCompanyName}" successfully created and visible in table!`);

  // 3. Test View Detail
  console.log('5. Testing Detail Modal...');
  const row = page.locator(`tr:has-text("${testCompanyName}")`);
  await row.locator('button[title="Lihat Detail Buyer"]').click();
  await page.waitForSelector('text=Informasi profil lengkap perusahaan buyer', { state: 'visible' });
  console.log('✓ Detail Modal opened and displaying buyer info!');
  await page.click('button:has-text("Tutup")');
  await page.waitForTimeout(500);

  // 4. Test Edit
  console.log('6. Testing Edit Modal...');
  await row.locator('button[title="Edit Data Buyer"]').click();
  await page.waitForSelector('text=Edit Data Buyer', { state: 'visible' });

  const updatedName = `${testCompanyName} (Updated)`;
  await page.fill('div[role="dialog"] input >> nth=0', updatedName);
  await page.fill('input[placeholder="Jenis bisnis"]', 'Seafood Processor / Caning');
  await page.click('button:has-text("Simpan Perubahan")');

  // Wait for updated name
  await page.waitForSelector(`text=${updatedName}`, { state: 'visible', timeout: 10000 });
  console.log(`✓ Buyer successfully updated to "${updatedName}"!`);

  // Take screenshot of updated state
  await page.screenshot({ path: 'output/buyers-updated.png' });

  // 5. Test Delete
  console.log('7. Testing Delete Buyer...');
  const updatedRow = page.locator(`tr:has-text("${updatedName}")`);
  await updatedRow.locator('button[title="Hapus Buyer"]').click();
  await page.waitForSelector('text=Hapus Data Buyer?', { state: 'visible' });

  await page.click('button:has-text("Ya, Hapus Perusahaan")');
  await page.waitForSelector(`text=${updatedName}`, { state: 'hidden', timeout: 10000 });
  console.log(`✓ Buyer "${updatedName}" successfully deleted!`);

  // Take screenshot of final state
  await page.screenshot({ path: 'output/buyers-final.png' });

  await browser.close();
  console.log('--- ALL BUYERS CRUD TESTS PASSED SUCCESSFULLY! ---');
}

testBuyersCrud().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
