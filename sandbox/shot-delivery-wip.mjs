// shot-delivery-wip.mjs — quick progress screenshots of delivery work in twin.html
// Usage: cd ~/workspace/game-dev/sandbox && node shot-delivery-wip.mjs
import { chromium } from 'playwright';

const OUT = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots';
const url = 'http://127.0.0.1:8896/twin.html';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message).slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(18000);
await page.screenshot({ path: OUT + '/93-delivery-wip-main.png', timeout: 120000, animations: 'disabled' });

// What delivery UI exists right now? Find visible elements mentioning 配送.
const info = await page.evaluate(() => {
  const els = [...document.querySelectorAll('button, a, li, div, span')].filter((el) => {
    const t = (el.textContent || '').trim();
    return t.length > 0 && t.length < 16 && /配送/.test(t) && el.offsetParent !== null && el.children.length <= 2;
  });
  return els.slice(0, 25).map((el) => ({ tag: el.tagName, cls: String(el.className || '').slice(0, 50), text: (el.textContent || '').trim() }));
});
console.log('delivery entries:', JSON.stringify(info, null, 1));

// Count delivery markers on the map, if any.
const markers = await page.evaluate(() => {
  const all = document.querySelectorAll('[class*="deliv"], [class*="rider"], [class*="courier"], [data-delivery]');
  return { count: all.length, classes: [...all].slice(0, 10).map((el) => String(el.className || '').slice(0, 60)) };
});
console.log('delivery markers:', JSON.stringify(markers));

// Try opening the first delivery entry that looks like a nav/tab/button (skip tiny chips).
let shot2 = false;
for (const cand of info) {
  if (/管理中心|配送管理|配送网络|实时配送/.test(cand.text)) {
    try {
      await page.evaluate((txt) => {
        const els = [...document.querySelectorAll('button, a, li, div, span')].filter((el) => {
          const t = (el.textContent || '').trim();
          return t === txt && el.offsetParent !== null;
        });
        if (els[0]) els[0].click();
      }, cand.text);
      await page.waitForTimeout(4000);
      await page.screenshot({ path: OUT + '/93-delivery-wip-open.png', timeout: 120000, animations: 'disabled' });
      shot2 = true;
      console.log('opened:', cand.text);
      break;
    } catch (e) { console.log('click failed:', cand.text, String(e).slice(0, 100)); }
  }
}
console.log('second screenshot:', shot2);
console.log('errors:', JSON.stringify(errors.slice(0, 12)));
await browser.close();
