/* twin v4.30 · 门店冷藏展示柜维保怎么传到账上（chain430.js）：
 * 冷藏展示柜维保占比现算→食材花费对照→每单摊算估算明说→毛利
 * →集团现金→前厅店员/店长/总部，只读现账暂缺不估；亲手
 * 办冷藏展示柜集中维保或冷藏展示柜巡检加派（两步确认、公司现金
 * misc 一处出口留单号 ZG/ZH、同店隔三十天、拒绝零副作用）；
 * 一个月回看；与 chain428 同账不双计。 */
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
 * 冷藏展示柜维保 ¥13,000 净额（16,000 花费 − 3,000 退款）、占比
 * 6.5% 偏厚，食材对照 ¥80,000，日营收 ¥8,600/240 单，集中
 * 维保 ¥1,100、巡检加派 ¥850；北京1店占比 2% 在记；深圳店
 * 没记冷藏展示柜维保；广州旧店没开门；上海店营收流水暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'chain430.js');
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
      memo: '冷藏展示柜维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -500000,
      memo: '冷藏展示柜检修费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -250000,
      memo: '冷藏展示柜维保费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -150000,
      memo: '展示柜检修费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -6400000,
      memo: '食材采购', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -1600000,
      memo: '食材进货费', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 300000,
      memo: '冷藏展示柜退款', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -200000,
      memo: '冷藏展示柜检测费 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9000000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'misc', amountC: -800000,
      memo: '冷藏展示柜维保 行无疆·上海店', bizRef: { type: 'store', id: 5 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  chain: (GAME.state.cross && GAME.state.cross.chain430) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain430)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：占比食材对照每单毛利现金关系，暂缺不估，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain430View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.heavyCount).toBe(1);
  expect(v.group.payingCount).toBe(1);
  const v1 = J(g, 'chain430View(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '冷藏展示柜维保花费偏厚', deductYuan: 13000, deductCount: 4,
    monthRevYuan: 200000, ratePct: 6.5, foodYuan: 80000,
    refundYuan: 3000, dailyRevYuan: 8600, orders: 240, ticketYuan: 36,
    perOrderDeductYuan: 2, mgr: '陈店长', staff: 20 });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['rate', 'ticket', 'food', 'margin', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('前厅店员');
  expect(chainText).toContain('暂缺');
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('摊算估算明说');
  expect(v1.steps.prep).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 300, totalYuan: 1100 });
  expect(v1.steps.care).toMatchObject(
    { can: true, baseYuan: 550, subYuan: 300, totalYuan: 850 });
  expect(J(g, 'chain430View(2)').sel).toMatchObject(
    { phase: 'paying', ratePct: 2, deductYuan: 2000 });
  const calm = J(g, 'chain430View(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.sel.deductYuan).toBeNull();
  expect(calm.sel.canHelp).toBe(true);
  expect(J(g, 'chain430View(4)').sel.phase).toBe('closed');
  const noRev = J(g, 'chain430View(5)');
  expect(noRev.sel.phase).toBe('missing');
  expect(noRev.steps.care.can).toBe(false);
  const html = ev(g, 'chain430CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch430-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain430Help(1, 'prep')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1100);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `chain430Help(1, 'prep')`);
  const r = J(g, `chain430Help(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('ZG-20261203-001');
  expect(r.ratePctBefore).toBe(6.5);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1100);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-110000);
  expect(hit.bizRef).toEqual({ type: 'chain430', id: 1 });
  expect(hit.memo).toContain('冷藏展示柜集中维保');
  /* 干预钱不进本月冷藏展示柜维保花费重复算 */
  expect(J(g, 'chain430View(1)').sel.deductYuan).toBe(13000);
  J(g, `chain430Help(1, 'care')`);
  const again = J(g, `chain430Help(1, 'care', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1100);
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'misc', amountC: -1140000,
      memo: '冷藏展示柜维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 243, acct: 'rev_store', amountC: 19000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  const v = J(g, 'chain430View(1)');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `chain430Act('care', 1)`);
  const r2 = J(g, `chain430Act('care', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('ZH-20270102-002');
  expect(r2.totalYuan).toBe(850);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `chain430Help(4, 'prep')`).ok).toBe(false); /* 没开门 */
  expect(J(g, `chain430Help(5, 'prep')`).ok).toBe(false); /* 营收暂缺 */
  expect(J(g, `chain430Help(99, 'prep')`).ok).toBe(false);
  expect(J(g, `chain430Help(1, 'bogus')`).ok).toBe(false);
  expect(J(g, `chain430Help(1, 'prep', true)`).ok).toBe(false); /* 没先问 */
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `chain430Help(1, 'prep')`);
  expect(J(g, `chain430Help(1, 'prep', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  J(g, `chain430Help(1, 'prep')`);
  const r = J(g, `chain430Help(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain430');
  const fake = { ...saved.entries[0], storeId: '2', storeName: '行无疆·北京1店',
    docNo: 'ZG-20261203-777', seqNo: 777 };
  ev(g, `chain430Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'chain430View(1)');
  expect(v.history[0].docNo).toBe('ZG-20261203-001');
  expect(v.history.some(e => e.docNo === 'ZG-20261203-777')).toBe(false);
  ev(g, 'chain430Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});

test('跨链不双计：压面机流水不进冷藏展示柜账，冷藏展示柜花费不进食材对照', () => {
  const g = fresh();
  load(g, 'chain428.js');
  /* 冷藏展示柜维保费挂 food 科目：chain430 认领、不进食材对照；
   * 压面机维保归 chain428，chain430 让行不重复算。 */
  ev(g, `GAME.state.money.journal.push(
    { day: 213, acct: 'misc', amountC: -100000,
      memo: '压面机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  expect(J(g, 'chain430View(1)').sel.deductYuan).toBe(13000);
  expect(J(g, 'chain430View(1)').sel.foodYuan).toBe(80000);
  expect(J(g, 'chain428View(1)').sel.deductYuan).toBe(1000);
});
