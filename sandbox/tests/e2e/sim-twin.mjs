/* SIM 并入 twin.html 的集成验收（SIM-DESIGN.md §8.5）：
 * 1. SIM.tick(60) 零报错；SIM.day/gDay/LIFE.lastDay 三者一致
 * 2. 顶栏现金在午夜结算后变化，且等于 SIM.lastSettle.profit 的累计
 * 3. 门店总览表今日营收列读到 SIM.settleDay 写回的 revenue（= todayRev）
 * 4. 快进 30 天：发薪事件触发 1 次，月度流失结算 1 次
 * 5. 青菜库存 1.5 天时，次日审批中心出现一张真实采购申请
 * 另验：SIM.data 读 GAME.state（非回退全局量）、时钟由 SIM 驱动推进、
 * 底栏读 SIM.today/lastSettle、培训按钮排 training-done 事件且 3 天后能力 +2、
 * 晋升提名不再每 5 天重复。
 * 用法：node tests/e2e/sim-twin.mjs（需 8896/8897 服务在跑）。截图存 desktop-shots/73、74。 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ui-framework', 'desktop-shots');
const results = [];
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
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

try {
  console.log('[集成] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）

  // --- GAME 接线：SIM.data 读 GAME.state，不回退全局量 ---
  const wiring = await page.evaluate(() => ({
    hasSIM: typeof SIM !== 'undefined',
    flagship: SIM.flagshipId,
    dayEq: SIM.data.day() === gDay,
    minEq: SIM.data.min() === gMin,
    cashEq: SIM.data.cash() === GAME_CASH,
    storesIsGame: SIM.data.stores() === GAME.state.stores.list,
    storesLen: SIM.data.stores().length,
    deptsLen: SIM.data.depts().length,
    empsLen: SIM.data.emps().length,
    invLen: SIM.data.inv().length,
    posLen: SIM.data.pos().length,
    effFn: typeof SIM.data.eff === 'function' && SIM.data.eff(DEPTS[0]) > 0,
    todayOrders: SIM.today.orders,
    todayRev: SIM.today.rev,
  }));
  check('SIM 已加载并绑定旗舰店', wiring.hasSIM && wiring.flagship !== null, 'flagshipId=' + wiring.flagship);
  check('SIM.data 读 GAME：时间/资金与全局量一致', wiring.dayEq && wiring.minEq && wiring.cashEq, JSON.stringify({ dayEq: wiring.dayEq, minEq: wiring.minEq, cashEq: wiring.cashEq }));
  check('SIM.data.stores() 就是 GAME.state.stores.list', wiring.storesIsGame && wiring.storesLen === 8, 'len=' + wiring.storesLen);
  check('SIM.data 读到 14 部门 / 203 员工 / 库存 / 订单', wiring.deptsLen === 14 && wiring.empsLen === 203 && wiring.invLen === 10 && wiring.posLen === 5, JSON.stringify({ depts: wiring.deptsLen, emps: wiring.empsLen, inv: wiring.invLen, pos: wiring.posLen })); // 第 ④ 步：新增配送管理中心（16 人），13/188 → 14/203
  check('SIM.data.eff 走 GAME.sel.deptEff', wiring.effFn);
  check('开场补跑：今日客流/营收已从真实流量累计', wiring.todayOrders > 0 && wiring.todayRev > 0, 'orders=' + wiring.todayOrders + ' rev=' + wiring.todayRev);

  // --- 时钟由 SIM 驱动推进 ---
  const t0 = await page.evaluate(() => ({ gMin, simMin: SIM.min, day: gDay, simDay: SIM.day }));
  await page.waitForTimeout(3200);
  const t1 = await page.evaluate(() => ({ gMin, simMin: SIM.min, day: gDay, simDay: SIM.day }));
  check('时钟在 SIM 驱动下推进（1× ≈ 1 游戏分钟/秒）', t1.gMin > t0.gMin && t1.simMin === t1.gMin && t1.simDay === t1.day, `${t0.gMin}→${t1.gMin}`);

  // --- 底栏读 SIM.today / SIM.lastSettle ---
  // 先强制 refreshBottom() 再读：底栏每 2 秒才刷新一次，直接读 DOM 会拿到旧值，与实时 SIM.today 对不上（竞态，非游戏 bug）。
  const bottom = await page.evaluate(() => {
    if (typeof refreshBottom === 'function') refreshBottom();
    return {
    rev: document.querySelector('#bkRev').textContent,
    ord: document.querySelector('#bkOrd').textContent,
    ordUnit: document.querySelector('#bkOrd').nextElementSibling.textContent,
    flow: document.querySelector('#bkFlow').textContent,
    flowUnit: document.querySelector('#bkFlow').nextElementSibling.textContent,
    expectRev: fmt(SIM.today.rev),
    expectOrd: SIM.today.orders.toLocaleString('zh-CN'),
    expectFlow: SIM.today.customers.toLocaleString('zh-CN'),
    };
  });
  check('底栏今日营收 = SIM.today.rev', bottom.rev === bottom.expectRev, bottom.rev + ' vs ' + bottom.expectRev);
  check('底栏订单/客流为真实计数（单/人，非旧假数）', bottom.ord === bottom.expectOrd && bottom.ordUnit.trim() === '单' && bottom.flow === bottom.expectFlow && bottom.flowUnit.trim() === '人', JSON.stringify({ ord: bottom.ord, ordUnit: bottom.ordUnit, flow: bottom.flow }));

  // --- 验收 1：SIM.tick(60) 零报错，三处天数一致 ---
  const tick60 = await page.evaluate(() => {
    const d0 = gDay;
    SIM.tick(60);
    return { day: gDay, simDay: SIM.day, advanced: gDay === d0 };
  });
  check('验收 1：SIM.tick(60) 零报错且 SIM.day 与 gDay 一致', tick60.day === tick60.simDay, JSON.stringify(tick60));

  // --- 验收 2/3/5：快进一天，结算落地 ---
  // 配送现金监听：第 ② 步起签收/退款在日内直接走 GAME.mut.money（why 含“配送”），
  // 不进 SIM.settleDay 的 profit；对账须把这部分现金单独累计，否则现金变化恒比 profit 多一笔配送净额。
  const day0 = await page.evaluate(() => {
    window.__delivCash = 0;
    window.__delivCashH = (e) => { if (e && typeof e.why === 'string' && e.why.indexOf('配送') >= 0) window.__delivCash += (e.type === 'earn' ? e.amount : e.type === 'spend' ? -e.amount : 0); }; // 含「配送」即算：第三方配送费的 why 是「第三方配送费：…」，前缀不是「配送」，前缀匹配会漏记
    if (typeof GAME !== 'undefined' && GAME.on) GAME.on('money', window.__delivCashH);
    return { cash: GAME_CASH, day: gDay, rev0: BIZ.storesX[0].revenue };
  });
  const settle = await page.evaluate(() => {
    SIM.tick(1440);
    const delivCash = window.__delivCash || 0;
    if (typeof GAME !== 'undefined' && GAME.off && window.__delivCashH) { try { GAME.off('money', window.__delivCashH); } catch (e) {} }
    return {
      day: gDay, cash: GAME_CASH, delivCash,
      ls: SIM.lastSettle ? { day: SIM.lastSettle.day, rev: SIM.lastSettle.rev, profit: SIM.lastSettle.profit, orders: SIM.lastSettle.orders } : null,
      s0: { rev: BIZ.storesX[0].revenue, todayRev: BIZ.storesX[0].todayRev, profit: BIZ.storesX[0].profit },
      diagTask: XTASK.some(t => (t.name || '').includes('门店经营诊断')),
      qingcaiAppr: APPR.some(a => a.type === '采购申请' && (a.title || '').includes('青菜')),
    };
  });
  check('验收 2：午夜结算后现金变化 = lastSettle.profit + 当日配送净现金', settle.ls && settle.cash - day0.cash === settle.ls.profit + settle.delivCash, `cash ${day0.cash}→${settle.cash} profit=${settle.ls && settle.ls.profit} delivCash=${settle.delivCash}`);
  const lastDayOk = await page.evaluate(() => LIFE.lastDay === gDay);
  check('验收 1（续）：越过午夜后 LIFE.lastDay 与 gDay 一致', lastDayOk);
  check('验收 2：lastSettle 为刚结束的一天且营收 > 0', settle.ls && settle.ls.day === day0.day && settle.ls.rev > 0 && settle.ls.orders > 0, JSON.stringify(settle.ls));
  check('验收 3：门店 revenue 已写回结算值（= todayRev）', settle.s0.rev === settle.s0.todayRev && settle.s0.rev > 0, JSON.stringify(settle.s0));
  check('总部协同：健康 74 分门店自动建立经营诊断任务', settle.diagTask);
  check('验收 5：青菜库存 1.5 天 → 次日出现真实采购申请', settle.qingcaiAppr);

  // --- 培训按钮：排 training-done 事件，3 天后能力 +2 ---
  // 按文字点导航，不按序号：第 ② 步在左栏插入「配送」后，「人才管理」序号已从 5 变为 6。
  await page.evaluate(() => { const b = [...document.querySelectorAll('#rail button')].find(x => (x.textContent || '').includes('人才管理')); if (b) b.click(); });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '企业生态');
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  const train = await page.evaluate(() => {
    const sel = document.querySelector('#trSel');
    if (!sel) return { ok: false, why: 'no trSel' };
    const empId = +sel.value;
    const before = EMP.find(e => e.id === empId);
    const ab0 = before.ability;
    document.querySelector('#trBtn').click();
    const queued = SIM.peekQueue(50).some(e => e.kind === 'training-done' && e.payload.empId === empId);
    return { ok: true, empId, ab0, queued, trainDue: before.trainDue, day: gDay };
  });
  check('培训按钮排入 training-done 事件（3 天后）', train.ok && train.queued && train.trainDue === train.day + 3, JSON.stringify(train));
  if (train.ok) {
    const trainDone = await page.evaluate((empId) => {
      for (let i = 0; i < 3; i++) { SIM.tick(1440); talentTick(); }
      const e = EMP.find(x => x.id === empId);
      return { ab: e.ability, trainDue: e.trainDue, state: e.state };
    }, train.empId);
    check('培训完成事件：3 天后能力 +2、trainDue 清零', trainDone.ab >= train.ab0 + 2 && trainDone.trainDue === 0, JSON.stringify(trainDone));
  }

  // --- 验收 4：快进 30 天，发薪 1 次、流失结算 1 次 ---
  // 注意：真实花名册绩效最高 87 分，达不到人力规则 perf>=88 的门槛（规则在真实数据上从不触发，见 SIM-DESIGN）；
  // 测试先立一位达标者（副总监马丽，潜力高，绩效调至 90），验证规则接线本身
  const hrSetup = await page.evaluate(() => {
    const e = EMP.filter(x => x.potential === '高' && x.level !== '总监').sort((x, y) => y.perf - x.perf)[0];
    if (!e) return null;
    e.perf = 90;
    return { name: e.name, perf: e.perf };
  });
  check('人力规则测试准备：立一位绩效 90 的高潜力员工', !!hrSetup, JSON.stringify(hrSetup));
  const m30 = await page.evaluate(() => {
    const d0 = gDay, emp0 = EMP.length;
    const payBefore = SIM.logArr.filter(e => e.kind === '发薪').length;
    for (let i = 0; i < 30; i++) { SIM.tick(1440); talentTick(); }
    return {
      d0, d1: gDay, emp0, emp1: EMP.length,
      payLogs: SIM.logArr.filter(e => e.kind === '发薪').length - payBefore,
      attrDay: (typeof _attrDoneDay !== 'undefined') ? _attrDoneDay : null,
      lastPayDay: LIFE.lastPayDay,
      promoOldFormat: LIFE.feed.some(f => /、.*的晋升考察建议/.test(f.text || '')),
      hrFlags: Object.keys(SIM.flags).filter(k => k.indexOf('hr:') === 0).length,
    };
  });
  check('验收 4：快进 30 天，发薪事件 1 次', m30.payLogs === 1 && m30.lastPayDay === 241, JSON.stringify({ payLogs: m30.payLogs, lastPayDay: m30.lastPayDay }));
  check('验收 4：月度流失结算 1 次（仅第 240 天）', m30.attrDay === 240 && m30.emp1 >= m30.emp0 - 2, JSON.stringify({ attrDay: m30.attrDay, emp0: m30.emp0, emp1: m30.emp1 }));
  check('晋升提名旧格式（两人同条）已消失', m30.promoOldFormat === false, 'oldFormat=' + m30.promoOldFormat);
  check('晋升提名走 SIM 人力规则（去重标记存在）', m30.hrFlags >= 1, 'hrFlags=' + m30.hrFlags);

  // --- 截图 73：地图主界面 ---
  await page.evaluate(() => document.querySelectorAll('#rail button')[0].click()); // 回地图
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(SHOTS, '73-sim-twin-map.png'), timeout: 60000 });

  // --- 截图 74：门店管理（结算后的真实营收）---
  await page.evaluate(() => document.querySelectorAll('#rail button')[1].click()); // 门店管理
  await page.waitForTimeout(1500);
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 30000 });
  await page.waitForTimeout(1000);
  const storeTbl = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#storeTbl .tabulator-row')].slice(0, 3).map(r => r.innerText.replace(/\n/g, ' | ').slice(0, 120));
    return rows;
  });
  check('门店总览表渲染出结算后营收', storeTbl.length === 3 && /¥/.test(storeTbl[0]), storeTbl[0] || '');
  await page.screenshot({ path: path.join(SHOTS, '74-sim-twin-sheet.png'), timeout: 60000 });

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 集成检查执行异常：' + e.message.slice(0, 300));
  await page.screenshot({ path: 'tests/e2e/last-failure-sim-twin.png', timeout: 60000 }).catch(() => {});
  results.push({ name: '集成检查执行异常', ok: false });
} finally {
  await browser.close();
}

const passed = results.filter(r => r.ok).length;
console.log(`[集成] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[集成] 失败：请看上方 ❌ 项'); process.exit(1); }
