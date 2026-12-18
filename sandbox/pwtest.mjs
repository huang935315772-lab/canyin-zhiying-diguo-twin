import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(5000);
console.log('TITLE:', await page.title());
console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
await browser.close();
console.log('OK');
