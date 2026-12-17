/* v2.84 延长营业·宵夜档深测（代码组 B）：延到十一点/宵夜到
 * 凌晨一点两档、连开 7 天、夜班补贴与备料真扣、现金不足整笔
 * 拒绝零副作用；因果双向咬合——店员平均满意度低于 55 分时
 * 来客增益只兑现一半，开着的日子满意度承压+疲劳上升（跳天
 * 补齐不重复），收档按健康与店员状态给评分 ±0.1；来客只乘
 * storeOpsTrafficFactor 一处封顶 +6%；30 天冷却、全公司同时
 * 至多 3 家、与店庆/团餐/施工互斥、旧档自愈防串档、开局零
 * 变化、详情卡按钮与确认框取消零副作用。
 * 加载方式同 v280：harness 建局后 vm 加载 storeops.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  return g;
}
/* 五家详细店：座位 80/60/50/40/40，健康 92/88/86/84/74 */
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', mgr: '赵明轩', area: 260, seats: 80,
      health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', mgr: '马俊杰', area: 180, seats: 60,
      health: 88, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5800 },
    { id: 3, name: '行无疆·北京1店', city: '北京', mgr: '何丽娜', area: 160, seats: 50,
      health: 86, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', mgr: '朱晓燕', area: 140, seats: 40,
      health: 84, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4200 },
    { id: 5, name: '行无疆·杭州1店', city: '杭州', mgr: '胡文斌', area: 140, seats: 40,
      health: 74, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4100 },
  ];`);
}
function seedCrew(g) {
  ev(g, `GAME.state.sim2.emp3 = { staff: { 1: [
    { id: 'e1', role: 'manager', satisfaction: 72, fatigue: 30 },
    { id: 'e2', role: 'server', satisfaction: 70, fatigue: 40 },
  ], 2: [ { id: 'e4', role: 'server', satisfaction: 75, fatigue: 25 } ] } };`);
}
function richGame() {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.mut.money.earn(1000000, "晚档深测注资")');
  return g;
}

test('定案数值：两档花费/来客/熬夜代价、连开 7 天与注册入口', () => {
  const g = richGame();
  // 80 座延时：2000+80×25=4000，来客 +3%，满意度每天 -0.3、疲劳 +3
  let p = ev(g, "storeNightPlan(1, 'late')");
  expect(p.ok).toBe(true); expect(p.cost).toBe(4000); expect(p.days).toBe(7);
  expect(p.startDay).toBe(214); expect(p.endDay).toBe(220);
  expect(p.traffic).toBe(1.03); expect(p.trafficPct).toBe(3);
  expect(p.satDropTotal).toBe(2.1); expect(p.fatiguePerDay).toBe(3);
  expect(p.weak).toBe(false); expect(p.avgSat).toBe(71); expect(p.ratingEst).toBe(0.1);
  // 80 座宵夜：4500+80×45=8100→8500，来客 +6% 封顶
  p = ev(g, "storeNightPlan(1, 'night')");
  expect(p.cost).toBe(8500); expect(p.traffic).toBe(1.06); expect(p.trafficPct).toBe(6);
  expect(p.satDropTotal).toBe(3.5); expect(p.fatiguePerDay).toBe(5);
  // 60 座延时：2000+1500=3500（店越大花得越多）
  expect(ev(g, "storeNightPlan(2, 'late').cost")).toBe(3500);
  expect(ev(g, 'STOREOPS_PARAMS.nightCooldownDays')).toBe(30);
  expect(ev(g, 'STOREOPS_PARAMS.nightMaxConcurrent')).toBe(3);
  expect(ev(g, 'STOREOPS_PARAMS.nightTrafficCap')).toBe(1.06);
  expect(ev(g, 'typeof GAME.mut.storeops.nightPlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.storeops.startNight')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.storeNightPlan')).toBe('function');
  expect(ev(g, 'storeNightPlan(1).ok')).toBe(false);
  expect(ev(g, "storeNightPlan(1, 'huge').ok")).toBe(false);
  expect(ev(g, "storeNightPlan(1, '__proto__').ok")).toBe(false);
  expect(ev(g, "storeNightPlan(999, 'late').ok")).toBe(false);
});

test('预检只读 + 开局零变化：没开晚档时来客恒 1，预检/详情都不建档不动钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const storesBefore = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const crewBefore = ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)');
  for (let i = 0; i < 5; i++) {
    expect(ev(g, `storeOpsTrafficFactor(GAME.state.stores.list[${i}], 214)`)).toBe(1);
  }
  ev(g, "storeNightPlan(1, 'night'); storeNightPlan(2, 'late');");
  ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(storesBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)')).toBe(crewBefore);
});

test('现金不足：整笔拒绝零副作用，原因写清余额与所需', () => {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.state.money.cash = 8000');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const r = ev(g, "storeNightStart(1, 'night')"); // 宵夜档要 ¥8,500
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥8,000'); expect(r.reason).toContain('¥8,500');
  expect(ev(g, 'GAME.sel.cash()')).toBe(8000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(72);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
});

test('开成：真扣钱、7 天来客只乘一处、连点不重复收费、收档只结一次', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "GAME.mut.storeops.startNight(1, 'night')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('开起晚档了');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 8500);
  // 开着的 7 天（214–220）来客 ×1.06，前后天与别家店不受影响
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 213)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.06);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 220)')).toBe(1.06);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 221)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 214)')).toBe(1);
  // 连点/换档再开都被拦，不重复扣
  expect(ev(g, "storeNightStart(1, 'night').ok")).toBe(false);
  expect(ev(g, "storeNightStart(1, 'late').reason")).toContain('不重复收费');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 8500);
  // 开满收档：进历史、评分 +0.1（健康 92、店员状态好）
  ev(g, 'storeOpsDayTick(221)');
  expect(ev(g, 'Object.keys(GAME.state.storeops.night.active).length')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.night.history.length')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.night.history[0].status')).toBe('已收档');
  expect(ev(g, 'GAME.state.storeops.night.history[0].ratingDelta')).toBe(0.1);
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.7);
  // 重复推进不重复涨评分、不重复进历史
  ev(g, 'storeOpsDayTick(221); storeOpsDayTick(240);');
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.7);
  expect(ev(g, 'GAME.state.storeops.night.history.length')).toBe(1);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 8500);
});

test('因果一：熬夜代价按天落到人头上（满意度承压+疲劳上升），跳天补齐不重复，别家不动', () => {
  const g = richGame();
  ev(g, "storeNightStart(1, 'night')"); // 每天满意度 -0.5、疲劳 +5，开档当天先落一天
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71.5, 69.5]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.fatigue)')).toEqual([35, 45]);
  ev(g, 'storeOpsDayTick(214)'); // 同一天重复推进不重复扣
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(71.5);
  ev(g, 'storeOpsDayTick(217)'); // 跳 3 天补齐 3 天
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([70, 68]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.fatigue)')).toEqual([50, 60]);
  ev(g, 'storeOpsDayTick(230)'); // 跳过收档：总共只扣满 7 天
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([68.5, 66.5]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.fatigue)')).toEqual([65, 75]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].satisfaction')).toBe(75);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].fatigue')).toBe(25);
});

test('因果二：店员状态跟不上（平均满意度<55）来客增益只兑现一半，确认前说清', () => {
  const g = richGame();
  ev(g, 'GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = 50; });');
  const p = ev(g, "storeNightPlan(1, 'night')");
  expect(p.ok).toBe(true); expect(p.weak).toBe(true); expect(p.avgSat).toBe(50);
  expect(p.traffic).toBe(1.03); expect(p.trafficPct).toBe(3); // +6% 只兑现一半
  expect(ev(g, "storeNightPlan(1, 'late').traffic")).toBe(1.015);
  const r = ev(g, "storeNightStart(1, 'night')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('增益只兑现一半');
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.03);
  // 收档时店员状态仍差（50-3.5=46.5<50）：评分 -0.1
  ev(g, 'storeOpsDayTick(221)');
  expect(ev(g, 'GAME.state.storeops.night.history[0].ratingDelta')).toBe(-0.1);
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.5);
});

test('因果三：店里健康太差硬开宵夜，收档评分跌；状态寻常照常不涨不跌', () => {
  const g = richGame();
  ev(g, 'GAME.state.stores.list[4].health = 60;'); // 杭州店健康 60<65，无店员名单
  expect(ev(g, "storeNightPlan(5, 'late').ratingEst")).toBe(-0.1);
  ev(g, "storeNightStart(5, 'late')");
  ev(g, 'storeOpsDayTick(221)');
  expect(ev(g, 'GAME.state.stores.list[4].rating')).toBe(4.3);
  const g2 = richGame();
  ev(g2, 'GAME.state.stores.list[4].health = 74;'); // 寻常：不涨不跌
  expect(ev(g2, "storeNightPlan(5, 'late').ratingEst")).toBe(0);
  ev(g2, "storeNightStart(5, 'late')");
  ev(g2, 'storeOpsDayTick(221)');
  expect(ev(g2, 'GAME.state.stores.list[4].rating')).toBe(4.4);
  expect(ev(g2, 'GAME.state.storeops.night.history[0].ratingDelta')).toBe(0);
});

test('冷却与上限：30 天一轮、全公司同时至多 3 家，拦下不扣钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, "storeNightStart(1, 'late'); storeNightStart(2, 'late'); storeNightStart(3, 'late');");
  const paid = cash0 - ev(g, 'GAME.sel.cash()');
  expect(paid).toBe(4000 + 3500 + 3500); // 50 座：2000+1250=3250→3500
  const r4 = ev(g, "storeNightStart(4, 'late')");
  expect(r4.ok).toBe(false); expect(r4.reason).toContain('同时至多开 3 家');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - paid);
  // 收档后同一家店 30 天内不能再开（开档日 214，243 天还差 1 天）
  ev(g, 'GAME.state.time.day = 243; storeOpsDayTick(243);');
  const rc = ev(g, "storeNightPlan(1, 'late')");
  expect(rc.ok).toBe(false); expect(rc.cooldownLeft).toBe(1);
  expect(rc.reason).toContain('缓一缓');
  ev(g, 'GAME.state.time.day = 244;');
  expect(ev(g, "storeNightPlan(1, 'late').ok")).toBe(true);
});

test('互斥：店庆/团餐/施工/停业时开不了晚档，开着晚档时也动不了工', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, "storeAnnivStart(1, 'simple')");
  expect(ev(g, "storeNightStart(1, 'late').reason")).toContain('店庆');
  ev(g, "storeBanquetStart(2, 'half')"); // 216 包场，落在晚档窗口内
  expect(ev(g, "storeNightStart(2, 'late').reason")).toContain('团餐包场');
  ev(g, "GAME.state.stores.list[2].status = '停业整顿';");
  expect(ev(g, "storeNightStart(3, 'late').ok")).toBe(false);
  ev(g, "GAME.state.stores.list[3].reno = { status: '施工中', reopenDay: 224 }; GAME.state.stores.list[3].status = '装修中';");
  expect(ev(g, "storeNightStart(4, 'late').reason")).toContain('施工');
  // 开着晚档的店：装修/设计预检都被拦，先开完这一轮
  ev(g, "storeNightStart(5, 'late')");
  expect(ev(g, 'storeRenoPlan(5).reason')).toContain('晚档');
  expect(ev(g, 'storeDesignPlan(5).reason')).toContain('晚档');
  expect(ev(g, 'GAME.sel.cash()')).toBeLessThan(cash0); // 只扣了店庆/团餐/晚档三笔
  expect(ev(g, 'Object.keys(GAME.state.storeops.night.active)')).toEqual(['5']);
});

test('旧档懒种子与坏档清洗：没开过不建档，坏记录洗净、防串档、增益不超档位', () => {
  const g = richGame();
  ev(g, 'storeOpsRestore()');
  expect(ev(g, 'GAME.state.storeops.night')).toBeFalsy();
  const b = richGame();
  ev(b, `GAME.state.storeops = { seq: 0, log: [], _day: 214, night: { seq: 'x', active: {
      '1': { storeId: 1, tier: 'night', startDay: 214, endDay: 9999, traffic: 9, cost: 1, satThrough: 999 },
      '99': { storeId: 99, tier: 'late', startDay: 214, endDay: 220 },
      '2': { storeId: 2, tier: 'nope', startDay: 214, endDay: 220 },
      '3': 'junk',
    }, lastStart: { '1': 214, '99': 214, '2': 'x' },
    history: Array.from({ length: 80 }, (_, i) => ({ id: i })) } };`);
  ev(b, 'storeOpsRestore()');
  expect(ev(b, 'Object.keys(GAME.state.storeops.night.active)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.night.active[1].endDay')).toBe(220); // 时长按档位复算
  expect(ev(b, 'GAME.state.storeops.night.active[1].traffic')).toBe(1.06); // 增益封顶不超档位
  expect(ev(b, 'GAME.state.storeops.night.active[1].cost')).toBe(8500); // 花费按座位复算
  expect(ev(b, 'Object.keys(GAME.state.storeops.night.lastStart)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.night.history.length')).toBe(60);
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.06);
  ev(b, 'GAME.state.storeops.night = 42; storeOpsRestore();');
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
});

test('详情卡：晚档一节文案与两档按钮、花费摆明处；开着时显示收档日', () => {
  const g = richGame();
  let html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('开一周晚档');
  expect(html).toContain('id="sdNightLateBtn"');
  expect(html).toContain('id="sdNightNightBtn"');
  expect(html).toContain('延时到十一点 · 花 ¥4,000');
  expect(html).toContain('宵夜档到凌晨一点 · 花 ¥8,500');
  expect(html).toContain('晚来的客人预计多约 3%');
  expect(html).toContain('宵夜档多约 6%');
  expect(html).toContain('min-height:44px');
  ev(g, "storeNightStart(1, 'night')");
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('晚档正开着');
  expect(html).toContain('还剩 7 天');
});

test('详情卡绑定：confirm 写清花费/天数/来客/熬夜代价/评分，取消零副作用，确认才扣钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  put(g, '__mk', () => {
    const els = {};
    const mk = () => ({ textContent: '', value: '11', style: {}, _fn: null,
      addEventListener(evName, fn) { this._fn = fn; } });
    return { els, root: { querySelector: sel => (els[sel] = els[sel] || mk()) } };
  });
  ev(g, 'var __d = __mk(); window.__confirmAnswer = false; window.confirm = function (t) { window.__confirmText = t; return window.__confirmAnswer; };');
  let rerenders = 0;
  put(g, '__rerender', () => { rerenders++; });
  ev(g, 'storeOpsBindDetail(__d.root, GAME.state.stores.list[0], __rerender)');
  // 先取消：什么都不发生
  ev(g, '__d.root.querySelector("#sdNightNightBtn")._fn()');
  const ct = ev(g, 'window.__confirmText');
  expect(ct).toContain('开晚档（宵夜档到凌晨一点）');
  expect(ct).toContain('¥8,500');
  expect(ct).toContain('连开 7 天');
  expect(ct).toContain('晚来的客人预计多约 6%');
  expect(ct).toContain('满意度合计约降 3.5 分');
  expect(ct).toContain('评分');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(rerenders).toBe(0);
  // 再确认：真扣钱、回话保留
  ev(g, 'window.__confirmAnswer = true;');
  ev(g, '__d.root.querySelector("#sdNightNightBtn")._fn()');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 8500);
  expect(rerenders).toBe(1);
  expect(ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])')).toContain('开起晚档了');
  // 已开着再点延时：红字拦下不扣钱
  ev(g, '__d.root.querySelector("#sdNightLateBtn")._fn()');
  const msgEl = ev(g, '__d.root.querySelector("#sdOpsMsg")');
  expect(msgEl.textContent).toContain('正开着晚档');
  expect(msgEl.style.color).toBe('#FF9D9D');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 8500);
});
