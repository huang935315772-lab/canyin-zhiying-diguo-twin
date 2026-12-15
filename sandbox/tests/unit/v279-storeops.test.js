/* v2.79 门店店庆日深测（代码组 C）：两档报价、预检只读、现金不足整笔
 * 拒绝零副作用、办成真扣钱+来客系数生效+到期回落、员工满意度承压
 * （emp3 个体分同一口径）、办完按真实营收涨幅给口碑回馈（封顶/不硬涨/
 * 不重复结算）、90 天冷却、全公司同时至多 3 家、旧档自愈防串档、
 * 开局零变化、详情卡按钮与绑定。
 * 加载方式同 v220：harness 建局后 vm 加载 storeops.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  return g;
}
/* 四家详细店：座位 80/60/50/40，营收 6200/5800/5000/4200 */
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', mgr: '赵明轩', area: 260, seats: 80,
      health: 74, rating: 4.3, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', mgr: '马俊杰', area: 180, seats: 60,
      health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
    { id: 3, name: '行无疆·北京1店', city: '北京', mgr: '何丽娜', area: 160, seats: 50,
      health: 88, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', mgr: '朱晓燕', area: 140, seats: 40,
      health: 86, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4200 },
  ];`);
}
/* 店员满意度种子（emp3 在岗名单同一口径）：上海1店 3 人 */
function seedCrew(g) {
  ev(g, `GAME.state.sim2.emp3 = { staff: { 1: [
    { id: 'e1', role: 'manager', satisfaction: 72 },
    { id: 'e2', role: 'server', satisfaction: 70 },
    { id: 'e3', role: 'chef', satisfaction: 68 },
  ], 2: [ { id: 'e4', role: 'server', satisfaction: 75 } ] } };`);
}
function richGame() {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.mut.money.earn(1000000, "店庆深测注资")');
  return g;
}

test('定案数值：两档按座位报价（取整 ¥500）、3 天、来客 +4%/+8%、满意度承压与注册入口', () => {
  const g = richGame();
  // 80 座：简单办 3000+80×30=5400→5500；热闹办 9000+80×60=13800→14000
  let p = ev(g, "storeAnnivPlan(1, 'simple')");
  expect(p.ok).toBe(true); expect(p.cost).toBe(5500); expect(p.days).toBe(3);
  expect(p.startDay).toBe(214); expect(p.endDay).toBe(216);
  expect(p.traffic).toBe(1.04); expect(p.trafficPct).toBe(4);
  expect(p.satDropTotal).toBe(1.5); expect(p.crewCount).toBe(3);
  p = ev(g, "storeAnnivPlan(1, 'lively')");
  expect(p.cost).toBe(14000); expect(p.traffic).toBe(1.08); expect(p.trafficPct).toBe(8);
  expect(p.satDropTotal).toBe(2.4);
  // 60 座：简单办 4800→5000；热闹办 12600→13000（店越大花得越多）
  expect(ev(g, "storeAnnivPlan(2, 'simple').cost")).toBe(5000);
  expect(ev(g, "storeAnnivPlan(2, 'lively').cost")).toBe(13000);
  expect(ev(g, 'STOREOPS_PARAMS.annivCooldownDays')).toBe(90);
  expect(ev(g, 'STOREOPS_PARAMS.annivMaxConcurrent')).toBe(3);
  expect(ev(g, 'typeof GAME.mut.storeops.annivPlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.storeops.startAnniv')).toBe('function');
  // 没定档位办不了
  expect(ev(g, 'storeAnnivPlan(1).ok')).toBe(false);
  expect(ev(g, "storeAnnivPlan(1, 'huge').ok")).toBe(false);
});

test('预检只读 + 开局零变化：没办店庆时来客系数恒 1，预检/详情/算系数都不建档不动钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const storesBefore = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const crewBefore = ev(g, 'JSON.stringify(GAME.state.sim2.emp3)');
  for (const id of [1, 2, 3, 4]) {
    expect(ev(g, `storeOpsTrafficFactor(GAME.state.stores.list[${id - 1}])`)).toBe(1);
  }
  ev(g, "storeAnnivPlan(1, 'lively'); storeAnnivPlan(2, 'simple');");
  ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy(); // 不替店庆建档
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(storesBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.sim2.emp3)')).toBe(crewBefore);
});

test('现金不足：整笔拒绝零副作用（现金/门店/满意度/台账全不动），原因写清余额与所需', () => {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.state.money.cash = 10000');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const r = ev(g, "storeAnnivStart(1, 'lively')"); // 要 ¥14,000
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥10,000'); expect(r.reason).toContain('¥14,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(10000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy(); // 失败不种台账
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(72);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
});

test('办成：真扣钱、3 天来客 ×1.08 只乘这一处、到期自动回落、重复办被拦不重复扣', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "GAME.mut.storeops.startAnniv(1, 'lively')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('办起店庆了');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 14000);
  // 热闹日子 214–216 系数 1.08，217 起回落；别家店不受影响
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.08);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)')).toBe(1.08);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 217)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 214)')).toBe(1);
  // 连点/换档再办都被拦，不重复扣
  expect(ev(g, "storeAnnivStart(1, 'lively').ok")).toBe(false);
  expect(ev(g, "storeAnnivStart(1, 'simple').reason")).toContain('正办着店庆');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 14000);
  // 推进过收场日：记录进历史、在办摘下、系数回落
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 第 217 天
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  expect(ev(g, 'Object.keys(GAME.state.storeops.anniv.active).length')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.anniv.history.length')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.anniv.history[0].status')).toBe('已办完');
});

test('因果一：店庆期间店员满意度按天承压（开办当天先扣、跳天补齐封顶），别家店不动', () => {
  const g = richGame();
  ev(g, "storeAnnivStart(1, 'lively')"); // 每人每天 -0.8，共 3 天
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71.2, 69.2, 67.2]);
  ev(g, 'GAME.mut.time.advanceDays(1)'); // 第 215 天
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([70.4, 68.4, 66.4]);
  ev(g, 'storeOpsDayTick(215)'); // 同日重复 tick 不重复扣
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(70.4);
  ev(g, 'GAME.mut.time.advanceDays(5)'); // 跳过收场：只补齐剩余 1 天，总承压封顶 2.4
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([69.6, 67.6, 65.6]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].satisfaction')).toBe(75); // 别家店不动
});

test('因果二：办完按真实营收涨幅给口碑回馈（入队四层、封顶 +2、不重复结算）；生意没起来不硬涨', () => {
  const g = richGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  ev(g, "storeAnnivStart(1, 'lively')"); // 基线营收 6200
  // 热闹日子营收涨到 6820（+10%）：口碑 +10%×12=1.2 分
  ev(g, 'GAME.state.stores.list[0].revenue = 6820');
  // 直跑收场日的日推进看冲击入队（advanceDays 跳天时 customers 会同轮摊开消费，同 v220）
  ev(g, 'storeOpsDayTick(217)');
  const pend = ev(g, "custState().pending.filter(p => p.kind === 'anniv')");
  expect(pend.length).toBe(4); // 四层客人同分
  pend.forEach(p => expect(p.delta).toBe(1.2));
  expect(ev(g, 'GAME.state.storeops.anniv.history[0].repDelta')).toBe(1.2);
  expect(ev(g, 'GAME.state.storeops.anniv.history[0].avgRev')).toBe(6820);
  // 重复 tick 不重复涨口碑
  ev(g, 'storeOpsDayTick(217); storeOpsDayTick(230);');
  expect(ev(g, "custState().pending.filter(p => p.kind === 'anniv').length")).toBe(4);
  expect(ev(g, 'GAME.state.storeops.anniv.history.length')).toBe(1);

  // 营收暴涨也封顶 +2；营收没涨则 0 分不入队
  const h = richGame();
  runInContext(CUST_SRC, h, { filename: 'customers.js' });
  ev(h, 'custState()');
  ev(h, "storeAnnivStart(1, 'simple'); storeAnnivStart(2, 'simple');");
  ev(h, 'GAME.state.stores.list[0].revenue = 20000'); // 暴涨
  ev(h, 'GAME.state.stores.list[1].revenue = 5000');  // 比基线 5800 还低
  ev(h, 'storeOpsDayTick(217)');
  const hist = ev(h, 'GAME.state.storeops.anniv.history');
  expect(hist.find(x => x.storeId === 1).repDelta).toBe(2); // 封顶
  expect(hist.find(x => x.storeId === 2).repDelta).toBe(0); // 不硬涨
  const pendH = ev(h, "custState().pending.filter(p => p.kind === 'anniv')");
  expect(pendH.length).toBe(4);
  pendH.forEach(p => { expect(p.storeId).toBe(1); expect(p.delta).toBe(2); });
});

test('90 天冷却：办完不满 90 天不能再办（按开办日算），满 90 天可以', () => {
  const g = richGame();
  ev(g, "storeAnnivStart(2, 'simple')"); // 第 214 天开办
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 217 办完
  let p = ev(g, "storeAnnivPlan(2, 'simple')");
  expect(p.ok).toBe(false); expect(p.cooldownLeft).toBe(87);
  expect(p.reason).toContain('刚办过店庆');
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, "storeAnnivStart(2, 'lively').ok")).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  ev(g, 'GAME.mut.time.advanceDays(86)'); // 距开办 89 天
  expect(ev(g, "storeAnnivPlan(2, 'simple').ok")).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(1)'); // 距开办 90 天
  p = ev(g, "storeAnnivPlan(2, 'simple')");
  expect(p.ok).toBe(true); expect(p.cooldownLeft).toBe(0);
});

test('全公司同时上限：3 家在办时第 4 家被拦（零副作用），一家热闹完后可办', () => {
  const g = richGame();
  ev(g, "storeAnnivStart(1, 'simple'); storeAnnivStart(2, 'simple'); storeAnnivStart(3, 'simple');");
  const cash0 = ev(g, 'GAME.sel.cash()');
  const p = ev(g, "storeAnnivPlan(4, 'simple')");
  expect(p.ok).toBe(false); expect(p.activeCount).toBe(3);
  expect(p.reason).toContain('同时至多办 3 家');
  expect(ev(g, "storeAnnivStart(4, 'lively').ok")).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[3])')).toBe(1);
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 三家都热闹完
  expect(ev(g, "storeAnnivPlan(4, 'simple').ok")).toBe(true);
});

test('施工/停业的店办不了店庆', () => {
  const g = richGame();
  ev(g, "GAME.state.stores.list[0].status = '停业整顿'");
  expect(ev(g, "storeAnnivPlan(1, 'simple').ok")).toBe(false);
  ev(g, 'storeRenoStart(2)'); // 广州1店装修中
  const p = ev(g, "storeAnnivPlan(2, 'simple')");
  expect(p.ok).toBe(false); expect(p.reason).toContain('正施工');
});

test('旧档自愈：无 anniv 字段照常办；坏字段洗净、防串档、历史有界，restore 不洗在办状态', () => {
  const g = richGame();
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy(); // 旧档样子
  expect(() => ev(g, 'storeOpsRestore()')).not.toThrow();
  expect(ev(g, 'GAME.state.storeops.anniv')).toBeFalsy(); // 没办过不建
  ev(g, "storeAnnivStart(1, 'lively')");
  // 存档往返后 restore：在办状态保留，系数照常
  const raw = ev(g, 'JSON.stringify(GAME.state.storeops)');
  const b = richGame();
  put(b, '__raw', raw);
  ev(b, 'GAME.state.storeops = JSON.parse(__raw); storeOpsRestore();');
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(1.08);
  expect(ev(b, "storeAnnivPlan(1, 'simple').ok")).toBe(false); // 正办着
  // 坏字段 + 串档记录（不在门店表里的店）+ 超界历史
  ev(b, `GAME.state.storeops.anniv = { seq: 'x', active: {
      '1': { storeId: 1, tier: 'lively', startDay: 214, endDay: 216, traffic: 9 },
      '99': { storeId: 99, tier: 'simple', startDay: 214, endDay: 216, traffic: 1.04 },
      '2': { storeId: 2, tier: 'nope', startDay: 214, endDay: 216 },
      '3': 'junk',
    }, lastStart: { '1': 214, '99': 214, '2': 'x' },
    history: Array.from({ length: 80 }, (_, i) => ({ id: i })) };`);
  ev(b, 'storeOpsRestore()');
  expect(ev(b, 'Object.keys(GAME.state.storeops.anniv.active)')).toEqual(['1']); // 串档/坏档清掉
  expect(ev(b, 'GAME.state.storeops.anniv.active[1].traffic')).toBe(1.08); // 封顶洗净
  expect(ev(b, 'Object.keys(GAME.state.storeops.anniv.lastStart)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.anniv.history.length')).toBe(60); // 有界
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(1.08);
  // anniv 整个是坏类型也不崩
  ev(b, 'GAME.state.storeops.anniv = 42; storeOpsRestore();');
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
});

test('详情卡：店庆一节文案与两档按钮 id、价钱摆明处；办着时显示剩余天数', () => {
  const g = richGame();
  let html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('办个店庆');
  expect(html).toContain('id="sdAnnivSimpleBtn"');
  expect(html).toContain('id="sdAnnivLivelyBtn"');
  expect(html).toContain('简单办店庆 · 花 ¥5,500 · 热闹 3 天');
  expect(html).toContain('热闹办店庆 · 花 ¥14,000 · 热闹 3 天');
  expect(html).toContain('来客预计多约 4%');
  expect(html).toContain('满意度小幅承压');
  expect(html).toContain('min-height:44px');
  ev(g, "storeAnnivStart(1, 'lively')");
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('店庆正热闹着 · 还剩 3 天');
  expect(html).toContain('来客多约 8%');
});

test('详情卡绑定：confirm 写清花费/天数/来客/满意度/口碑，办成回话保留；预检失败红字不扣钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  put(g, '__mk', () => {
    const els = {};
    const mk = () => ({ textContent: '', value: '11', style: {}, _fn: null,
      addEventListener(evName, fn) { this._fn = fn; } });
    return { els, root: { querySelector: sel => (els[sel] = els[sel] || mk()) } };
  });
  ev(g, 'var __d = __mk(); window.confirm = function (t) { window.__confirmText = t; return true; };');
  let rerenders = 0;
  put(g, '__rerender', () => { rerenders++; });
  ev(g, 'storeOpsBindDetail(__d.root, GAME.state.stores.list[0], __rerender)');
  ev(g, '__d.root.querySelector("#sdAnnivLivelyBtn")._fn()');
  const ct = ev(g, 'window.__confirmText');
  expect(ct).toContain('办店庆（热闹办）');
  expect(ct).toContain('¥14,000'); expect(ct).toContain('热闹 3 天');
  expect(ct).toContain('来客预计多约 8%');
  expect(ct).toContain('满意度合计约降 2.4 分');
  expect(ct).toContain('口碑也不硬涨');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 14000);
  expect(rerenders).toBe(1);
  expect(ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])')).toContain('办起店庆了');
  // 再点简单办：正办着，红字不扣
  ev(g, '__d.root.querySelector("#sdAnnivSimpleBtn")._fn()');
  const msgEl = ev(g, '__d.root.querySelector("#sdOpsMsg")');
  expect(msgEl.textContent).toContain('正办着店庆');
  expect(msgEl.style.color).toBe('#FF9D9D');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 14000);
});
