import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  
  // 1. Inspect Port 4000 Admin
  const adminContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  
  console.log('Logging in via API...');
  const loginRes = await adminContext.request.post('http://localhost:4000/api/auth/login', {
    data: { username: 'admin', password: 'fisherytrade-demo' }
  });
  console.log('Login status:', loginRes.status(), await loginRes.json());

  const adminPage = await adminContext.newPage();
  console.log('Navigating to http://localhost:4000/products...');
  await adminPage.goto('http://localhost:4000/products', { waitUntil: 'networkidle' });
  
  // Click Tambah Komoditas Baru
  const addBtn = adminPage.locator('button:has-text("Tambah Komoditas Baru")');
  await addBtn.click();
  await adminPage.waitForTimeout(600);
  
  // Screenshot dialog
  await adminPage.screenshot({ path: 'output-admin-tambah-komoditas.png' });
  console.log('Saved output-admin-tambah-komoditas.png');
  
  // Extract dialog fields and attributes
  const formFields = await adminPage.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return { error: 'Dialog not found' };
    const inputs = Array.from(dialog.querySelectorAll('input, select, textarea')).map((el) => {
      const label = el.id ? dialog.querySelector(`label[for="${el.id}"]`)?.textContent?.trim() : null;
      return {
        id: el.id,
        name: el.name || null,
        type: el.type,
        label,
        placeholder: el.placeholder || null,
        required: el.required,
        defaultValue: el.value,
      };
    });
    return {
      title: dialog.querySelector('h2, [class*="DialogTitle"]')?.textContent?.trim(),
      description: dialog.querySelector('p, [class*="DialogDescription"]')?.textContent?.trim(),
      inputs,
    };
  });
  console.log('FORM FIELDS EXTRACTED:\n', JSON.stringify(formFields, null, 2));

  // 2. Inspect Port 4001 Storefront
  const webContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const webPage = await webContext.newPage();
  
  console.log('Navigating to http://localhost:4001/id/produk...');
  await webPage.goto('http://localhost:4001/id/produk', { waitUntil: 'networkidle' });
  await webPage.screenshot({ path: 'output-web-catalog.png' });
  console.log('Saved output-web-catalog.png');

  // Inspect what catalog product card renders
  const cardData = await webPage.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('article'));
    return cards.slice(0, 2).map((c) => {
      return {
        text: c.innerText.split('\n').filter(Boolean),
        hasImage: Boolean(c.querySelector('img')),
        imgSrc: c.querySelector('img')?.getAttribute('src'),
        link: c.querySelector('a')?.getAttribute('href'),
      };
    });
  });
  console.log('CARD DATA SAMPLES:\n', JSON.stringify(cardData, null, 2));

  // Detail page
  console.log('Navigating to http://localhost:4001/id/produk/frozen-yellowfin-tuna-loin-grade-aaa...');
  await webPage.goto('http://localhost:4001/id/produk/frozen-yellowfin-tuna-loin-grade-aaa', { waitUntil: 'networkidle' });
  await webPage.screenshot({ path: 'output-web-product-detail.png' });
  console.log('Saved output-web-product-detail.png');

  await browser.close();
  console.log('All inspections completed successfully!');
}

main().catch((err) => {
  console.error('Inspection error:', err);
  process.exit(1);
});
