/* v2.80 企业团餐包场预订深测（代码组 C）：半场/整店两档、后天办、
 * 预检只读、现金不足整笔拒绝零副作用、预订真扣备菜钱、团餐款次日
 * 到账只结一次；因果咬合——包场那天占座压散客（只乘来客系数一处、
 * 有下限）、店里人忙满意度承压、办完口碑看店里状态好坏（好则涨、
 * 差则跌、封顶）；14 天冷却、全公司在订至多 4 单、与店庆/施工互斥、
 * 旧档自愈防串档、开局零变化、详情卡按钮与绑定。
 * 加载方式同 v279：harness 建局后 vm 加载 storeops.js。 */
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
/* 五家详细店：座位 80/60/50/40/40，健康 74/92/88/86/84 */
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
    { id: 5, name: '行无疆·杭州1店', city: '杭州', mgr: '胡文斌', area: 140, seats: 40,
      health: 84, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4100 },
  ];`);
}
function seedCrew(g) {
  ev(g, `GAME.state.sim2.emp3 = { staff: { 1: [
    { id: 'e1', role: 'manager', satisfaction: 72 },
    { id: 'e2', role: 'server', satisfaction: 70 },
  ], 2: [ { id: 'e4', role: 'server', satisfaction: 75 } ] } };`);
}
function richGame() {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.mut.money.earn(1000000, "团餐深测注资")');
  return g;
}

test('定案数值：两档占座/备菜钱/团餐款、后天办、散客受压与注册入口', () => {
  const g = richGame();
  // 80 座半场：占 32 座，备菜 1000+80×20=2600→3000，团餐款 32×168=5376
  let p = ev(g, "storeBanquetPlan(1, 'half')");
  expect(p.ok).toBe(true); expect(p.cost).toBe(3000); expect(p.guests).toBe(32);
  expect(p.occupySeats).toBe(32); expect(p.occupyPct).toBe(40);
  expect(p.revenue).toBe(5376); expect(p.eventDay).toBe(216); expect(p.settleDay).toBe(217);
  expect(p.walkin).toBe(0.92); expect(p.walkinPct).toBe(8); expect(p.satDrop).toBe(0.6);
  // 80 座整店：占 60 座，备菜 2500+80×40=5700→6000，团餐款 60×188=11280
  p = ev(g, "storeBanquetPlan(1, 'full')");
  expect(p.cost).toBe(6000); expect(p.guests).toBe(60); expect(p.revenue).toBe(11280);
  expect(p.walkin).toBe(0.82); expect(p.walkinPct).toBe(18); expect(p.satDrop).toBe(1);
  // 60 座半场：占 24 座，备菜 2200→2500，团餐款 24×168=4032（店越大单越大）
  p = ev(g, "storeBanquetPlan(2, 'half')");
  expect(p.cost).toBe(2500); expect(p.guests).toBe(24); expect(p.revenue).toBe(4032);
  expect(ev(g, 'STOREOPS_PARAMS.banquetCooldownDays')).toBe(14);
  expect(ev(g, 'STOREOPS_PARAMS.banquetMaxActive')).toBe(4);
  expect(ev(g, 'typeof GAME.mut.storeops.banquetPlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.storeops.bookBanquet')).toBe('function');
  expect(ev(g, 'storeBanquetPlan(1).ok')).toBe(false);
  expect(ev(g, "storeBanquetPlan(1, 'huge').ok")).toBe(false);
});

test('预检只读 + 开局零变化：没订团餐时来客系数恒 1，预检/详情都不建档不动钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const storesBefore = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  for (let i = 0; i < 5; i++) {
    expect(ev(g, `storeOpsTrafficFactor(GAME.state.stores.list[${i}], 216)`)).toBe(1);
  }
  ev(g, "storeBanquetPlan(1, 'full'); storeBanquetPlan(2, 'half');");
  ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(storesBefore);
});

test('现金不足：整笔拒绝零副作用，原因写清余额与所需', () => {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.state.money.cash = 5000');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const r = ev(g, "storeBanquetStart(1, 'full')"); // 备菜要 ¥6,000
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥5,000'); expect(r.reason).toContain('¥6,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(5000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)')).toBe(1);
});

test('订成：真扣备菜钱、包场那天散客受压只乘一处、团餐款次日到账只结一次', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "GAME.mut.storeops.bookBanquet(1, 'full')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('订下团餐包场');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  // 只有包场那天（216）散客 ×0.82，前后天与别家店不受影响
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 215)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)')).toBe(0.82);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 217)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 216)')).toBe(1);
  // 连点/换档再订都被拦，不重复扣
  expect(ev(g, "storeBanquetStart(1, 'full').ok")).toBe(false);
  expect(ev(g, "storeBanquetStart(1, 'half').reason")).toContain('已订了团餐');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  // 包场当天推进：还没结款；次日推进团餐款到账、进历史
  ev(g, 'storeOpsDayTick(216)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  ev(g, 'storeOpsDayTick(217)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000 + 11280);
  expect(ev(g, 'Object.keys(GAME.state.storeops.banquet.active).length')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.banquet.history.length')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.banquet.history[0].status')).toBe('已办完');
  expect(ev(g, 'GAME.state.storeops.banquet.history[0].revenue')).toBe(11280);
  // 重复推进不重复到账
  ev(g, 'storeOpsDayTick(217); storeOpsDayTick(230);');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000 + 11280);
  expect(ev(g, 'GAME.state.storeops.banquet.history.length')).toBe(1);
});

test('因果一：包场那天店员满意度承压一次（跳天补齐不重复），别家店不动', () => {
  const g = richGame();
  ev(g, "storeBanquetStart(1, 'full')"); // 整店包场每人 -1.0
  // 预订当天与前一天都不扣，包场那天才忙
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([72, 70]);
  ev(g, 'storeOpsDayTick(215)');
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(72);
  ev(g, 'storeOpsDayTick(216)');
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71, 69]);
  ev(g, 'storeOpsDayTick(216); storeOpsDayTick(220);'); // 重复/跳天不重复扣
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71, 69]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].satisfaction')).toBe(75);
});

test('因果二：办完口碑看店里状态——状态好涨、状态差跌、封顶 ±1、不重复结算', () => {
  const g = richGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  // 广州1店健康 92，整店包场：口碑 +(92-75)/25=0.68
  ev(g, "storeBanquetStart(2, 'full')");
  ev(g, 'storeOpsDayTick(217)');
  const pend = ev(g, "custState().pending.filter(p => p.kind === 'banquet')");
  expect(pend.length).toBe(4);
  pend.forEach(p => expect(p.delta).toBe(0.68));
  expect(ev(g, 'GAME.state.storeops.banquet.history[0].repDelta')).toBe(0.68);
  ev(g, 'storeOpsDayTick(230)');
  expect(ev(g, "custState().pending.filter(p => p.kind === 'banquet').length")).toBe(4);

  // 店里状态差还接大单：健康 50 整店包场口碑 -1（封顶），半场只跌一半多
  const h = richGame();
  runInContext(CUST_SRC, h, { filename: 'customers.js' });
  ev(h, 'custState()');
  ev(h, 'GAME.state.stores.list[0].health = 50; GAME.state.stores.list[3].health = 50;');
  ev(h, "storeBanquetStart(1, 'full'); storeBanquetStart(4, 'half');");
  ev(h, 'storeOpsDayTick(217)');
  const hist = ev(h, 'GAME.state.storeops.banquet.history');
  expect(hist.find(x => x.storeId === 1).repDelta).toBe(-1);
  expect(hist.find(x => x.storeId === 4).repDelta).toBe(-0.6);
  const pendH = ev(h, "custState().pending.filter(p => p.kind === 'banquet')");
  expect(pendH.length).toBe(8);
  // 预检就把口碑风险摆明处
  const p = ev(h, "storeBanquetPlan(2, 'full')");
  expect(p.repEst).toBe(0.68);
});

test('14 天冷却：订过不满 14 天不能再订（按预订日算），满 14 天可以', () => {
  const g = richGame();
  ev(g, "storeBanquetStart(2, 'half')"); // 第 214 天预订
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 217 已办完结款
  let p = ev(g, "storeBanquetPlan(2, 'half')");
  expect(p.ok).toBe(false); expect(p.cooldownLeft).toBe(11);
  expect(p.reason).toContain('刚接过团餐');
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, "storeBanquetStart(2, 'full').ok")).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  ev(g, 'GAME.mut.time.advanceDays(10)'); // 距预订 13 天
  expect(ev(g, "storeBanquetPlan(2, 'half').ok")).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(1)'); // 距预订 14 天
  p = ev(g, "storeBanquetPlan(2, 'half')");
  expect(p.ok).toBe(true); expect(p.cooldownLeft).toBe(0);
});

test('全公司在订上限：4 单在订时第 5 家被拦（零副作用），办完后可订', () => {
  const g = richGame();
  ev(g, "storeBanquetStart(1, 'half'); storeBanquetStart(2, 'half');" +
    "storeBanquetStart(3, 'half'); storeBanquetStart(4, 'half');");
  const cash0 = ev(g, 'GAME.sel.cash()');
  const p = ev(g, "storeBanquetPlan(5, 'half')");
  expect(p.ok).toBe(false); expect(p.activeCount).toBe(4);
  expect(p.reason).toContain('同时至多订 4 单');
  expect(ev(g, "storeBanquetStart(5, 'full').ok")).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 四单都办完结款
  expect(ev(g, "storeBanquetPlan(5, 'half').ok")).toBe(true);
});

test('施工/停业/店庆撞期都接不了团餐；订了团餐也不能再撞店庆', () => {
  const g = richGame();
  ev(g, "GAME.state.stores.list[0].status = '停业整顿'");
  expect(ev(g, "storeBanquetPlan(1, 'half').ok")).toBe(false);
  ev(g, 'storeRenoStart(2)');
  const p2 = ev(g, "storeBanquetPlan(2, 'half')");
  expect(p2.ok).toBe(false); expect(p2.reason).toContain('正施工');
  // 店庆 214–216，团餐包场日 216 正撞上
  ev(g, "storeAnnivStart(3, 'simple')");
  const p3 = ev(g, "storeBanquetPlan(3, 'half')");
  expect(p3.ok).toBe(false); expect(p3.reason).toContain('店庆');
  // 反过来：先订团餐（包场日 216），再办店庆（214–216）也撞
  ev(g, "storeBanquetStart(4, 'half')");
  const p4 = ev(g, "storeAnnivPlan(4, 'simple')");
  expect(p4.ok).toBe(false); expect(p4.reason).toContain('团餐');
});

test('旧档自愈：无 banquet 字段照常订；坏字段洗净、防串档、历史有界，restore 不洗在订状态', () => {
  const g = richGame();
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(() => ev(g, 'storeOpsRestore()')).not.toThrow();
  expect(ev(g, 'GAME.state.storeops.banquet')).toBeFalsy();
  ev(g, "storeBanquetStart(1, 'full')");
  const raw = ev(g, 'JSON.stringify(GAME.state.storeops)');
  const b = richGame();
  put(b, '__raw', raw);
  ev(b, 'GAME.state.storeops = JSON.parse(__raw); storeOpsRestore();');
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)')).toBe(0.82);
  expect(ev(b, "storeBanquetPlan(1, 'half').ok")).toBe(false);
  // 坏字段 + 串档 + 超界历史：散客系数洗回下限内，坏单清掉
  ev(b, `GAME.state.storeops.banquet = { seq: 'x', active: {
      '1': { storeId: 1, tier: 'full', bookDay: 214, eventDay: 216, walkin: 0.1, revenue: 11280, cost: 6000 },
      '99': { storeId: 99, tier: 'half', bookDay: 214, eventDay: 216, walkin: 0.92 },
      '2': { storeId: 2, tier: 'nope', bookDay: 214, eventDay: 216 },
      '3': 'junk',
    }, lastBook: { '1': 214, '99': 214, '2': 'x' },
    history: Array.from({ length: 80 }, (_, i) => ({ id: i })) };`);
  ev(b, 'storeOpsRestore()');
  expect(ev(b, 'Object.keys(GAME.state.storeops.banquet.active)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.banquet.active[1].walkin')).toBe(0.8); // 下限封顶
  expect(ev(b, 'Object.keys(GAME.state.storeops.banquet.lastBook)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.banquet.history.length')).toBe(60);
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)')).toBe(0.8);
  ev(b, 'GAME.state.storeops.banquet = 42; storeOpsRestore();');
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)')).toBe(1);
});

test('详情卡：团餐一节文案与两档按钮 id、备菜钱与团餐款摆明处；订着时显示包场日', () => {
  const g = richGame();
  let html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('接一单企业团餐');
  expect(html).toContain('id="sdBanquetHalfBtn"');
  expect(html).toContain('id="sdBanquetFullBtn"');
  expect(html).toContain('半场包场 · 备菜花 ¥3,000');
  expect(html).toContain('整店包场 · 备菜花 ¥6,000');
  expect(html).toContain('散客预计少约 8%');
  expect(html).toContain('散客预计少约 18%');
  expect(html).toContain('占座');
  expect(html).toContain('min-height:44px');
  ev(g, "storeBanquetStart(1, 'full')");
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('团餐已订下');
  expect(html).toContain('占 60 个座位');
});

test('详情卡绑定：confirm 写清备菜钱/团餐款/占座压散客/口碑，订成回话保留；失败红字不扣钱', () => {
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
  ev(g, '__d.root.querySelector("#sdBanquetFullBtn")._fn()');
  const ct = ev(g, 'window.__confirmText');
  expect(ct).toContain('团餐包场（整店包场）');
  expect(ct).toContain('¥6,000'); expect(ct).toContain('¥11,280');
  expect(ct).toContain('占 60 个座位');
  expect(ct).toContain('散客预计少约 18%');
  expect(ct).toContain('口碑');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  expect(rerenders).toBe(1);
  expect(ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])')).toContain('订下团餐包场');
  ev(g, '__d.root.querySelector("#sdBanquetHalfBtn")._fn()');
  const msgEl = ev(g, '__d.root.querySelector("#sdOpsMsg")');
  expect(msgEl.textContent).toContain('已订了团餐');
  expect(msgEl.style.color).toBe('#FF9D9D');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
});
