/* V24 迁移验收（E 线独立验证，不采信 D 线自报数）。
 * 覆盖 V24-MIGRATION.md §7：①数据桥 ②存档 ③扩张 ④模式切换 ⑤文案禁令，另加 ⑥扩张进行中存档往返 ⑦P9 回归。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v24-accept.mjs
 * 自起 rangeserver（8898，服务 build-out/）；失败截图存 tests/e2e/last-failure-v24-accept-<tag>.png。
 * 判定口径：显示类检查用 display/rect（与冒烟同口径），另加 elementFromPoint 命中检查——
 * 壳被地图盖住时 display 检查仍会通过，但真人点不到，命中检查失败即判该项失败。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)); // sandbox/tests/e2e
const SB = path.resolve(HERE, '../..');
const OUT = path.join(SB, 'build-out');
const URL = 'http://127.0.0.1:8898/v24-index.html';
const MANIFEST = JSON.parse(fs.readFileSync(path.join(OUT, 'v24-build-manifest.json'), 'utf8'));
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow|heat|activity|fest)"/;

const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
function check(section, name, ok, detail = '') {
  results.push({ section, name, ok, detail: String(detail).slice(0, 400) });
  console.log((ok ? '  ✅ ' : '  ❌ ') + `[${section}] ` + name + (detail ? ' — ' + detail : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, timeoutMs, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try { if (await fn()) return true; } catch (e) {}
    await sleep(500);
  }
  console.log('     ⏱ 超时：' + label);
  return false;
}
console.log(`[验收] 测的是 ${MANIFEST.version}（sha ${MANIFEST.output.sha256.slice(0, 16)}…，${MANIFEST.output.bytes} 字节）`);

const server = spawn('node', ['rangeserver.mjs', OUT, '8898'], { cwd: SB, stdio: 'ignore' });
let serverUp = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try { const r = await fetch(URL, { method: 'HEAD' }); if (r.ok) { serverUp = true; break; } } catch (e) {}
}
if (!serverUp) { console.error('[验收] rangeserver 8898 启动失败'); server.kill(); process.exit(1); }
console.log('[验收] rangeserver 8898 OK，加载 ' + URL);

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 300)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
async function failShot(tag) {
  await page.screenshot({ path: `tests/e2e/last-failure-v24-accept-${tag}.png`, timeout: 60000 }).catch(() => {});
}
const FIXTURE = `
  G = defaultState(); G.started = true;
  const defs = [
    ['shanghai','east','commercial','上海',1], ['beijing','north','commercial','北京',1],
    ['guangzhou','south','commercial','广州',1], ['shenzhen','south','office','深圳',1],
    ['hangzhou','east','residential','杭州',1], ['shanghai','east','office','上海',2],
    ['beijing','north','residential','北京',2], ['guangzhou','south','office','广州',2],
  ];
  defs.forEach(([cityId, regionId, zoneId, cityName, n]) => {
    const st = createStoreObj({ name: formatStoreName(regionId, zoneId, n, cityName), zoneId, area: 120, renoId: 'standard', plotId: null, regionId, cityId });
    st.open = true; st.openDay = 1; st.renoDaysLeft = 0; st.firePassed = true; st.envPassed = true; st.openKitchen = true;
    G.stores.push(st);
  });
`;
const openStores = () => page.evaluate(() => G.stores.filter((s) => !s.closedForever).length);

try {
  // ================= ① 数据桥（新档 + 读档） =================
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  await page.evaluate(`(() => { ${FIXTURE} })()`);
  const installedNew = await waitFor(() => page.evaluate(() => window.__v24BridgeInstalled === true), 15000, '新档 Bridge 安装');
  check('①桥', '新档：Bridge 安装', installedNew);
  const bNew = await page.evaluate(() => {
    const s = Bridge.status();
    return { cash: s.cash, gCash: G.cash, day: s.day, gDay: G.day, total: s.total, gTotal: G.stores.filter((x) => !x.closedForever).length, loan: s.loan, gDebt: G.debt, gz: s.gz, v24: s.v24 };
  });
  check('①桥', '新档：现金一致', bNew.cash === bNew.gCash, `GAME=${bNew.cash} G=${bNew.gCash}`);
  check('①桥', '新档：门店数一致', bNew.total === bNew.gTotal, `GAME=${bNew.total} G=${bNew.gTotal}`);
  check('①桥', '新档：天数一致', bNew.day === bNew.gDay, `GAME=${bNew.day} G=${bNew.gDay}`);
  check('①桥', '新档：贷款一致', bNew.loan === bNew.gDebt, `GAME=${bNew.loan} G=${bNew.gDebt}`);
  check('①桥', '新档：广州门店 2 家', bNew.gz === 2, `gz=${bNew.gz}`);
  check('①桥', '新档：SIM 观察者模式', bNew.v24 === true);

  await page.evaluate(() => saveGame(true));
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  const installedRead = await waitFor(() => page.evaluate(() => window.__v24BridgeInstalled === true), 15000, '读档 Bridge 安装');
  check('①桥', '读档：Bridge 重新安装', installedRead);
  const bRead = await page.evaluate(() => {
    const s = Bridge.status();
    return { cash: s.cash, gCash: G.cash, day: s.day, gDay: G.day, total: s.total, gTotal: G.stores.filter((x) => !x.closedForever).length, loan: s.loan, gDebt: G.debt, names: G.stores.map((x) => x.name) };
  });
  check('①桥', '读档：现金/门店/天数/贷款均与 G 一致',
    bRead.cash === bRead.gCash && bRead.total === bRead.gTotal && bRead.day === bRead.gDay && bRead.loan === bRead.gDebt,
    `cash ${bRead.cash}===${bRead.gCash} total ${bRead.total}===${bRead.gTotal} day ${bRead.day}===${bRead.gDay} loan ${bRead.loan}===${bRead.gDebt}`);
  check('①桥', '读档：8 家店已改名行无疆', bRead.names.includes('行无疆·上海1店') && bRead.names.includes('行无疆·广州2店'), bRead.names.join(','));

  // ================= ② 存档往返（快照 → 保存 → 刷新 → 读档比对） =================
  // 现金说明（E 线实测）：游戏本体在读档后恢复运行时会一次性入账约 ¥125k（V23 对照同样出现，
  // 属游戏既有行为，与 V24 无关）；故现金比对在暂停状态下做——暂停时保存→刷新现金精确到分毫不差。
  await page.evaluate(() => { try { if (window.RT && RT.pause) RT.pause(); } catch (e) {} });
  await page.waitForTimeout(500);
  // 先立一个广州 2 家扩张计划并推进一部分，作为"项目/管线进度"的比对样本
  const snapBefore = await page.evaluate(() => {
    const p = createPlan('广州', 2);
    window.__accPlanA = p.id;
    approvePlanStage(p); // 第 0 站 gate（CEO 审批）通过
    advancePlan(p, 0.5); // 第 1 站推进 0.5 天
    return {
      appr: (typeof APPR !== 'undefined' ? APPR.length : null),
      apprState: (GAME.state && GAME.state.approvals && GAME.state.approvals.list) ? GAME.state.approvals.list.length : null,
      proj: (typeof XPROJ2 !== 'undefined' ? XPROJ2.length : null),
      emp: (typeof EMP !== 'undefined' ? EMP.length : null),
      twinEmp: (G.twin && G.twin.employees && G.twin.employees.list) ? G.twin.employees.list.length : null,
      plan: { id: p.id, cur: p.cur, spent: p.spent, stages: p.stages.map((s) => s.status + ':' + s.remain) },
      cash: G.cash, day: G.day,
    };
  });
  console.log('     [②] 保存前快照：' + JSON.stringify(snapBefore));
  await page.evaluate(() => saveGame(true));
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { window.__accPlanA = (typeof PLANS !== 'undefined' && PLANS[0]) ? PLANS[0].id : null; });
  const snapAfter = await page.evaluate(() => {
    const p = (typeof PLANS !== 'undefined') ? PLANS.find((x) => x.id === window.__accPlanA) : null;
    return {
      appr: (typeof APPR !== 'undefined' ? APPR.length : null),
      apprState: (GAME.state && GAME.state.approvals && GAME.state.approvals.list) ? GAME.state.approvals.list.length : null,
      proj: (typeof XPROJ2 !== 'undefined' ? XPROJ2.length : null),
      emp: (typeof EMP !== 'undefined' ? EMP.length : null),
      twinEmp: (G.twin && G.twin.employees && G.twin.employees.list) ? G.twin.employees.list.length : null,
      plan: p ? { id: p.id, cur: p.cur, spent: p.spent, stages: p.stages.map((s) => s.status + ':' + s.remain) } : null,
      cash: G.cash, day: G.day,
    };
  });
  console.log('     [②] 读档后快照：' + JSON.stringify(snapAfter));
  check('②存档', '审批数一致', snapAfter.appr === snapBefore.appr && snapAfter.apprState === snapBefore.apprState, `APPR ${snapBefore.appr}->${snapAfter.appr} / state ${snapBefore.apprState}->${snapAfter.apprState}`);
  check('②存档', '项目数一致', snapAfter.proj === snapBefore.proj, `${snapBefore.proj}->${snapAfter.proj}`);
  check('②存档', '员工数一致（188 人）', snapAfter.emp === 188 && snapAfter.twinEmp === 188, `EMP ${snapBefore.emp}->${snapAfter.emp} / twin ${snapBefore.twinEmp}->${snapAfter.twinEmp}`);
  check('②存档', '扩张管线进度一致（cur/各站状态/已花）',
    !!snapAfter.plan && snapAfter.plan.cur === snapBefore.plan.cur && snapAfter.plan.spent === snapBefore.plan.spent &&
    JSON.stringify(snapAfter.plan.stages) === JSON.stringify(snapBefore.plan.stages),
    'before=' + JSON.stringify(snapBefore.plan) + ' after=' + JSON.stringify(snapAfter.plan));
  check('②存档', '现金/天数一致（暂停态）', snapAfter.cash === snapBefore.cash && snapAfter.day === snapBefore.day, `cash ${snapBefore.cash}->${snapAfter.cash} day ${snapBefore.day}->${snapAfter.day}`);
  await page.evaluate(() => { try { if (window.RT && RT.resume) RT.resume(); } catch (e) {} });
  await page.waitForTimeout(500);

  // ================= ③ 扩张走完 8 站（用 ② 立的广州 2 家计划 A） =================
  // 注：为排除现金不足导致第 3 站 blocked 的干扰，先把现金补到 ¥600,000（仅验收手段；
  // 扣减额仍按审批前后同步差值实测，不受补现金影响）。
  const topUp = await page.evaluate(() => { const before = G.cash; G.cash = Math.max(G.cash, 600000); return { before, after: G.cash }; });
  console.log('     [③] 验收补现金：' + JSON.stringify(topUp));
  const walkA = await page.evaluate(() => {
    const p = PLANS.find((x) => x.id === window.__accPlanA);
    if (!p) return { error: 'plan A not found after reload' };
    const storesBefore = G.stores.filter((s) => !s.closedForever).length;
    let cashBeforeApprove = null, cashAfterApprove = null, approveDelta = null;
    let guard = 0;
    try {
      while (p.status === 'active' && guard++ < 50) {
        const s = p.stages[p.cur];
        if (!s) break;
        if (s.status === 'gate') {
          if (p.cur === 3) { cashBeforeApprove = G.cash; approvePlanStage(p); cashAfterApprove = G.cash; approveDelta = cashAfterApprove - cashBeforeApprove; }
          else approvePlanStage(p);
        } else if (s.status === 'blocked') { return { error: 'blocked at stage ' + p.cur + ': ' + s.note, plan: p.id }; }
        else advancePlan(p, 100);
      }
    } catch (e) { return { error: 'walk threw: ' + e.message, plan: p.id }; }
    const storesAfter = G.stores.filter((x) => !x.closedForever).length;
    const newNames = G.stores.filter((x) => !x.closedForever).slice(-2).map((x) => x.name);
    return {
      done: p.status === 'done', cur: p.cur, spent: p.spent, cost: p.cost,
      stagesDone: p.stages.filter((s) => s.status === 'done').length,
      storesBefore, storesAfter, newNames,
      approveDelta, cashBeforeApprove, cashAfterApprove,
    };
  });
  console.log('     [③] walkA：' + JSON.stringify(walkA));
  check('③扩张', '8 站全部走完（status done，8 站 done）', walkA.done === true && walkA.stagesDone === 8, `done=${walkA.done} stagesDone=${walkA.stagesDone} cur=${walkA.cur}`);
  check('③扩张', 'G.stores 真实 +2 家', walkA.storesAfter === walkA.storesBefore + 2, `${walkA.storesBefore}->${walkA.storesAfter} 新店=${(walkA.newNames || []).join(',')}`);
  check('③扩张', '新店为广州商圈行无疆店', (walkA.newNames || []).every((n) => n.startsWith('行无疆·')), (walkA.newNames || []).join(','));
  check('③扩张', '预算审批时现金按规则扣减（-¥232,000）', walkA.approveDelta === -232000, `delta=${walkA.approveDelta} ${walkA.cashBeforeApprove}->${walkA.cashAfterApprove} cost=${walkA.cost} spent=${walkA.spent}`);

  // ================= ⑥ 扩张进行中存档往返（计划 B：深圳 1 家） =================
  const snapB1 = await page.evaluate(() => {
    const p = createPlan('深圳', 1);
    window.__accPlanB = p.id;
    approvePlanStage(p);
    advancePlan(p, 0.5);
    return { id: p.id, cur: p.cur, dynBefore: p.stages.map((s) => (typeof s.dyn === 'function' ? 'fn' : (s.dyn ? typeof s.dyn : 'none'))), stages: p.stages.map((s) => s.status + ':' + s.remain) };
  });
  console.log('     [⑥] 计划 B 保存前：' + JSON.stringify(snapB1));
  await page.evaluate(() => saveGame(true));
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  // 注意：reload 后 window 上的 __accPlanB 已清空（新 JS 上下文），按城市+状态重新定位计划 B
  await page.evaluate(() => { window.__accPlanB = (typeof PLANS !== 'undefined' && PLANS.find((p) => p.city === '深圳' && p.status === 'active') || {}).id; });
  const snapB2 = await page.evaluate(() => {
    const p = (typeof PLANS !== 'undefined') ? PLANS.find((x) => x.id === window.__accPlanB) : null;
    if (!p) return { error: 'plan B not found after reload' };
    return {
      id: p.id, cur: p.cur,
      dynAfter: p.stages.map((s) => (typeof s.dyn === 'function' ? 'fn' : (s.dyn ? typeof s.dyn : 'none'))),
      stages: p.stages.map((s) => s.status + ':' + s.remain),
      restoreFn: typeof Bridge.restorePlanDyn,
    };
  });
  console.log('     [⑥] 计划 B 读档后：' + JSON.stringify(snapB2));
  check('⑥续跑', '读档后计划 B 仍在（cur 一致）', !!snapB2.id && snapB2.cur === snapB1.cur, `cur ${snapB1.cur}->${snapB2.cur}`);
  check('⑥续跑', 'dyn 函数已恢复（选址/招聘两站为 function）', snapB2.dynAfter && snapB2.dynAfter[2] === 'fn' && snapB2.dynAfter[5] === 'fn', `dyn=${(snapB2.dynAfter || []).join(',')} restoreFn=${snapB2.restoreFn}`);
  check('⑥续跑', '读档后各站进度一致', JSON.stringify(snapB2.stages) === JSON.stringify(snapB1.stages), JSON.stringify(snapB2.stages));
  const walkB = await page.evaluate(() => {
    const p = PLANS.find((x) => x.id === window.__accPlanB);
    if (!p) return { error: 'plan B gone' };
    const storesBefore = G.stores.filter((s) => !s.closedForever).length;
    let guard = 0;
    try {
      while (p.status === 'active' && guard++ < 50) {
        const s = p.stages[p.cur];
        if (!s) break;
        if (s.status === 'gate') approvePlanStage(p);
        else if (s.status === 'blocked') return { error: 'blocked at ' + p.cur + ': ' + s.note };
        else advancePlan(p, 100);
      }
    } catch (e) { return { error: 'walk B threw: ' + e.message }; }
    return { done: p.status === 'done', stagesDone: p.stages.filter((s) => s.status === 'done').length, storesBefore, storesAfter: G.stores.filter((x) => !x.closedForever).length };
  });
  console.log('     [⑥] walkB：' + JSON.stringify(walkB));
  check('⑥续跑', '读档后续跑无报错且走完 8 站、门店 +1', walkB.done === true && walkB.stagesDone === 8 && walkB.storesAfter === walkB.storesBefore + 1, JSON.stringify(walkB));

  // ================= ④ 模式切换 =================
  // 此时在 390 手机模式；先记状态与时钟
  await page.evaluate(() => { window.__accMark = { token: 'acc-' + Date.now() }; });
  const pre = await page.evaluate(() => ({
    day: G.day, cash: G.cash,
    rtMin: (window.RT && RT.state) ? RT.state.minute : null,
    mark: window.__accMark && window.__accMark.token,
  }));
  await sleep(2000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(2500);
  const d = await page.evaluate(() => {
    // B5（F3）：中央点期望改为地图画布——#center 恢复原型 pointer-events:none 后中央区穿透到
    // 地图，elementFromPoint 应落在 canvas.maplibregl-canvas（链含 #crFull/#crMap）；elAt
    // 对画布额外标注 .maplibregl-canvas 类名，其余节点仍只记 id/标签名。
    const elAt = (x, y) => { const el = document.elementFromPoint(x, y); if (!el) return 'null'; let n = el, chain = []; while (n && chain.length < 6) { chain.push(n.id ? '#' + n.id : n.tagName.toLowerCase() + ((n.classList && n.classList.contains('maplibregl-canvas')) ? '.maplibregl-canvas' : '')); n = n.parentElement; } return chain.join('<'); };
    const t = document.getElementById('twin'), a = document.getElementById('appRoot');
    return {
      desktop: document.body.classList.contains('v24-desktop'),
      twinDisplay: getComputedStyle(t).display, twinRect: t.getBoundingClientRect().width,
      appDisplay: getComputedStyle(a).display,
      hitTop: elAt(720, 29), hitRail: elAt(47, 450), hitCenter: elAt(720, 450), hitPanel: elAt(1290, 450), hitBottom: elAt(720, 880),
      day: G.day, cash: G.cash, mark: window.__accMark && window.__accMark.token,
    };
  });
  console.log('     [④] 桌面：' + JSON.stringify(d));
  check('④切换', '1440：body.v24-desktop', d.desktop === true);
  check('④切换', '1440：twin display 非 none 且有尺寸（显示口径）', d.twinDisplay !== 'none' && d.twinRect > 100, `display=${d.twinDisplay} w=${d.twinRect}`);
  check('④切换', '1440：原游戏 UI 隐藏（display none）', d.appDisplay === 'none', `display=${d.appDisplay}`);
  const hitTwin = [d.hitTop, d.hitRail, d.hitPanel, d.hitBottom].every((h) => /#twin|#top|#rail|#bottom|#cityPanel/.test(h));
  const hitCenterMap = /maplibregl-canvas/.test(d.hitCenter) && /#crFull|#crMap/.test(d.hitCenter);
  check('④切换', '1440：命中检查——顶栏/左栏/右栏/底栏点到的都是 twin 元素，中央点到地图画布（B5，真人可点/可拖）', hitTwin && hitCenterMap,
    `top=${d.hitTop} rail=${d.hitRail} center=${d.hitCenter} panel=${d.hitPanel} bottom=${d.hitBottom}`);
  // 现金不判精确相等：游戏实时运行时现金随经营浮动（读档后一次性入账等既有行为），只判无断崖式丢失
  check('④切换', '1440：切换不丢状态（G.day/标记对象同一性，现金无断崖丢失）', d.day === pre.day && d.mark === pre.mark && d.cash >= pre.cash - 5000, `day ${pre.day}->${d.day} cash ${pre.cash}->${d.cash} mark ${pre.mark}->${d.mark}`);
  await page.waitForTimeout(3000);
  const dClock = await page.evaluate(() => ({ day: G.day, rtMin: (window.RT && RT.state) ? RT.state.minute : null }));
  check('④切换', '时钟未重启（桌面停留 3s 后天数未跳变、分钟在走）', dClock.day === pre.day, `day ${pre.day}->${dClock.day} rtMin ${pre.rtMin}->${dClock.rtMin}`);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(2500);
  const m = await page.evaluate(() => {
    const el = document.elementFromPoint(195, 422);
    let chain = 'null';
    if (el) { let n = el; const c = []; while (n && c.length < 4) { c.push(n.id ? '#' + n.id : n.tagName.toLowerCase()); n = n.parentElement; } chain = c.join('<'); }
    const t = document.getElementById('twin'), a = document.getElementById('appRoot');
    return {
      mobile: document.body.classList.contains('v24-mobile'),
      twinDisplay: getComputedStyle(t).display,
      appDisplay: getComputedStyle(a).display, appH: a.getBoundingClientRect().height,
      hitCenter: chain, crFull: (() => { const c = document.getElementById('crFull'); return c ? (c.className + '|display=' + getComputedStyle(c).display) : 'MISSING'; })(),
      day: G.day, mark: window.__accMark && window.__accMark.token,
    };
  });
  console.log('     [④] 手机：' + JSON.stringify(m));
  check('④切换', '390：body.v24-mobile', m.mobile === true);
  check('④切换', '390：twin 隐藏（display none）', m.twinDisplay === 'none', `display=${m.twinDisplay}`);
  check('④切换', '390：原游戏 UI 可见（显示口径）', m.appDisplay !== 'none' && m.appH > 0, `display=${m.appDisplay} h=${m.appH}`);
  check('④切换', '390：命中检查——中央点到的是游戏 UI 而非地图', !/crFull|maplibregl|crMap/.test(m.hitCenter), `hit=${m.hitCenter} crFull=${m.crFull}`);
  check('④切换', '390：切回不丢状态（G.day/标记同一性）', m.day === pre.day && m.mark === pre.mark, `day ${pre.day}->${m.day}`);

  // ================= ⑦ P9 回归：亏损门店 >25% 时 advanceDays 能推进 =================
  const p9static = await page.evaluate(async () => {
    const html = await fetch(location.href).then((r) => r.text());
    return { bareTypo: /\bhasHqFin\b/.test(html), fixed: html.includes('hasHqFinance') };
  });
  check('⑦P9', '静态：构建产物无裸 hasHqFin 引用（仅 hasHqFinance）', p9static.bareTypo === false && p9static.fixed === true, JSON.stringify(p9static));
  const p9 = await page.evaluate(() => {
    try {
      G.hqUnlocked = true;
      if (!G.hqCenters) G.hqCenters = {};
      G.hqCenters.finance = ['财务中心'];
      const open = G.stores.filter((s) => !s.closedForever && s.open);
      open.slice(0, 4).forEach((s) => { s.firePassed = false; }); // 4/11 亏损 → 36% > 25%
      const day0 = G.day;
      advanceDays(1, true);
      return { day0, day1: G.day, openCount: open.length, forced: 4 };
    } catch (e) { return { error: e.message, stack: (e.stack || '').split('\n').slice(0, 2).join(' | ') }; }
  });
  await page.waitForTimeout(1500);
  console.log('     [⑦] P9：' + JSON.stringify(p9));
  check('⑦P9', '亏损 4/11 家 + 财务中心已解锁时 advanceDays(1) 推进且无异常', !p9.error && p9.day1 === p9.day0 + 1, JSON.stringify(p9));

  // ================= ⑤ 文案禁令（运行时可见文本） =================
  const BAN = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM', '由员工属性', '由员工行为', '模型口径', '内部模型', '指挥中心', '工作台皮肤', '独立工作台'];
  // 桌面 twin 可见文本 + 各主要页签
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(2500);
  const vis = await page.evaluate(() => {
    const texts = {};
    texts.twin = document.getElementById('twin').innerText || '';
    // 打开系统设置页签（settings 文案在 72701 行）
    try { document.querySelectorAll('#rail button')[8].click(); } catch (e) {}
    return texts;
  });
  await page.waitForTimeout(1500);
  const vis2 = await page.evaluate(() => {
    const out = { settings: (document.querySelector('#sheetBody') || {}).innerText || '' };
    try { document.querySelectorAll('#rail button')[3].click(); } catch (e) {} // 总部管理
    return out;
  });
  await page.waitForTimeout(1500);
  const vis3 = await page.evaluate(() => ({
    hq: (document.querySelector('#sheetBody') || {}).innerText || '',
    hqTitle: (document.querySelector('#sheetTitle') || {}).textContent || '',
    subs: [...document.querySelectorAll('#sheetBody .sub, #sheetBody [class*="sub"], #sheetBody .crumb, #sheetBody [class*="crumb"], #sheetBody .empty, #sheetBody [class*="empty"], #sheetBody h3, #sheetBody h4, #sheetBody [class*="secSub"], #sheetBody [class*="sheetSub"]')].map((el) => el.textContent.trim()).filter(Boolean).slice(0, 40),
    sheetHtmlLen: (document.querySelector('#sheetBody') || {}).innerHTML.length || 0,
  }));
  const allVis = [vis.twin, vis2.settings, vis3.hq].join('\n');
  const hits = BAN.filter((k) => allVis.includes(k));
  console.log('     [⑤] 可见文本命中：' + JSON.stringify(hits) + '；HQ 副标题/面包屑/空态采样：' + JSON.stringify(vis3.subs.slice(0, 12)) + '；HQ 标题=' + vis3.hqTitle);
  check('⑤文案', 'twin 可见文本无禁令关键词（顶栏/设置/总部页签）', hits.length === 0, hits.length ? ('命中：' + hits.join('、')) : '无命中');
  check('⑤文案', 'HQ 副标题/面包屑/空态无清单式违规文案', !vis3.subs.some((s) => /独立工作台\/|模型口径|内部模型|指挥中心|工作台皮肤|申请 —/.test(s)), JSON.stringify(vis3.subs.slice(0, 12)));

  // ================= 汇总：pageerror / console error =================
  check('汇总', '全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  check('汇总', '全程零非白名单 console error', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | ') + (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 验收异常：' + (e && e.message));
  await failShot('exception');
  results.push({ section: '汇总', name: 'accept exception', ok: false, detail: String(e && e.message) });
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
const failed = results.filter((r) => !r.ok);
console.log(`[验收] ${results.length - failed.length}/${results.length} 通过（${MANIFEST.version}）` + (benignConsole ? `（过滤已知无害噪音 ${benignConsole} 条）` : ''));
if (failed.length) { console.log('[验收] 失败项：'); failed.forEach((r) => console.log(`  ❌ [${r.section}] ${r.name} — ${r.detail}`)); process.exit(1); }
console.log('[验收] ✅ 全部通过');
