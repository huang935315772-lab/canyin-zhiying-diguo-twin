/* v2.87 单店员工家属日深测（代码组 B）：简单办/热闹办两档按
 * 座位算价走现金出口、家属当天来往后一周心气热着来客小幅
 * 提升只乘 storeOpsTrafficFactor 一处封顶 +4% 到期回落；
 * 现金不够整笔拒绝零副作用；与店庆/团餐/晚档/答谢周/施工
 * 互斥双向、90 天冷却、全公司同时至多 3 家。因果双向咬合：
 * 店员平均满意度低于 55 分时提振只兑现一半（来客增益与
 * 满意度回升都减半），办着的一周满意度真涨到人头上，
 * 心气养回来后开晚档不再打折；只走满意度一口、封顶、
 * 防双计。跳天与逐日推进一致，旧档懒种子、坏档清洗防
 * 串档、开局零变化、详情卡按钮与确认框取消零副作用。
 * 加载方式同 v286：harness 建局后 vm 加载 storeops.js。 */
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
function richGame() {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.mut.money.earn(1000000, "家属日深测注资")');
  return g;
}
/* 真实推进：日子先走到那天，日推进再结算（同 time 事件口径） */
function tickDay(g, d) {
  ev(g, `GAME.state.time.day = ${d}; storeOpsDayTick(${d});`);
}

test('定案数值：两档花费/来客/满意度回升、热乎 7 天与注册入口', () => {
  const g = richGame();
  // 80 座简单办：1200+80×20=2800→3000，来客 +2%，满意度每天 +0.2
  let p = ev(g, "storeKinPlan(1, 'simple')");
  expect(p.ok).toBe(true); expect(p.cost).toBe(3000); expect(p.days).toBe(7);
  expect(p.startDay).toBe(214); expect(p.endDay).toBe(220);
  expect(p.traffic).toBe(1.02); expect(p.trafficPct).toBe(2);
  expect(p.satGainPerDay).toBe(0.2); expect(p.satGainTotal).toBe(1.4);
  expect(p.avgSat).toBe(71); expect(p.weak).toBe(false);
  // 80 座热闹办：3000+80×35=5800→6000，来客 +4% 封顶
  p = ev(g, "storeKinPlan(1, 'lively')");
  expect(p.cost).toBe(6000); expect(p.traffic).toBe(1.04); expect(p.trafficPct).toBe(4);
  expect(p.satGainTotal).toBe(2.8);
  // 60 座简单办：1200+1200=2400→2500（店越大花得越多）
  expect(ev(g, "storeKinPlan(2, 'simple').cost")).toBe(2500);
  expect(ev(g, 'STOREOPS_PARAMS.kinCooldownDays')).toBe(90);
  expect(ev(g, 'STOREOPS_PARAMS.kinMaxConcurrent')).toBe(3);
  expect(ev(g, 'STOREOPS_PARAMS.kinTrafficCap')).toBe(1.04);
  expect(ev(g, 'typeof GAME.mut.storeops.kinPlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.storeops.startKin')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.storeKinPlan')).toBe('function');
  expect(ev(g, 'storeKinPlan(1).ok')).toBe(false);
  expect(ev(g, "storeKinPlan(1, 'huge').ok")).toBe(false);
  expect(ev(g, "storeKinPlan(1, '__proto__').ok")).toBe(false);
  expect(ev(g, "storeKinPlan(999, 'simple').ok")).toBe(false);
});

test('预检只读 + 开局零变化：没办时来客恒 1，预检/详情都不建档不动钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const storesBefore = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const crewBefore = ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)');
  for (let i = 0; i < 5; i++) {
    expect(ev(g, `storeOpsTrafficFactor(GAME.state.stores.list[${i}], 214)`)).toBe(1);
  }
  ev(g, "storeKinPlan(1, 'lively'); storeKinPlan(2, 'simple');");
  ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(storesBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)')).toBe(crewBefore);
});

test('现金不足：整笔拒绝零副作用，原因写清余额与所需', () => {
  const g = newGame();
  seedStores(g); seedCrew(g);
  ev(g, 'GAME.state.money.cash = 5000');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const r = ev(g, "storeKinStart(1, 'lively')"); // 热闹办要 ¥6,000
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥5,000'); expect(r.reason).toContain('¥6,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(5000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(72);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
});

test('办成：真扣钱、7 天来客只乘一处封顶到期回落、连点不重复收费', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "GAME.mut.storeops.startKin(1, 'lively')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('办起员工家属日了');
  expect(r.note).toContain('满意度');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  // 热乎的 7 天（214–220）来客 ×1.04，前后天与别家店不受影响
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 213)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.04);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 220)')).toBe(1.04);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 221)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 214)')).toBe(1);
  // 连点/换档再办都被拦，不重复扣
  expect(ev(g, "storeKinStart(1, 'lively').ok")).toBe(false);
  expect(ev(g, "storeKinStart(1, 'simple').reason")).toContain('不重复收费');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  // 家属当天就来：满意度先回升一天（热闹办每天 +0.4）
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([72.4, 70.4]);
});

test('因果双向：心气低提振减半，办完满意度真回升、心气养回来晚档不再打折', () => {
  // 心气足：热闹办一周满意度 +2.8，只涨一次，重复推进不重复涨
  const g = richGame();
  ev(g, "storeKinStart(1, 'lively')");
  tickDay(g, 221);
  expect(ev(g, 'Object.keys(GAME.state.storeops.kin.active).length')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.kin.history.length')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.kin.history[0].status')).toBe('已办完');
  expect(ev(g, 'GAME.state.storeops.kin.history[0].satGainTotal')).toBe(2.8);
  expect(ev(g, 'GAME.state.storeops.kin.history[0].doneDay')).toBe(221);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([74.8, 72.8]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].satisfaction')).toBe(75);
  const cashAfter = ev(g, 'GAME.sel.cash()');
  tickDay(g, 221); tickDay(g, 240);
  expect(ev(g, 'GAME.state.storeops.kin.history.length')).toBe(1);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([74.8, 72.8]);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashAfter);

  // 心气低（平均 54 分）：提振减半——来客只 +2%、满意度只回升 1.4
  const g2 = richGame();
  ev(g2, 'GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = 54; });');
  expect(ev(g2, "storeNightPlan(1, 'late').weak")).toBe(true); // 眼下开晚档增益打折
  const p = ev(g2, "storeKinPlan(1, 'lively')");
  expect(p.weak).toBe(true); expect(p.avgSat).toBe(54);
  expect(p.traffic).toBe(1.02); expect(p.trafficPct).toBe(2);
  expect(p.satGainPerDay).toBe(0.2); expect(p.satGainTotal).toBe(1.4);
  const r = ev(g2, "storeKinStart(1, 'lively')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('提振只兑现一半');
  expect(ev(g2, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.02);
  tickDay(g2, 221);
  // 54+1.4=55.4，心气养过 55 分线：再开晚档增益不再打折
  expect(ev(g2, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([55.4, 55.4]);
  expect(ev(g2, 'GAME.state.storeops.kin.history[0].weak')).toBe(true);
  expect(ev(g2, "storeNightPlan(1, 'late').weak")).toBe(false);
  expect(ev(g2, "storeNightPlan(1, 'late').traffic")).toBe(1.03);

  // 读不到店员名单的店不编分：avgSat 为空、提振足额
  const g3 = richGame();
  const p3 = ev(g3, "storeKinPlan(3, 'lively')");
  expect(p3.avgSat).toBeNull(); expect(p3.weak).toBe(false);
  expect(p3.traffic).toBe(1.04); expect(p3.crewCount).toBe(0);
});

test('跳天与逐日推进一致：满意度、历史、现金逐项相同', () => {
  function run(jump) {
    const g = richGame();
    ev(g, "storeKinStart(1, 'lively')");
    if (jump) tickDay(g, 230);
    else for (let d = 215; d <= 230; d++) tickDay(g, d);
    return {
      hist: ev(g, 'JSON.stringify(GAME.state.storeops.kin.history)'),
      crew: ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)'),
      cash: ev(g, 'GAME.sel.cash()'),
    };
  }
  const daily = run(false);
  const jumped = run(true);
  expect(jumped.hist).toBe(daily.hist);
  expect(jumped.crew).toBe(daily.crew);
  expect(jumped.cash).toBe(daily.cash);
  expect(JSON.parse(daily.hist)[0].satGainTotal).toBe(2.8);
  expect(JSON.parse(daily.hist)[0].doneDay).toBe(221); // 办完日固定，不落快进终点
});

test('冷却与上限：90 天一轮、全公司同时至多 3 家，拦下不扣钱', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, "storeKinStart(1, 'simple'); storeKinStart(2, 'simple'); storeKinStart(3, 'simple');");
  const paid = cash0 - ev(g, 'GAME.sel.cash()');
  expect(paid).toBe(3000 + 2500 + 2500); // 50 座：1200+1000=2200→2500
  const r4 = ev(g, "storeKinStart(4, 'simple')");
  expect(r4.ok).toBe(false); expect(r4.reason).toContain('同时至多办 3 家');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - paid);
  // 办完后同一家店 90 天内不能再办（开办日 214，303 天还差 1 天）
  tickDay(g, 303);
  const rc = ev(g, "storeKinPlan(1, 'simple')");
  expect(rc.ok).toBe(false); expect(rc.cooldownLeft).toBe(1);
  expect(rc.reason).toContain('热乎劲还没散');
  ev(g, 'GAME.state.time.day = 304;');
  expect(ev(g, "storeKinPlan(1, 'simple').ok")).toBe(true);
});

test('互斥双向：店庆/团餐/晚档/答谢周/施工/停业时办不了，办着时也叠不了别的', () => {
  const g = richGame();
  ev(g, "storeAnnivStart(1, 'simple')");
  expect(ev(g, "storeKinStart(1, 'simple').reason")).toContain('店庆');
  ev(g, "storeBanquetStart(2, 'half')"); // 216 包场，落在这一周窗口内
  expect(ev(g, "storeKinStart(2, 'simple').reason")).toContain('团餐包场');
  ev(g, "storeNightStart(3, 'late')");
  expect(ev(g, "storeKinStart(3, 'simple').reason")).toContain('晚档');
  ev(g, "storeThanksStart(5, 'simple')");
  expect(ev(g, "storeKinStart(5, 'simple').reason")).toContain('老客答谢周');
  // 办着家属日的店：店庆/团餐/晚档/答谢周/装修/设计都被拦，先过完这一周
  ev(g, "storeKinStart(4, 'simple')");
  expect(ev(g, "storeAnnivPlan(4, 'simple').reason")).toContain('员工家属日');
  expect(ev(g, "storeBanquetPlan(4, 'half').reason")).toContain('员工家属日');
  expect(ev(g, "storeNightPlan(4, 'late').reason")).toContain('员工家属日');
  expect(ev(g, "storeThanksPlan(4, 'simple').reason")).toContain('员工家属日');
  expect(ev(g, 'storeRenoPlan(4).reason')).toContain('员工家属日');
  expect(ev(g, 'storeDesignPlan(4).reason')).toContain('员工家属日');
  expect(ev(g, 'Object.keys(GAME.state.storeops.kin.active)')).toEqual(['4']);
  // 施工中/停业的店办不了家属日
  const g2 = richGame();
  ev(g2, "GAME.state.stores.list[0].reno = { status: '施工中', reopenDay: 224 }; GAME.state.stores.list[0].status = '装修中';");
  expect(ev(g2, "storeKinStart(1, 'simple').reason")).toContain('施工');
  expect(ev(g2, 'GAME.state.storeops')).toBeFalsy();
  const g3 = richGame();
  ev(g3, "GAME.state.stores.list[4].status = '停业整顿';");
  expect(ev(g3, "storeKinStart(5, 'simple').ok")).toBe(false);
  expect(ev(g3, 'GAME.state.storeops')).toBeFalsy();
});

test('旧档懒种子与坏档清洗：没办过不建档，坏记录洗净、防串档、增益不超档位', () => {
  const g = richGame();
  ev(g, 'storeOpsRestore()');
  expect(ev(g, 'GAME.state.storeops.kin')).toBeFalsy();
  const b = richGame();
  ev(b, `GAME.state.storeops = { seq: 0, log: [], _day: 214, kin: { seq: 'x', active: {
      '1': { storeId: 1, tier: 'lively', startDay: 210, endDay: 9999, traffic: 9, cost: 1,
             satGainPerDay: 99, satThrough: 999, satDays: 99 },
      '99': { storeId: 99, tier: 'simple', startDay: 214, endDay: 220 },
      '2': { storeId: 2, tier: 'nope', startDay: 214, endDay: 220 },
      '3': 'junk',
      '4': { storeId: 4, tier: 'simple', startDay: 9999, endDay: 10005 },
    }, lastStart: { '1': 210, '99': 214, '2': 'x', '4': 9999 },
    history: Array.from({ length: 80 }, (_, i) => ({ id: i })) } };`);
  ev(b, 'storeOpsRestore()');
  expect(ev(b, 'Object.keys(GAME.state.storeops.kin.active)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.kin.active[1].endDay')).toBe(216); // 时长按档位复算
  expect(ev(b, 'GAME.state.storeops.kin.active[1].traffic')).toBe(1.04); // 增益封顶不超档位
  expect(ev(b, 'GAME.state.storeops.kin.active[1].satGainPerDay')).toBe(0.4); // 回升不超档位
  expect(ev(b, 'GAME.state.storeops.kin.active[1].cost')).toBe(6000); // 花费按座位复算
  expect(ev(b, 'GAME.state.storeops.kin.active[1].satDays')).toBe(7);
  expect(ev(b, 'Object.keys(GAME.state.storeops.kin.lastStart)')).toEqual(['1']);
  expect(ev(b, 'GAME.state.storeops.kin.history.length')).toBe(60);
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.04);
  ev(b, 'GAME.state.storeops.kin = 42; storeOpsRestore();');
  expect(ev(b, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
});

test('详情卡：家属日一节文案与两档按钮、花费摆明处；热乎着时显示剩余天数', () => {
  const g = richGame();
  let html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('办员工家属日');
  expect(html).toContain('id="sdKinSimpleBtn"');
  expect(html).toContain('id="sdKinLivelyBtn"');
  expect(html).toContain('简单办家属日 · 花 ¥3,000');
  expect(html).toContain('热闹办家属日 · 花 ¥6,000');
  expect(html).toContain('简单办来客预计多约 2%');
  expect(html).toContain('热闹办多约 4%');
  expect(html).toContain('满意度合计约回升 1.4');
  expect(html).toContain('提振能足额兑现');
  expect(html).toContain('min-height:44px');
  ev(g, "storeKinStart(1, 'lively')");
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('员工家属日刚办完 · 心气还热着');
  expect(html).toContain('还剩 7 天');
  // 心气低的店详情里明说提振减半
  const g2 = richGame();
  ev(g2, 'GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = 50; });');
  html = ev(g2, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('心气低');
  expect(html).toContain('提振只兑现一半');
});

test('详情卡绑定：confirm 写清花费/天数/来客/回升/提振说法，取消零副作用，确认才扣钱', () => {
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
  ev(g, '__d.root.querySelector("#sdKinLivelyBtn")._fn()');
  const ct = ev(g, 'window.__confirmText');
  expect(ct).toContain('办员工家属日（热闹办）');
  expect(ct).toContain('¥6,000');
  expect(ct).toContain('往后 7 天');
  expect(ct).toContain('来客预计多约 4%');
  expect(ct).toContain('满意度合计约回升 2.8 分');
  expect(ct).toContain('提振能足额兑现');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(rerenders).toBe(0);
  // 再确认：真扣钱、回话保留
  ev(g, 'window.__confirmAnswer = true;');
  ev(g, '__d.root.querySelector("#sdKinLivelyBtn")._fn()');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  expect(rerenders).toBe(1);
  expect(ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])')).toContain('办起员工家属日了');
  // 已办着再点简单办：红字拦下不扣钱
  ev(g, '__d.root.querySelector("#sdKinSimpleBtn")._fn()');
  const msgEl = ev(g, '__d.root.querySelector("#sdOpsMsg")');
  expect(msgEl.textContent).toContain('刚办完员工家属日');
  expect(msgEl.style.color).toBe('#FF9D9D');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
});
