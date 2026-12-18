/* v1.7 补测 C7b：MutationObserver 记录 #toast 每次文本变化 + 直接读 capState() 核对成交。
 * 判定买入 toast 是否出现过、委托是否成交，不依赖轮询时序。 */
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
  const sym = await page.evaluate(() => {
    const r = document.querySelector('#sheetBody [data-capsym]');
    if (!r) return null;
    const s = r.dataset.capsym; r.click(); return s;
  });
  console.log('  目标股票：' + sym);
  await sleep(1500);
  // 安装 toast 观察器，再点买入
  await page.evaluate(() => {
    window.__toastLog = [];
    const t = document.querySelector('#toast');
    window.__toastLog.push(['install', Math.round(performance.now()), t ? t.textContent : 'NO-TOAST-EL']);
    if (t) {
      new MutationObserver(() => {
        window.__toastLog.push(['change', Math.round(performance.now()), t.textContent, t.className]);
      }).observe(t, { childList: true, characterData: true, subtree: true, attributes: true });
    }
  });
  const buyAt = await page.evaluate(() => {
    const b = document.querySelector('[data-capbuy]');
    if (!b) return 'NO-BUY-BTN';
    b.click();
    return Math.round(performance.now());
  });
  console.log('  买入点击时刻(ms)：' + buyAt);
  await sleep(4000);
  const log = await page.evaluate(() => window.__toastLog || []);
  console.log('  toast 变化记录：' + JSON.stringify(log));
  const sawSubmit = log.some(e => typeof e[2] === 'string' && e[2].includes('委托已提交'));
  console.log(sawSubmit ? '  ✅ C7 toast「委托已提交」确实出现过' : '  ❌ C7 toast「委托已提交」从未出现');
  // 直接读资本状态核对成交
  const st = await page.evaluate(() => {
    try {
      const s = capState();
      const f = s.accounts.founder;
      return {
        pos: f.pos,
        avail: f.sec.availC,
        orders: s.orders.map(o => ({ oid: o.oid, sym: o.sym, side: o.side, qty: o.qty, status: o.status, filled: o.filledQty })),
        ledgerTail: s.ledger.slice(-4).map(e => ({ kind: e.kind, delta: e.deltaC, note: e.note })),
      };
    } catch (e) { return { error: e.message }; }
  });
  console.log('  资本状态：' + JSON.stringify(st));
  const filled = st.orders && st.orders.some(o => o.sym === sym && o.side === 'buy' && (o.status === '已成交' || o.filledQty === 100));
  console.log(filled ? '  ✅ 买入委托已成交 100 股' : '  ❌ 未见成交记录');
  console.log('  pageerror 数：' + pageErrors.length);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody [data-captab]')].find(x => x.textContent.trim() === '市场总览');
    if (b) b.click();
  });
  await sleep(1200);
  await page.screenshot({ path: 'tests/e2e/v17-verify/C7b-buy-done.png', timeout: 60000 }).catch(() => {});
  process.exitCode = (sawSubmit && filled && pageErrors.length === 0) ? 0 : 1;
} catch (e) {
  console.log('  ❌ 异常：' + e.message.slice(0, 300));
  process.exitCode = 1;
} finally {
  await browser.close();
}
