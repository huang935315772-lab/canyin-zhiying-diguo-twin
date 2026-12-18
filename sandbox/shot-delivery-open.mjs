// shot-delivery-open.mjs — click the 配送 nav entry and screenshot what opens
import { chromium } from 'playwright';

const OUT = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message).slice(0, 200)));
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(18000);
const clicked = await page.evaluate(() => {
  const els = [...document.querySelectorAll('button')].filter((el) => (el.textContent || '').trim() === '配送' && el.offsetParent !== null);
  if (els[0]) { els[0].click(); return true; }
  return false;
});
console.log('clicked 配送:', clicked);
await page.waitForTimeout(5000);
await page.screenshot({ path: OUT + '/93-delivery-wip-open.png', timeout: 120000, animations: 'disabled' });
console.log('errors:', JSON.stringify(errors.slice(0, 8)));
await browser.close();
