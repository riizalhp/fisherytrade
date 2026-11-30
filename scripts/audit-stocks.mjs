import { chromium } from 'playwright';

async function check() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // First check if login is needed
  await page.goto('http://localhost:4000/stocks', { waitUntil: 'networkidle' });
  console.log('Initial URL:', page.url());

  if (page.url().includes('/login')) {
    console.log('Logging in...');
    // Attempt login via API or form
    const loginRes = await page.request.post('http://localhost:4000/api/auth/login', {
      data: { username: 'admin', password: 'fisherytrade-demo' }
    });
    console.log('Login API status:', loginRes.status(), await loginRes.json());
    await page.goto('http://localhost:4000/stocks', { waitUntil: 'networkidle' });
    console.log('Post-login URL:', page.url());
  }

  const title = await page.title();
  const h1 = await page.locator('h1').textContent().catch(() => 'none');
  console.log('Page Title:', title);
  console.log('Heading 1:', h1);

  // Check table or content
  const tableRows = await page.locator('table tbody tr').count();
  console.log('Table rows count:', tableRows);

  await browser.close();
}

check().catch(console.error);
