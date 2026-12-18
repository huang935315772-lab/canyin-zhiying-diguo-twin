import { chromium } from 'playwright';
const t0 = Date.now();
const log = (s) => console.log(`[+${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);
const browser = await chromium.launch({ headless: false, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', '--no-sandbox', '--window-size=1280,800'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', e => log('PAGEERROR ' + e.message.slice(0, 150)));
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
log('goto done');
await page.waitForTimeout(10000);
log('wait10 done ver=' + await page.evaluate(() => window.TWIN_GAME_VERSION));
for (let i = 0; i < 4; i++) {
  const s = Date.now();
  const r = await page.evaluate(() => ({ n: document.querySelectorAll('button').length, cash: document.querySelector('#stCash')?.textContent }));
  log(`evaluate #${i}: ${Date.now() - s}ms ` + JSON.stringify(r));
  await page.waitForTimeout(15000);
}
{
  const s = Date.now();
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '公交' && !x.closest('#sheetWrap')); b?.click(); });
  log(`click 公交: ${Date.now() - s}ms`);
}
log('SURVIVED');
await browser.close();
