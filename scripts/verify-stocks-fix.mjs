import { chromium } from 'playwright';
import fs from 'fs';

async function verify() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const report = {};

  // 1. DESKTOP VERIFICATION (1280x800)
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    await page.goto('http://localhost:4000/stocks', { waitUntil: 'networkidle' });

    // Screenshots
    await page.screenshot({ path: 'output-stocks-fixed-desktop.png', fullPage: false });

    // Open Opname Modal
    await page.click('button:has-text("Penyesuaian Stok Manual (Opname)")');
    await page.waitForSelector('role=dialog');
    await page.screenshot({ path: 'output-stocks-fixed-opname-modal.png', fullPage: false });

    // Close modal
    await page.click('button:has-text("Batal")');

    // Desktop metrics
    const desktopMetrics = await page.evaluate(() => {
      const table = document.querySelector('table');
      const tableContainer = table ? table.parentElement : null;
      const citySpan = document.querySelector('td span.text-slate-600');
      const cityColor = citySpan ? window.getComputedStyle(citySpan).color : null;
      const kpiCards = document.querySelectorAll('.grid > div');

      return {
        tableWidth: table ? table.getBoundingClientRect().width : 0,
        containerWidth: tableContainer ? tableContainer.clientWidth : 0,
        cityTextColor: cityColor,
        kpiCount: kpiCards.length
      };
    });

    report.desktop = desktopMetrics;
    await context.close();
  }

  // 2. MOBILE VERIFICATION (390x844)
  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();

    await page.goto('http://localhost:4000/stocks', { waitUntil: 'networkidle' });

    // Main mobile view screenshot
    await page.screenshot({ path: 'output-stocks-fixed-mobile.png', fullPage: false });

    // Test mobile drawer: Click hamburger
    await page.click('button[aria-label="Buka navigasi menu"]');
    await page.waitForSelector('aside');
    await page.screenshot({ path: 'output-stocks-fixed-mobile-drawer.png', fullPage: false });

    // Close drawer
    await page.click('button[aria-label="Tutup navigasi"]');

    // Mobile metrics
    const mobileMetrics = await page.evaluate(() => {
      const docWidth = document.documentElement.scrollWidth;
      const winWidth = window.innerWidth;
      const table = document.querySelector('table');
      const tableContainer = table ? table.parentElement : null;
      const main = document.querySelector('main');
      const hamburger = document.querySelector('button[aria-label="Buka navigasi menu"]');
      const hamburgerRect = hamburger ? hamburger.getBoundingClientRect() : null;

      return {
        docWidth,
        winWidth,
        hasHorizontalOverflow: docWidth > winWidth,
        mainWidth: main ? main.getBoundingClientRect().width : 0,
        containerClientWidth: tableContainer ? tableContainer.clientWidth : 0,
        hamburgerSize: hamburgerRect ? { width: hamburgerRect.width, height: hamburgerRect.height } : null
      };
    });

    report.mobile = mobileMetrics;
    await context.close();
  }

  await browser.close();
  console.log('Verification Results:', JSON.stringify(report, null, 2));
}

verify().catch(console.error);
