/* twin v4.51 · 后厨醒发箱维保怎么传到账上（chain451.js）：
 * 醒发箱维保占比现算→食材花费对照→每单摊算估算明说→毛利
 * →集团现金→维修师傅/店长/总部，只读现账暂缺不估；亲手
 * 办醒发箱集中维保或醒发箱巡检加派（两步确认、公司现金
 * misc 一处出口留单号 XQ/XM、同店隔三十天、拒绝零副作用）；
 * 一个月回看；与 chain450 同账不双计，会议决议词不进食材对照。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。天河店本月堂食 ¥200,000、
 * 醒发箱维保 ¥13,000 净额（16,000 花费 − 3,000 退款）、占比
 * 6.5% 偏厚，食材对照 ¥80,000，日营收 ¥8,600/240 单，集中
 * 维保 ¥1,800、巡检加派 ¥1,200；北京1店占比 2% 在记；深圳店
 * 没记醒发箱维保；广州旧店没开门；上海店营收流水暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'chain451.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      staff: 16, rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      staff: 12, rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      staff: 10, rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·上海店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      staff: 14, rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } }
  ];
  GAME.state.money.journal = [
    { day: 212, acct: 'misc', amountC: -700000,
      memo: '醒发箱维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -500000,
      memo: '商用醒发箱检修费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -250000,
      memo: '醒发箱维保费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -150000,
      memo: '后厨醒发箱检修费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -6400000,
      memo: '食材采购', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -1600000,
      memo: '食材进货费', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 300000,
      memo: '醒发箱退款', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -200000,
      memo: '商用醒发箱检测费 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9000000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'misc', amountC: -800000,
      memo: '醒发箱维保 行无疆·上海店', bizRef: { type: 'store', id: 5 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  chain: (GAME.state.cross && GAME.state.cross.chain451) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain451)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：占比食材对照每单毛利现金关系，暂缺不估，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain451View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.heavyCount).toBe(1);
  expect(v.group.payingCount).toBe(1);
  const v1 = J(g, 'chain451View(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '醒发箱维保花费偏厚', deductYuan: 13000, deductCount: 4,
    monthRevYuan: 200000, ratePct: 6.5, foodYuan: 80000,
    refundYuan: 3000, dailyRevYuan: 8600, orders: 240, ticketYuan: 36,
    perOrderDeductYuan: 2, mgr: '陈店长', staff: 20 });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['rate', 'ticket', 'food', 'margin', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('维修师傅');
  expect(chainText).toContain('暂缺');
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('摊算估算明说');
  expect(v1.steps.prep).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 300, totalYuan: 1800 });
  expect(v1.steps.care).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 300, totalYuan: 1200 });
  expect(J(g, 'chain451View(2)').sel).toMatchObject(
    { phase: 'paying', ratePct: 2, deductYuan: 2000 });
  const calm = J(g, 'chain451View(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.sel.deductYuan).toBeNull();
  expect(calm.sel.canHelp).toBe(true);
  expect(J(g, 'chain451View(4)').sel.phase).toBe('closed');
  const noRev = J(g, 'chain451View(5)');
  expect(noRev.sel.phase).toBe('missing');
  expect(noRev.steps.care.can).toBe(false);
  const html = ev(g, 'chain451CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch451-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain451Help(1, 'prep')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1800);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `chain451Help(1, 'prep')`);
  const r = J(g, `chain451Help(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('XQ-20261203-001');
  expect(r.ratePctBefore).toBe(6.5);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1800);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-180000);
  expect(hit.bizRef).toEqual({ type: 'chain451', id: 1 });
  expect(hit.memo).toContain('醒发箱集中维保');
  /* 干预钱不进本月醒发箱维保花费重复算 */
  expect(J(g, 'chain451View(1)').sel.deductYuan).toBe(13000);
  J(g, `chain451Help(1, 'care')`);
  const again = J(g, `chain451Help(1, 'care', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1800);
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'misc', amountC: -1140000,
      memo: '醒发箱维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 243, acct: 'rev_store', amountC: 19000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  const v = J(g, 'chain451View(1)');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `chain451Act('care', 1)`);
  const r2 = J(g, `chain451Act('care', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('XM-20270102-002');
  expect(r2.totalYuan).toBe(1200);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `chain451Help(4, 'prep')`).ok).toBe(false); /* 没开门 */
  expect(J(g, `chain451Help(5, 'prep')`).ok).toBe(false); /* 营收暂缺 */
  expect(J(g, `chain451Help(99, 'prep')`).ok).toBe(false);
  expect(J(g, `chain451Help(1, 'bogus')`).ok).toBe(false);
  expect(J(g, `chain451Help(1, 'prep', true)`).ok).toBe(false); /* 没先问 */
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `chain451Help(1, 'prep')`);
  expect(J(g, `chain451Help(1, 'prep', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  J(g, `chain451Help(1, 'prep')`);
  const r = J(g, `chain451Help(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain451');
  const fake = { ...saved.entries[0], storeId: '2', storeName: '行无疆·北京1店',
    docNo: 'XQ-20261203-777', seqNo: 777 };
  ev(g, `chain451Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'chain451View(1)');
  expect(v.history[0].docNo).toBe('XQ-20261203-001');
  expect(v.history.some(e => e.docNo === 'XQ-20261203-777')).toBe(false);
  ev(g, 'chain451Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});

test('跨链不双计：电饭煲与会议决议词流水不进醒发箱账，相关花费不进食材对照', () => {
  const g = fresh();
  load(g, 'chain450.js');
  /* 醒发箱维保费挂 food 科目：chain451 认领、不进食材对照，
   * 旧链排除表已回补醒发箱词，chain450 的食材对照同样剔除；
   * 电饭煲维保归 chain450，派人去门店最少的已布局城市踩点看铺与
   * 逐店复核昨日单量与评分再定扩张节奏（会议室决议词）
   * 挂 food 科目也不进 chain451 的食材对照；安排轮
   * 休、逐店核对租约账与劳动力干预词（给缺口最重的店加招工
   * 补贴/给工资占比最高的店做排班复核）的办事费同样不进；
   * 只写醒发不写醒发箱的记录费不进醒发箱账、也不进食材对照。 */
  ev(g, `GAME.state.money.journal.push(
    { day: 213, acct: 'misc', amountC: -100000,
      memo: '电饭煲维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -300000,
      memo: '派人去门店最少的已布局城市踩点看铺 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -200000,
      memo: '逐店复核昨日单量与评分再定扩张节奏 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -100000,
      memo: '决议督办 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -200000,
      memo: '机构路演 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -100000,
      memo: '投资者关系材料 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -100000,
      memo: '安排轮休 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -100000,
      memo: '逐店核对租约账 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -100000,
      memo: '给缺口最重的店加招工补贴 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -100000,
      memo: '给工资占比最高的店做排班复核 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -100000,
      memo: '后厨醒发记录费 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  expect(J(g, 'chain451View(1)').sel.deductYuan).toBe(13000);
  expect(J(g, 'chain451View(1)').sel.foodYuan).toBe(80000);
  /* 电饭煲维保本月净额：原账无电饭煲词，只剩刚加的 ¥1,000，
   * 且不进 chain451 的醒发箱账（上面 deductYuan 仍 ¥13,000）；
   * 醒发箱维保费（food 科目 ¥2,500）不进 chain450 的食材
   * 对照（回补生效）；旧链已回补醒发箱词与会议决议词，
   * 只剩醒发记录费 ¥1,000 仍进旧链食材对照，故为 ¥81,000。 */
  expect(J(g, 'chain450View(1)').sel.deductYuan).toBe(1000);
  expect(J(g, 'chain450View(1)').sel.foodYuan).toBe(81000);
});
