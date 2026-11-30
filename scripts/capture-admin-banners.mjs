import { chromium } from 'playwright';
import fs from 'node:fs';

async function run() {
  if (!fs.existsSync('output')) {
    fs.mkdirSync('output', { recursive: true });
  }

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:4000/banners...');
  await page.goto('http://localhost:4000/banners', { waitUntil: 'networkidle' });

  // 1. Studio Tab
  await page.screenshot({ path: 'output/output-1-studio.png', fullPage: true });
  console.log('1. Studio screenshot saved.');

  // 2. Cropper Tab
  const cropperTab = await page.$('button:has-text("Upload & Crop Visual")');
  if (cropperTab) {
    await cropperTab.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'output/output-2-cropper.png', fullPage: true });
    console.log('2. Cropper screenshot saved.');
  }

  // 3. Carousel Tab
  const carouselTab = await page.$('button:has-text("Daftar Slide Carousel")');
  if (carouselTab) {
    await carouselTab.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'output/output-3-carousel.png', fullPage: true });
    console.log('3. Carousel screenshot saved.');
  }

  await browser.close();
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
