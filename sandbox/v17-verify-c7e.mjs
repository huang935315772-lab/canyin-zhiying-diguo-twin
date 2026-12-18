/* v1.7 补测 C7e：直接探查买入瞬间 ImmUI._open 与 toastMsg 行为。
 * 买入后立即读：ImmUI._open、#sheetToast 是否存在、直接调 toastMsg('PROBE') 是否生效。 */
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
  const pre = await page.evaluate(() => ({
    immOpen: (typeof ImmUI !== 'undefined') ? !!ImmUI._open : 'NO-IMMUI',
    immCurrent: (typeof immGetCurrent === 'function') ? !!immGetCurrent() : 'n/a',
    sheetToastExists: !!document.querySelector('#sheetToast'),
    toastBuf: (typeof ImmUI !== 'undefined' && ImmUI._toastBuf) ? ImmUI._toastBuf.slice() : 'n/a',
  }));
  console.log('  买入前状态：' + JSON.stringify(pre));
  await page.evaluate(() => document.querySelector('[data-capbuy]').click());
  await sleep(300);
  const post = await page.evaluate(() => ({
    immOpen: (typeof ImmUI !== 'undefined') ? !!ImmUI._open : 'NO-IMMUI',
    sheetToast: (() => { const el = document.querySelector('#sheetToast'); return el ? { text: el.textContent, cls: el.className } : null; })(),
    toastBuf: (typeof ImmUI !== 'undefined' && ImmUI._toastBuf) ? ImmUI._toastBuf.slice() : 'n/a',
    modalVisible: !!document.querySelector('.imm-modal.on, .immShell.on, [class*="imm"][class*="on"]'),
  }));
  console.log('  买入后 300ms 状态：' + JSON.stringify(post));
  // 直接探针：调 toastMsg 看是否生效
  const probe = await page.evaluate(() => {
    if (typeof toastMsg !== 'function') return 'NO-toastMsg';
    toastMsg('PROBE-委托已提交');
    const el = document.querySelector('#sheetToast');
    return el ? { text: el.textContent, cls: el.className } : 'STILL-NO-EL';
  });
  console.log('  直接调 toastMsg 探针：' + JSON.stringify(probe));
  const st = await page.evaluate(() => {
    const s = capState(); const f = s.accounts.founder;
    return { posQty: (f.pos['300201.SZ'] || {}).qty, availYuan: f.sec.availC / 100 };
  });
  console.log('  成交复核：' + JSON.stringify(st) + ' pageerror=' + pageErrors.length);
  await page.screenshot({ path: 'tests/e2e/v17-verify/C7e-state.png', timeout: 60000 }).catch(() => {});
} catch (e) {
  console.log('  ❌ 异常：' + e.message.slice(0, 300));
} finally {
  await browser.close();
}
