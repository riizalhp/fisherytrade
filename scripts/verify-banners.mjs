import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  
  // 1. Desktop Screenshot of Management Page
  const desktopPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await desktopPage.goto('http://[::1]:4001/id/banner-manager', { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: 'output-banner-manager-desktop.png', fullPage: true });
  console.log('Saved output-banner-manager-desktop.png');

  // 2. Desktop Screenshot of Home with Carousel Banner
  await desktopPage.goto('http://[::1]:4001/id', { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: 'output-home-banner-desktop.png', fullPage: false });
  console.log('Saved output-home-banner-desktop.png');

  // 3. Mobile Screenshot of Home
  const mobilePage = await browser.newPage({ viewport: { width: 414, height: 896 } });
  await mobilePage.goto('http://[::1]:4001/id', { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: 'output-home-banner-mobile.png', fullPage: false });
  console.log('Saved output-home-banner-mobile.png');

  await browser.close();
  console.log('All screenshots captured successfully!');
}

run().catch(console.error);
