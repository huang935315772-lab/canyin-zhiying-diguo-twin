/* v1.6 返修定点探查：晨报 ack 未关 + 付款请款未入队（只读探查 + 最小复现，不改游戏代码） */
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

  /* --- 探查 1：晨报 ack --- */
  console.log('--- 探查 1：晨报 ack ---');
  const m0 = await page.evaluate(() => {
    const st = GAME.state.immersion;
    st.queue = []; st.current = null; st.doneLog = []; st.lastMorningDay = -1;
    const item = immMorningBrief(GAME.state.time.day);
    const shown = immShowNext();
    immRenderItem(shown);
    return { enqueued: !!item, shownKind: shown && shown.kind, shownId: shown && shown.id, qLen: immQueueList().length };
  });
  console.log('  入队/出队：' + JSON.stringify(m0));
  console.log('  弹层标题：' + await page.evaluate(() => (document.querySelector('.imm-title') || {}).textContent || ''));
  console.log('  ack 按钮：' + await page.evaluate(() => {
    const b = document.querySelector('.imm-opt[data-imm-opt="ack"]');
    return b ? ('disabled=' + b.disabled + ' text=' + b.textContent.trim().slice(0, 20)) : 'NOT FOUND';
  }));
  await page.click('.imm-opt[data-imm-opt="ack"]');
  await sleep(1000);
  const m1 = await page.evaluate(() => ({
    overlay: !!document.querySelector('.imm-overlay'),
    overlayTitle: (document.querySelector('.imm-title') || {}).textContent || '',
    qLen: immQueueList().length,
    queue: immQueueList().map(q => q.kind + ':' + q.title + ':' + q.status),
    doneLog: GAME.state.immersion.doneLog.slice(0, 3).map(d => d.kind + ':' + d.result),
    lastMorningDay: GAME.state.immersion.lastMorningDay,
    day: GAME.state.time.day,
  }));
  console.log('  点 ack 后：' + JSON.stringify(m1));

  /* --- 探查 2：付款请款入队 --- */
  console.log('--- 探查 2：付款请款入队 ---');
  const p0 = await page.evaluate(() => {
    const st = GAME.state.immersion;
    st.queue = []; st.current = null; st.doneLog = []; st.lastMorningDay = GAME.state.time.day;
    const a = newAppr('付款申请', '运营管理中心', '测试人', 60000, '复测付款申请', '测试');
    const steps = [];
    let guard = 0;
    while (a.status === '待审批' && guard++ < 10) {
      const before = a.levels.map(l => l.role + ':' + l.status).join(',');
      apprAct(a.id, 'approve', '同意');
      steps.push('[' + before + '] -> status=' + a.status);
    }
    const after = GAME.state.approvals.list.find(x => x.id === a.id);
    const direct = immPayEnqueueIfBig(after);
    return {
      id: a.id, status: after.status, execDone: after.execDone, amount: after.amount,
      levels: after.levels.map(l => l.role + ':' + l.status),
      steps,
      directEnqueue: direct ? { id: direct.id, kind: direct.kind } : null,
      queuePay: immQueueList().filter(x => x.kind === 'pay').map(x => x.id + ':' + x.title),
      immersionReady: typeof IMMERSION_READY !== 'undefined' ? IMMERSION_READY : 'undef',
    };
  });
  console.log('  ' + JSON.stringify(p0, null, 1).slice(0, 2000));
} catch (e) {
  console.log('  ❌ 探查异常：' + (e.message || e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
}
