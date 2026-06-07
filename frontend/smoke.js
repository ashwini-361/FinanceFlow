const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

  // Wait for the TanStack Query result to render
  await page.waitForSelector('text=invoices total', { timeout: 10000 });

  const h1   = await page.textContent('h1');
  const body = await page.evaluate(() => document.body.innerText);

  console.log('h1:', h1);
  console.log('Contains "2,000 invoices total":', body.includes('2,000 invoices total'));
  console.log('Console errors:', errors.length > 0 ? errors.join('; ') : 'none');

  // Navigate to /summary
  await page.goto('http://localhost:5173/summary', { waitUntil: 'networkidle' });
  const summaryH1 = await page.textContent('h1');
  console.log('Summary h1:', summaryH1);

  await browser.close();
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
