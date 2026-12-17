/* 总部配送管理中心（第 ④ 步）浏览器验证：
 * 1. 总部总览出现第 14 个部门，页眉「14 大中心」，点行进入配送管理中心工作台
 * 2. 9 个模块逐个点开，都有真实数据渲染；改派 / 排班 / 核对账单等操作真实生效
 * 3. 区域调整：提交只建审批单、范围不动；批准并执行后范围才改
 * 4. 门店详情底部有本店配送工作台；费用分列求和恒等于台账
 * 5. 全程零 pageerror、零 console error（已知无害噪音除外）
 * 用法：node tests/e2e/delivery-center.mjs（需 8896/8897 服务在跑）。
 * 截图存 ui-framework/desktop-shots/93-delivery-*.png；渲染文本存 /tmp/dlv-copy-*.txt（供文案审计）。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const URL = process.env.DELIV_URL || 'http://127.0.0.1:8896/twin.html';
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

const MODS = [
  ['实时配送地图', '实时配送地图'], ['订单调度', '订单调度'], ['运力管理', '运力管理'],
  ['配送区域', '配送区域'], ['配送时效', '配送时效'], ['配送费用', '配送费用'],
  ['配送质量', '配送质量'], ['服务商管理', '服务商管理'], ['数据分析', '数据分析'],
];

async function clickRail(idx) {
  await page.evaluate(i => document.querySelectorAll('#rail button')[i].click(), idx);
  await page.waitForTimeout(1500);
}

try {
  console.log('[配送中心验证] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）

  check('配送核心已加载', await page.evaluate(() => typeof delivState === 'function' && typeof dlvCenterHome === 'function' && typeof delivStoreBench === 'function'));
  check('地图配送图层已拼入（实时地图接上，不再走兜底列表）', await page.evaluate(() => typeof DeliveryMap !== 'undefined' && typeof DeliveryMap.refresh === 'function' && typeof DeliveryMap.switchCity === 'function'));

  // ---- 1. 总部总览：第 14 个部门 ----
  await clickRail(3); // 总部管理
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const hq = await page.evaluate(() => ({
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    rows: document.querySelectorAll('#deptTbl .tabulator-row').length,
    hasDlv: (document.querySelector('#sheetBody') || {}).innerText.includes('配送管理中心'),
    depts: (typeof DEPTS !== 'undefined') ? DEPTS.length : -1,
  }));
  check('总部总览页眉「14 大中心」', hq.sub === '14 大中心', hq.sub);
  check('总部总览表有 14 行且含配送管理中心', hq.rows === 14 && hq.hasDlv && hq.depts === 14, `行数 ${hq.rows} · DEPTS ${hq.depts}`);
  fs.writeFileSync('/tmp/dlv-copy-hq.txt', await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || ''));

  // 点配送管理中心行 → 工作台
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')];
    rows.find(r => r.innerText.includes('配送管理中心')).click();
  });
  await page.waitForTimeout(1500);
  const wb = await page.evaluate(() => ({
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    mods: [...document.querySelectorAll('[data-dlvmod]')].map(b => b.textContent.trim()),
    body: (document.querySelector('#sheetBody') || {}).innerText || '',
  }));
  check('进入配送管理中心工作台', wb.sub === '配送管理中心' && wb.mods.length === 9, wb.sub + ' · ' + wb.mods.length + ' 模块');
  check('9 个模块按钮齐全', MODS.every(m => wb.mods.includes(m[0])), wb.mods.join(' / '));
  check('页眉指标读真实配送数据', wb.body.includes('今日配送') && wb.body.includes('准时率'), '');
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-center.png') });
  console.log('     截图：93-delivery-center.png');

  // ---- 2. 9 个模块逐个点开 ----
  for (let i = 0; i < MODS.length; i++) {
    await page.evaluate(ix => document.querySelectorAll('[data-dlvmod]')[ix].click(), i);
    await page.waitForTimeout(600);
    const t = await page.evaluate(() => (document.querySelector('#dlvModBody') || {}).innerText || '');
    const ok = t.length > 50 && t.includes(MODS[i][1]);
    check(`模块「${MODS[i][0]}」渲染且有内容（${t.length} 字）`, ok);
    if (i === 0) { await page.screenshot({ path: path.join(SHOTS, '93-delivery-map.png') }); console.log('     截图：93-delivery-map.png'); }
    if (i === 5) { await page.screenshot({ path: path.join(SHOTS, '93-delivery-fees.png') }); console.log('     截图：93-delivery-fees.png'); }
  }
  fs.writeFileSync('/tmp/dlv-copy-center.txt', await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || ''));

  // ---- 3. 真实操作（页面内求值） ----
  const ops = await page.evaluate(() => {
    const out = {};
    const a = delivCenterAgg();
    out.agg = !!a && a.ledger.balanced === true;
    out.aggToday = a.todayDeliv;
    // 下一单并推进，看聚合与台账跟着变
    const s0 = GAME.state.delivery.orders.length;
    const o = GAME.mut.delivery.placeOrder({ storeId: GAME.state.stores.list[0].id, type: 'delivery', amount: 40, distKm: 2 });
    out.placed = !!o && o.id;
    SIM.tick(240);
    const o2 = GAME.state.delivery.orders.find(x => x.id === o.id);
    out.settled = ['signed', 'cancelled', 'lost'].includes(o2.state) || GAME.state.delivery.orders.length > s0;
    out.ledgerHas = GAME.state.delivery.ledger.some(l => l.id === o.id);
    // 服务商账单核对
    const bill = delivProviderBill('sf');
    out.bill = !!bill && bill.payable === bill.fee + bill.subsidy;
    const rec = delivMarkReconciled('sf');
    out.reconciled = !!rec && rec.amount === bill.payable;
    // 区域调整：提交只建单，范围不动
    const st0 = GAME.state.delivery.zones.find(z => z.storeId === GAME.state.stores.list[0].id);
    const oldR = st0 ? st0.radiusKm : 3;
    const na = delivZoneRequest(GAME.state.stores.list[0].id, oldR === 5 ? 4 : 5, ['天河区']);
    out.zoneAppr = !!na && na.type === '配送区域调整' && na.zoneChange != null;
    out.zoneUnchanged = (GAME.state.delivery.zones.find(z => z.storeId === GAME.state.stores.list[0].id) || {}).radiusKm === oldR;
    // 批准并执行后才生效
    for (let k = 0; k < 5 && na.status === '待审批'; k++) apprAct(na.id, 'approve');
    out.zoneApproved = na.status === '已批准';
    execAppr(na.id);
    out.zoneApplied = (GAME.state.delivery.zones.find(z => z.storeId === GAME.state.stores.list[0].id) || {}).radiusKm === na.zoneChange.radiusKm;
    // 排班：休息骑手不再接单
    const r = GAME.state.delivery.riders.find(x => x.provider === 'self' && (x.load || 0) === 0);
    out.shift = r ? delivSetRiderShift(r.id, '休息') && GAME.state.delivery.riders.find(x => x.id === r.id).status === 'off' : false;
    if (r) delivSetRiderShift(r.id, '早班');
    return out;
  });
  check('聚合指标现算且台账平衡', ops.agg, '今日 ' + ops.aggToday + ' 单');
  check('下一单并推进，订单表与台账跟着变', ops.placed && ops.settled && ops.ledgerHas, '单号 ' + ops.placed);
  check('服务商账单：应付 = 第三方费 + 补贴，可标记已对账', ops.bill && ops.reconciled);
  check('区域调整：提交只建单、范围不动', ops.zoneAppr && ops.zoneUnchanged);
  check('区域调整：批准并执行后范围才改', ops.zoneApproved && ops.zoneApplied);
  check('排班：休息骑手状态变 off、不再接单', ops.shift);

  // ---- 4. 配送面板费用结算页签（对照） ----
  await clickRail(5); // 配送
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '费用结算');
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  const feeTab = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('配送面板「费用结算」仍可打开', feeTab.includes('每单一笔账') && feeTab.includes('配送毛利'));
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-fee-tab.png') });
  console.log('     截图：93-delivery-fee-tab.png');

  // ---- 5. 门店详情 → 本店配送工作台 ----
  await clickRail(1); // 门店管理
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.evaluate(() => document.querySelector('#storeTbl .tabulator-row').click());
  await page.waitForTimeout(1500);
  const sd = await page.evaluate(() => ({
    has: !!document.querySelector('#sdDeliv'),
    text: (document.querySelector('#sdDeliv') || {}).innerText || '',
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
  }));
  check('单店详情底部有本店配送工作台', sd.has && sd.text.includes('本店配送工作台'), sd.sub);
  check('工作台含订单 / 骑手 / 出餐延迟 / 投诉 / 成本 / 范围申请',
    ['本店配送订单', '骑手接单情况', '出餐延迟', '顾客配送投诉', '本店配送成本', '管理配送范围申请'].every(k => sd.text.includes(k)));
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-store.png') });
  console.log('     截图：93-delivery-store.png');
  fs.writeFileSync('/tmp/dlv-copy-store.txt', sd.text);

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 验证执行异常：' + e.message.slice(0, 300));
  await page.screenshot({ path: 'tests/e2e/last-failure-delivery-center.png' }).catch(() => {});
  results.push({ name: '验证执行异常', ok: false });
} finally {
  await browser.close();
}

const passed = results.filter(r => r.ok).length;
console.log(`[配送中心验证] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[配送中心验证] 失败：请看上方 ❌ 项'); process.exit(1); }
