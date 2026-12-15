/* v2.81 修复组4：孤儿入口挂界面 + 文案 + UI + 因果。
 * 锁五件事——
 *  1) 二期/信托离职补办钮只给已离职的人，在职硬拒绝、名单读不到不乱清；
 *  2) 配送手动口只认超时提前认账升级（白名单 + 真超预计才受理），
 *     处置台超时行有钮；提前认账因果：补偿只记一笔 ¥10，签收评分
 *     异常那一分免扣（迟到照扣），自动超时没有这个好处；
 *  3) 理赔补登记绑真实出事记录：编号对不上/损失超记录/出事不在
 *     保期/险种对不上全拒绝，出事行缺哪笔就在哪行补报；
 *  4) majorAct 不再单独挂出，七个子动作钮照常；
 *  5) 文案换店里话（没逐店记账的店/不再加一遍），旧档正文上屏也换；
 *     长表表头粘住 + 行高亮只注入一次。开局零变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const src = f => fs.readFileSync(path.join(SB, f), 'utf8');

function capGame() {
  const g = createGame();
  load(g, 'capops.js');
  ev(g, `GAME.state.money.cash = 20000000;
    GAME.state.capital = { equityStruct: { founderPct: 78, familyPct: 0, platformPct: 12,
      investorPct: 10, optionPoolPct: 0, employeePct: 0, regCapitalC: 1000000000 } };
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 }, synth: { midC: 48000000000 } }] };
    GAME.state.employees.list = [{ name: '张三' }, { name: '李四' }, { name: '王五' }];`);
  return g;
}
function scfGame() {
  const g = createGame();
  load(g, 'scfinance.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.employees.list = [{ name: '张三' }, { name: '李四' }, { name: '王五' }];
    GAME.state.capital = { equityStruct: { founderPct: 78, platformPct: 12, investorPct: 10,
      familyPct: 0, optionPoolPct: 1, employeePct: 0.5 } };`);
  return g;
}
function riskGame() {
  const g = createGame();
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.stores = { total: 10, gz: 2, list: [
      { name: '行无疆·广州1店', health: 90 }, { name: '行无疆·广州2店', health: 80 } ] };`);
  return g;
}
function seedIncident(g, id, day, propLoss, intLoss) {
  ev(g, `GAME.state.riskmgmt.incidents.push({
    id: '${id}', day: ${day}, type: 'fire', label: '火灾', storeKey: 's1',
    storeName: '行无疆·广州1店', city: '广州', aggregate: true, trafficFactor: 0.1,
    propertyLossYuan: ${propLoss}, interruptionLossYuan: ${intLoss},
    totalLossYuan: ${propLoss + intLoss}, paidYuan: ${propLoss + intLoss},
    arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: ${day + 3},
    dailyRevenueYuan: 9000, dailyRevenueEstimated: true, claimEventIds: [],
    text: '第 ${day} 天，广州的行无疆·广州1店出了火灾：这家聚合店没有日营收账，停业损失按校准估算日营收 ¥9,000 折算。' })`);
}

test('二期补办钮：在职没钮且硬拒绝，离职后行内补办真扣回池；majorAct 不单独挂', () => {
  const g = capGame();
  expect(ev(g, 'GAME.state.capops')).toBeUndefined(); // 开局零变化
  ev(g, `GAME.mut.capops.setupEsop2({ poolShares: 100000 });
    GAME.mut.capops.subscribeEsop2('张三', 10000);
    GAME.mut.capops.subscribeEsop2('李四', 10000);`);
  const cash0 = cash(g);
  let html = ev(g, 'capopsHTML()');
  expect(html).not.toContain('补办离职回购'); // 在职持有只显示状态
  const rej = J(g, `GAME.mut.capops.esop2Leave('张三')`);
  expect(rej.ok).toBe(false);
  expect(rej.reason).toContain('还在职');
  expect(cash(g)).toBe(cash0); // 一分没动
  // 张三真离职（还没跑日界）：行内出补办钮，金额现算
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(e => e.name !== '张三')`);
  const ov = J(g, 'capopsOverview()');
  expect(ov.esop2.members[0].employed).toBe(false);
  expect(ov.esop2.members[0].repurchaseYuan).toBe(400000);
  html = ev(g, 'capopsHTML()');
  expect(html).toContain('补办离职回购 · ¥400,000');
  expect(html).toContain("capopsEsop2LeaveUI('张三')");
  expect(html).toContain('下一位员工就能认购'); // 因果明说：份额回池
  const r = J(g, `capopsEsop2LeaveUI('张三')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 400000);
  expect(J(g, 'capopsOverview()').esop2.availableShares).toBe(90000);
  // 名单读不到 + 没记待回购：拒绝不乱清；记成待回购后可补办
  ev(g, 'GAME.state.employees.list = []');
  const rej2 = J(g, `GAME.mut.capops.esop2Leave('李四')`);
  expect(rej2.ok).toBe(false);
  expect(rej2.reason).toContain('对不上');
  ev(g, `GAME.state.capops.esop2.members.find(m => m.name === '李四').status = '待回购'`);
  expect(J(g, `GAME.mut.capops.esop2Leave('李四')`).ok).toBe(true);
  // majorAct 删注册，子动作照常
  expect(ev(g, 'typeof GAME.mut.capops.majorAct')).toBe('undefined');
  for (const k of ['convertBond', 'buyback', 'cancelTreasury', 'allocateTreasuryToEsop2',
    'setupEsop2', 'subscribeEsop2', 'payNewHolderDividend', 'esop2Leave']) {
    expect(ev(g, `typeof GAME.mut.capops.${k}`)).toBe('function');
  }
});

test('信托补办钮：名单上卡，在职没钮且硬拒绝，离职后补办回池，名单读不到拒绝', () => {
  const g = scfGame();
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  ev(g, 'GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })');
  let html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('张三 持有 100 份');
  expect(html).toContain('在职持有');
  expect(html).not.toContain('办理离职回池');
  const rej = J(g, `GAME.mut.scfinance.trustMemberLeave('张三')`);
  expect(rej.ok).toBe(false);
  expect(rej.reason).toContain('还在职');
  expect(J(g, 'scfinanceOverview()').trust.memberCount).toBe(3);
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(e => e.name !== '王五')`);
  html = ev(g, 'scfinanceHTML()');
  expect(html).toContain("scfTrustMemberLeaveUI('王五')");
  expect(html).toContain('往后分红只分给还在职的人'); // 因果明说
  const r = J(g, `scfTrustMemberLeaveUI('王五')`);
  expect(r.ok).toBe(true);
  const t = J(g, 'scfinanceOverview()').trust;
  expect(t.memberCount).toBe(2);
  expect(t.unallocatedUnits).toBe(100);
  ev(g, 'GAME.state.employees.list = []');
  const rej2 = J(g, `GAME.mut.scfinance.trustMemberLeave('李四')`);
  expect(rej2.ok).toBe(false);
  expect(rej2.reason).toContain('对不上');
  expect(J(g, 'scfinanceOverview()').trust.memberCount).toBe(2);
});

test('配送手动口：白名单只认超时、真超预计才受理，处置台超时行有升级钮', () => {
  const g = createGame();
  load(g, 'sim.js'); load(g, 'delivery.js'); load(g, 'delivery-center.js');
  ev(g, 'delivSetSeed(7); delivState(); seedAppr();');
  ev(g, 'GAME.state.delivery.orders = []; GAME.state.delivery.ledger = []; GAME.state.money.cash = 100000;');
  const R = ev(g, `GAME.state.delivery.riders.find(r => r.provider === 'self')`);
  const mk = (id, elapsed, etaMin, extra) => {
    const now = ev(g, 'delivNowAbs()');
    ev(g, `GAME.state.delivery.orders.push({
      id: '${id}', storeId: ${R.storeId}, city: '${R.city}', type: 'delivery',
      amount: 40, fee: 8, distKm: 2, etaMin: ${etaMin}, state: 'delivering',
      riderId: '${R.id}', provider: 'self', address: { district: '天河区' },
      timeline: { placed: ${now - elapsed}, accepted: null, cooked: null,
        dispatched: null, picked: null, delivering: null, signed: null },
      cost: { fee: 8, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 },
      rating: null, anomaly: null, _t: 10, _cookMin: 10, _timeoutFlag: false, _escalated: 0
      ${extra || ''} })`);
  };
  mk('D-normal', 20, 40);
  mk('D-late', 45, 40);
  mk('D-auto', 55, 40, ', _timeoutFlag: true');
  // 非超时类型手动口不受理（不造异常），没超预计也不受理
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('D-late', 'rider_late')`)).toBe(false);
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('D-late', 'lost')`)).toBe(false);
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('D-normal', 'timeout')`)).toBe(false);
  expect(ev(g, `GAME.state.delivery.orders.find(o => o.id === 'D-normal').cost.compensation`)).toBe(0);
  // 处置台：只有已超预计、还没自动超时的行有升级钮
  const btnsLate = ev(g, `dlvDeskButtonsHTML(GAME.state.delivery.orders.find(o => o.id === 'D-late'))`);
  expect(btnsLate).toContain('data-desk-escalate="D-late"');
  expect(btnsLate).toContain('升级处理 · 补偿顾客 ¥10');
  expect(btnsLate).toContain('签收评分少扣一分');
  expect(ev(g, `dlvDeskButtonsHTML(GAME.state.delivery.orders.find(o => o.id === 'D-normal'))`))
    .not.toContain('data-desk-escalate');
  expect(ev(g, `dlvDeskButtonsHTML(GAME.state.delivery.orders.find(o => o.id === 'D-auto'))`))
    .not.toContain('data-desk-escalate');
  expect(ev(g, 'dlvDeskHTML()')).toContain('提前认账补顾客 ¥10');
  // 点钮走绑定：真升级、回话明说因果
  let clicked = null;
  const btn = { dataset: { deskEscalate: 'D-late' },
    addEventListener(t, fn) { if (t === 'click') clicked = fn; } };
  const root = { querySelectorAll: sel => sel === '[data-desk-escalate]' ? [btn] : [],
    querySelector: () => null };
  put(g, '__root', root);
  let rerendered = 0; put(g, '__rerender', () => { rerendered++; });
  ev(g, 'dlvDeskBind(__root, __rerender)');
  clicked();
  expect(rerendered).toBe(1);
  expect(ev(g, 'dlvDeskMsg')).toContain('提前认账升级处理');
  expect(ev(g, `GAME.state.delivery.orders.find(o => o.id === 'D-late').cost.compensation`)).toBe(10);
  expect(ev(g, `GAME.state.delivery.orders.find(o => o.id === 'D-late')._timeoutManualEarly`)).toBe(true);
  // 只记一次：再点不动、不重复赔
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('D-late', 'timeout')`)).toBe(false);
  expect(ev(g, `GAME.state.delivery.orders.find(o => o.id === 'D-late').cost.compensation`)).toBe(10);
});

test('因果：提前认账签收评分少扣一分、补偿只一笔；自动超时照扣两分', () => {
  const g = createGame();
  load(g, 'sim.js'); load(g, 'delivery.js'); load(g, 'delivery-center.js');
  ev(g, 'delivSetSeed(7); delivState(); seedAppr();');
  ev(g, 'GAME.state.delivery.orders = []; GAME.state.delivery.ledger = []; GAME.state.money.cash = 100000;');
  const R = ev(g, `GAME.state.delivery.riders.find(r => r.provider === 'self')`);
  const mk = (id, elapsed) => {
    const now = ev(g, 'delivNowAbs()');
    ev(g, `GAME.state.delivery.orders.push({
      id: '${id}', storeId: ${R.storeId}, city: '${R.city}', type: 'delivery',
      amount: 40, fee: 8, distKm: 2, etaMin: 40, state: 'delivering',
      riderId: null, provider: 'self', address: { district: '天河区' },
      timeline: { placed: ${now - elapsed}, accepted: null, cooked: null,
        dispatched: null, picked: null, delivering: null, signed: null },
      cost: { fee: 8, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 },
      rating: null, anomaly: null, _t: 1, _cookMin: 10, _timeoutFlag: false, _escalated: 0 })`);
  };
  mk('D-early', 45);  // 超预计 5 分钟，自动线（+10）之前亲手认账
  mk('D-auto2', 45);  // 同样迟到，等自动超时处理
  mk('D-late-manual', 55); // 已过自动线才手动：不算提前
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('D-early', 'timeout')`)).toBe(true);
  ev(g, `GAME.state.delivery.orders.find(o => o.id === 'D-auto2') && _delivAnomaly(GAME.state.delivery.orders.find(o => o.id === 'D-auto2'), 'timeout')`);
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('D-late-manual', 'timeout')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.orders.find(o => o.id === 'D-late-manual')._timeoutManualEarly`)).toBeUndefined();
  const cash0 = cash(g);
  ev(g, `delivSignOrder('D-early'); delivSignOrder('D-auto2'); delivSignOrder('D-late-manual');`);
  const o = id => ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')`);
  expect(o('D-early').rating).toBe(4);       // 只扣迟到一分
  expect(o('D-auto2').rating).toBe(3);       // 迟到 + 异常两分
  expect(o('D-late-manual').rating).toBe(3); // 过了自动线没好处
  for (const id of ['D-early', 'D-auto2', 'D-late-manual']) {
    expect(o(id).cost.compensation).toBe(10); // 单一出口，只记一笔
  }
  expect(cash(g) - cash0).toBe(3 * (40 + 8 - 10)); // 现金精确对账
});

test('理赔补登记绑真实出事：对不上/超损失/不在保期/险种错全拒绝，行内补报真赔', () => {
  const g = riskGame();
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined(); // 开局零变化
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');`);
  seedIncident(g, 'INC-1', 214, 105000, 13000);
  seedIncident(g, 'INC-OLD', 100, 50000, 9000); // 出事在投保之前
  const ov = J(g, 'riskmgmtOverview()');
  const inc = ov.incidents.find(x => x.id === 'INC-1');
  expect(inc.missingClaims.map(m => m.kind)).toEqual(['property', 'interruption']);
  expect(inc.text).not.toContain('聚合店'); // 旧正文上屏换店里话
  expect(inc.text).toContain('没逐店记账的店');
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('按这笔损失报财产险 · ¥105,000');
  expect(html).toContain('按这笔损失报营业中断险 · ¥13,000');
  expect(html).toContain("riskFileClaimUI('property','INC-1-property',105000,'火灾')");
  expect(html).not.toContain('聚合店');
  expect(html).not.toContain('详细店');
  // 防套保四道
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'EV-FAKE', 105000, '火灾')`).reason)
    .toContain('对不上');
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-1-property', 999999, '火灾')`).reason)
    .toContain('超过了出事记录里的真实损失');
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('interruption', 'INC-1-property', 105000, '停业')`).ok)
    .toBe(false);
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-OLD-property', 50000, '火灾')`).reason)
    .toContain('不在财产险保期内');
  expect(J(g, 'riskmgmtOverview()').claims.length).toBe(0); // 拒绝零登记
  // 行内补报：财产笔走 UI 包装，停业笔直调；待审占保额、审核后真进账
  const cash0 = cash(g);
  const r1 = J(g, `riskFileClaimUI('property', 'INC-1-property', 105000, '火灾')`);
  expect(r1.ok).toBe(true);
  expect(r1.payoutYuan).toBe(100000); // 105000 − 免赔 5000
  const r2 = J(g, `GAME.mut.riskmgmt.fileClaim('interruption', 'INC-1-interruption', 13000, '停业')`);
  expect(r2.ok).toBe(true);
  expect(r2.payoutYuan).toBe(10000); // 13000 − 免赔 3000
  expect(cash(g)).toBe(cash0); // 待审不进账
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-1-property', 105000, '火灾')`).reason)
    .toContain('不能赔两遍');
  expect(J(g, 'riskmgmtOverview()').incidents.find(x => x.id === 'INC-1').missingClaims)
    .toEqual([]);
  ev(g, 'GAME.state.time.day = 221; riskmgmtV255Tick(221);');
  expect(cash(g)).toBe(cash0 + 110000);
});

test('文案：保险卡与集团合并账说店里话，不再有聚合/详细/双计/不另算上屏', () => {
  const g = riskGame();
  const html = ev(g, 'riskmgmtHTML()');
  for (const w of ['聚合店', '详细店', '双计', '不另算']) expect(html).not.toContain(w);
  expect(html).toContain('没逐店记日营收账的店，保费先对照同城逐店记账门店的真实日营收估算分档');
  const g2 = createGame();
  load(g2, 'groupfin.js');
  const note = J(g2, 'groupfinOverview()').consolidated.monthNote;
  expect(note).not.toContain('双计');
  const gf = src('groupfin.js');
  expect(gf).not.toContain('合并现金里不另算');
  expect(gf).not.toContain('再加一遍就是双计。');
  expect(gf).toContain('下面每家子公司的本月单列只是拆开看这笔钱，不再加一遍');
  // 新增钮文案无架构词
  const added = src('capops.js') + src('scfinance.js') + src('delivery-center.js') + src('riskmgmt.js');
  for (const phrase of ['补办离职回购', '办理离职回池', '升级处理 · 补偿顾客 ¥10', '按这笔损失报']) {
    expect(added).toContain(phrase);
  }
});

test('UI：长表表头粘住 + 行高亮只注入一次，减少动态静止', () => {
  function fakeEl(tag) {
    const el = { tagName: (tag || 'div').toUpperCase(), id: '', className: '',
      textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
      dataset: {}, attrs: {}, _cls: new Set(), _listeners: {},
      appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
      removeChild(c) { el.children = el.children.filter(x => x !== c); return c; },
      remove() {}, click() {}, focus() {}, blur() {}, scrollTo() {}, scrollIntoView() {},
      querySelector: () => null, querySelectorAll: () => [],
      addEventListener(t, fn) { (el._listeners[t] = el._listeners[t] || []).push(fn); },
      removeEventListener() {},
      setAttribute(k, v) { el.attrs[k] = v; },
      getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
      removeAttribute(k) { delete el.attrs[k]; },
      dispatchEvent() { return true; } };
    el.classList = { add: (...cs) => cs.forEach(c => el._cls.add(c)),
      remove: (...cs) => cs.forEach(c => el._cls.delete(c)),
      contains: c => el._cls.has(c), toggle() {} };
    return el;
  }
  const head = fakeEl('head'), body = fakeEl('body');
  const byId = {};
  const document = { readyState: 'complete', head, body,
    documentElement: fakeEl('html'), activeElement: null, scrollingElement: null,
    createElement: t => fakeEl(t),
    getElementById: id => byId[id] || head.children.find(c => c.id === id) || null,
    querySelector: () => null, querySelectorAll: () => [],
    contains: () => false, addEventListener() {}, removeEventListener() {} };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = { console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: () => ({ matches: false }) };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(src('immersion-ui.js'), ctx, { filename: 'immersion-ui.js' });
  const styles = head.children.filter(c => c.id === 'uiTableStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('table.pl th{position:sticky;top:0');
  expect(css).toContain('table.pl tr:hover td');
  expect(css).toContain('table.pl tr:focus-within td');
  expect(css).toContain('@media (prefers-reduced-motion:reduce){table.pl tr{transition:none}}');
  expect(runInContext('uiInstallTableHead()', ctx)).toBe(false); // 重复注入不叠
  expect(head.children.filter(c => c.id === 'uiTableStyle').length).toBe(1);
  // 新块在 v2.80 块之前，旧切片断言不受影响；新增全局无重名
  const imm = src('immersion-ui.js');
  expect(imm.indexOf('v2.81 界面手感')).toBeLessThan(imm.indexOf('v2.80 界面手感'));
  expect(imm.match(/function uiInstallTableHead/g).length).toBe(1);
});
