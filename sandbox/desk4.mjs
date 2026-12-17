import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://127.0.0.1:8895/', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(5000);
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('开启新创业')); if (b) b.click(); });
await p.waitForTimeout(2500);
console.log(JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('button, [onclick], a')].filter(x => x.offsetParent).map(x => (x.tagName + '|' + (x.textContent || '').trim().slice(0, 26))).slice(0, 30)), null, 0));
await b.close();
