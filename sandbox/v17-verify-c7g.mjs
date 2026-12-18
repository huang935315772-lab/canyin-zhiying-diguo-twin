/* v1.7 补测 C7g：反复「稍后再说」排空沉浸队列，确认缓冲的「委托已提交」最终吐出。 */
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
  // 排空沉浸队列：最多 8 次「稍后再说」，每次等 1.5s
  for (let i = 0; i < 8; i++) {
    const s = await page.evaluate(() => ({
      open: (typeof ImmUI !== 'undefined') ? !!ImmUI._open : false,
      buf: (typeof ImmUI !== 'undefined' && ImmUI._toastBuf) ? ImmUI._toastBuf.slice() : [],
      cur: (typeof immGetCurrent === 'function' && immGetCurrent()) ? immGetCurrent().title : null,
    }));
    console.log(`  第 ${i + 1} 轮：open=${s.open} buf=${JSON.stringify(s.buf)} 当前弹窗=${s.cur}`);
    if (!s.open) break;
    const clicked = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '稍后再说');
      if (b) { b.click(); return true; }
      // 没有「稍后再说」就点第一个选项关掉
      const opt = document.querySelector('#immHost [data-imm-opt]');
      if (opt) { opt.click(); return 'opt'; }
      return false;
    });
    console.log('  关闭动作：' + clicked);
    await sleep(1500);
  }
  let saw = null;
  for (let i = 0; i < 50; i++) {
    const t = await page.evaluate(() => { const el = document.querySelector('#sheetToast'); return el ? el.textContent : null; });
    if (t && t.includes('委托已提交')) { saw = t; break; }
    await sleep(100);
  }
  console.log('  #sheetToast：' + JSON.stringify(saw));
  console.log(saw ? '  ✅ C7 队列排空后缓冲 toast「委托已提交」最终吐出' : '  ❌ C7 队列排空后仍未见「委托已提交」');
  const st = await page.evaluate(() => {
    const s = capState(); const f = s.accounts.founder;
    return { posQty: (f.pos['300201.SZ'] || {}).qty, availYuan: f.sec.availC / 100 };
  });
  console.log('  成交复核：' + JSON.stringify(st) + ' pageerror=' + pageErrors.length);
  await page.screenshot({ path: 'tests/e2e/v17-verify/C7g-drained.png', timeout: 60000 }).catch(() => {});
  process.exitCode = (saw && st.posQty === 100 && pageErrors.length === 0) ? 0 : 1;
} catch (e) {
  console.log('  ❌ 异常：' + e.message.slice(0, 300));
  process.exitCode = 1;
} finally {
  await browser.close();
}
