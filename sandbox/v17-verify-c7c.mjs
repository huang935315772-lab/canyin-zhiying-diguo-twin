/* v1.7 补测 C7c：toastMsg 写的是 #sheetToast（#toast 是事件推送，二者不同）。
 * 观察 #sheetToast，点买入后确认「委托已提交」出现，并用 capState() 核对成交。 */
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
  await page.evaluate(() => {
    window.__stLog = [];
    const t = document.querySelector('#sheetToast');
    window.__stLog.push(['install', Math.round(performance.now()), t ? t.textContent : 'NO-SHEETTOAST-EL']);
    if (t) {
      new MutationObserver(() => {
        window.__stLog.push(['change', Math.round(performance.now()), t.textContent, t.className]);
      }).observe(t, { childList: true, characterData: true, subtree: true, attributes: true });
    }
  });
  await page.evaluate(() => document.querySelector('[data-capbuy]').click());
  await sleep(4000);
  const log = await page.evaluate(() => window.__stLog || []);
  console.log('  #sheetToast 变化记录：' + JSON.stringify(log));
  const sawSubmit = log.some(e => typeof e[2] === 'string' && e[2].includes('委托已提交'));
  console.log(sawSubmit ? '  ✅ C7 toast「委托已提交」确实出现' : '  ❌ C7 toast「委托已提交」未出现');
  const st = await page.evaluate(() => {
    try {
      const s = capState();
      const f = s.accounts.founder;
      return {
        posQty: (f.pos['300201.SZ'] || {}).qty,
        availYuan: f.sec.availC / 100,
        ledgerTail: s.ledger.slice(-3).map(e => ({ kind: e.kind, note: e.note })),
      };
    } catch (e) { return { error: e.message }; }
  });
  console.log('  资本状态：' + JSON.stringify(st));
  const filled = st.posQty === 100 && st.ledgerTail.some(e => e.note && e.note.includes('买入 300201.SZ 100 股'));
  console.log(filled ? '  ✅ 买入成交 100 股（持仓+流水双证）' : '  ❌ 未见成交');
  console.log('  pageerror 数：' + pageErrors.length);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody [data-captab]')].find(x => x.textContent.trim() === '市场总览');
    if (b) b.click();
  });
  await sleep(1200);
  await page.screenshot({ path: 'tests/e2e/v17-verify/C7c-buy-done.png', timeout: 60000 }).catch(() => {});
  process.exitCode = (sawSubmit && filled && pageErrors.length === 0) ? 0 : 1;
} catch (e) {
  console.log('  ❌ 异常：' + e.message.slice(0, 300));
  process.exitCode = 1;
} finally {
  await browser.close();
}
