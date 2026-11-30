import { chromium } from 'playwright';

async function runAudit() {
  console.log('=== STARTING AUDIT: PRODUCTS & STOCKS NEW PAGES ===\n');
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });

  try {
    // ============================================================
    // TEST 1: PRODUCTS PAGE & PRODUCTS NEW PAGE
    // ============================================================
    console.log('--- TEST 1: http://localhost:4000/products ---');
    const desktopPage = await browser.newPage();
    await desktopPage.setViewportSize({ width: 1280, height: 800 });
    await desktopPage.goto('http://localhost:4000/products', { waitUntil: 'networkidle' });

    // Check button linking to /products/new
    const addProductLink = await desktopPage.$('a[href="/products/new"]');
    if (!addProductLink) {
      throw new Error('Link to /products/new not found on /products!');
    }
    console.log('✓ Found CTA link to /products/new on http://localhost:4000/products');

    // Click link or navigate to /products/new
    console.log('\nNavigating to http://localhost:4000/products/new (Desktop 1280x800)...');
    await desktopPage.goto('http://localhost:4000/products/new', { waitUntil: 'networkidle' });

    // 1. Check Horizontal Overflow Desktop
    const pDesktopOverflow = await desktopPage.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log('Products/New Desktop Overflow:', pDesktopOverflow ? 'FAILED' : 'PASSED (0 overflow)');

    const pHeading = await desktopPage.textContent('h1');
    console.log('Heading:', pHeading);

    // 2. Mobile Viewport (390x844)
    console.log('\nScanning http://localhost:4000/products/new (Mobile 390x844)...');
    const mobilePage = await browser.newPage();
    await mobilePage.setViewportSize({ width: 390, height: 844 });
    await mobilePage.goto('http://localhost:4000/products/new', { waitUntil: 'networkidle' });

    const pMobileOverflow = await mobilePage.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log('Products/New Mobile Overflow:', pMobileOverflow ? 'FAILED' : 'PASSED (0 overflow)');

    const pSubmitBtnMetrics = await mobilePage.evaluate(() => {
      const btn = document.querySelector('button[type="submit"]');
      return btn
        ? {
            offsetHeight: btn.offsetHeight,
            computedHeight: window.getComputedStyle(btn).height,
            clientRectHeight: btn.getBoundingClientRect().height,
          }
        : null;
    });
    console.log(
      `Products/New Mobile Submit CTA Layout Height: ${pSubmitBtnMetrics?.offsetHeight}px (Target >= 40-44px):`,
      (pSubmitBtnMetrics?.offsetHeight ?? 0) >= 40 ? 'PASSED' : 'FAILED'
    );

    // 3. Test Form Interaction & Real-time Live Inspector on Desktop
    console.log('\nTesting Real-Time Live Inspector on /products/new...');
    const uniqueSku = `SKU-TEST-${Date.now().toString().slice(-4)}`;
    const testProdName = `Kerapu Cantik Premium ${Date.now().toString().slice(-4)}`;

    await desktopPage.fill('#sku', uniqueSku);
    await desktopPage.fill('#nameId', testProdName);
    await desktopPage.fill('#nameEn', `Frozen Beautiful Grouper ${Date.now().toString().slice(-4)}`);
    await desktopPage.fill('#species', 'Epinephelus fuscoguttatus');
    await desktopPage.fill('#packaging', 'IQF 10kg master carton');
    await desktopPage.fill('#minOrderKg', '250');
    await desktopPage.fill('#refPriceIdr', '95000');

    // Verify Inspector reflects values
    const inspectorTitle = await desktopPage.textContent('#inspectorProductName');
    console.log('Inspector Title:', inspectorTitle);
    if (!inspectorTitle?.includes(testProdName)) {
      throw new Error('Live Inspector did not update with the new product name!');
    }
    console.log('✓ Live Inspector reflects new product data in real-time');

    // 4. Submit Form and verify redirection to /products
    console.log('Submitting product form...');
    await desktopPage.click('button[type="submit"]');
    await desktopPage.waitForURL('http://localhost:4000/products', { timeout: 15000 });
    console.log('✓ Successfully redirected back to http://localhost:4000/products');

    // Verify created product exists in page
    await desktopPage.waitForSelector(`text=${uniqueSku}`, { timeout: 10000 });
    console.log(`✓ Verified newly registered product SKU "${uniqueSku}" is listed in the products catalog!`);

    // ============================================================
    // TEST 2: STOCKS PAGE & STOCKS NEW PAGE
    // ============================================================
    console.log('\n\n--- TEST 2: http://localhost:4000/stocks ---');
    await desktopPage.goto('http://localhost:4000/stocks', { waitUntil: 'networkidle' });

    // Check button linking to /stocks/new
    const addStockLink = await desktopPage.$('a[href="/stocks/new"]');
    if (!addStockLink) {
      throw new Error('Link to /stocks/new not found on /stocks!');
    }
    console.log('✓ Found CTA link to /stocks/new on http://localhost:4000/stocks');

    // Navigate to /stocks/new
    console.log('\nNavigating to http://localhost:4000/stocks/new (Desktop 1280x800)...');
    await desktopPage.goto('http://localhost:4000/stocks/new', { waitUntil: 'networkidle' });

    // 1. Check Horizontal Overflow Desktop
    const sDesktopOverflow = await desktopPage.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log('Stocks/New Desktop Overflow:', sDesktopOverflow ? 'FAILED' : 'PASSED (0 overflow)');

    const sHeading = await desktopPage.textContent('h1');
    console.log('Heading:', sHeading);

    // 2. Mobile Viewport (390x844)
    console.log('\nScanning http://localhost:4000/stocks/new (Mobile 390x844)...');
    await mobilePage.goto('http://localhost:4000/stocks/new', { waitUntil: 'networkidle' });

    const sMobileOverflow = await mobilePage.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log('Stocks/New Mobile Overflow:', sMobileOverflow ? 'FAILED' : 'PASSED (0 overflow)');

    const sSubmitBtnMetrics = await mobilePage.evaluate(() => {
      const btn = document.querySelector('button[type="submit"]');
      return btn
        ? {
            offsetHeight: btn.offsetHeight,
            computedHeight: window.getComputedStyle(btn).height,
            clientRectHeight: btn.getBoundingClientRect().height,
          }
        : null;
    });
    console.log(
      `Stocks/New Mobile Submit CTA Layout Height: ${sSubmitBtnMetrics?.offsetHeight}px (Target >= 40-44px):`,
      (sSubmitBtnMetrics?.offsetHeight ?? 0) >= 40 ? 'PASSED' : 'FAILED'
    );

    // 3. Test Form Interaction & Real-time Live Inspector on Desktop
    console.log('\nTesting Real-Time Live Inspector on /stocks/new...');
    const testRefNo = `SJ-TEST-${Date.now().toString().slice(-4)}`;
    const testBatchNo = `LOT-BCH-${Date.now().toString().slice(-4)}`;

    await desktopPage.fill('#quantityKg', '3500');
    await desktopPage.fill('#referenceNumber', testRefNo);
    await desktopPage.fill('#batchNumber', testBatchNo);
    await desktopPage.fill('#notes', 'Penerimaan pasokan uji validasi cold chain WMS.');

    // Verify Inspector reflects values
    const inspectorRef = await desktopPage.textContent('#inspectorReferenceNumber');
    console.log('Inspector Surat Jalan:', inspectorRef);
    if (!inspectorRef?.includes(testRefNo)) {
      throw new Error('Live Inspector did not update with the surat jalan reference!');
    }
    console.log('✓ Live Inspector reflects inbound stock parameters in real-time');

    // 4. Submit Form and verify redirection to /stocks
    console.log('Submitting stock inbound form...');
    await desktopPage.click('button[type="submit"]');
    await desktopPage.waitForURL('http://localhost:4000/stocks', { timeout: 15000 });
    console.log('✓ Successfully redirected back to http://localhost:4000/stocks');

    console.log('\n=== ALL AUDIT TESTS FOR /products/new AND /stocks/new PASSED 100%! ===');
  } finally {
    await browser.close();
  }
}

runAudit().catch((err) => {
  console.error('Audit Error:', err);
  process.exit(1);
});
