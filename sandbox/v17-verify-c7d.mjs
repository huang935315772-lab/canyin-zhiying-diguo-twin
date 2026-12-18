/* v1.7 补测 C7d：#sheetToast 由 toastMsg 首次调用时才懒创建，故直接轮询该元素文本（toast 显示 2600ms）。 */
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:8931/twin.html';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
const sleep = ms => page.waitForTimeout(ms);
let saw = null;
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
  await page.evaluate(() => document.querySelector('[data-capbuy]').click());
  for (let i = 0; i < 25; i++) {
    const t = await page.evaluate(() => { const el = document.querySelector('#sheetToast'); return el ? el.textContent : null; });
    if (t) { saw = t; break; }
    await sleep(100);
  }
  console.log('  #sheetToast 文本：' + JSON.stringify(saw));
  console.log(saw && saw.includes('委托已提交') ? '  ✅ C7 toast「委托已提交」出现' : '  ❌ C7 toast 未出现「委托已提交」');
  const st = await page.evaluate(() => {
    const s = capState(); const f = s.accounts.founder;
    return { posQty: (f.pos['300201.SZ'] || {}).qty, availYuan: f.sec.availC / 100 };
  });
  console.log('  成交复核：' + JSON.stringify(st) + ' pageerror=' + pageErrors.length);
  process.exitCode = (saw && saw.includes('委托已提交') && st.posQty === 100 && pageErrors.length === 0) ? 0 : 1;
} catch (e) {
  console.log('  ❌ 异常：' + e.message.slice(0, 300));
  process.exitCode = 1;
} finally {
  await browser.close();
}
