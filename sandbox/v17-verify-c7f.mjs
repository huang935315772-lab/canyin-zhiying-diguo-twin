/* v1.7 补测 C7f：关闭沉浸弹窗后，缓冲的「委托已提交」toast 应按序吐出（flushToastBuffer）。
 * 流程：转账 → 买入 → 若有沉浸弹窗，点「稍后再说」关闭 → 3 秒内读 #sheetToast。 */
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:8931/twin.html';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
const sleep = ms => page.waitForTimeout(ms);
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
  await sleep(500);
  const before = await page.evaluate(() => ({
    immOpen: (typeof ImmUI !== 'undefined') ? !!ImmUI._open : 'n/a',
    toastBuf: (typeof ImmUI !== 'undefined' && ImmUI._toastBuf) ? ImmUI._toastBuf.slice() : 'n/a',
  }));
  console.log('  买入后：' + JSON.stringify(before));
  // 关闭沉浸弹窗（「稍后再说」或右上角 ×）
  const dismissed = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const snooze = btns.find(b => b.textContent.trim() === '稍后再说');
    if (snooze) { snooze.click(); return 'snooze'; }
    return 'no-modal-btn';
  });
  console.log('  关闭弹窗：' + dismissed);
  let saw = null;
  for (let i = 0; i < 40; i++) {
    const t = await page.evaluate(() => { const el = document.querySelector('#sheetToast'); return el ? el.textContent : null; });
    if (t && t.includes('委托已提交')) { saw = t; break; }
    await sleep(100);
  }
  console.log('  #sheetToast：' + JSON.stringify(saw));
  console.log(saw ? '  ✅ C7 关闭弹窗后缓冲 toast「委托已提交」吐出' : '  ❌ C7 关闭弹窗后仍未见「委托已提交」');
  const st = await page.evaluate(() => {
    const s = capState(); const f = s.accounts.founder;
    return { posQty: (f.pos['300201.SZ'] || {}).qty, availYuan: f.sec.availC / 100 };
  });
  console.log('  成交复核：' + JSON.stringify(st) + ' pageerror=' + pageErrors.length);
  process.exitCode = (saw && st.posQty === 100 && pageErrors.length === 0) ? 0 : 1;
} catch (e) {
  console.log('  ❌ 异常：' + e.message.slice(0, 300));
  process.exitCode = 1;
} finally {
  await browser.close();
}
