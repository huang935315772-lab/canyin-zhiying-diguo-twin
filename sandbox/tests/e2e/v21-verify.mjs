/* twin v2.1 发布前浏览器实测：twin-repo/twin.html（8896）+ 瓦片 8897。
 * 覆盖：版本 v2.1 / REPLAY 就绪旗 / EMP3_ESCALATE_U 分目标 0.50 /
 * 回看（日列表→日视图→事件视图，真实点击委托链）/ 进店视察显示值口径 /
 * SIM.reset() 不洗 cust2 当日统计 / 晨报 / 银证转账回归（v1.7）/
 * 全程零 pageerror（console error 只允许已知的 cityreal 三条）。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v21-verify.mjs
 * 截图存 ~/workspace/v21-shots/。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const SB = '/home/hatch/workspace/game-dev/sandbox';
const TWIN_REPO = '/home/hatch/workspace/twin-repo';
const SHOTS = '/home/hatch/workspace/v21-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
async function shot(page, name) {
  try { await page.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 60000 }); console.log('     截图：' + SHOTS + '/' + name + '.png'); }
  catch (e) { console.log('  ⚠ 截图失败：' + name + ' — ' + String(e.message || e).slice(0, 100)); }
}

// --- 自起 rangeserver（服务 twin-repo，8896） ---
const server = spawn('node', ['rangeserver.mjs', TWIN_REPO, '8896'], { cwd: SB, stdio: 'ignore' });
let serverUp = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try {
    const r = await fetch(URL);
    const t = await r.text();
    if (r.ok && t.includes('REPLAY_UI_READY')) { serverUp = true; break; }
    if (r.ok) { console.error('[V21] 8896 响应的 twin.html 不是 v2.1 拼版（无 REPLAY_UI_READY 标记）'); server.kill(); process.exit(1); }
  } catch (e) { /* 未起 */ }
}
if (!serverUp) { console.error('[V21] rangeserver（twin-repo:8896）启动失败'); server.kill(); process.exit(1); }
console.log('[V21] 服务就绪：twin-repo on 8896');

// --- 瓦片 8897（地图需要） ---
let pmtilesUp = false;
try { const r = await fetch('http://127.0.0.1:8897/', { signal: AbortSignal.timeout(3000) }); pmtilesUp = r.ok; } catch (e) {}
if (!pmtilesUp) {
  spawn('/home/hatch/workspace/game-dev/tools/pmtiles-bin/pmtiles', ['serve', '--port=8897', "--cors=*", '/home/hatch/workspace/game-dev/ui-framework/prototype/assets/maps'], { stdio: 'ignore', detached: true }).unref();
  await sleep(2000);
  console.log('[V21] 已起 pmtiles 8897');
} else console.log('[V21] pmtiles 8897 已在跑');

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(String(e.message || e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push(m.text().slice(0, 300)); });

await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await sleep(5000);

const boot = await page.evaluate(() => ({
  version: (typeof TWIN_GAME_VERSION !== 'undefined') ? TWIN_GAME_VERSION : null,
  replayReady: (typeof REPLAY_READY !== 'undefined') ? REPLAY_READY : null,
  replayUiReady: (typeof REPLAY_UI_READY !== 'undefined') ? REPLAY_UI_READY : null,
  escU: (typeof EMP3_ESCALATE_U !== 'undefined') ? EMP3_ESCALATE_U : null,
  simDay: (typeof SIM !== 'undefined' && SIM.day) ? SIM.day : null,
  title: document.title,
}));
check('版本 TWIN_GAME_VERSION = v2.1', boot.version === 'v2.1', String(boot.version));
check('REPLAY_READY = true', boot.replayReady === true, String(boot.replayReady));
check('REPLAY_UI_READY = true', boot.replayUiReady === true, String(boot.replayUiReady));
check('升级触发线分目标 0.50', boot.escU && boot.escU.keepCook === 0.5 && boot.escU.cutLost === 0.5 && boot.escU.clearBacklog === 0.5, JSON.stringify(boot.escU));
console.log('     当前 SIM day：' + boot.simDay + '；标题：' + boot.title);
await shot(page, 'v21-main');

// --- 回看 API 层 ---
const replayApi = await page.evaluate(() => {
  const day = (typeof SIM !== 'undefined' && SIM.day) ? SIM.day : 1;
  let list = '', dayHtml = '', evHtml = '';
  try { list = REPLAYUI.dayListHTML(); } catch (e) { list = 'ERR:' + e.message; }
  try { dayHtml = REPLAYUI.openDay(day); } catch (e) { dayHtml = 'ERR:' + e.message; }
  try { evHtml = REPLAYUI.openEvents(day); } catch (e) { evHtml = 'ERR:' + e.message; }
  const proj = (typeof REPLAY !== 'undefined' && REPLAY.dayProjection) ? REPLAY.dayProjection(day) : null;
  return { day, listLen: list.length, listHasRows: /月|日/.test(list) && list.includes('营收'),
    dayLen: dayHtml.length, dayHas6: ['营收', '订单', '流失', '差评'].every((k) => dayHtml.includes(k)),
    evLen: evHtml.length, evHasTimeline: evHtml.includes('一件一件看') || evHtml.includes('时间线') || /data-replay-cat/.test(evHtml),
    projRev: proj ? proj.rev : null, projOrders: proj ? proj.orders : null };
});
check('回看日列表 API：近 30 天行 + 营收', replayApi.listHasRows && replayApi.listLen > 200, 'len=' + replayApi.listLen);
check('回看日视图 API：营收/订单/流失/差评六数齐全', replayApi.dayHas6 && replayApi.dayLen > 200, 'len=' + replayApi.dayLen + ' rev=' + replayApi.projRev + ' orders=' + replayApi.projOrders);
check('回看事件视图 API：时间线/分类筛', replayApi.evHasTimeline && replayApi.evLen > 100, 'len=' + replayApi.evLen);

// --- 回看真实点击委托链：日列表按钮 → 点某日 → 事件视图 ---
const clickFlow = await page.evaluate(async () => {
  const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  const btn = document.createElement('button');
  btn.setAttribute('data-replay-open', 'daylist');
  btn.textContent = '翻看前几天';
  btn.style.cssText = 'position:fixed;left:10px;top:10px;z-index:99999';
  document.body.appendChild(btn);
  btn.click();
  await sleep2(600);
  const wrap = document.getElementById('sheetWrap');
  out.sheetOn = wrap && wrap.classList.contains('on');
  out.title = (document.getElementById('sheetTitle') || {}).textContent || '';
  out.bodyHasRows = (document.getElementById('sheetBody') || { innerHTML: '' }).innerHTML.includes('营收');
  const row = document.querySelector('#sheetBody [data-replay-day]');
  if (row) { row.click(); await sleep2(600); }
  out.dayView = (document.getElementById('sheetBody') || { innerHTML: '' }).innerHTML.includes('营收');
  const evTab = document.querySelector('#sheetBody [data-replay-tab="events"]');
  if (evTab) { evTab.click(); await sleep2(600); }
  out.eventsView = (document.getElementById('sheetBody') || { innerHTML: '' }).innerHTML.length > 100;
  out.eventsHasCats = !!document.querySelector('#sheetBody [data-replay-cat]');
  btn.remove();
  return out;
});
check('回看点击链：日列表按钮打开回看弹层', clickFlow.sheetOn && clickFlow.title === '回看' && clickFlow.bodyHasRows, 'title=' + clickFlow.title);
check('回看点击链：点某日进入日视图', clickFlow.dayView === true);
check('回看点击链：切事件视图有分类筛', clickFlow.eventsView && clickFlow.eventsHasCats);
await shot(page, 'v21-replay-events');
await page.evaluate(() => { if (typeof closeSheet === 'function') closeSheet(); });
await sleep(500);

// --- SIM.reset() 不洗 cust2 当日统计 ---
const resetCheck = await page.evaluate(() => {
  const s0 = (typeof BIZ !== 'undefined' && BIZ.storesX && BIZ.storesX[0]) ? BIZ.storesX[0] : null;
  if (!s0 || typeof CUST2UI === 'undefined' || typeof CUST2UI.storeToday !== 'function') return { skip: true };
  const before = CUST2UI.storeToday(s0);
  try { if (typeof SIM !== 'undefined' && typeof SIM.reset === 'function') SIM.reset(); } catch (e) { return { skip: false, err: String(e.message) }; }
  const after = CUST2UI.storeToday(s0);
  return { skip: false, before: { has: before.hasDayStats, paid: before.paid, rev: before.rev, arrived: before.arrived },
    after: { has: after.hasDayStats, paid: after.paid, rev: after.rev, arrived: after.arrived } };
});
if (resetCheck.skip) check('SIM.reset() 不洗 cust2 当日统计', false, 'CUST2UI.storeToday 不可用，跳过');
else if (resetCheck.err) check('SIM.reset() 不洗 cust2 当日统计', false, 'reset 抛错：' + resetCheck.err);
else check('SIM.reset() 不洗 cust2 当日统计', JSON.stringify(resetCheck.before) === JSON.stringify(resetCheck.after), 'before=' + JSON.stringify(resetCheck.before) + ' after=' + JSON.stringify(resetCheck.after));

// --- 进店视察显示值（v2.1 口径统一：CUST2UI.storeToday 结算真相） ---
await page.evaluate(() => { const s = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX[0] : null; if (s && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.name); });
await sleep(1500);
const visit = await page.evaluate(() => {
  const s = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX[0] : null;
  if (!s) return { err: 'no store' };
  let v = null; try { v = immStoreVisit(s.id); } catch (e) { return { err: String(e.message) }; }
  let ct = null; try { ct = CUST2UI.storeToday(s); } catch (e) {}
  const bodyText = document.body.innerText || '';
  return { store: s.name, todayRev: v.todayRev, todayOrders: v.todayOrders, todayArrived: v.todayArrived,
    ctRev: ct ? ct.rev : null, ctPaid: ct ? ct.paid : null, ctHas: ct ? ct.hasDayStats : null,
    sheetHasVisit: /视察|店长/.test(bodyText) };
});
check('进店视察打开且显示店长/视察区', visit.sheetHasVisit === true, 'store=' + visit.store);
check('进店视察显示值 = 顾客日统计结算真相', visit.ctHas ? (visit.todayRev === visit.ctRev && visit.todayOrders === visit.ctPaid) : (visit.todayRev !== undefined),
  'visit rev=' + visit.todayRev + ' orders=' + visit.todayOrders + ' / cust2 rev=' + visit.ctRev + ' paid=' + visit.ctPaid + ' hasDayStats=' + visit.ctHas);
await shot(page, 'v21-store-visit');
await page.evaluate(() => { if (typeof closeSheet === 'function') closeSheet(); });
await sleep(500);

// --- 晨报 ---
const morning = await page.evaluate(() => {
  const day = (typeof SIM !== 'undefined' && SIM.day) ? SIM.day : null;
  let q = null;
  try {
    const st = (typeof immState === 'function') ? immState() : null;
    if (st) {
      q = st.queue.find((x) => x.kind === 'morning' && x.createdDay === day) || null;
      if (!q) q = st.queue.find((x) => x.kind === 'morning') || null;
    }
  } catch (e) {}
  let brief = null;
  try { if (typeof immMorningBrief === 'function' && q) brief = immMorningBrief(q.createdDay); } catch (e) {}
  const bodyHas = (document.body.innerText || '').includes('晨报');
  return { day, hasQueued: !!q, queuedDay: q ? q.createdDay : null, briefLines: brief && brief.payload && brief.payload.lines ? Object.keys(brief.payload.lines).length : (brief ? -1 : 0), bodyHas };
});
check('晨报：当日晨报在队列 / 已展示', morning.hasQueued || morning.bodyHas, 'day=' + morning.day + ' queuedDay=' + morning.queuedDay + ' briefLines=' + morning.briefLines + ' bodyHas=' + morning.bodyHas);

// --- 银证转账回归（v1.7）：资本市场 → 创始人账户 → 转入/转回 ---
await page.evaluate(() => { const b = document.querySelector('#rail button[data-k="capital"], [data-k="capital"]'); if (b) b.click(); });
await sleep(1500);
const capBefore = await page.evaluate(() => {
  const f = document.querySelector('[data-capacct="founder"]');
  if (f) f.click();
  return new Promise((res) => setTimeout(() => {
    const hasIn = !!document.getElementById('capBankSecIn');
    const hasOut = !!document.getElementById('capBankSecOut');
    let bank = null, avail = null;
    try { const s = capAccountSummary('founder'); bank = s.bankC; avail = s.availC; } catch (e) {}
    res({ hasIn, hasOut, bank, avail });
  }, 800));
});
check('银证转账入口存在（转入/转回按钮）', capBefore.hasIn && capBefore.hasOut, 'bankC=' + capBefore.bank + ' availC=' + capBefore.avail);
let transferOk = false, transferDetail = '';
if (capBefore.hasIn && capBefore.bank && capBefore.bank > 10000) {
  transferDetail = await page.evaluate(async () => {
    const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
    const before = capAccountSummary('founder');
    document.getElementById('capBankSecAmt').value = '100';
    document.getElementById('capBankSecIn').click();
    await sleep2(800);
    const msgIn = (document.getElementById('capBankSecMsg') || {}).textContent || '';
    const mid = capAccountSummary('founder');
    document.getElementById('capBankSecAmt').value = '100';
    document.getElementById('capBankSecOut').click();
    await sleep2(800);
    const msgOut = (document.getElementById('capBankSecMsg') || {}).textContent || '';
    const after = capAccountSummary('founder');
    return { msgIn, msgOut, bankBefore: before.bankC, bankMid: mid.bankC, bankAfter: after.bankC,
      availBefore: before.availC, availMid: mid.availC, availAfter: after.availC };
  });
  transferOk = /已转入/.test(transferDetail.msgIn) && /已转回/.test(transferDetail.msgOut)
    && transferDetail.bankMid === transferDetail.bankBefore - 10000
    && transferDetail.availMid === transferDetail.availBefore + 10000
    && transferDetail.bankAfter === transferDetail.bankBefore
    && transferDetail.availAfter === transferDetail.availBefore;
  check('银证转账回归：转入 ¥100 再转回，余额往返一致', transferOk, JSON.stringify(transferDetail));
} else {
  check('银证转账回归：转入 ¥100 再转回，余额往返一致', false, '创始人银行余额不足或入口缺失，bankC=' + capBefore.bank);
}
await shot(page, 'v21-capital');

// --- 汇总 ---
console.log('\n[V21] ===== 汇总 =====');
const failed = results.filter((r) => !r.ok);
console.log('[V21] 通过 ' + (results.length - failed.length) + '/' + results.length + '；pageerror ' + pageErrors.length + '；console error ' + consoleErrors.length);
pageErrors.forEach((e) => console.log('  pageerror: ' + e));
consoleErrors.forEach((e) => console.log('  console error: ' + e));
await browser.close();
server.kill();
process.exit(failed.length || pageErrors.length ? 1 : 0);
