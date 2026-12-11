import { chromium } from 'playwright';

const TARGET_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 30000 });
  const bodyText = await page.locator('body').innerText();
  if (!bodyText || bodyText.trim().length === 0) {
    throw new Error('Rendered page body is empty!');
  }

  if (pageErrors.length > 0) {
    throw new Error(`Uncaught runtime page errors detected: ${pageErrors.join(' | ')}`);
  }

  console.log('Playwright smoke check PASSED with 0 uncaught runtime errors.');
  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
