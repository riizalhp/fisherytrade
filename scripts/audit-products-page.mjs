import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

async function audit() {
  const outputDir = path.resolve('./output/audit-products');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  
  const results = {
    url: 'http://localhost:4000/products',
    timestamp: new Date().toISOString(),
    viewports: {}
  };

  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 }
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2
    });
    const page = await context.newPage();

    const consoleLogs = [];
    page.on('console', msg => consoleLogs.push({ type: msg.type(), text: msg.text() }));

    console.log(`Auditing ${vp.name} (${vp.width}x${vp.height})...`);
    await page.goto('http://localhost:4000/products', { waitUntil: 'networkidle' });

    // Capture screenshot
    const screenshotPath = path.join(outputDir, `${vp.name}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true });

    // Evaluate layout metrics
    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      const scrollWidth = Math.max(doc.scrollWidth, body.scrollWidth);
      const clientWidth = doc.clientWidth;
      const hasHorizontalOverflow = scrollWidth > clientWidth;

      // Find overflowing elements
      const overflowingElements = [];
      const allElements = document.querySelectorAll('*');
      for (const el of allElements) {
        const rect = el.getBoundingClientRect();
        if (rect.right > clientWidth + 1) {
          overflowingElements.push({
            tag: el.tagName,
            class: (el.className || '').toString().slice(0, 80),
            right: Math.round(rect.right),
            clientWidth: clientWidth
          });
        }
      }

      // Check touch targets (interactive elements < 44x44)
      const smallTouchTargets = [];
      const interactives = document.querySelectorAll('button, a, input, select, [role="button"]');
      for (const el of interactives) {
        const rect = el.getBoundingClientRect();
        const computed = window.getComputedStyle(el);
        if (computed.display !== 'none' && computed.visibility !== 'hidden' && rect.width > 0 && rect.height > 0) {
          if (rect.width < 44 || rect.height < 44) {
            smallTouchTargets.push({
              tag: el.tagName,
              text: el.innerText ? el.innerText.trim().slice(0, 30) : '',
              class: (el.className || '').toString().slice(0, 80),
              width: Math.round(rect.width),
              height: Math.round(rect.height)
            });
          }
        }
      }

      // Sidebar check
      const sidebar = document.querySelector('aside');
      const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;

      // Table check
      const table = document.querySelector('table');
      const tableRect = table ? table.getBoundingClientRect() : null;
      const tableParent = table ? table.parentElement : null;
      const tableParentComputed = tableParent ? window.getComputedStyle(tableParent) : null;

      // Primary CTA check
      const buttons = Array.from(document.querySelectorAll('button')).map(b => ({
        text: b.innerText.trim(),
        width: Math.round(b.getBoundingClientRect().width),
        height: Math.round(b.getBoundingClientRect().height),
        bgColor: window.getComputedStyle(b).backgroundColor,
        color: window.getComputedStyle(b).color
      }));

      // Document title & heading
      const h1 = document.querySelector('h1') ? document.querySelector('h1').innerText.trim() : null;

      return {
        clientWidth,
        scrollWidth,
        hasHorizontalOverflow,
        overflowDelta: scrollWidth - clientWidth,
        overflowingElementsSample: overflowingElements.slice(0, 10),
        smallTouchTargetsSample: smallTouchTargets.slice(0, 15),
        totalSmallTouchTargets: smallTouchTargets.length,
        sidebar: sidebarRect ? {
          width: Math.round(sidebarRect.width),
          height: Math.round(sidebarRect.height),
          visible: sidebarRect.width > 0
        } : null,
        table: tableRect ? {
          width: Math.round(tableRect.width),
          parentOverflowX: tableParentComputed ? tableParentComputed.overflowX : null
        } : null,
        buttons,
        h1
      };
    });

    results.viewports[vp.name] = {
      ...metrics,
      screenshot: screenshotPath,
      consoleLogs: consoleLogs.slice(0, 10)
    };

    await context.close();
  }

  await browser.close();

  fs.writeFileSync(
    path.join(outputDir, 'audit-results.json'),
    JSON.stringify(results, null, 2),
    'utf-8'
  );

  console.log('Audit completed! Results saved to', path.join(outputDir, 'audit-results.json'));
}

audit().catch(console.error);
