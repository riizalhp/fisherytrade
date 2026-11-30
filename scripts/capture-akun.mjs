import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  
  // Login
  await page.goto('http://localhost:4001/id/masuk', { waitUntil: 'networkidle' });
  await page.fill('input[name="email"]', 'joko@jok.com');
  await page.fill('input[name="password"]', 'Sembarang-123');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.click('button[type="submit"]')
  ]);

  // Navigate to akun
  await page.goto('http://localhost:4001/id/akun', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'output-akun-current-mobile.png', fullPage: true });

  // Desktop
  const pageDesktop = await context.newPage();
  await pageDesktop.setViewportSize({ width: 1280, height: 800 });
  await pageDesktop.goto('http://localhost:4001/id/akun', { waitUntil: 'networkidle' });
  await pageDesktop.screenshot({ path: 'output-akun-current-desktop.png', fullPage: true });

  console.log('Screenshots saved!');
  await browser.close();
}

run().catch(console.error);
