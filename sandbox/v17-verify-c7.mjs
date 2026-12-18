/* v1.7 补测 C7：买入 toast「委托已提交」即时捕获（toast 会被 45s 一次的事件推送顶掉，须在点击后立即轮询）。 */
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:8931/twin.html';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
const sleep = ms => page.waitForTimeout(ms);
let ok = false;
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await sleep(12000);
  await page.evaluate(() => document.querySelector('#rail button[data-k="capital"]').click());
  await sleep(2000);
  await page.fill('#capBankSecAmt', '100000');
  await page.evaluate(() => document.querySelector('#capBankSecIn').click());
  await sleep(800);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody [data-captab]')].find(x => x.textContent.trim() === '股票市场');
    if (b) b.click();
  });
  await sleep(1500);
  await page.evaluate(() => { const r = document.querySelector('#sheetBody [data-capsym]'); if (r) r.click(); });
  await sleep(1500);
  // 点击买入后 100ms 间隔轮询 toast，共 3 秒
  await page.evaluate(() => document.querySelector('[data-capbuy]').click());
  for (let i = 0; i < 30; i++) {
    const t = await page.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');
    if (t.includes('委托已提交')) { ok = true; console.log('  ✅ C7 toast 即时捕获：' + JSON.stringify(t)); break; }
    await sleep(100);
  }
  if (!ok) console.log('  ❌ C7 3 秒内未捕获到「委托已提交」toast');
  const pos = await page.evaluate(() => (document.querySelector('#capPos') || {}).innerText || '');
  console.log('  持仓复核：' + JSON.stringify(pos.slice(0, 120)));
  console.log('  pageerror 数：' + pageErrors.length);
} catch (e) {
  console.log('  ❌ 异常：' + e.message.slice(0, 300));
} finally {
  await browser.close();
}
process.exit(ok && pageErrors.length === 0 ? 0 : 1);
