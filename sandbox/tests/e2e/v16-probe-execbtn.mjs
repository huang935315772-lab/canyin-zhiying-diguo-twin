/* 定点探查 4：审批通过后「执行付款」按钮在默认「待审批」筛选下是否可见 */
import { chromium } from 'playwright';
const TWIN = 'http://127.0.0.1:8896/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('  [pageerror] ' + e.message.slice(0, 200)));
try {
  await page.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(8000);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await sleep(300);
  await page.evaluate(() => { try { if (typeof immQueueList === 'function') { immQueueList().forEach(i => { try { immChoose(i.id, 'snooze'); } catch (e) {} }); } } catch (e) {} });
  const id = await page.evaluate(() => newAppr('付款申请', '运营管理中心', '测试人', 5000, '探查执行按钮', '测试').id);
  const cash0 = await page.evaluate(() => GAME_CASH);
  // 直接走逻辑批准两级（跳过签字动效，只看渲染）
  await page.evaluate(i => { const a = GAME.state.approvals.list.find(x => x.id === i); let g = 0; while (a.status === '待审批' && g++ < 10) apprAct(a.id, 'approve', '同意'); }, id);
  const st = await page.evaluate(i => (GAME.state.approvals.list.find(x => x.id === i) || {}).status, id);
  console.log('  批准后状态：' + st);
  // 打开总部 → 审批中心
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1200);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '审批中心'); if (b) b.click(); });
  await sleep(1500);
  const v1 = await page.evaluate(i => ({
    filter: (document.querySelector('#afStatus') || {}).value,
    exBtn: !!document.querySelector(`button[data-ex="${i}"]`),
    cardShown: !!([...document.querySelectorAll('#apprList .miniCard')].find(c => c.textContent.includes('探查执行按钮'))),
    count: (document.querySelector('#afCount') || {}).textContent || '',
  }), id);
  console.log('  默认筛选视图：' + JSON.stringify(v1));
  // 把状态筛选切到「已批准」
  await page.evaluate(() => { const s = document.querySelector('#afStatus'); s.value = '已批准'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(1200);
  const v2 = await page.evaluate(i => ({
    filter: (document.querySelector('#afStatus') || {}).value,
    exBtn: !!document.querySelector(`button[data-ex="${i}"]`),
    cardShown: !!([...document.querySelectorAll('#apprList .miniCard')].find(c => c.textContent.includes('探查执行按钮'))),
  }), id);
  console.log('  切到「已批准」后：' + JSON.stringify(v2));
  if (v2.exBtn) {
    await page.evaluate(i => document.querySelector(`button[data-ex="${i}"]`).click(), id);
    await sleep(800);
    const after = await page.evaluate(i => ({
      status: (GAME.state.approvals.list.find(x => x.id === i) || {}).status,
      cash: GAME_CASH,
    }), id);
    console.log('  点执行付款后：' + JSON.stringify(after) + '（应付 ¥5,000，现金 ' + cash0 + ' → ' + (cash0 - 5000) + '）');
  }
} catch (e) {
  console.log('  ❌ 探查异常：' + (e.message || e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
}
