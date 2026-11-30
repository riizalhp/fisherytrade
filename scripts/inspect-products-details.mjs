import { chromium } from 'playwright';

async function extractDetails() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:4000/products', { waitUntil: 'networkidle' });

  const details = await page.evaluate(() => {
    // 1. Text contents & DOM structure
    const pageTitle = document.title;
    const h1 = document.querySelector('h1')?.innerText;
    const subtitle = document.querySelector('h1 + p')?.innerText;
    
    // 2. Table rows
    const rows = Array.from(document.querySelectorAll('tbody tr')).map(tr => {
      const cells = Array.from(tr.querySelectorAll('td')).map(td => td.innerText.trim().replace(/\n+/g, ' | '));
      return cells;
    });

    // 3. Computed styles for key elements
    const h1El = document.querySelector('h1');
    const h1Style = h1El ? {
      fontFamily: window.getComputedStyle(h1El).fontFamily,
      fontSize: window.getComputedStyle(h1El).fontSize,
      fontWeight: window.getComputedStyle(h1El).fontWeight,
      color: window.getComputedStyle(h1El).color,
      lineHeight: window.getComputedStyle(h1El).lineHeight
    } : null;

    const btnEl = document.querySelector('button');
    const btnStyle = btnEl ? {
      backgroundColor: window.getComputedStyle(btnEl).backgroundColor,
      color: window.getComputedStyle(btnEl).color,
      fontSize: window.getComputedStyle(btnEl).fontSize,
      padding: window.getComputedStyle(btnEl).padding,
      borderRadius: window.getComputedStyle(btnEl).borderRadius
    } : null;

    const navActiveEl = document.querySelector('aside a[class*="ocean-700"]');
    const navActiveStyle = navActiveEl ? {
      backgroundColor: window.getComputedStyle(navActiveEl).backgroundColor,
      color: window.getComputedStyle(navActiveEl).color,
      borderLeft: window.getComputedStyle(navActiveEl).borderLeft
    } : null;

    // 4. Contrast checks on table content
    const tableCells = Array.from(document.querySelectorAll('td')).slice(0, 10).map(td => {
      const comp = window.getComputedStyle(td);
      return {
        text: td.innerText.slice(0, 30),
        color: comp.color,
        bgColor: comp.backgroundColor
      };
    });

    return {
      pageTitle,
      h1,
      subtitle,
      rowCount: rows.length,
      sampleRows: rows.slice(0, 5),
      h1Style,
      btnStyle,
      navActiveStyle,
      tableCells
    };
  });

  console.log(JSON.stringify(details, null, 2));
  await browser.close();
}

extractDetails().catch(console.error);
