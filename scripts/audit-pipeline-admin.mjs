import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const outDir = path.resolve('output/admin-audit');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const pagesToTest = [
  { name: 'dashboard', path: '/' },
  { name: 'products', path: '/products' },
  { name: 'stocks', path: '/stocks' },
  { name: 'orders', path: '/orders' },
  { name: 'buyers', path: '/buyers' },
  { name: 'login', path: '/login' },
];

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];

  for (const vp of viewports) {
    console.log(`\n========================================`);
    console.log(`Testing Viewport: ${vp.name.toUpperCase()} (${vp.width}x${vp.height})`);
    console.log(`========================================`);

    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
    });

    for (const pageInfo of pagesToTest) {
      const url = `http://localhost:4000${pageInfo.path}`;
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      let httpStatus = null;
      let navError = null;

      try {
        const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 20000 });
        httpStatus = response ? response.status() : null;
      } catch (err) {
        navError = err.message;
      }

      const screenshotFilename = `${pageInfo.name}_${vp.name}.png`;
      const screenshotPath = path.join(outDir, screenshotFilename);

      let metrics = null;
      if (!navError) {
        await page.screenshot({ path: screenshotPath, fullPage: true });

        metrics = await page.evaluate(() => {
          // 1. True page-level horizontal overflow
          const docScrollWidth = document.documentElement.scrollWidth;
          const bodyScrollWidth = document.body.scrollWidth;
          const winWidth = window.innerWidth;
          const hasHorizontalScrollbar = docScrollWidth > winWidth + 1 || bodyScrollWidth > winWidth + 1;

          // Helper to check if element is inside an intentional overflow-x scroll container
          function isInsideScrollContainer(el) {
            let parent = el.parentElement;
            while (parent && parent !== document.body && parent !== document.documentElement) {
              const style = window.getComputedStyle(parent);
              if (style.overflowX === 'auto' || style.overflowX === 'scroll' || style.overflowX === 'hidden' || style.overflow === 'hidden') {
                return true;
              }
              parent = parent.parentElement;
            }
            return false;
          }

          const allElements = Array.from(document.querySelectorAll('*'));
          const leakingElements = [];

          for (const el of allElements) {
            const rect = el.getBoundingClientRect();
            // Flag if element overflows viewport AND is not inside an intentional scroll container
            if (rect.right > winWidth + 1 && !isInsideScrollContainer(el)) {
              leakingElements.push({
                tag: el.tagName.toLowerCase(),
                id: el.id || undefined,
                className: typeof el.className === 'string' ? el.className.slice(0, 100) : '',
                right: Math.round(rect.right),
                width: Math.round(rect.width),
              });
            }
          }

          // 2. Touch target audit for interactive elements (links, buttons, inputs)
          const interactiveSelectors = 'a, button, input, select, textarea, [role="button"]';
          const interactiveElements = Array.from(document.querySelectorAll(interactiveSelectors));
          const subTargetElements = [];

          for (const el of interactiveElements) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0 && rect.top < 5000) {
              // Standard is 44px (we allow 38px for desktop table actions, but flag < 38px)
              if (rect.height < 38) {
                subTargetElements.push({
                  tag: el.tagName.toLowerCase(),
                  text: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').slice(0, 40).trim(),
                  width: Math.round(rect.width),
                  height: Math.round(rect.height),
                  className: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
                });
              }
            }
          }

          // 3. Sidebar visibility
          const sidebar = document.querySelector('aside');
          const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;

          return {
            windowWidth: winWidth,
            docScrollWidth,
            bodyScrollWidth,
            hasHorizontalScrollbar,
            overflowExcessPx: Math.max(0, docScrollWidth - winWidth),
            leakingCount: leakingElements.length,
            sampleLeaking: leakingElements.slice(0, 5),
            subTargetCount: subTargetElements.length,
            sampleSubTargets: subTargetElements.slice(0, 6),
            sidebarInfo: sidebarRect ? {
              width: Math.round(sidebarRect.width),
              height: Math.round(sidebarRect.height),
              visible: sidebarRect.width > 0,
            } : null,
          };
        });
      }

      console.log(`[${vp.name.toUpperCase()}] ${pageInfo.path} -> Status: ${httpStatus || 'ERR'}, Scrollbar: ${metrics?.hasHorizontalScrollbar ? `YES (+${metrics.overflowExcessPx}px)` : 'NO (Clean)'}, Leaking: ${metrics?.leakingCount ?? 0}, SubTarget: ${metrics?.subTargetCount ?? 0}`);

      results.push({
        page: pageInfo.name,
        path: pageInfo.path,
        viewport: vp.name,
        viewportSize: `${vp.width}x${vp.height}`,
        status: httpStatus,
        navError,
        consoleErrors,
        pageErrors,
        screenshot: screenshotFilename,
        metrics,
      });

      await page.close();
    }

    await context.close();
  }

  await browser.close();

  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(results, null, 2), 'utf8');
  console.log(`\nAudit complete! Report written to ${path.join(outDir, 'report.json')}`);
}

run().catch((err) => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
