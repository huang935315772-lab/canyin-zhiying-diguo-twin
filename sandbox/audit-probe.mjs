import { chromium } from 'playwright';
const t0 = Date.now();
const log = (s) => console.log(`[+${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
log('goto done');
await page.waitForTimeout(12000);
log('wait12 done');
for (let i = 0; i < 5; i++) {
  const s = Date.now();
  const r = await page.evaluate(() => ({ n: document.querySelectorAll('button').length, cash: document.querySelector('#stCash')?.textContent }));
  log(`trivial evaluate #${i}: ${Date.now() - s}ms ` + JSON.stringify(r));
}
{
  const s = Date.now();
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '公交' && !x.closest('#sheetWrap')); b?.click(); });
  log(`click 公交 layer: ${Date.now() - s}ms`);
  await page.waitForTimeout(1000);
  const s2 = Date.now();
  const r = await page.evaluate(() => document.querySelector('#stCash')?.textContent);
  log(`evaluate after layer click: ${Date.now() - s2}ms cash=${r}`);
}
await browser.close();
log('done');
