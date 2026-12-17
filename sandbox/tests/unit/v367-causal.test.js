/* twin v3.67 · 食安这件事怎么传到账上（causal367.js）：
 * 食安档案/投诉抽检线索→监管核查立案认定多结果→街坊
 * 口碑媒体动静→门店与集团账拆解，五步追踪只读现账不
 * 另造算法不双计；抽检逐笔、媒体逐篇没账明说暂缺不
 * 编；投诉不等于违法；各城各算各、未受影响的店不跟着
 * 变；老板亲手提交核查材料/安排整改透传 reg366Act、
 * 公开说明透传 brand344Care 真办，现金只扣一次，拒绝
 * 零副作用，只看不落键，办完回看对照。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 311 = 2027年3月10日。广州1店天河区珠江新城，
 * 健康 55、评分 3.6：食安与投诉线索都在，消防年检已
 * 过期，风险高，今天结账 200 人营收 9900。本月营收
 * 30 万、食材 9 万、人工 6 万、租金 3 万、水电 1 万、
 * 退款 1 千、税费 2 千，利润 10.7 万。深圳1店健康
 * 90、评分 4.6 没挂事；广州2店同城健康 88、评分 4.6。
 * 现金 50 万，会员账记着数，公开说明办得成。 */
function fresh(withAux = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withAux) {
    load(g, 'store-equipsafe-ops.js');
    load(g, 'gov352.js');
    load(g, 'compliance360.js');
    load(g, 'reg364.js');
    load(g, 'reg366.js');
    load(g, 'member-deep-ops.js');
    load(g, 'brand-ops.js');
    load(g, 'unitecon355.js');
  }
  load(g, 'causal367.js');
  ev(g, `
  GAME.state.time.day = 311; gDay = 311;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河区珠江新城',
      kind: '快餐', area: 150, seats: 60, staff: 12, status: '营业中',
      revenue: 9900, todayCust: 200, health: 55, rating: 3.6 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', district: '南山区',
      zone: '海岸城', kind: '烘焙', area: 80, seats: 24, staff: 6,
      status: '营业中', revenue: 4200, todayCust: 140, health: 90, rating: 4.6 },
    { id: 3, name: '行无疆·广州2店', city: '广州', zone: '天河区珠江新城',
      kind: '快餐', area: 90, seats: 30, staff: 7, status: '营业中',
      revenue: 5100, todayCust: 110, health: 88, rating: 4.6 }
  ];
  GAME.state.money.cash = 500000;
  var _d = GAME.state.time.day;
  GAME.state.cross.law = { licenses: [
    { id: 'lic-1-food', storeId: 1, type: 'food', expiryDay: _d + 20,
      status: '有效', fineDue: 0 },
    { id: 'lic-1-fire', storeId: 1, type: 'fire', expiryDay: _d - 5,
      status: '已过期', fineDue: 3000 },
    { id: 'lic-1-health', storeId: 1, type: 'health', expiryDay: _d + 200,
      status: '有效', fineDue: 0 },
    { id: 'lic-2-food', storeId: 2, type: 'food', expiryDay: _d + 800,
      status: '有效', fineDue: 0 },
    { id: 'lic-2-fire', storeId: 2, type: 'fire', expiryDay: _d + 300,
      status: '有效', fineDue: 0 },
    { id: 'lic-2-health', storeId: 2, type: 'health', expiryDay: _d + 200,
      status: '有效', fineDue: 0 },
    { id: 'lic-3-food', storeId: 3, type: 'food', expiryDay: _d + 800,
      status: '有效', fineDue: 0 },
    { id: 'lic-3-fire', storeId: 3, type: 'fire', expiryDay: _d + 300,
      status: '有效', fineDue: 0 },
    { id: 'lic-3-health', storeId: 3, type: 'health', expiryDay: _d + 200,
      status: '有效', fineDue: 0 }
  ] };
  GAME.state.cross.qa = {
    inspections: [{ storeId: 1, day: _d - 3 }],
    issues: [{ storeId: 1, status: '整改中', level: '重大', qaItems: [
      { name: '冷链温度', level: '重大', text: '冷藏柜温度超标' },
      { name: '食品留样', level: '较重', text: '留样记录缺两天' }
    ] }]
  };
  GAME.state.cross.supply356 = { v: 1, seq: 1, orders: [
    { docNo: 'CG-20270305-001', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '华南食材集采', day: _d - 5 }
  ], locks: {} };
  GAME.state.member = {
    total: 124380,
    byTier: { normal: 77200, silver: 29850, gold: 13680, black: 3650 },
    stored: { balance: 3860000 },
    points: { issued: 5000000, redeemed: 3200000, expired: 300000,
      liabilityYuan: 15000 },
    sleep: [
      { tier: 'normal', count: 8000, lost: 3000, sleepDays: 135 },
      { tier: 'silver', count: 2000, lost: 800, sleepDays: 135 },
      { tier: 'gold', count: 700, lost: 250, sleepDays: 135 },
      { tier: 'black', count: 150, lost: 50, sleepDays: 135 }
    ],
    deep: { memberDay: { enabled: false, dayOfMonth: 18 },
      winback: { campaigns: [] } }
  };
  GAME.state.money.journal = [
    ['rev_store', 30000000, 1], ['food', -9000000, 1],
    ['labor', -6000000, 1], ['rent', -3000000, 1],
    ['util', -1000000, 1], ['refund', -100000, 1], ['tax', -200000, 1]
  ].map(function (x) {
    return { day: 305, acct: x[0], amountC: x[1],
      bizRef: { type: 'store', id: x[2] } };
  });`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null, eco: GAME.state.eco || null })`);
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; gDay = ${d};`);

test('一条链摆清：档案线索→监管认定→口碑→店账→插手处，钱只拆不扣', () => {
  const g = fresh();
  const v = J(g, `causal367View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2027年3月10日');
  expect(v.chain.map(c => c.step)).toEqual(
    ['源头食安档案与投诉抽检线索', '监管核查立案认定',
     '街坊口碑与媒体动静', '落到门店与集团账', '你能插手']);
  expect(v.source.health).toBe(55);
  expect(v.source.rating).toBe(3.6);
  expect(v.source.grade).toBe('高');
  expect(v.source.clueCount).toBeGreaterThanOrEqual(2);
  expect(v.source.samplingKnown).toBe(false);
  expect(v.chain[0].text).toContain('投诉不等于违法');
  expect(v.chain[0].text).toContain('不是处罚依据');
  expect(v.chain[0].text).toContain('抽检哪天抽了什么');
  expect(v.missing.join('')).toContain('抽检哪天抽了什么');
  expect(v.regulator.known).toBe(true);
  expect(v.regulator.agencyName).toBe('广州市天河区市场监督管理局');
  expect(v.regulator.patrolNextTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.regulator.outcomes).toContain('核查后未发现违法，不予立案');
  expect(v.chain[1].text).toContain('排期由监管那边按辖区风险定，咱们改不了');
  expect(v.chain[1].text).toContain('可能的结果');
  expect(v.reputation.rating).toBe(3.6);
  expect(v.reputation.mediaKnown).toBe(false);
  expect(v.chain[2].text).toContain('媒体哪天报了什么');
  expect(v.chain[2].text).toContain('不把口碑折成钱加进营收');
  expect(v.missing.join('')).toContain('媒体哪天报了什么');
  expect(v.impact.todayCust).toBe(200);
  expect(v.impact.month.revenueYuan).toBe(300000);
  expect(v.impact.month.profitYuan).toBe(107000);
  expect(v.impact.text).toContain('经营利润 ▲ ¥107,000');
  expect(v.impact.text).toContain('不另扣一遍');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  const submit = v.actions.find(a => a.key === 'submit');
  const rectify = v.actions.find(a => a.key === 'rectify');
  const statement = v.actions.find(a => a.key === 'statement');
  expect(submit.can).toBe(true);
  expect(submit.exit).toBe('reg366');
  expect(rectify.can).toBe(false); /* 还没认定责令整改，不白花整改费 */
  expect(statement).toMatchObject({ can: true, costYuan: 9000 });
  expect(v.canAct).toBe(true);
  const html = ev(g, `causal367CardHTML(1)`);
  expect(html).toContain('食安这件事怎么传到账上');
  expect(html).toContain('亲手提交核查材料');
  expect(html).toContain('亲手公开说明并回访客人');
  expect(html).toContain('各座城各算各的');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30,.96)'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  for (const bad of ['引擎', '事件队列', '状态机', '模型', 'LLM', '系数', '工作台']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, `typeof causal367Mount`)).toBe('function');
  expect(ev(g, `typeof causal367Bind`)).toBe('function');
});

test('区域各算各：各城客人挂着事的店分开，未受影响的店不跟着变', () => {
  const g = fresh();
  const v = J(g, `causal367View(1)`);
  const byCity = Object.fromEntries(v.regions.map(r => [r.city, r]));
  expect(byCity['广州']).toMatchObject(
    { stores: 2, todayCust: 310, hangingStores: 1, isSelfCity: true });
  expect(byCity['深圳']).toMatchObject(
    { stores: 1, todayCust: 140, hangingStores: 0 });
  expect(v.chain[2].text).toContain('另一座城的店不跟着少客');
  /* 没挂事的深圳店：三项都不用插手 */
  const v2 = J(g, `causal367View(2)`);
  expect(v2.source.grade).toBe('低');
  expect(v2.actions.every(a => !a.can)).toBe(true);
  expect(v2.canAct).toBe(false);
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `causal367CardHTML(1); causal367View(2); causal367View(3);
    _causal367SelStore = 2; causal367CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal367)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg366)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.brand344)`)).toBe(false);
});

test('亲手提交核查材料→认定罚款只扣一次→回看对照，只动这一家店', () => {
  const g = fresh();
  const r = J(g, `causal367Act(1, 'submit', {})`);
  expect(r.ok).toBe(true);
  expect(r.exit).toBe('reg366Act');
  expect(r.docNo).toMatch(/^SA-20270310-001$/);
  expect(r.cost).toBe(19800); /* 健康 55 认定严重问题，罚款照监管账 */
  expect(r.reviewDay).toBe(318);
  expect(r.basis).toContain('老板亲手提交核查材料');
  expect(r.basis).toContain('投诉不等于违法');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 19800);
  const fines = J(g, `GAME.state.money.journal`)
    .filter(e => e.amountC === -19800 * 100);
  expect(fines).toHaveLength(1); /* 现金只在原出口扣一次 */
  /* 罚款已记账，卡上只对照不重复扣；别家店没案件 */
  const v = J(g, `causal367View(1)`);
  expect(v.impact.fineYuan).toBe(19800);
  expect(v.impact.text).toContain('不在这家店账上重复扣');
  expect(J(g, `causal367View(2)`).regulator.openCaseCount).toBe(0);
  /* 冷却内重复交材料拒绝，钱与台账不动 */
  const before = snap(g);
  expect(J(g, `causal367Act(1, 'submit', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, r.reviewDay);
  const cash = ev(g, `GAME.state.money.cash`);
  const v2 = J(g, `causal367View(1)`);
  expect(v2.entries).toHaveLength(1);
  expect(v2.entries[0].outcomeDone).toBe(true);
  expect(v2.entries[0].outcomeTxt).toContain('只对照');
  expect(v2.entries[0].outcomeTxt).toContain('不把变化全算在这一回插手头上');
  expect(v2.entries[0].outcomeTxt).toContain('不另结一笔钱');
  expect(ev(g, `GAME.state.money.cash`)).toBe(cash);
  expect(ev(g, `causal367CardHTML(1)`)).toContain(r.docNo);
});

test('认定责令整改后亲手安排整改→等复查回看，整改费只付一次', () => {
  const g = fresh();
  ev(g, `causal367Act(1, 'submit', {});`);
  const v = J(g, `causal367View(1)`);
  const rectify = v.actions.find(a => a.key === 'rectify');
  expect(rectify).toMatchObject({ can: true, costYuan: 8000 });
  expect(v.impact.rectifyDueYuan).toBe(8000);
  expect(v.impact.text).toContain('没安排就不算已花');
  const r = J(g, `causal367Act(1, 'rectify', {})`);
  expect(r.ok).toBe(true);
  expect(r.exit).toBe('reg366Act');
  expect(r.cost).toBe(8000);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 19800 - 8000);
  const v2 = J(g, `causal367View(1)`);
  expect(v2.regulator.cases[0].status).toBe('rectifying');
  expect(v2.impact.rectifyDueYuan).toBe(0);
  /* 整改中重复安排拒绝；别家店不跟着改 */
  const before = snap(g);
  expect(J(g, `causal367Act(1, 'rectify', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(J(g, `causal367View(3)`).regulator.openCaseCount).toBe(0);
  setDay(g, r.reviewDay);
  const v3 = J(g, `causal367View(1)`);
  const entry = v3.entries.find(e => e.kind === 'rectify');
  expect(entry.outcomeDone).toBe(true);
  expect(entry.outcomeTxt).toContain('整改中等复查');
  expect(entry.outcomeTxt).toContain('只对照');
});

test('亲手公开说明并回访客人→管期后回看口碑对照，不改案件评分', () => {
  const g = fresh();
  const r = J(g, `causal367Act(1, 'statement', {})`);
  expect(r.ok).toBe(true);
  expect(r.exit).toBe('brand344Care');
  expect(r.cost).toBe(9000);
  expect(r.reviewDay).toBe(325);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 9000);
  /* 公开说明不改这家店的线索与评分 */
  const v = J(g, `causal367View(1)`);
  expect(v.source.rating).toBe(3.6);
  expect(v.source.clueCount).toBeGreaterThanOrEqual(2);
  /* 管期内重复公开说明拒绝，钱与台账不动 */
  const before = snap(g);
  expect(J(g, `causal367Act(1, 'statement', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, r.reviewDay);
  const cash = ev(g, `GAME.state.money.cash`);
  const v2 = J(g, `causal367View(1)`);
  expect(v2.entries[0].outcomeDone).toBe(true);
  expect(v2.entries[0].outcomeTxt).toContain('口碑只是大家对牌子的看法');
  expect(v2.entries[0].outcomeTxt).toContain('不另结一笔钱');
  expect(ev(g, `GAME.state.money.cash`)).toBe(cash);
});

test('拒绝零副作用：假店、假动作、没挂事、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `causal367Act(999, 'submit', {})`).reason).toBe('store');
  expect(J(g, `causal367Act('__proto__', 'rectify', {})`).reason).toBe('store');
  expect(J(g, `causal367Act(1, '指挥巡查', {})`).reason).toBe('action');
  expect(J(g, `causal367Act(2, 'statement', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal367)`)).toBe(false);
  ev(g, `GAME.state.money.cash = 100;`);
  const poor = J(g, `causal367Act(1, 'statement', {})`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('现金不够');
  expect(ev(g, `GAME.state.money.cash`)).toBe(100);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal367)`)).toBe(false);
});

test('读不到明说暂缺不编：各账不在场不干预，链照摆现账有的', () => {
  const g = fresh(false);
  const v = J(g, `causal367View(1)`);
  expect(v.known).toBe(true);
  expect(v.chain).toHaveLength(5);
  expect(v.source.health).toBe(55); /* 门店现账照读 */
  expect(v.source.rating).toBe(3.6);
  expect(v.source.clueCount).toBeNull();
  expect(v.regulator.known).toBe(false);
  expect(v.regulator.openCaseCount).toBeNull();
  expect(v.impact.month).toBeNull();
  expect(v.impact.todayCust).toBe(200);
  expect(v.missing.join('')).toContain('抽检哪天抽了什么');
  expect(v.missing.join('')).toContain('媒体哪天报了什么');
  expect(v.missing.join('')).toContain('食安档案的账暂缺');
  expect(v.missing.join('')).toContain('监管那边的账暂缺');
  expect(v.missing.join('')).toContain('品牌声量与口碑的账暂缺');
  expect(v.actions.every(a => !a.can)).toBe(true);
  const before = snap(g);
  expect(J(g, `causal367Act(1, 'submit', {})`).reason).toBe('missing');
  expect(J(g, `causal367Act(1, 'rectify', {})`).reason).toBe('missing');
  expect(J(g, `causal367Act(1, 'statement', {})`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `causal367Act(1, 'statement', {});`);
  expect(ev(g, `!!GAME.state.cross.causal367`)).toBe(true);
  ev(g, `causal367Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    entries: [
      { docNo: 'SA-20270310-005', kind: 'submit', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州', zone: '天河区珠江新城',
        actionName: '提交核查材料', cost: 0, clueCount: 2,
        openCaseCount: 0, health: 55, rating10: 36, todayCust: 200,
        revenueYuan: 9900, fineYuan: 0, profitYuan: 107000,
        day: 99999, reviewDay: 99999, basis: '交材料', extra: 'drop' },
      { docNo: 'SA-20270310-006', kind: 'hack', storeId: 1,
        cost: 100, day: 311 },
      { docNo: 'XX-1', kind: 'submit', storeId: '__proto__',
        cost: 100, day: 311 }
    ] });`);
  const st = J(g, `GAME.state.cross.causal367`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].cost).toBe(0); /* 认定一般问题不花钱，零也留 */
  expect(st.entries[0].day).toBeLessThanOrEqual(311);
  expect(st.entries[0].reviewDay).toBeLessThanOrEqual(st.entries[0].day + 40);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `causal367Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal367)`)).toBe(false);
});
