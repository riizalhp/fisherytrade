import { chromium } from 'playwright';
import fs from 'fs';

// Contrast calculation helper
function hexToRgb(hex) {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  return [num >> 16, (num >> 8) & 255, num & 255];
}

function parseRgbString(rgbStr) {
  const match = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return null;
  return [parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), match[4] !== undefined ? parseFloat(match[4]) : 1];
}

function luminance(r, g, b) {
  const a = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function contrastRatio(rgb1, rgb2) {
  const l1 = luminance(rgb1[0], rgb1[1], rgb1[2]);
  const l2 = luminance(rgb2[0], rgb2[1], rgb2[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

async function runAudit() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = {
    url: 'http://localhost:4000/stocks',
    desktop: {},
    mobile: {},
    consoleErrors: [],
    pageErrors: []
  };

  // 1. DESKTOP AUDIT (1280x800)
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    page.on('console', msg => {
      if (msg.type() === 'error') results.consoleErrors.push({ viewport: 'desktop', text: msg.text() });
    });
    page.on('pageerror', err => {
      results.pageErrors.push({ viewport: 'desktop', text: err.message });
    });

    await page.goto('http://localhost:4000/stocks', { waitUntil: 'networkidle' });

    // Screenshots
    await page.screenshot({ path: 'output-stocks-desktop-1280.png', fullPage: false });
    await page.screenshot({ path: 'output-stocks-desktop-full.png', fullPage: true });

    // Detailed DOM & Layout Evaluation
    const evalData = await page.evaluate(() => {
      // Check horizontal overflow
      const docWidth = document.documentElement.scrollWidth;
      const winWidth = window.innerWidth;
      const bodyWidth = document.body.scrollWidth;
      const hasHorizontalScroll = docWidth > winWidth;

      // Sidebar check
      const sidebar = document.querySelector('aside');
      const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;
      const header = document.querySelector('header');
      const headerRect = header ? header.getBoundingClientRect() : null;
      const main = document.querySelector('main');
      const mainRect = main ? main.getBoundingClientRect() : null;

      // Table metrics
      const table = document.querySelector('table');
      const tableRect = table ? table.getBoundingClientRect() : null;
      const tableContainer = table ? table.parentElement : null;
      const tableContainerOverflowX = tableContainer ? window.getComputedStyle(tableContainer).overflowX : null;

      // Buttons and interactive elements
      const buttons = Array.from(document.querySelectorAll('button, a[href]')).map(el => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return {
          tag: el.tagName,
          text: el.innerText.trim().slice(0, 30),
          width: rect.width,
          height: rect.height,
          bg: style.backgroundColor,
          color: style.color,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          borderRadius: style.borderRadius
        };
      });

      // Text elements & contrast samples
      const textNodes = [];
      const selectors = ['h1', 'h2', 'p', 'th', 'td', 'span.text-xs', 'span.text-slate-500', '.badge', '[class*="Badge"]'];
      for (const sel of selectors) {
        document.querySelectorAll(sel).forEach(el => {
          if (!el.innerText || el.children.length > 2) return;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          const style = window.getComputedStyle(el);
          textNodes.push({
            selector: sel,
            text: el.innerText.trim().slice(0, 40),
            color: style.color,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            fontFamily: style.fontFamily
          });
        });
      }

      // Check badges specifically
      const badges = Array.from(document.querySelectorAll('[class*="badge"], [class*="Badge"], .inline-flex')).filter(el => el.textContent.includes('Siap Muat') || el.textContent.includes('Stok Menipis')).map(el => {
        const style = window.getComputedStyle(el);
        return {
          text: el.innerText.trim(),
          bg: style.backgroundColor,
          color: style.color,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          borderRadius: style.borderRadius
        };
      });

      return {
        viewport: { width: winWidth, height: window.innerHeight },
        overflow: { docWidth, winWidth, bodyWidth, hasHorizontalScroll },
        layout: {
          sidebar: sidebarRect ? { width: sidebarRect.width, visible: sidebarRect.width > 0 } : null,
          header: headerRect ? { height: headerRect.height } : null,
          main: mainRect ? { width: mainRect.width, height: mainRect.height } : null
        },
        table: {
          present: Boolean(table),
          width: tableRect ? tableRect.width : 0,
          containerOverflowX: tableContainerOverflowX
        },
        buttons,
        badges,
        textSamples: textNodes.slice(0, 25)
      };
    });

    results.desktop = evalData;
    await context.close();
  }

  // 2. MOBILE AUDIT (390x844)
  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();

    page.on('console', msg => {
      if (msg.type() === 'error') results.consoleErrors.push({ viewport: 'mobile', text: msg.text() });
    });
    page.on('pageerror', err => {
      results.pageErrors.push({ viewport: 'mobile', text: err.message });
    });

    await page.goto('http://localhost:4000/stocks', { waitUntil: 'networkidle' });

    // Screenshots
    await page.screenshot({ path: 'output-stocks-mobile-390.png', fullPage: false });
    await page.screenshot({ path: 'output-stocks-mobile-full.png', fullPage: true });

    // Mobile Layout Evaluation
    const evalData = await page.evaluate(() => {
      const docWidth = document.documentElement.scrollWidth;
      const winWidth = window.innerWidth;
      const bodyWidth = document.body.scrollWidth;
      const hasHorizontalScroll = docWidth > winWidth;

      const sidebar = document.querySelector('aside');
      const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;
      const sidebarStyle = sidebar ? window.getComputedStyle(sidebar) : null;

      const header = document.querySelector('header');
      const headerRect = header ? header.getBoundingClientRect() : null;

      const table = document.querySelector('table');
      const tableRect = table ? table.getBoundingClientRect() : null;
      const tableContainer = table ? table.parentElement : null;

      // Touch targets under 44x44
      const interactive = Array.from(document.querySelectorAll('button, a, input, select')).map(el => {
        const rect = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          text: el.innerText.trim().slice(0, 25) || el.getAttribute('aria-label') || el.name || '',
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          isSmallTouchTarget: rect.width < 44 || rect.height < 44,
          x: Math.round(rect.x),
          y: Math.round(rect.y)
        };
      });

      return {
        viewport: { width: winWidth, height: window.innerHeight },
        overflow: { docWidth, winWidth, bodyWidth, hasHorizontalScroll },
        sidebar: {
          present: Boolean(sidebar),
          width: sidebarRect ? sidebarRect.width : 0,
          display: sidebarStyle ? sidebarStyle.display : null,
          visibility: sidebarStyle ? sidebarStyle.visibility : null
        },
        header: {
          height: headerRect ? headerRect.height : 0
        },
        table: {
          width: tableRect ? tableRect.width : 0,
          containerScrollWidth: tableContainer ? tableContainer.scrollWidth : 0,
          containerClientWidth: tableContainer ? tableContainer.clientWidth : 0,
          containerOverflowX: tableContainer ? window.getComputedStyle(tableContainer).overflowX : null
        },
        interactive
      };
    });

    results.mobile = evalData;
    await context.close();
  }

  await browser.close();

  fs.writeFileSync('scripts/audit-stocks-results.json', JSON.stringify(results, null, 2));
  console.log('Audit completed successfully. Results written to scripts/audit-stocks-results.json');
}

runAudit().catch(console.error);
