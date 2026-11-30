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
  
  await page.goto('http://localhost:4001/id/akun', { waitUntil: 'networkidle' });

  const metrics = await page.evaluate(() => {
    const elts = Array.from(document.querySelectorAll('*'));
    const overflowing = [];
    for (const el of elts) {
      const rect = el.getBoundingClientRect();
      if (rect.right > window.innerWidth + 1) {
        overflowing.push({
          tag: el.tagName,
          className: typeof el.className === 'string' ? el.className.slice(0, 100) : '',
          id: el.id,
          right: rect.right,
          left: rect.left,
          width: rect.width,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth
        });
      }
    }
    return {
      windowWidth: window.innerWidth,
      bodyScrollWidth: document.body.scrollWidth,
      documentScrollWidth: document.documentElement.scrollWidth,
      overflowCount: overflowing.length,
      sampleOverflow: overflowing.slice(0, 15)
    };
  });
  console.log('METRICS:', JSON.stringify(metrics, null, 2));
  await browser.close();
}

run().catch(console.error);
