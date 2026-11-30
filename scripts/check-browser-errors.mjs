import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log('Browser Error Log:', msg.text());
    }
  });

  page.on('pageerror', (err) => {
    console.log('Browser Page Error:', err.message);
  });

  await page.goto('http://localhost:4000/banners', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await browser.close();
}

run();
