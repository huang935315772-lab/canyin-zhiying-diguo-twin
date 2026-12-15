/* v2.88 单店社区试吃日深测（代码组）：简单办/热闹办两档按
 * 座位算价走现金出口、连办 5 天来客 +2%/+4% 只乘
 * storeOpsTrafficFactor 一处封顶到期回落；现金不够整笔
 * 拒绝零副作用；与店庆/团餐/晚档/答谢周/家属日/施工互斥
 * 双向、60 天冷却、全公司同时至多 3 家。因果联动只走口碑
 * 一口：办完按店健康分/评分结口碑（店况好封顶 +1、店况差
 * 封顶 −1，预检明说风险，只结一次），店员满意度按天小幅
 * 承压走现成口径；单一出口、封顶、防双计。跳天与逐日推进
 * 一致，旧档懒种子、坏档清洗防串档、开局零变化、详情卡
 * 按钮与确认框取消零副作用。
 * 加载方式同 v287：harness 建局后 vm 加载 storeops.js。 */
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
/* 口碑出口桩：记下每一次 custAddImpulse，验只结一次、封顶 ±1 */
function stubImpulse(g) {
  const calls = [];
  put(g, 'custAddImpulse', (storeId, seg, delta, lag, kind) => {
    calls.push({ storeId, seg, delta, lag, kind });
  });
  return calls;
}
function richGame() {
  const g = newGame();
  seedStores(g); seedCrew(g);
  const impulse = stubImpulse(g);
  ev(g, 'GAME.mut.money.earn(1000000, "试吃日深测注资")');
  return { g, impulse };
}
/* 真实推进：日子先走到那天，日推进再结算（同 time 事件口径） */
function tickDay(g, d) {
  ev(g, `GAME.state.time.day = ${d}; storeOpsDayTick(${d});`);
}

test('定案数值：两档花费/来客/满意度承压/口碑预估、连办 5 天与注册入口', () => {
  const { g } = richGame();
  // 80 座简单办：1000+80×15=2200→2500，来客 +2%，满意度每天 −0.2
  let p = ev(g, "storeTastePlan(1, 'simple')");
  expect(p.ok).toBe(true); expect(p.cost).toBe(2500); expect(p.days).toBe(5);
  expect(p.startDay).toBe(214); expect(p.endDay).toBe(218);
  expect(p.traffic).toBe(1.02); expect(p.trafficPct).toBe(2);
  expect(p.satDropPerDay).toBe(0.2); expect(p.satDropTotal).toBe(1);
  // 店况好（健康 92、评分 4.6）：简单办口碑预计 +0.6
  expect(p.health).toBe(92); expect(p.rating).toBe(4.6);
  expect(p.repEst).toBe(0.6); expect(p.repRisk).toBe(false);
  expect(p.repNote).toContain('口碑预计涨约 0.6 分');
  // 80 座热闹办：2500+80×30=4900→5000，来客 +4% 封顶，口碑封顶 +1
  p = ev(g, "storeTastePlan(1, 'lively')");
  expect(p.cost).toBe(5000); expect(p.traffic).toBe(1.04); expect(p.trafficPct).toBe(4);
  expect(p.satDropTotal).toBe(2); expect(p.repEst).toBe(1);
  // 座位算价与向上取整：60 座 1900→2000，50 座 1750→2000，40 座热闹办 3700→4000
  expect(ev(g, "storeTastePlan(2, 'simple').cost")).toBe(2000);
  expect(ev(g, "storeTastePlan(3, 'simple').cost")).toBe(2000);
  expect(ev(g, "storeTastePlan(3, 'lively').cost")).toBe(4000);
  expect(ev(g, "storeTastePlan(4, 'lively').cost")).toBe(4000);
  // 座位写坏不放大报价：封顶到设计上限 160 座
  ev(g, 'GAME.state.stores.list[4].seats = 9999;');
  expect(ev(g, "storeTastePlan(5, 'simple').cost")).toBe(3500); // 1000+160×15=3400→3500
  ev(g, 'GAME.state.stores.list[4].seats = 40;');
  expect(ev(g, 'STOREOPS_PARAMS.tasteCooldownDays')).toBe(60);
  expect(ev(g, 'STOREOPS_PARAMS.tasteMaxConcurrent')).toBe(3);
  expect(ev(g, 'STOREOPS_PARAMS.tasteTrafficCap')).toBe(1.04);
  expect(ev(g, 'STOREOPS_PARAMS.tasteRepCap')).toBe(1);
  expect(ev(g, 'typeof GAME.mut.storeops.tastePlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.storeops.startTaste')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.storeTastePlan')).toBe('function');
  expect(ev(g, 'storeTastePlan(1).ok')).toBe(false);
  expect(ev(g, "storeTastePlan(1, 'huge').ok")).toBe(false);
  expect(ev(g, "storeTastePlan(1, '__proto__').ok")).toBe(false);
  expect(ev(g, "storeTastePlan(999, 'simple').ok")).toBe(false);
  // 店况差（健康 50、评分 3.2）：口碑封顶 −1，预检明说风险
  ev(g, 'GAME.state.stores.list[4].health = 50; GAME.state.stores.list[4].rating = 3.2;');
  p = ev(g, "storeTastePlan(5, 'lively')");
  expect(p.ok).toBe(true); expect(p.repEst).toBe(-1); expect(p.repRisk).toBe(true);
  expect(p.repNote).toContain('先说清风险');
  expect(p.repNote).toContain('口碑预计降约 1 分');
  expect(ev(g, "storeTastePlan(5, 'simple').repEst")).toBe(-0.6);
  // 中间店况（健康 72、评分 3.9）：口碑不涨不跌
  ev(g, 'GAME.state.stores.list[4].health = 72; GAME.state.stores.list[4].rating = 3.9;');
  expect(ev(g, "storeTastePlan(5, 'lively').repEst")).toBe(0);
});

test('预检只读 + 开局零变化：没办时来客恒 1，预检/详情都不建档不动钱', () => {
  const { g, impulse } = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const storesBefore = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const crewBefore = ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)');
  for (let i = 0; i < 5; i++) {
    expect(ev(g, `storeOpsTrafficFactor(GAME.state.stores.list[${i}], 214)`)).toBe(1);
  }
  ev(g, "storeTastePlan(1, 'lively'); storeTastePlan(2, 'simple');");
  ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(storesBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)')).toBe(crewBefore);
  expect(impulse).toEqual([]);
});

test('现金不足：整笔拒绝零副作用，原因写清余额与所需', () => {
  const g = newGame();
  seedStores(g); seedCrew(g);
  const impulse = stubImpulse(g);
  ev(g, 'GAME.state.money.cash = 4000');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const r = ev(g, "storeTasteStart(1, 'lively')"); // 热闹办要 ¥5,000
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥4,000'); expect(r.reason).toContain('¥5,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(4000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(72);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
  expect(impulse).toEqual([]);
});

test('办成：真扣钱、5 天来客只乘一处封顶到期回落、连点不重复收费', () => {
  const { g } = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "GAME.mut.storeops.startTaste(1, 'lively')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('办起社区试吃日了');
  expect(r.note).toMatch(/连办 5 天到\d{4}年\d{1,2}月\d{1,2}日/);
  expect(r.note).toContain('口碑预计涨约 1 分');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 5000);
  // 办着的 5 天（214–218）来客 ×1.04，前后天与别家店不受影响
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 213)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.04);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 218)')).toBe(1.04);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 219)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 214)')).toBe(1);
  // 连点/换档再办都被拦，不重复扣
  expect(ev(g, "storeTasteStart(1, 'lively').ok")).toBe(false);
  expect(ev(g, "storeTasteStart(1, 'simple').reason")).toContain('不重复收费');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 5000);
  // 开办当天街坊就来了：满意度先承压一天（热闹办每天 −0.4）
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71.6, 69.6]);
});

test('因果联动：店况好口碑 +1 只结一次，店况差反而 −1，办完按当时店况结', () => {
  // 店况好：热闹办办完口碑 +1（封顶），满意度合计承压 2 分，重复推进不重复结
  const { g, impulse } = richGame();
  ev(g, "storeTasteStart(1, 'lively')");
  tickDay(g, 219);
  expect(ev(g, 'Object.keys(GAME.state.storeops.taste.active).length')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.taste.history.length')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.taste.history[0].status')).toBe('已办完');
  expect(ev(g, 'GAME.state.storeops.taste.history[0].repDelta')).toBe(1);
  expect(ev(g, 'GAME.state.storeops.taste.history[0].satDropTotal')).toBe(2);
  expect(ev(g, 'GAME.state.storeops.taste.history[0].doneDay')).toBe(219);
  expect(impulse).toEqual([{ storeId: 1, seg: null, delta: 1, lag: null, kind: 'tasteDay' }]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([70, 68]);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].satisfaction')).toBe(75);
  const cashAfter = ev(g, 'GAME.sel.cash()');
  tickDay(g, 219); tickDay(g, 240);
  expect(ev(g, 'GAME.state.storeops.taste.history.length')).toBe(1);
  expect(impulse.length).toBe(1);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([70, 68]);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashAfter);

  // 店况差：预检明说风险，办完口碑 −1（封顶），只结一次
  const bad = richGame();
  ev(bad.g, 'GAME.state.stores.list[4].health = 50; GAME.state.stores.list[4].rating = 3.2;');
  const r = ev(bad.g, "storeTasteStart(5, 'lively')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('先说清风险');
  tickDay(bad.g, 219);
  expect(ev(bad.g, 'GAME.state.storeops.taste.history[0].repDelta')).toBe(-1);
  expect(bad.impulse).toEqual([{ storeId: 5, seg: null, delta: -1, lag: null, kind: 'tasteDay' }]);
  tickDay(bad.g, 230);
  expect(bad.impulse.length).toBe(1);

  // 办的过程中店况垮了：办完按当时店况结，不按开办时预估硬涨
  const drop = richGame();
  expect(ev(drop.g, "storeTastePlan(2, 'lively').repEst")).toBe(0.88);
  ev(drop.g, "storeTasteStart(2, 'lively')");
  ev(drop.g, 'GAME.state.stores.list[1].health = 50; GAME.state.stores.list[1].rating = 3.2;');
  tickDay(drop.g, 219);
  expect(ev(drop.g, 'GAME.state.storeops.taste.history[0].repDelta')).toBe(-1);
  expect(drop.impulse[0].delta).toBe(-1);

  // 中间店况：口碑不涨不跌，不出口碑
  const mid = richGame();
  ev(mid.g, 'GAME.state.stores.list[4].health = 72; GAME.state.stores.list[4].rating = 3.9;');
  ev(mid.g, "storeTasteStart(5, 'lively')");
  tickDay(mid.g, 219);
  expect(ev(mid.g, 'GAME.state.storeops.taste.history[0].repDelta')).toBe(0);
  expect(mid.impulse).toEqual([]);
});

test('中途停业：来客增益停、满意度不补扣、街坊没尝上口碑不结', () => {
  const { g, impulse } = richGame();
  ev(g, "storeTasteStart(1, 'lively')");
  ev(g, "GAME.state.stores.list[0].status = '停业整顿';");
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 215)')).toBe(1);
  tickDay(g, 219);
  expect(ev(g, 'GAME.state.storeops.taste.history[0].repDelta')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.taste.history[0].satDropTotal')).toBe(0.4); // 只承压开办当天
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71.6, 69.6]);
  expect(impulse).toEqual([]);
});

test('跳天与逐日推进一致：口碑、满意度、历史、现金逐项相同', () => {
  function run(jump) {
    const { g, impulse } = richGame();
    ev(g, "storeTasteStart(1, 'lively')");
    if (jump) tickDay(g, 230);
    else for (let d = 215; d <= 230; d++) tickDay(g, d);
    return {
      hist: ev(g, 'JSON.stringify(GAME.state.storeops.taste.history)'),
      crew: ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)'),
      cash: ev(g, 'GAME.sel.cash()'),
      impulse: JSON.stringify(impulse),
    };
  }
  const daily = run(false);
  const jumped = run(true);
  expect(jumped.hist).toBe(daily.hist);
  expect(jumped.crew).toBe(daily.crew);
  expect(jumped.cash).toBe(daily.cash);
  expect(jumped.impulse).toBe(daily.impulse);
  expect(JSON.parse(daily.hist)[0].repDelta).toBe(1);
  expect(JSON.parse(daily.hist)[0].doneDay).toBe(219); // 办完日固定，不落快进终点
});

test('冷却与上限：60 天一轮、全公司同时至多 3 家，拦下不扣钱', () => {
  const { g } = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, "storeTasteStart(1, 'simple'); storeTasteStart(2, 'simple'); storeTasteStart(3, 'simple');");
  const paid = cash0 - ev(g, 'GAME.sel.cash()');
  expect(paid).toBe(2500 + 2000 + 2000);
  const r4 = ev(g, "storeTasteStart(4, 'simple')");
  expect(r4.ok).toBe(false); expect(r4.reason).toContain('同时至多办 3 家');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - paid);
  // 办完后同一家店 60 天内不能再办（开办日 214，273 天还差 1 天）
  tickDay(g, 273);
  const rc = ev(g, "storeTastePlan(1, 'simple')");
  expect(rc.ok).toBe(false); expect(rc.cooldownLeft).toBe(1);
  expect(rc.reason).toContain('尝鲜劲还没散');
  ev(g, 'GAME.state.time.day = 274;');
  expect(ev(g, "storeTastePlan(1, 'simple').ok")).toBe(true);
});

test('互斥双向：店庆/团餐/晚档/答谢周/家属日/施工/停业时办不了，办着时也叠不了别的', () => {
  const { g } = richGame();
  ev(g, "storeAnnivStart(1, 'simple')");
  expect(ev(g, "storeTasteStart(1, 'simple').reason")).toContain('店庆');
  ev(g, "storeBanquetStart(2, 'half')"); // 216 包场，落在试吃窗口内
  expect(ev(g, "storeTasteStart(2, 'simple').reason")).toContain('团餐包场');
  ev(g, "storeNightStart(3, 'late')");
  expect(ev(g, "storeTasteStart(3, 'simple').reason")).toContain('晚档');
  ev(g, "storeThanksStart(4, 'simple')");
  expect(ev(g, "storeTasteStart(4, 'simple').reason")).toContain('老客答谢周');
  ev(g, "storeKinStart(5, 'simple')");
  expect(ev(g, "storeTasteStart(5, 'simple').reason")).toContain('员工家属日');
  // 办着试吃日的店：店庆/团餐/晚档/答谢周/家属日/装修/设计都被拦，先尝完
  const rev = richGame();
  ev(rev.g, "storeTasteStart(1, 'simple')");
  expect(ev(rev.g, "storeAnnivPlan(1, 'simple').reason")).toContain('社区试吃日');
  expect(ev(rev.g, "storeBanquetPlan(1, 'half').reason")).toContain('社区试吃日');
  expect(ev(rev.g, "storeNightPlan(1, 'late').reason")).toContain('社区试吃日');
  expect(ev(rev.g, "storeThanksPlan(1, 'simple').reason")).toContain('社区试吃日');
  expect(ev(rev.g, "storeKinPlan(1, 'simple').reason")).toContain('社区试吃日');
  expect(ev(rev.g, 'storeRenoPlan(1).reason')).toContain('社区试吃日');
  expect(ev(rev.g, 'storeDesignPlan(1).reason')).toContain('社区试吃日');
  expect(ev(rev.g, 'Object.keys(GAME.state.storeops.taste.active)')).toEqual(['1']);
  // 施工中/停业的店办不了试吃日
  const g2 = richGame();
  ev(g2.g, "GAME.state.stores.list[0].reno = { status: '施工中', reopenDay: 224 }; GAME.state.stores.list[0].status = '装修中';");
  expect(ev(g2.g, "storeTasteStart(1, 'simple').reason")).toContain('施工');
  expect(ev(g2.g, 'GAME.state.storeops')).toBeFalsy();
  const g3 = richGame();
  ev(g3.g, "GAME.state.stores.list[4].status = '停业整顿';");
  expect(ev(g3.g, "storeTasteStart(5, 'simple').ok")).toBe(false);
  expect(ev(g3.g, 'GAME.state.storeops')).toBeFalsy();
});

test('旧档懒种子与坏档清洗：没办过不建档，坏记录洗净、防串档、增益不超档位', () => {
  const { g } = richGame();
  ev(g, 'storeOpsRestore()');
  expect(ev(g, 'GAME.state.storeops.taste')).toBeFalsy();
  const b = richGame();
  ev(b.g, `GAME.state.storeops = { seq: 0, log: [], _day: 214, taste: { seq: 'x', active: {
      '1': { storeId: 1, tier: 'lively', startDay: 210, endDay: 9999, traffic: 9, cost: 1,
             repEst: 99, satThrough: 999, satDays: 99 },
      '99': { storeId: 99, tier: 'simple', startDay: 214, endDay: 218 },
      '2': { storeId: 2, tier: 'nope', startDay: 214, endDay: 218 },
      '3': 'junk',
      '4': { storeId: 4, tier: 'simple', startDay: 9999, endDay: 10003 },
    }, lastStart: { '1': 210, '99': 214, '2': 'x', '4': 9999 },
    history: Array.from({ length: 80 }, (_, i) => ({ id: i })) } };`);
  ev(b.g, 'storeOpsRestore()');
  expect(ev(b.g, 'Object.keys(GAME.state.storeops.taste.active)')).toEqual(['1']);
  expect(ev(b.g, 'GAME.state.storeops.taste.active[1].endDay')).toBe(214); // 时长按档位复算
  expect(ev(b.g, 'GAME.state.storeops.taste.active[1].traffic')).toBe(1.04); // 增益封顶不超档位
  expect(ev(b.g, 'GAME.state.storeops.taste.active[1].repEst')).toBe(1); // 口碑预估封顶
  expect(ev(b.g, 'GAME.state.storeops.taste.active[1].cost')).toBe(5000); // 花费按座位复算
  expect(ev(b.g, 'GAME.state.storeops.taste.active[1].satDays')).toBe(5);
  expect(ev(b.g, 'Object.keys(GAME.state.storeops.taste.lastStart)')).toEqual(['1']);
  expect(ev(b.g, 'GAME.state.storeops.taste.history.length')).toBe(60);
  expect(ev(b.g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.04);
  ev(b.g, 'GAME.state.storeops.taste = 42; storeOpsRestore();');
  expect(ev(b.g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
});

test('详情卡：试吃日一节文案与两档按钮、花费摆明处；办着时显示剩余天数，店况差明说风险', () => {
  const { g } = richGame();
  let html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('办社区试吃日');
  expect(html).toContain('id="sdTasteSimpleBtn"');
  expect(html).toContain('id="sdTasteLivelyBtn"');
  expect(html).toContain('简单办试吃日 · 花 ¥2,500 · 连办 5 天');
  expect(html).toContain('热闹办试吃日 · 花 ¥5,000 · 连办 5 天');
  expect(html).toContain('简单办来客预计多约 2%');
  expect(html).toContain('热闹办多约 4%');
  expect(html).toContain('简单办口碑预计涨约 0.6 分');
  expect(html).toContain('热闹办预计涨约 1 分');
  expect(html).toContain('min-height:44px');
  ev(g, "storeTasteStart(1, 'lively')");
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('社区试吃日正办着');
  expect(html).toContain('还剩 5 天');
  // 店况差的店详情里明说砸口碑风险
  const bad = richGame();
  ev(bad.g, 'GAME.state.stores.list[0].health = 50; GAME.state.stores.list[0].rating = 3.2;');
  html = ev(bad.g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('热闹办预计降约 1 分');
  expect(html).toContain('反而砸口碑');
});

test('详情卡绑定：confirm 写清花费/天数/来客/承压/口碑，取消零副作用，确认才扣钱', () => {
  const { g } = richGame();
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
  ev(g, '__d.root.querySelector("#sdTasteLivelyBtn")._fn()');
  const ct = ev(g, 'window.__confirmText');
  expect(ct).toContain('办社区试吃日（热闹办）');
  expect(ct).toContain('¥5,000');
  expect(ct).toMatch(/连办 5 天，到\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ct).toContain('来客预计多约 4%');
  expect(ct).toContain('满意度合计约降 2 分');
  expect(ct).toContain('口碑预计涨约 1 分');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(rerenders).toBe(0);
  // 再确认：真扣钱、回话保留
  ev(g, 'window.__confirmAnswer = true;');
  ev(g, '__d.root.querySelector("#sdTasteLivelyBtn")._fn()');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 5000);
  expect(rerenders).toBe(1);
  expect(ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])')).toContain('办起社区试吃日了');
  // 已办着再点简单办：红字拦下不扣钱
  ev(g, '__d.root.querySelector("#sdTasteSimpleBtn")._fn()');
  const msgEl = ev(g, '__d.root.querySelector("#sdOpsMsg")');
  expect(msgEl.textContent).toContain('正办着社区试吃日');
  expect(msgEl.style.color).toBe('#FF9D9D');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 5000);
});
