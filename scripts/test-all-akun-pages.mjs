import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  
  // Login first
  await page.goto('http://localhost:4001/id/masuk', { waitUntil: 'networkidle' });
  await page.fill('input[name="email"]', 'joko@jok.com');
  await page.fill('input[name="password"]', 'Sembarang-123');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.click('button[type="submit"]')
  ]);
  
  // 1. Akun Overview
  await page.goto('http://localhost:4001/id/akun', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'output-final-akun-mobile.png', fullPage: true });

  // 2. Akun Pesanan
  await page.goto('http://localhost:4001/id/akun/pesanan', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'output-final-pesanan-mobile.png', fullPage: true });

  // 3. Akun Invoice
  await page.goto('http://localhost:4001/id/akun/invoice', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'output-final-invoice-mobile.png', fullPage: true });

  // 4. Akun Profil
  await page.goto('http://localhost:4001/id/akun/profil', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'output-final-profil-mobile.png', fullPage: true });

  // 5. Desktop Overview
  const desktopPage = await context.newPage();
  await desktopPage.setViewportSize({ width: 1280, height: 800 });
  await desktopPage.goto('http://localhost:4001/id/akun', { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: 'output-final-akun-desktop.png', fullPage: true });

  console.log('All 5 screenshots captured successfully!');
  await browser.close();
}

run().catch(console.error);
