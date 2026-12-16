/* twin v3.63 · 街坊的钱怎么传到店里（causal363.js）：街坊
 * 收入→舍得花与价格敏感→商圈热度（发薪旬等）→门店订单
 * 客单成本利润拆解，五步追踪只读现账不另造系数不双计；
 * 各片商圈各算各、未调整的店不跟着变；老板亲手调研/按
 * 口味调整经街坊账现有出口真办，拒绝零副作用，只看不落
 * 键，办完回看对照。 */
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

/* 游戏日 311 = 2027年3月10日，发薪旬。广州天河店日营收
 * ¥10,000、结账 200 人、客单价 ¥50；本月流水营收
 * ¥300,000、食材 ¥90,000、人工 ¥60,000、租金 ¥30,000、
 * 水电 ¥10,000、退款 ¥1,000、税费 ¥2,000，利润
 * ¥107,000，估算约 6,000 单。上海陆家嘴写字楼片区收入
 * 高，广州大学城边收入紧，三片商圈各算各。 */
function fresh(withPop = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withPop) load(g, 'pop-ops.js');
  load(g, 'unitecon355.js');
  load(g, 'causal363.js');
  ev(g, `
  GAME.state.time.day = 311; gDay = 311;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      area: 150, seats: 60, staff: 12, status: '营业中', revenue: 10000, todayCust: 200 },
    { id: 2, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐',
      area: 220, seats: 90, staff: 14, status: '营业中', revenue: 11800, todayCust: 200 },
    { id: 3, name: '行无疆·广州2店', city: '广州', zone: '番禺大学城', kind: '粉面',
      area: 140, seats: 60, staff: 10, status: '营业中', revenue: 4200, todayCust: 140 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    ['rev_store', 30000000], ['food', -9000000], ['labor', -6000000],
    ['rent', -3000000], ['util', -1000000], ['refund', -100000],
    ['tax', -200000]
  ].map(function (x) {
    return { day: 305, acct: x[0], amountC: x[1],
      bizRef: { type: 'store', id: 1 } };
  });`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  eco: GAME.state.eco || null, cross: GAME.state.cross || null })`);
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; gDay = ${d};`);

test('一条链摆清：街坊收入→舍得花→商圈热度→这家店的账→插手处，钱只拆不扣', () => {
  const g = fresh();
  const v = J(g, `causal363View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2027年3月10日');
  expect(v.chain.map(c => c.step)).toEqual(
    ['源头街坊收入', '传到舍得花', '传到商圈热度', '落到这家店的账', '你能插手']);
  expect(v.chain[0].text).toContain('广州·天河是繁华商圈');
  expect(v.chain[0].text).toContain('粗估');
  expect(v.profile.surveyed).toBe(false);
  expect(v.profile.avgSpend).toBeGreaterThan(80);
  expect(v.chain[1].text).toContain('一顿饭人均舍得花约');
  expect(v.chain[1].text).toContain('不自动改价');
  /* 发薪旬那一截读现账，收入越低挪得越明显 */
  const pay = v.demand.parts.find(x => x.name === '发薪旬');
  expect(pay).toBeTruthy();
  expect(pay.deltaPct).toBeGreaterThan(0);
  expect(v.chain[2].text).toContain('发薪旬');
  expect(v.chain[2].text).toContain('还没咬进这家店来客');
  expect(v.demand.factor).toBe(1); /* 没调整来客一分不变 */
  /* 账：客单价 ¥50 对照街坊人均；本月利润只拆不扣 */
  expect(v.impact.ticketYuan).toBe(50);
  expect(v.impact.ticketGapYuan).toBe(50 - v.profile.avgSpend);
  expect(v.impact.month.revenueYuan).toBe(300000);
  expect(v.impact.month.orders).toBe(6000);
  expect(v.impact.month.profitYuan).toBe(107000);
  expect(v.impact.month.foodYuan).toBe(90000);
  expect(v.impact.text).toContain('经营利润 ▲ ¥107,000');
  expect(v.impact.text).toContain('不另加一遍钱');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  /* 能插手：先调研，调整还没摸清办不了 */
  const survey = v.actions.find(a => a.key === 'survey');
  const adjust = v.actions.find(a => a.key === 'adjust');
  expect(survey.can).toBe(true);
  expect(survey.costYuan).toBeGreaterThan(0);
  expect(adjust.can).toBe(false);
  expect(adjust.why).toContain('还没做过居民调研');
  expect(v.canAct).toBe(true);
  const html = ev(g, `causal363CardHTML(1)`);
  expect(html).toContain('街坊的钱怎么传到店里');
  expect(html).toContain('亲手做居民调研');
  expect(html).not.toContain('data-causal363-action="adjust"');
  expect(html).toContain('各片商圈各算各的');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30,.96)'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  for (const bad of ['引擎', '事件队列', '状态机', '模型', 'LLM', '系数']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, `typeof causal363Mount`)).toBe('function');
  expect(ev(g, `typeof causal363Bind`)).toBe('function');
});

test('区域各算各：收入高低各片商圈不同，未受影响的店不跟着变', () => {
  const g = fresh();
  const v = J(g, `causal363View(1)`);
  const byId = Object.fromEntries(v.regions.map(r => [r.storeId, r]));
  expect(byId[2].zoneName).toBe('写字楼片区');
  expect(byId[3].zoneName).toBe('大学城边');
  expect(byId[2].avgSpend).toBeGreaterThan(byId[3].avgSpend);
  expect(byId[2].factor).toBe(1);
  expect(byId[3].factor).toBe(1);
  expect(byId[2].sameArea).toBe(false);
  expect(v.chain[0].text).toContain('不往别家店串');
  /* 大学城边发薪旬挪得比天河明显（收入越低越明显） */
  const v3 = J(g, `causal363View(3)`);
  const pay1 = v.demand.parts.find(x => x.name === '发薪旬').deltaPct;
  const pay3 = v3.demand.parts.find(x => x.name === '发薪旬').deltaPct;
  expect(pay3).toBeGreaterThan(pay1);
  expect(v3.impact.month.revenueYuan).toBeNull(); /* 没流水明说暂缺 */
  expect(v3.missing.join('')).toContain('暂缺');
});

test('只看不落键、开局零变化：看卡选店翻日子都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `causal363CardHTML(1); causal363View(2); causal363View(3, { day: 320 });
    _causal363SelStore = 2; causal363CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal363)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.popops326)`)).toBe(false);
});

test('亲手调研→回看摸清→按口味调整→一周回看对照，只动这一家店', () => {
  const g = fresh();
  const r = J(g, `causal363Act(1, 'survey', {})`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^JF-20270310-001$/);
  expect(r.cost).toBeGreaterThan(0);
  expect(r.basis).toContain('老板亲手做居民调研');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  /* 正在调研：重复调研与抢先调整都拒绝，钱与台账不动 */
  const before = snap(g);
  expect(J(g, `causal363Act(1, 'survey', {})`).ok).toBe(false);
  expect(J(g, `causal363Act(1, 'adjust', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  /* 结果出来那天回看：区间收窄、样子摸清 */
  setDay(g, r.reviewDay);
  const v = J(g, `causal363View(1)`);
  expect(v.profile.surveyed).toBe(true);
  expect(v.entries).toHaveLength(1);
  expect(v.entries[0].outcomeDone).toBe(true);
  expect(v.entries[0].outcomeTxt).toContain('已经摸清');
  expect(v.entries[0].outcomeTxt).toContain('收窄');
  expect(v.entries[0].outcomeTxt).toContain('不另结一笔钱');
  /* 同商圈才沾光：广州2店在大学城边，仍没调研 */
  expect(J(g, `causal363View(3)`).profile.surveyed).toBe(false);
  /* 亲手按口味调整：真扣钱，来客成数只动这一家 */
  const cashBefore = ev(g, `GAME.state.money.cash`);
  const ar = J(g, `causal363Act(1, 'adjust', {})`);
  expect(ar.ok).toBe(true);
  expect(ar.cost).toBe(1160); /* 底子 ¥800 + 60 座 × ¥6 */
  expect(ar.reviewDay).toBe(r.reviewDay + 7);
  expect(ev(g, `GAME.state.money.cash`)).toBe(cashBefore - 1160);
  const v2 = J(g, `causal363View(1)`);
  expect(v2.profile.adjusting).toBe(true);
  expect(v2.demand.factor).toBeGreaterThan(1);
  expect(v2.demand.factor).toBeLessThanOrEqual(1.06);
  expect(v2.chain[3].text).toContain('不另加一遍钱');
  expect(J(g, `causal363View(2)`).demand.factor).toBe(1);
  expect(J(g, `causal363View(3)`).demand.factor).toBe(1);
  /* 正调整着重复办拒绝 */
  const before2 = snap(g);
  expect(J(g, `causal363Act(1, 'adjust', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before2);
  /* 一周后回看对照：只对照不归因、不另结钱 */
  setDay(g, ar.reviewDay);
  const cash3 = ev(g, `GAME.state.money.cash`);
  const v3 = J(g, `causal363View(1)`);
  const adjEntry = v3.entries.find(e => e.kind === 'adjust');
  expect(adjEntry.outcomeDone).toBe(true);
  expect(adjEntry.outcomeTxt).toContain('只对照');
  expect(adjEntry.outcomeTxt).toContain('不把涨跌全算在这一回调整头上');
  expect(ev(g, `GAME.state.money.cash`)).toBe(cash3);
  const html = ev(g, `causal363CardHTML(1)`);
  expect(html).toContain('这家店插过手的事');
  expect(html).toContain(ar.docNo);
});

test('拒绝零副作用：假店、假动作、没调研就调整、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `causal363Act(999, 'survey', {})`).reason).toBe('store');
  expect(J(g, `causal363Act('__proto__', 'survey', {})`).reason).toBe('store');
  expect(J(g, `causal363Act(1, '降价', {})`).reason).toBe('action');
  expect(J(g, `causal363Act(1, 'adjust', {})`).reason).toBe('blocked');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal363)`)).toBe(false);
  ev(g, `GAME.state.money.cash = 10;`);
  const poor = J(g, `causal363Act(1, 'survey', {})`);
  expect(poor.ok).toBe(false);
  expect(poor.whyNot || poor.msg).toContain('现金不够');
  expect(ev(g, `GAME.state.money.cash`)).toBe(10);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal363)`)).toBe(false);
  const v = J(g, `causal363View(1)`);
  expect(v.canAct).toBe(false);
  expect(v.whyNot).toContain('现金不够');
});

test('读不到明说暂缺不编：街坊账不在场不摆链、不干预；商圈没登记明说', () => {
  const g = fresh(false);
  const v = J(g, `causal363View(1)`);
  expect(v.known).toBe(false);
  expect(v.chain).toEqual([]);
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  expect(J(g, `causal363Act(1, 'survey', {})`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  const g2 = fresh();
  ev(g2, `GAME.state.stores.list[0].zone = '';`);
  const v2 = J(g2, `causal363View(1)`);
  expect(v2.known).toBe(true);
  expect(v2.profile.zoneKnown).toBe(false);
  expect(v2.missing.join('')).toContain('商圈暂缺');
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `causal363Act(1, 'survey', {});`);
  expect(ev(g, `!!GAME.state.cross.causal363`)).toBe(true);
  ev(g, `causal363Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    entries: [
      { docNo: 'JF-20270310-005', kind: 'survey', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州', zone: '天河',
        actionName: '做居民调研', cost: 5800, incomeName: '收入中上',
        avgSpend: 94, heat: 60, day: 99999, reviewDay: 99999,
        basis: '调研', extra: 'drop' },
      { docNo: 'JF-20270310-006', kind: 'hack', storeId: 1,
        cost: 100, day: 311 },
      { docNo: 'XX-1', kind: 'survey', storeId: '__proto__',
        cost: 100, day: 311 }
    ] });`);
  const st = J(g, `GAME.state.cross.causal363`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(311);
  expect(st.entries[0].reviewDay).toBeLessThanOrEqual(st.entries[0].day + 40);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `causal363Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal363)`)).toBe(false);
});
