/* twin v2.37 · 动态世界事件：七类事（食材涨价/对手低价/店长想走/大商场开业/
 * 银行收紧/口味变化/商圈衰退）预警→发酵→后果→复盘，随机抽查与真实经营
 * 状态权重结合，应对拍板花公司现金并真改后果，影响落到真账/真客流/真状态。
 * 日期锚点：第 214 天接手，前 30 天保护期；测试多在第 300 天构造事件。
 * 日营收基数（无 SIM 时）：68 家店 × 有档案店日营收 ¥5,200 = ¥353,600（v4.29 读真营收）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, createGame } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KINDS = ['ingredient', 'rival', 'manager', 'mall', 'bank', 'preference', 'district'];

function fresh(cash = 1000000) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'world/events.js'), 'utf8'), g, { filename: 'world/events.js' });
  ev(g, `gDay = 300; GAME.state.money.cash = ${cash};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function ov(g) { return J(g, 'wevOverview()'); }
/* 把其余各类事的冷却冻住，免得长跨度 tick 时随机抽查又冒出新事搅账 */
function freezeOthers(g) {
  ev(g, `GAME.state.worldEvents.cooldowns = { ${KINDS.map(k => `${k}: 999999`).join(', ')} };`);
}
function tickTo(g, day) {
  /* gDay 跳变会惊动其他模块的日结入账；把现金按住，只测本系统的账 */
  const c = cash(g);
  ev(g, `gDay = ${day}; GAME.state.money.cash = ${c};`);
  return J(g, `wevTick(${day})`);
}
function spawn(g, kind, sev = 2, day = 300) {
  const r = J(g, `wevSpawn('${kind}', { day: ${day}, severity: ${sev} })`);
  expect(r.ok).toBe(true);
  freezeOthers(g);
  return r.event;
}

test('查看不落键：总览/客流/贷款条件/整页渲染都不惊动状态，入口齐全', () => {
  const g = fresh();
  const o = ov(g);
  expect(o.active).toEqual([]);
  expect(o.history).toEqual([]);
  expect(o.factors).toEqual({ traffic: 1, costMul: 1 });
  expect(o.loanPenalty.active).toBe(false);
  expect(J(g, 'wevFactors()')).toEqual({ traffic: 1, costMul: 1 });
  expect(J(g, 'wevLoanPenalty()').limitMul).toBe(1);
  g.__B = { innerHTML: '' };
  expect(ev(g, 'wevHome(__B)')).toBe(true);
  expect(g.__B.innerHTML).toContain('风平浪静');
  expect(g.__B.innerHTML).toContain('过去的事');
  expect(ev(g, 'GAME.state.worldEvents')).toBeUndefined();
  expect(ev(g, 'typeof GAME.sel.wevOverview')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.worldEvents.respond')).toBe('function');
  expect(ev(g, 'typeof wevTick')).toBe('function');
  expect(ev(g, 'WEV_READY')).toBe(true);
});

test('源码禁 Math.random 调用（确定性哈希抽查，账目可复现）', () => {
  const src = fs.readFileSync(path.join(SANDBOX, 'world/events.js'), 'utf8');
  expect(/Math\.random\s*\(/.test(src)).toBe(false);
  const g1 = fresh(); const g2 = fresh();
  const a = spawn(g1, 'ingredient');
  const b = spawn(g2, 'ingredient');
  expect(a.title).toBe(b.title);
  expect(a.dailyYuan).toBe(b.dailyYuan);
  expect(a.endDay).toBe(b.endDay);
  expect(J(g1, "wevTriggerChance('bank', 400)").roll)
    .toBe(J(g2, "wevTriggerChance('bank', 400)").roll);
});

test('开局保护期不触发：前 30 天逐日抽查全被挡下', () => {
  const g = fresh();
  ev(g, 'GAME.state.worldEvents = { seq: 0, active: [], history: [], lastTickDay: 213, cooldowns: {}, ledger: [] };');
  const r = tickTo(g, 243);
  expect(r.spawned).toEqual([]);
  expect(ov(g).active).toEqual([]);
  const c = J(g, "wevTriggerChance('ingredient', 243)");
  expect(c.wouldTrigger).toBe(false);
  expect(c.reason).toContain('开局');
});

test('因果权重：现金紧贷款重时银行收紧概率明显更高，查看不落键', () => {
  const g = fresh(100000);
  ev(g, 'GAME.state.money.loan = 5000000;');
  const tight = J(g, "wevTriggerChance('bank', 400)");
  ev(g, 'GAME.state.money.cash = 30000000; GAME.state.money.loan = 0;'); /* v4.29 现金量级：开局1266万，宽松须真宽松 */
  const loose = J(g, "wevTriggerChance('bank', 400)");
  expect(tight.weight).toBeGreaterThan(loose.weight);
  expect(tight.p).toBeGreaterThan(loose.p * 3);
  expect(ev(g, 'GAME.state.worldEvents')).toBeUndefined();
});

test('确定性触发：构造现金紧张，抽查命中的那天银行收紧真发生', () => {
  const g = fresh(80000);
  ev(g, 'GAME.state.money.loan = 5000000;');
  let hitDay = null;
  for (let d = 244; d < 1200 && !hitDay; d++) {
    const scan = J(g, `wevTriggerScan(${d})`);
    if (scan[0] === 'bank') hitDay = d;
  }
  expect(hitDay).not.toBeNull();
  ev(g, `GAME.state.worldEvents = { seq: 0, active: [], history: [], lastTickDay: ${hitDay - 1}, cooldowns: {}, ledger: [] };`);
  const r = tickTo(g, hitDay);
  expect(r.spawned).toHaveLength(1);
  expect(ov(g).active[0].kind).toBe('bank');
  expect(ov(g).active[0].phase).toBe('预警');
});

test('阶段流转与每日真扣现金：预警不动钱、发酵扣一半、后果扣全额、结束入历史', () => {
  const g = fresh();
  const ev0 = spawn(g, 'ingredient'); // 中档：每日 ¥353,600×1.5% = ¥5,304
  expect(ev0.dailyYuan).toBe(5304);
  expect(ev0.phase).toBe('预警');
  expect(ev0.warnEndDay).toBe(302);
  expect(ev0.fermentEndDay).toBe(305);
  expect(ev0.endDay).toBe(322); // 后果期 14+3 天（中档）
  tickTo(g, 302);
  expect(cash(g)).toBe(1000000); // 预警期只是苗头
  expect(ov(g).active[0].phase).toBe('预警');
  tickTo(g, 303);
  expect(ov(g).active[0].phase).toBe('发酵');
  // v2.74 起涨价钱走菜品成本，不再每日扣现金（防双计）
  expect(cash(g)).toBe(1000000);
  tickTo(g, 306);
  expect(ov(g).active[0].phase).toBe('后果');
  expect(cash(g)).toBe(1000000);
  expect(J(g, 'wevFactors()').costMul).toBe(1.12);
  expect(ov(g).active[0].estIngredientYuan).toBeGreaterThan(0); // 估算多花记在菜成本里
  tickTo(g, 323);
  const o = ov(g);
  expect(o.active).toEqual([]);
  expect(o.history).toHaveLength(1);
  expect(o.history[0].phase).toBe('已过去');
  expect(o.history[0].review).toContain('硬扛到底');
  expect(o.history[0].totalCostYuan).toBe(0); // 硬扛不另扣现金，钱在菜成本里
  expect(o.history[0].estIngredientYuan).toBeGreaterThan(0);
  expect(cash(g)).toBe(1000000);
  expect(J(g, 'wevFactors()')).toEqual({ traffic: 1, costMul: 1 });
});

test('同日重复 tick 不重复扣钱；跳天补齐有上限', () => {
  const g = fresh();
  spawn(g, 'ingredient');
  tickTo(g, 310);
  const before = cash(g);
  const again = tickTo(g, 310);
  expect(again.skipped).toBe(true);
  expect(cash(g)).toBe(before);
  const g2 = fresh();
  ev(g2, 'GAME.state.worldEvents = { seq: 0, active: [], history: [], lastTickDay: 300, cooldowns: {}, ledger: [] };');
  const jump = tickTo(g2, 1000);
  expect(jump.truncated).toBe(true);
  expect(jump.fromDay).toBe(1000 - 119);
});

test('应对选择改变后果：囤货总花费小于硬扛，涨价转嫁少扣钱但客流受损', () => {
  const hard = fresh();
  spawn(hard, 'ingredient');
  tickTo(hard, 323);
  const hardCost = ov(hard).history[0].estIngredientYuan;

  const g = fresh();
  const e = spawn(g, 'ingredient');
  const r = J(g, `GAME.mut.worldEvents.respond('${e.id}', 'stockpile')`);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(5304 * 8);
  expect(cash(g)).toBe(1000000 - 42432);
  tickTo(g, 323);
  const stockedCost = ov(g).history[0].totalCostYuan;
  expect(stockedCost).toBe(42432); // 只剩囤货本身的钱，涨价钱走菜成本
  expect(ov(g).history[0].estIngredientYuan).toBeLessThan(hardCost); // 囤货把菜成本涨幅压下来
  expect(ov(g).history[0].review).toContain('提前囤货');

  const g2 = fresh();
  const e2 = spawn(g2, 'ingredient');
  expect(J(g2, `wevRespond('${e2.id}', 'raise-price')`).ok).toBe(true);
  tickTo(g2, 310);
  expect(J(g2, 'wevFactors()').traffic).toBe(0.97);
  expect(J(g2, 'wevFactors()').costMul).toBeCloseTo(1 + 0.12 * 0.45, 3);
  // 已拍板不能改口
  expect(J(g2, `wevRespond('${e2.id}', 'endure')`).ok).toBe(false);
});

test('现金不够明确拒绝且零副作用', () => {
  const g = fresh(1000);
  const e = spawn(g, 'ingredient');
  const r = J(g, `wevRespond('${e.id}', 'stockpile')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('不够');
  expect(cash(g)).toBe(1000);
  expect(ov(g).active[0].choice).toBeNull();
  expect(J(g, `wevRespond('no-such', 'endure')`).ok).toBe(false);
  expect(J(g, `wevRespond('${e.id}', 'no-such')`).ok).toBe(false);
});

test('食材涨价不再每日扣现金：现金再紧也不扣、不记未付账（钱走菜成本）', () => {
  const g = fresh();
  spawn(g, 'ingredient');
  tickTo(g, 305);
  ev(g, 'GAME.state.money.cash = 100;');
  tickTo(g, 306);
  expect(cash(g)).toBe(100);
  const o = ov(g);
  expect(o.active[0].unpaidYuan).toBe(0);
  expect(o.active[0].estIngredientYuan).toBeGreaterThan(0);
});

test('客流类事件：对手低价压客流、跟降拉回；新商场入驻多客流还有进账', () => {
  const g = fresh();
  const e = spawn(g, 'rival');
  tickTo(g, 310);
  expect(J(g, 'wevFactors()').traffic).toBe(0.9);
  const g2 = fresh();
  const e2 = spawn(g2, 'rival');
  const r = J(g2, `wevRespond('${e2.id}', 'match-price')`);
  expect(r.costYuan).toBe(Math.round(ev(g2, `GAME.state.worldEvents.active.find(x => x.id === '${e2.id}').revBaseYuan`) * 0.35)); // 基数读真营收（v4.29）
  tickTo(g2, 310);
  expect(J(g2, 'wevFactors()').traffic).toBe(0.985);

  const g3 = fresh();
  const e3 = spawn(g3, 'mall');
  expect(J(g3, `wevRespond('${e3.id}', 'pop-up')`).ok).toBe(true);
  tickTo(g3, 310);
  expect(J(g3, 'wevFactors()').traffic).toBe(1.08);
  expect(ov(g3).active[0].totalGainYuan).toBeGreaterThan(0);
  expect(ov(g3).ledger.some(l => l.amountYuan > 0)).toBe(true);
});

test('银行收紧：贷款条件惩罚、储备不足按日收费、找小银行减半、提前还贷真还', () => {
  const g = fresh();
  const e = spawn(g, 'bank'); // 储备要求 ¥353,600×2.5 = ¥884,000
  expect(e.reserveYuan).toBe(884000);
  tickTo(g, 310);
  const p = J(g, 'wevLoanPenalty()');
  expect(p.active).toBe(true);
  expect(p.rateAddBp).toBe(100);
  expect(p.limitMul).toBe(0.7);
  expect(p.reserveYuan).toBe(884000);
  ev(g, 'GAME.state.money.cash = 100000;');
  tickTo(g, 311);
  expect(cash(g)).toBe(100000 - 784); // 差额 784,000 × 0.1%（储备 884,000）
  const r = J(g, `wevRespond('${e.id}', 'small-bank')`);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(88400);
  const p2 = J(g, 'wevLoanPenalty()');
  expect(p2.rateAddBp).toBe(50);
  expect(p2.reserveYuan).toBe(442000);

  const g2 = fresh();
  const e2 = spawn(g2, 'bank');
  const r2 = J(g2, `wevRespond('${e2.id}', 'repay-early')`);
  expect(r2.ok).toBe(true);
  expect(r2.costYuan).toBe(180000); // 贷款 180 万的 10%
  expect(cash(g2)).toBe(820000);
  expect(ev(g2, 'GAME.state.money.loan')).toBe(1620000);
});

test('店长想走：挽留加薪真涨月薪并缩短动荡；放行则结束那天人真离开', () => {
  const setup = () => {
    const g = fresh();
    ev(g, `GAME.state.employees.list = [
      { id: 1, name: '赵明轩', pos: '店长', slot: '店长', level: '经理', perf: 50, workload: 120, risk: '高', salary: 15000, storeName: '行无疆·广州1店' },
      { id: 2, name: '何丽娜', pos: '副店长', slot: '副店长', level: '主管', perf: 80, workload: 90, risk: '低', salary: 9000 }
    ];`);
    return g;
  };
  const g = setup();
  const e = spawn(g, 'manager');
  expect(e.managerName).toBe('赵明轩');
  const r = J(g, `wevRespond('${e.id}', 'retain')`);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(30000);
  expect(ev(g, 'GAME.state.employees.list[0].salary')).toBe(17300);
  expect(ov(g).active[0].endDay).toBe(318 - 7);
  tickTo(g, 320);
  expect(ev(g, 'GAME.state.employees.list.length')).toBe(2); // 人留下了
  expect(ov(g).history[0].review).toContain('挽留加薪');

  const g2 = setup();
  const e2 = spawn(g2, 'manager');
  expect(J(g2, `wevRespond('${e2.id}', 'promote-deputy')`).ok).toBe(true);
  tickTo(g2, 320);
  expect(ev(g2, 'GAME.state.employees.list.map(x => x.name).join()')).toBe('何丽娜');
  expect(ov(g2).history[0].review).toContain('正式离职');
});

test('商圈衰退只牵连那片商圈的店；撤掉最弱一家真撤店、转让款进账', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = [
    { name: '天河一店', city: '广州', district: '天河', health: 60, revenue: 4000 },
    { name: '天河二店', city: '广州', district: '天河', health: 85, revenue: 6000 },
    { name: '天河三店', city: '广州', district: '天河', health: 80, revenue: 5500 },
    { name: '海珠一店', city: '广州', district: '海珠', health: 82, revenue: 5000 }
  ];`);
  const e = spawn(g, 'district');
  expect(e.district).toBe('天河');
  tickTo(g, 310);
  expect(J(g, "wevFactors({ district: '天河' })").traffic).toBe(0.84);
  expect(J(g, "wevFactors({ district: '海珠' })").traffic).toBe(1);
  expect(J(g, 'wevFactors()').traffic).toBeLessThan(1);
  const before = cash(g);
  const r = J(g, `wevRespond('${e.id}', 'close-store')`);
  expect(r.ok).toBe(true);
  expect(r.gainYuan).toBe(Math.round(ev(g, `GAME.state.worldEvents.active.find(x => x.id === '${e.id}').revBaseYuan`) * 0.7)); // 基数照这几家店真营收现算（v4.29）
  expect(cash(g)).toBe(before + r.gainYuan);
  expect(ev(g, 'GAME.state.stores.list.map(s => s.name).join()')).not.toContain('天河一店');
  expect(ev(g, 'GAME.state.stores.total')).toBe(67);
});

test('并行上限与同类冷却：三件事在闹时第四件进不来，过去后同类要缓一阵', () => {
  const g = fresh();
  spawn(g, 'ingredient');
  ev(g, 'GAME.state.worldEvents.cooldowns = {};'); // 解冻，容下第二件
  spawn(g, 'rival');
  ev(g, 'GAME.state.worldEvents.cooldowns = {};');
  spawn(g, 'preference');
  const fourth = J(g, "wevSpawn('mall', { day: 300, severity: 2 })");
  expect(fourth.ok).toBe(false);
  expect(fourth.reason).toContain('先处理完');
  tickTo(g, 327); // 三件都过去，冷却开始
  expect(ov(g).active).toEqual([]);
  const again = J(g, "wevSpawn('ingredient', { day: 330, severity: 2 })");
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('缓过来');
  ev(g, 'gDay = 383;');
  expect(J(g, "wevSpawn('ingredient', { day: 383, severity: 2 })").ok).toBe(true);
});

test('决策历史：发生、拍板、结算都记入（桩核对 + 真历史模块核对）', () => {
  const g = fresh();
  ev(g, 'histRecord = function (k, t, d, a) { (globalThis.__hist = globalThis.__hist || []).push({ k: k, t: t, d: d, a: a }); };');
  const e = spawn(g, 'ingredient');
  J(g, `wevRespond('${e.id}', 'stockpile')`);
  tickTo(g, 323);
  const hist = J(g, 'globalThis.__hist');
  expect(hist.length).toBeGreaterThanOrEqual(3);
  expect(hist[0].t).toContain('价格往上窜');
  expect(hist[1].t).toContain('提前囤货');
  expect(hist[1].a).toBe(-42432);
  expect(hist[2].t).toContain('告一段落');

  const g2 = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'history/history.js'), 'utf8'), g2, { filename: 'history/history.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'world/events.js'), 'utf8'), g2, { filename: 'world/events.js' });
  ev(g2, 'gDay = 300;');
  spawn(g2, 'rival');
  const decisions = J(g2, 'histDecisions(5)');
  expect(decisions.some(d => d.title.includes('对手推出低价产品'))).toBe(true);
});

test('旧档自愈：坏字段查看不崩、写入口逐项补齐；读档恢复防串档', () => {
  const g = fresh();
  const cooldowns = KINDS.map(k => `${k}: 999999`).join(', ');
  ev(g, `GAME.state.worldEvents = { seq: 'x', active: [{ kind: 'ingredient', startDay: 300 }, { kind: 'bogus' }, null],
    history: 'bad', lastTickDay: 'x', cooldowns: { ${cooldowns} } };`);
  const o = ov(g);
  expect(o.active).toHaveLength(1);
  expect(o.active[0].endDay).toBeGreaterThan(300);
  tickTo(g, 301);
  expect(Array.isArray(ev(g, 'GAME.state.worldEvents.history'))).toBe(true);
  expect(typeof ev(g, 'GAME.state.worldEvents.seq')).toBe('number');
  expect(ev(g, 'GAME.state.worldEvents.active.length')).toBe(1);
  expect(typeof ev(g, 'GAME.state.worldEvents.active[0].dailyYuan')).toBe('number');
  // 读档恢复：空存档删残留，有存档整域覆盖
  ev(g, 'wevRestore(null);');
  expect(ev(g, 'GAME.state.worldEvents')).toBeUndefined();
  ev(g, "wevRestore({ seq: 5, active: [], history: [], lastTickDay: 310, cooldowns: {}, ledger: [] });");
  expect(ev(g, 'GAME.state.worldEvents.seq')).toBe(5);
  expect(ov(g).active).toEqual([]);
});

test('界面：事件卡含阶段/剩余天数/应对按钮，点按钮拍板后重渲染', () => {
  const g = fresh();
  const e = spawn(g, 'ingredient');
  g.__B = { innerHTML: '' };
  ev(g, 'wevHome(__B)');
  expect(g.__B.innerHTML).toContain(e.title);
  expect(g.__B.innerHTML).toContain('预警');
  expect(g.__B.innerHTML).toContain('还剩约');
  expect(g.__B.innerHTML).toContain(`wevRespondUI('${e.id}','stockpile')`);
  expect(g.__B.innerHTML).toContain('提前囤货');
  expect(ev(g, `wevRespondUI('${e.id}', 'endure')`)).toBe(true);
  expect(g.__B.innerHTML).toContain('你已经拍板：硬扛');
  expect(ov(g).active[0].choice.id).toBe('endure');
});

test('与 sim 接线：expectedTraffic 真乘事件客流，日界真推进事件', () => {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'sim.js'), 'utf8'), g, { filename: 'sim.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'world/events.js'), 'utf8'), g, { filename: 'world/events.js' });
  ev(g, 'gDay = 310; GAME.state.money.cash = 1000000;');
  ev(g, "globalThis.__store = { id: 1, name: '测店', seats: 40, health: 80, city: '广州' };");
  const before = ev(g, 'SIM.expectedTraffic(__store, 310)');
  expect(before).toBeGreaterThan(0);
  const e = J(g, "wevSpawn('rival', { day: 300, severity: 2 })").event;
  freezeOthers(g);
  J(g, 'wevTick(310)');
  const after = ev(g, 'SIM.expectedTraffic(__store, 310)');
  expect(after).toBeLessThan(before);
  expect(after / before).toBeCloseTo(0.9, 1);
  // 日界入口真的推进事件（lastTickDay 跟上）
  ev(g, 'seedTalent(); enrichEMP(); SIM.reset(); SIM.bind();');
  ev(g, 'SIM._onDayBoundary(311)');
  expect(ev(g, 'GAME.state.worldEvents.lastTickDay')).toBe(311);
  expect(e.kind).toBe('rival');
});
