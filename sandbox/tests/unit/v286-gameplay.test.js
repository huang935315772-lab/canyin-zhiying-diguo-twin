/* v2.86 单店老客答谢周深测（代码组 B）：简单办/热闹办两档按
 * 座位算价走现金出口、连办 7 天来客小幅提升只乘
 * storeOpsTrafficFactor 一处封顶 +5% 到期回落；现金不够整笔
 * 拒绝零副作用；与店庆/团餐/晚档/施工互斥双向、60 天冷却、
 * 全公司同时至多 3 家。因果联动只走口碑一口：办完按这周
 * 真实营收比办之前涨幅给口碑（每涨 1% 约 +0.1 分、封顶
 * +1.5，生意没起来不硬涨），只结一次；跳天与逐日推进
 * 结果一致。旧档懒种子、坏档清洗防串档、开局零变化、
 * 详情卡按钮与确认框取消零副作用。
 * 加载方式同 v284：harness 建局后 vm 加载 storeops.js。 */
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
/* 五家详细店：座位 80/60/50/40/40 */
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
/* 口碑入口桩：记下每一次入账，验只结一次/封顶/不硬涨 */
function seedRep(g) {
  const calls = [];
  put(g, 'custAddImpulse', (storeId, seg, delta, lag, kind) => {
    calls.push({ storeId, seg, delta, lag, kind });
    return 4;
  });
  return calls;
}
function richGame() {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.mut.money.earn(1000000, "答谢周深测注资")');
  return g;
}
/* 真实推进：日子先走到那天，日推进再结算（同 time 事件口径） */
function tickDay(g, d) {
  ev(g, `GAME.state.time.day = ${d}; storeOpsDayTick(${d});`);
}

test('定案数值：两档花费/来客/忙碌代价、连办 7 天与注册入口', () => {
  const g = richGame();
  // 80 座简单办：1500+80×20=3100→3500，来客 +3%，满意度每天 -0.2
  let p = ev(g, "storeThanksPlan(1, 'simple')");
  expect(p.ok).toBe(true); expect(p.cost).toBe(3500); expect(p.days).toBe(7);
  expect(p.startDay).toBe(214); expect(p.endDay).toBe(220);
  expect(p.traffic).toBe(1.03); expect(p.trafficPct).toBe(3);
  expect(p.satDropTotal).toBe(1.4); expect(p.baselineRev).toBe(6200);
  expect(p.repMax).toBe(1.5);
  // 80 座热闹办：4000+80×40=7200→7500，来客 +5% 封顶
  p = ev(g, "storeThanksPlan(1, 'lively')");
  expect(p.cost).toBe(7500); expect(p.traffic).toBe(1.05); expect(p.trafficPct).toBe(5);
  expect(p.satDropTotal).toBe(2.8);
  // 60 座简单办：1500+1200=2700→3000（店越大花得越多）
  expect(ev(g, "storeThanksPlan(2, 'simple').cost")).toBe(3000);
  expect(ev(g, 'STOREOPS_PARAMS.thanksCooldownDays')).toBe(60);
  expect(ev(g, 'STOREOPS_PARAMS.thanksMaxConcurrent')).toBe(3);
  expect(ev(g, 'STOREOPS_PARAMS.thanksTrafficCap')).toBe(1.05);
  expect(ev(g, 'typeof GAME.mut.storeops.thanksPlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.storeops.startThanks')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.storeThanksPlan')).toBe('function');
  expect(ev(g, 'storeThanksPlan(1).ok')).toBe(false);
  expect(ev(g, "storeThanksPlan(1, 'huge').ok")).toBe(false);
  expect(ev(g, "storeThanksPlan(1, '__proto__').ok")).toBe(false);
  expect(ev(g, "storeThanksPlan(999, 'simple').ok")).toBe(false);
});

test('预检只读 + 开局零变化：没办时来客恒 1，预检/详情都不建档不动钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const storesBefore = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const crewBefore = ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)');
  for (let i = 0; i < 5; i++) {
    expect(ev(g, `storeOpsTrafficFactor(GAME.state.stores.list[${i}], 214)`)).toBe(1);
  }
  ev(g, "storeThanksPlan(1, 'lively'); storeThanksPlan(2, 'simple');");
  ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(storesBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)')).toBe(crewBefore);
});

test('现金不足：整笔拒绝零副作用，原因写清余额与所需', () => {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.state.money.cash = 7000');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const r = ev(g, "storeThanksStart(1, 'lively')"); // 热闹办要 ¥7,500
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥7,000'); expect(r.reason).toContain('¥7,500');
  expect(ev(g, 'GAME.sel.cash()')).toBe(7000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(72);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
});

test('办成：真扣钱、7 天来客只乘一处封顶到期回落、连点不重复收费', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "GAME.mut.storeops.startThanks(1, 'lively')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('办起老客答谢周了');
  expect(r.note).toContain('口碑');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 7500);
  // 办着的 7 天（214–220）来客 ×1.05，前后天与别家店不受影响
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 213)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.05);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 220)')).toBe(1.05);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 221)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 214)')).toBe(1);
  // 连点/换档再办都被拦，不重复扣
  expect(ev(g, "storeThanksStart(1, 'lively').ok")).toBe(false);
  expect(ev(g, "storeThanksStart(1, 'simple').reason")).toContain('不重复收费');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 7500);
  // 开办当天满意度先承压一天（热闹办每天 -0.4）
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71.6, 69.6]);
});

test('因果：老客回访带旺生意才涨口碑，只结一次；生意没起来不硬涨；涨再多也封顶', () => {
  // 生意涨一成：口碑 +1.0（每涨 1% 约 +0.1 分），只入账一次
  const g = richGame();
  const calls = seedRep(g);
  ev(g, "storeThanksStart(1, 'lively')");
  ev(g, 'GAME.state.stores.list[0].revenue = 6820'); // 6200 → +10%
  tickDay(g, 221);
  expect(ev(g, 'Object.keys(GAME.state.storeops.thanks.active).length')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.thanks.history.length')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.thanks.history[0].status')).toBe('已办完');
  expect(ev(g, 'GAME.state.storeops.thanks.history[0].repDelta')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.thanks.history[0].revDays')).toBe(7);
  expect(calls).toEqual([{ storeId: 1, seg: null, delta: 1, lag: null, kind: 'thanksWeek' }]);
  // 重复推进不重复涨口碑、不重复进历史、不重复扣钱
  const cashAfter = ev(g, 'GAME.sel.cash()');
  tickDay(g, 221); tickDay(g, 240);
  expect(calls.length).toBe(1);
  expect(ev(g, 'GAME.state.storeops.thanks.history.length')).toBe(1);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashAfter);
  // 满意度总共只承压满 7 天：72-2.8=69.2
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([69.2, 67.2]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].satisfaction')).toBe(75);

  // 生意没起来：营收照旧，口碑一分不硬涨
  const g2 = richGame();
  const calls2 = seedRep(g2);
  ev(g2, "storeThanksStart(1, 'simple')");
  tickDay(g2, 221);
  expect(ev(g2, 'GAME.state.storeops.thanks.history[0].repDelta')).toBe(0);
  expect(calls2.length).toBe(0);

  // 生意翻倍：口碑封顶 +1.5，不跟着翻倍
  const g3 = richGame();
  const calls3 = seedRep(g3);
  ev(g3, "storeThanksStart(1, 'lively')");
  ev(g3, 'GAME.state.stores.list[0].revenue = 12400');
  tickDay(g3, 221);
  expect(ev(g3, 'GAME.state.storeops.thanks.history[0].repDelta')).toBe(1.5);
  expect(calls3.length).toBe(1); expect(calls3[0].delta).toBe(1.5);
});

test('跳天与逐日推进一致：营收采样、口碑、满意度、历史逐项相同', () => {
  function run(jump) {
    const g = richGame();
    const calls = seedRep(g);
    ev(g, "storeThanksStart(1, 'lively')");
    ev(g, 'GAME.state.stores.list[0].revenue = 6820');
    if (jump) tickDay(g, 230);
    else for (let d = 215; d <= 230; d++) tickDay(g, d);
    return {
      hist: ev(g, 'JSON.stringify(GAME.state.storeops.thanks.history)'),
      crew: ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)'),
      cash: ev(g, 'GAME.sel.cash()'),
      calls,
    };
  }
  const daily = run(false);
  const jumped = run(true);
  expect(jumped.hist).toBe(daily.hist);
  expect(jumped.crew).toBe(daily.crew);
  expect(jumped.cash).toBe(daily.cash);
  expect(jumped.calls).toEqual(daily.calls);
  expect(JSON.parse(daily.hist)[0].repDelta).toBe(1);
  expect(JSON.parse(daily.hist)[0].doneDay).toBe(221); // 办完日固定，不落快进终点
});

test('冷却与上限：60 天一轮、全公司同时至多 3 家，拦下不扣钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, "storeThanksStart(1, 'simple'); storeThanksStart(2, 'simple'); storeThanksStart(3, 'simple');");
  const paid = cash0 - ev(g, 'GAME.sel.cash()');
  expect(paid).toBe(3500 + 3000 + 2500); // 50 座：1500+1000=2500
  const r4 = ev(g, "storeThanksStart(4, 'simple')");
  expect(r4.ok).toBe(false); expect(r4.reason).toContain('同时至多办 3 家');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - paid);
  // 办完后同一家店 60 天内不能再办（开办日 214，273 天还差 1 天）
  tickDay(g, 273);
  const rc = ev(g, "storeThanksPlan(1, 'simple')");
  expect(rc.ok).toBe(false); expect(rc.cooldownLeft).toBe(1);
  expect(rc.reason).toContain('热乎劲还没散');
  ev(g, 'GAME.state.time.day = 274;');
  expect(ev(g, "storeThanksPlan(1, 'simple').ok")).toBe(true);
});

test('互斥双向：店庆/团餐/晚档/施工/停业时办不了，办着时也叠不了别的', () => {
  const g = richGame();
  ev(g, "storeAnnivStart(1, 'simple')");
  expect(ev(g, "storeThanksStart(1, 'simple').reason")).toContain('店庆');
  ev(g, "storeBanquetStart(2, 'half')"); // 216 包场，落在答谢周窗口内
  expect(ev(g, "storeThanksStart(2, 'simple').reason")).toContain('团餐包场');
  ev(g, "storeNightStart(3, 'late')");
  expect(ev(g, "storeThanksStart(3, 'simple').reason")).toContain('晚档');
  ev(g, "GAME.state.stores.list[4].status = '停业整顿';");
  expect(ev(g, "storeThanksStart(5, 'simple').ok")).toBe(false);
  // 办着答谢周的店：店庆/团餐/晚档/装修/设计都被拦，先办完这一周
  ev(g, "storeThanksStart(4, 'simple')");
  expect(ev(g, "storeAnnivPlan(4, 'simple').reason")).toContain('老客答谢周');
  expect(ev(g, "storeBanquetPlan(4, 'half').reason")).toContain('老客答谢周');
  expect(ev(g, "storeNightPlan(4, 'late').reason")).toContain('老客答谢周');
  expect(ev(g, 'storeRenoPlan(4).reason')).toContain('老客答谢周');
  expect(ev(g, 'storeDesignPlan(4).reason')).toContain('老客答谢周');
  expect(ev(g, 'Object.keys(GAME.state.storeops.thanks.active)')).toEqual(['4']);
  // 施工中的店办不了答谢周
  const g2 = richGame();
  ev(g2, "GAME.state.stores.list[0].reno = { status: '施工中', reopenDay: 224 }; GAME.state.stores.list[0].status = '装修中';");
  expect(ev(g2, "storeThanksStart(1, 'simple').reason")).toContain('施工');
  expect(ev(g2, 'GAME.state.storeops')).toBeFalsy();
});

test('旧档懒种子与坏档清洗：没办过不建档，坏记录洗净、防串档、增益不超档位', () => {
  const g = richGame();
  ev(g, 'storeOpsRestore()');
  expect(ev(g, 'GAME.state.storeops.thanks')).toBeFalsy();
  const b = richGame();
  ev(b, `GAME.state.storeops = { seq: 0, log: [], _day: 214, thanks: { seq: 'x', active: {
      '1': { storeId: 1, tier: 'lively', startDay: 210, endDay: 9999, traffic: 9, cost: 1,
             baselineRev: 6200, revThrough: 99, revDays: 99, revSum: 1e12, satThrough: 999 },
      '99': { storeId: 99, tier: 'simple', startDay: 214, endDay: 220 },
      '2': { storeId: 2, tier: 'nope', startDay: 214, endDay: 220 },
      '3': 'junk',
      '4': { storeId: 4, tier: 'simple', startDay: 9999, endDay: 10005 },
    }, lastStart: { '1': 210, '99': 214, '2': 'x', '4': 9999 },
    history: Array.from({ length: 80 }, (_, i) => ({ id: i })) } };`);
  ev(b, 'storeOpsRestore()');
  expect(ev(b, 'Object.keys(GAME.state.storeops.thanks.active)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.thanks.active[1].endDay')).toBe(216); // 时长按档位复算
  expect(ev(b, 'GAME.state.storeops.thanks.active[1].traffic')).toBe(1.05); // 增益封顶不超档位
  expect(ev(b, 'GAME.state.storeops.thanks.active[1].cost')).toBe(7500); // 花费按座位复算
  expect(ev(b, 'GAME.state.storeops.thanks.active[1].revThrough')).toBe(4); // 水位不超已走日子
  expect(ev(b, 'GAME.state.storeops.thanks.active[1].revDays')).toBe(4);
  expect(ev(b, 'GAME.state.storeops.thanks.active[1].revSum')).toBe(4 * 6200 * 3 + 4 * 100000);
  expect(ev(b, 'Object.keys(GAME.state.storeops.thanks.lastStart)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.thanks.history.length')).toBe(60);
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.05);
  ev(b, 'GAME.state.storeops.thanks = 42; storeOpsRestore();');
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
});

test('详情卡：答谢周一节文案与两档按钮、花费摆明处；办着时显示答谢完日', () => {
  const g = richGame();
  let html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('办一周老客答谢');
  expect(html).toContain('id="sdThanksSimpleBtn"');
  expect(html).toContain('id="sdThanksLivelyBtn"');
  expect(html).toContain('简单办答谢周 · 花 ¥3,500');
  expect(html).toContain('热闹办答谢周 · 花 ¥7,500');
  expect(html).toContain('老客人回访预计多约 3%');
  expect(html).toContain('热闹办多约 5%');
  expect(html).toContain('生意没起来，口碑也不硬涨');
  expect(html).toContain('min-height:44px');
  ev(g, "storeThanksStart(1, 'lively')");
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('老客答谢周正办着');
  expect(html).toContain('还剩 7 天');
});

test('详情卡绑定：confirm 写清花费/天数/回访/忙碌/口碑，取消零副作用，确认才扣钱', () => {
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
  ev(g, '__d.root.querySelector("#sdThanksLivelyBtn")._fn()');
  const ct = ev(g, 'window.__confirmText');
  expect(ct).toContain('办老客答谢周（热闹办）');
  expect(ct).toContain('¥7,500');
  expect(ct).toContain('连办 7 天');
  expect(ct).toContain('老客人回访预计多约 5%');
  expect(ct).toContain('满意度合计约降 2.8 分');
  expect(ct).toContain('口碑');
  expect(ct).toContain('生意没起来，口碑也不硬涨');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(rerenders).toBe(0);
  // 再确认：真扣钱、回话保留
  ev(g, 'window.__confirmAnswer = true;');
  ev(g, '__d.root.querySelector("#sdThanksLivelyBtn")._fn()');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 7500);
  expect(rerenders).toBe(1);
  expect(ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])')).toContain('办起老客答谢周了');
  // 已办着再点简单办：红字拦下不扣钱
  ev(g, '__d.root.querySelector("#sdThanksSimpleBtn")._fn()');
  const msgEl = ev(g, '__d.root.querySelector("#sdOpsMsg")');
  expect(msgEl.textContent).toContain('正办着老客答谢周');
  expect(msgEl.style.color).toBe('#FF9D9D');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 7500);
});
