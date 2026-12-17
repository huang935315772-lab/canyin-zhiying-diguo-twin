/* v1.0 验证：存档保存→刷新→读档一致 + 3.85% 经营贷真机流程（贷款/计息/还款按钮实点）+ 截图 + 文案审计文本导出。
 * 用法：node tests/e2e/v1-verify.mjs（需 8896/8897 服务在跑）
 * 退出 0 = 全部通过；任一失败退出 1 并截图留证。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
const BANNED = /GOAP|Utility AI|决策引擎|规则引擎|状态机|LLM|三层架构|内部模型|模型口径|指挥中心|由员工属性|由员工行为/;
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});

const state = () => page.evaluate(() => ({
  day: gDay, cash: GAME_CASH, stores: GAME_STORES, emps: EMP.length, loan: GAME_LOAN,
  opBal: GAME.sel.op385Balance(), opDaily: GAME.sel.op385DailyInterest(),
}));

try {
  console.log('[v1] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  check('顶栏现金牌渲染', (await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent || '')).includes('¥'));

  // ---- 存档：保存 -> 刷新 -> 读档一致 ----
  // 时钟先停表：游戏以 1× 实时跑，读 A 与点保存之间签收一单配送就会让现金漂移
  // （实测 +141），存档本身是准的，漂移来自取数窗口。停表后 A 与存档内现金必须分毫不差。
  await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); else if (typeof SIM !== 'undefined') SIM.speed = 0; });
  const A = await state();
  // 记下保存时刻的配送台账 id：刷新后启动窗口（停表抢在第一拍之前仍有约 1 单可能签收，
  // 实测偶发 +52）内新签的单会让现金再漂，读档校验用台账对账，不把启动漂移算成恢复错误。
  const savedLedgerIds = await page.evaluate(() => {
    const led = (GAME.state.delivery && GAME.state.delivery.ledger) || [];
    return led.map(e => e.id);
  });
  console.log('[v1] 存档前状态', JSON.stringify(A));
  await page.evaluate(() => document.querySelector('#btnSave').click());
  await page.waitForTimeout(800);
  const saved = await page.evaluate(() => {
    const raw = localStorage.getItem('twin_save_v1');
    if (!raw) return null;
    const j = JSON.parse(raw);
    return { format: j.format, gameVersion: j.gameVersion, day: j.savedDay, cash: j.game.money.cash, stores: j.game.stores.list.length, emps: j.game.employees.list.length, loan: j.game.money.loan };
  });
  check('手动保存写入 localStorage twin_save_v1', !!saved, saved ? JSON.stringify(saved) : '无');
  check('存档格式版本 format=1 且 gameVersion=v1.2.1', saved && saved.format === 1 && saved.gameVersion === 'v1.2.1');
  check('存档内现金/天数与当前一致', saved && saved.cash === A.cash && saved.day === A.day);
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); else if (typeof SIM !== 'undefined') SIM.speed = 0; }); // 刷新后立即停表，再等地图加载
  await page.waitForTimeout(12000);
  const B = await state();
  // 读档现金 = 存档现金 + 刷新启动窗口内新签配送单的台账净额（启动漂移，见上）。
  const bootDelivCash = await page.evaluate((ids) => {
    const led = (GAME.state.delivery && GAME.state.delivery.ledger) || [];
    return led.filter(e => ids.indexOf(e.id) < 0).reduce((n, e) => n + (e.profit || 0), 0);
  }, savedLedgerIds);
  console.log('[v1] 读档后状态', JSON.stringify(B), '启动窗口配送净现金', bootDelivCash);
  check('刷新读档：现金一致', B.cash === saved.cash + bootDelivCash, `存档 ${saved.cash} / 读档后 ${B.cash}（启动窗口配送 +${bootDelivCash}）`);
  check('刷新读档：天数一致', B.day === A.day, `${A.day} -> ${B.day}`);
  check('刷新读档：门店数一致', B.stores === A.stores, `${A.stores} -> ${B.stores}`);
  check('刷新读档：员工数一致', B.emps === A.emps, `${A.emps} -> ${B.emps}`);
  check('刷新读档：贷款总额一致', B.loan === A.loan, `${A.loan} -> ${B.loan}`);

  // 设置页截图（v1.0 + 保存入口）：按文字点导航，不按序号——第 ② 步插入「配送」后「系统设置」序号已从 8 变为 9。
  await page.evaluate(() => { const b = [...document.querySelectorAll('#rail button')].find(x => (x.textContent || '').includes('系统设置')); if (b) b.click(); });
  await page.waitForTimeout(1500);
  const settingsText = await page.evaluate(() => document.querySelector('#sheetBody').innerText);
  check('设置页显示 v1.2.1', settingsText.includes('v1.2.1'));
  check('设置页有保存进度入口', settingsText.includes('保存进度'));
  check('设置页文案无禁令命中', !BANNED.test(settingsText));
  await page.screenshot({ path: '../ui-framework/desktop-shots/87-twin-save.png', timeout: 60000 });
  console.log('[v1] 截图 87-twin-save.png');
  fs.writeFileSync('/tmp/v1-audit-settings.txt', settingsText);

  // ---- 贷款：立项 -> 走到财务审核阻塞 -> 点贷款按钮 -> 计息 -> 点还款按钮 ----
  await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); }); // 暂停，防结算漂移
  // 按文字点导航：「城市发展」序号已从 7 变为 8（第 ② 步插入「配送」）。
  await page.evaluate(() => { const b = [...document.querySelectorAll('#rail button')].find(x => (x.textContent || '').includes('城市发展')); if (b) b.click(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const t = [...document.querySelectorAll('#sheetTabs button')].find(b => b.textContent.includes('开店管线')); if (t) t.click(); });
  await page.waitForTimeout(1200);
  const plan = await page.evaluate(() => {
    const p = createPlan('广州', 10);
    approvePlanStage(p); // CEO 审批通过
    advancePlan(p, 60); // 走完市场分析 + 选址建设，到财务审核
    renderPlanList();
    return { id: p.id, cost: p.cost, cur: p.cur, stage3: p.stages[3].status, cash: GAME_CASH };
  });
  console.log('[v1] 计划', JSON.stringify(plan));
  check('财务审核站阻塞（现金不足）', plan.stage3 === 'blocked', `stage3=${plan.stage3}`);
  const loanBtn = await page.evaluate(() => { const b = document.querySelector('[data-act="loan"]'); return b ? b.textContent : null; });
  check('贷款按钮渲染且含 3.85%', !!loanBtn && loanBtn.includes('3.85%'), loanBtn || '无按钮');
  const before = await state();
  const borrow = Math.ceil((plan.cost - before.cash) / 10000) * 10000;
  await page.evaluate(() => document.querySelector('[data-act="loan"]').click());
  await page.waitForTimeout(800);
  const afterBorrow = await state();
  check('点贷款：借多少到手多少', afterBorrow.cash === before.cash + borrow, `现金 ${before.cash} -> ${afterBorrow.cash}（借 ${borrow}）`);
  check('点贷款：债务总额同步增加', afterBorrow.loan === before.loan + borrow, `${before.loan} -> ${afterBorrow.loan}`);
  check('点贷款：台账余额 = 借款', afterBorrow.opBal === borrow, `台账 ${afterBorrow.opBal}`);
  check('点贷款：每天利息 = 余额×3.85%/365', afterBorrow.opDaily === Math.round(borrow * 0.0385 / 365), `日息 ${afterBorrow.opDaily}`);
  const repayBtn = await page.evaluate(() => { const b = document.querySelector('[data-act="repayOp385"]'); return b ? b.textContent : null; });
  check('还款按钮渲染', !!repayBtn && repayBtn.includes('还经营贷'), repayBtn || '无按钮');
  await page.screenshot({ path: '../ui-framework/desktop-shots/88-twin-loan385.png', timeout: 60000 });
  console.log('[v1] 截图 88-twin-loan385.png');
  // 过 1 天：顶栏 ⏭ 快进一天（SIM 日边界计息 + 当日结算）
  // 先挂配送现金监听：这一天里签收/退款的配送净现金也进现金，利息对账须扣掉它（同 sim-twin 验收 2）。
  await page.evaluate(() => {
    window.__delivCash = 0;
    window.__delivCashH = (e) => { if (e && typeof e.why === 'string' && e.why.indexOf('配送') >= 0) window.__delivCash += (e.type === 'earn' ? e.amount : e.type === 'spend' ? -e.amount : 0); }; // 含「配送」即算：第三方配送费的 why 是「第三方配送费：…」，前缀不是「配送」，前缀匹配会漏记
    if (typeof GAME !== 'undefined' && GAME.on) GAME.on('money', window.__delivCashH);
  });
  await page.evaluate(() => document.querySelector('#btnStep').click()); // 顶栏 ⏭ 快进一天（内部先把速度提到 1 再 SIM.tick(1440)）
  await page.waitForTimeout(800);
  const afterDay = await state();
  const settleProfit = await page.evaluate(() => (SIM.lastSettle ? SIM.lastSettle.profit : 0));
  const delivCash = await page.evaluate(() => { const v = window.__delivCash || 0; if (typeof GAME !== 'undefined' && GAME.off && window.__delivCashH) { try { GAME.off('money', window.__delivCashH); } catch (e) {} } return v; });
  const interest = Math.round(borrow * 0.0385 / 365);
  check('过 1 天：利息 = 现金变化 - 当日结算利润 - 当日配送净现金', (afterBorrow.cash + settleProfit + delivCash - afterDay.cash) === interest,
    `现金 ${afterBorrow.cash} -> ${afterDay.cash}，结算利润 ${settleProfit}，配送净现金 ${delivCash}，利息 ${interest}`);
  check('过 1 天：台账余额不变', afterDay.opBal === borrow, `台账 ${afterDay.opBal}`);
  await page.evaluate(() => document.querySelector('[data-act="repayOp385"]').click());
  await page.waitForTimeout(800);
  const afterRepay = await state();
  check('点还款：台账清零', afterRepay.opBal === 0, `台账 ${afterRepay.opBal}`);
  check('点还款：债务总额回到开局旧贷', afterRepay.loan === 1800000, `贷款 ${afterRepay.loan}`);
  check('点还款：不再计利息', afterRepay.opDaily === 0, `日息 ${afterRepay.opDaily}`);

  // 扩张页文案审计文本
  const planText = await page.evaluate(() => document.querySelector('#sheetBody').innerText);
  fs.writeFileSync('/tmp/v1-audit-plan.txt', planText);
  check('扩张页文案无禁令命中', !BANNED.test(planText));

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  check('全程零 console error（已过滤无害噪音 ' + benignConsole + ' 条）', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
} catch (err) {
  console.log('  ❌ 异常：' + (err && err.message ? err.message.slice(0, 300) : err));
  await page.screenshot({ path: 'tests/e2e/last-failure-v1-verify.png', timeout: 60000 }).catch(() => {});
  results.push({ name: '异常退出', ok: false });
}

const failed = results.filter(r => !r.ok);
console.log(`[v1] ${results.length - failed.length}/${results.length} 通过`);
await browser.close();
process.exit(failed.length ? 1 : 0);
