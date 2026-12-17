/* twin v3.16 · 信息技术中心校准（it-ops.js）：门店系统巡检查隐患、
 * 整改真扣钱等工期、逾期隐患只经门店健康一处封顶传导、备份恢复
 * 演练管一个季度、离职账号按真实离职记录清查、整批整改过大额门；
 * 开局零变化、拒绝零副作用、坏档清洗、旧档兼容（格式仍 1）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 500000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj
  load(g, 'it-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 65, rating: 4.4, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 92, rating: 4.6, status: '营业中' }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.employees.flows = [];`);
  return g;
}
function adv(g, n) {
  ev(g, `gDay += ${n};`); // gDay 与 GAME.state.time.day 同一格，只加一次
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    itops: (GAME.state.cross && GAME.state.cross.itops) || null,
    health: GAME.state.stores.list.map(s => s.health) })`);
}

test('开局零变化：看运维卡不落键不动账，安稳分还没摸过底，待回收账号为零', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'itOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.storeCount).toBe(2);
  expect(v.inspectCost).toBe(1200);
  expect(v.hazardTotal).toBe(0);
  expect(v.acct.pending).toBe(0);
  const eff = J(g, 'itOpsEffect()');
  expect(eff).toEqual({ engaged: false, securityScore: null, hazardTotal: 0, overdueStores: [], drillValid: false, pendingAccounts: 0 });
  const html = ev(g, 'itOpsHTML()');
  expect(html).toContain('门店系统运维');
  expect(html).toContain('还没巡检过');
  expect(J(g, 'itOpsTick()')).toEqual({ done: [], hazardsFound: 0, healthDelta: 0 });
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.itops')).toBeUndefined();
});

test('巡检真扣钱等天数：店况差的店查出隐患，好店干净，重复巡检拒绝零副作用', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, 'itOpsInspect({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1200);
  expect(cash(g)).toBe(cash0 - 1200);
  const before = snap(g);
  expect(J(g, 'itOpsInspect({})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  adv(g, 1);
  const tick = J(g, 'itOpsTick()');
  expect(tick.hazardsFound).toBe(2); // 广州1店健康 65 → 2 项；客村店干净
  const v = J(g, 'itOpsView()');
  expect(v.hazards.length).toBe(1);
  expect(v.hazards[0].storeName).toBe('行无疆·广州1店');
  expect(v.hazards[0].count).toBe(2);
  expect(v.hazards[0].fixCost).toBe(9000);
  expect(cash(g)).toBe(cash0 - 1200); // 巡完不再扣钱
  expect(J(g, 'itOpsTick()').hazardsFound).toBe(0); // 重复结算不重复记
});

test('因果联动：隐患拖过两周只经门店健康掉分，每店每天封顶 1 分，整改后止血销项', () => {
  const g = fresh();
  J(g, 'itOpsInspect({})');
  adv(g, 1);
  J(g, 'itOpsTick()');
  const h0 = ev(g, 'GAME.state.stores.list[0].health');
  adv(g, 14);
  expect(J(g, 'itOpsTick()').healthDelta).toBe(0); // 两周内不伤店况
  adv(g, 1);
  expect(J(g, 'itOpsTick()').healthDelta).toBe(-1);
  expect(J(g, 'itOpsTick()').healthDelta).toBe(0); // 同一天不重复扣
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(h0 - 1);
  expect(ev(g, 'GAME.state.stores.list[1].health')).toBe(92); // 好店不受牵连
  const eff = J(g, 'itOpsEffect()');
  expect(eff.overdueStores).toEqual([1]);
  const cash0 = cash(g);
  const fix = J(g, 'itOpsFixBatch({})');
  expect(fix.ok).toBe(true);
  expect(fix.cost).toBe(9000);
  expect(cash(g)).toBe(cash0 - 9000);
  adv(g, 1);
  expect(J(g, 'itOpsTick()').healthDelta).toBe(0); // 整改中不再掉分
  adv(g, 2);
  J(g, 'itOpsTick()');
  expect(J(g, 'itOpsView()').hazardTotal).toBe(0);
  adv(g, 30);
  expect(J(g, 'itOpsTick()').healthDelta).toBe(0);
});

test('备份恢复演练：真扣钱等三天，管一个季度，过期拖过一个月安稳分往下掉', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, 'itOpsDrill({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(16000);
  expect(cash(g)).toBe(cash0 - 16000);
  expect(J(g, 'itOpsDrill({})').ok).toBe(false);
  adv(g, 3);
  J(g, 'itOpsTick()');
  let v = J(g, 'itOpsView()');
  expect(v.drill.valid).toBe(true);
  const scoreValid = J(g, 'itOpsEffect()').securityScore;
  adv(g, 90 + 31);
  J(g, 'itOpsTick()');
  v = J(g, 'itOpsView()');
  expect(v.drill.valid).toBe(false);
  expect(v.drill.overdueDays).toBe(31);
  expect(J(g, 'itOpsEffect()').securityScore).toBeLessThan(scoreValid);
});

test('离职账号清查：待回收数读真实离职记录，清查后归零，没人离职拒绝花钱', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'itOpsAcctClean({})').ok).toBe(false);
  expect(snap(g)).toEqual(before); // 拒绝零副作用、不落键
  ev(g, `GAME.state.employees.flows = [
    { day: gDay - 2, kind: '离职', text: '甲离职' },
    { day: gDay - 1, kind: '离职', text: '乙离职' },
    { day: gDay - 1, kind: '入职', text: '丙入职' }
  ];`);
  expect(J(g, 'itOpsView()').acct.pending).toBe(2);
  const cash0 = cash(g);
  const r = J(g, 'itOpsAcctClean({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(cash(g)).toBe(cash0 - 8000);
  adv(g, 5);
  J(g, 'itOpsTick()');
  const v = J(g, 'itOpsView()');
  expect(v.acct.pending).toBe(0);
  expect(v.acct.cleanedTotal).toBe(2);
  ev(g, `GAME.state.employees.flows.unshift({ day: gDay, kind: '离职', text: '丁离职' });`);
  expect(J(g, 'itOpsView()').acct.pending).toBe(1); // 清查之后新离职的重新计数
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(10000);
  const before = snap(g);
  const r = J(g, 'itOpsDrill({})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, 'itOpsInspect({})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, 'itOpsInspect({ founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(500000 - 1200);
});

test('坏档清洗与旧档兼容：原型键/天文数/重复单收回界内，旧档无键照常打开', () => {
  const g = fresh();
  ev(g, `itOpsRestore(JSON.parse('{"v":9,"seq":1e9,"jobs":[' +
    '{"id":"a","kind":"drill","dueDay":999999,"cost":1e9},' +
    '{"id":"a","kind":"drill","dueDay":1,"cost":1},' +
    '{"id":"__proto__","kind":"fix","dueDay":1}],' +
    '"hazards":{"__proto__":{"count":3,"foundDay":1},"1":{"count":99,"foundDay":-5},"x":{"count":2,"foundDay":1}},' +
    '"drill":{"lastDay":"坏"},"acct":{"cleanedTotal":1e9},"causal":{"day":1,"byStore":{"__proto__":-9,"1":-99}},"log":"坏"}'));`);
  const v = J(g, 'itOpsView()');
  expect(v.hazards.length).toBe(1);
  expect(v.hazards[0].count).toBe(3); // 99 钳回 3
  expect(v.acct.cleanedTotal).toBe(100000);
  expect(ev(g, 'GAME.state.cross.itops.jobs.length')).toBe(1);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'itOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.itops')).toBeUndefined();
  expect(J(g, 'itOpsView()').engaged).toBe(false);
  expect(ev(g, 'itOpsHTML()')).toContain('门店系统运维');
});

test('文案只写游戏世界的事：运维卡不出现实现说法', () => {
  const g = fresh();
  J(g, 'itOpsInspect({})');
  adv(g, 1);
  const html = ev(g, 'itOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('data-ito-fix="1"');
});
