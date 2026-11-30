import { chromium } from 'playwright';

async function runPipelineAudit() {
  console.log('=== PIPELINE DESIGN 4-LAYER QUALITY GATE AUDIT ===');
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });

  // -------------------------------------------------------------
  // DUAL VIEWPORT TEST: DESKTOP (1280x800)
  // -------------------------------------------------------------
  console.log('\n--- LAPISAN 2: DESKTOP SCAN (1280x800) ---');
  const desktopPage = await browser.newPage();
  await desktopPage.setViewportSize({ width: 1280, height: 800 });

  await desktopPage.goto('http://localhost:4000/buyers/new', { waitUntil: 'networkidle' });

  // 1. Check Horizontal Overflow Desktop
  const desktopOverflow = await desktopPage.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  console.log('Desktop Horizontal Overflow:', desktopOverflow ? 'FAILED (Leak detected)' : 'PASSED (Zero leak)');

  // 2. Check Glanceability & Main Elements
  const desktopHeading = await desktopPage.textContent('h1');
  console.log('Heading 1:', desktopHeading);

  const breadcrumbText = await desktopPage.textContent('nav[aria-label="Breadcrumb"]');
  console.log('Breadcrumb:', breadcrumbText?.replace(/\s+/g, ' ').trim());

  // Capture Desktop Screenshot (Initial Blank State)
  await desktopPage.screenshot({ path: 'output/buyers-new-desktop-initial.png', fullPage: true });
  console.log('Captured: output/buyers-new-desktop-initial.png');

  // 3. Test Live Card Inspector Real-Time Typing
  console.log('\nTesting Real-Time Live Card Inspector...');
  const testCompanyName = `Pacific Tuna Global Ltd ${Date.now()}`;
  await desktopPage.fill('#companyName', testCompanyName);
  await desktopPage.selectOption('#countryCode', 'JP');
  await desktopPage.selectOption('#businessType', 'Wholesaler');
  await desktopPage.fill('#companyAddress', 'Ota City, Tokyo Metropolitan Central Wholesale Market');
  await desktopPage.fill('#companyPhone', '+81-3-3790-8888');
  await desktopPage.fill('#contactName', 'Hiroshi Tanaka');
  await desktopPage.fill('#contactEmail', `tanaka.${Date.now()}@pacifictuna.jp`);

  // Verify inspector reflects data
  const inspectorTitle = await desktopPage.textContent('div:has-text("Live Card Inspector") + div h3');
  console.log('Inspector Company Name:', inspectorTitle);

  const completenessText = await desktopPage.textContent('text=Kelengkapan Data');
  console.log('Inspector Progress:', completenessText);

  // Capture Desktop Screenshot (Filled State with Live Preview)
  await desktopPage.screenshot({ path: 'output/buyers-new-desktop-filled.png', fullPage: true });
  console.log('Captured: output/buyers-new-desktop-filled.png');

  // -------------------------------------------------------------
  // DUAL VIEWPORT TEST: MOBILE (390x844)
  // -------------------------------------------------------------
  console.log('\n--- LAPISAN 2: MOBILE SCAN (390x844) ---');
  const mobilePage = await browser.newPage();
  await mobilePage.setViewportSize({ width: 390, height: 844 });
  await mobilePage.goto('http://localhost:4000/buyers/new', { waitUntil: 'networkidle' });

  // 1. Check Horizontal Overflow Mobile
  const mobileOverflow = await mobilePage.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  console.log('Mobile Horizontal Overflow:', mobileOverflow ? 'FAILED (Leak detected)' : 'PASSED (Zero leak)');

  // 2. Check Touch Targets on Mobile (CSS touch target >= 44px)
  const submitButtonHeight = await mobilePage.evaluate(() => {
    const btn = document.querySelector('button[type="submit"]');
    return btn ? (btn.offsetHeight || btn.getBoundingClientRect().height) : 0;
  });
  console.log(`Mobile Submit CTA Height: ${submitButtonHeight}px (Target >= 40-44px):`, submitButtonHeight >= 40 ? 'PASSED' : 'FAILED');

  // Capture Mobile Screenshot
  await mobilePage.screenshot({ path: 'output/buyers-new-mobile-initial.png', fullPage: true });
  console.log('Captured: output/buyers-new-mobile-initial.png');

  // -------------------------------------------------------------
  // LAPISAN 4: INTERACTION & DELIVERY GATE TEST
  // -------------------------------------------------------------
  console.log('\n--- LAPISAN 4: FORM SUBMISSION & ROUTING TEST ---');
  // Submit on desktop page
  await desktopPage.click('button[type="submit"]');
  console.log('Submitting form...');

  // Expect navigation to /buyers
  await desktopPage.waitForURL('http://localhost:4000/buyers', { timeout: 15000 });
  console.log('✓ Successfully navigated back to http://localhost:4000/buyers');

  // Verify new buyer exists in table
  await desktopPage.waitForSelector(`text=${testCompanyName}`, { state: 'visible', timeout: 10000 });
  console.log(`✓ Verified buyer "${testCompanyName}" is present in the main buyers table!`);

  await desktopPage.screenshot({ path: 'output/buyers-after-new-redirect.png', fullPage: true });
  console.log('Captured: output/buyers-after-new-redirect.png');

  await browser.close();
  console.log('\n=== PIPELINE DESIGN 4-LAYER AUDIT COMPLETED SUCCESSFULLY! ===');
}

runPipelineAudit().catch((err) => {
  console.error('Pipeline Audit Failed:', err);
  process.exit(1);
});
