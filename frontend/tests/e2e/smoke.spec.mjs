import { chromium } from 'playwright';

const TARGET_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  // Check all refactored module routes for runtime JS errors (ReferenceError, chunk errors, etc.)
  const routes = [
    '/',
    '/orders',
    '/my-workspace',
    '/sales-tracker',
    '/purchasing',
    '/invoicing',
    '/payments',
    '/logistics',
    '/products',
    '/projects',
    '/crm',
    '/pipeline',
    '/settings',
    '/reports',
    '/tickets',
    '/antigravity-feedback',
  ];
  for (const route of routes) {
    await page.goto(`${TARGET_URL}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1200);
    const bodyText = await page.locator('body').innerText();
    if (!bodyText || bodyText.trim().length === 0) {
      throw new Error(`Rendered page body is empty on route ${route}!`);
    }
  }

  if (pageErrors.length > 0) {
    throw new Error(`Uncaught runtime page errors detected: ${pageErrors.join(' | ')}`);
  }

  console.log('Playwright E2E route checks PASSED with 0 uncaught runtime errors.');
  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
