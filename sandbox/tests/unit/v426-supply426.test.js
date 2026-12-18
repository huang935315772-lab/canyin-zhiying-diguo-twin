/* twin v4.26 · 产业链怎么传到门店账上（supply426.js）：
 * 供应商采购价波动（行情价照仓里日耗加权）→仓储损耗与冷
 * 链配送运费（中央厨房冷链配送流水真记）→门店出品成本占
 * 比（食材花费÷堂食营收）→每单/毛利/集团现金→采购/中央
 * 仓/店长/总部，只读现账、现账无生产者明说暂缺不编；亲手
 * 办集中锁价谈判或冷链巡检加派（两步确认、公司现金 misc
 * 一处出口留单号 SU/SV、同店隔三十天、拒绝零副作用）；
 * 一个月回看不归因。 */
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
 * 食材花费 ¥80,000（64,000 食材科目 + 16,000 进货）、出品成
 * 本占比 40% 偏厚，日营收 ¥8,600/240 单，锁价谈判 ¥1,800、
 * 冷链巡检 ¥1,300；北京1店食材 ¥30,000/营收 ¥100,000=30%
 * 在记；深圳店没记食材花费；广州旧店没开门；上海店营收暂
 * 缺。仓里三样食材日耗与行情价：牛肉涨 20%、青菜跌 10%、
 * 大米没动，加权涨约 13.1%。本月冷链配送 2 笔运费 ¥9,000
 * 损耗 ¥3,000。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'supply426.js');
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
  GAME.state.inventory = { items: [
    { name: '牛肉', qty: 500, daily: 50, unit: '斤', status: '' },
    { name: '青菜', qty: 300, daily: 100, unit: '斤', status: '' },
    { name: '大米', qty: 900, daily: 60, unit: '斤', status: '' }
  ] };
  var _prices = { '牛肉': [40, 48], '青菜': [5, 4.5], '大米': [3, 3] };
  dishInvHasMarket = function (name) { return !!_prices[name]; };
  dishInvUnitPrice = function (name, day) {
    var p = _prices[name]; if (!p) return 0;
    return day >= 214 ? p[1] : p[0];
  };
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -6400000,
      memo: '食材采购', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -1600000,
      memo: '食材进货费', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -250000,
      memo: '咖啡机维保费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'food', amountC: -3000000,
      memo: '食材采购', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9000000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'food', amountC: -5000000,
      memo: '食材采购', bizRef: { type: 'store', id: 5 } },
    { day: 212, acct: 'capex', amountC: -800000,
      memo: '中央厨房冷链配送·番禺中央厨房 2026年12月1日 8 趟（运费 6000 + 损耗 2000）',
      bizRef: { type: 'kitchen', id: 'k1' } },
    { day: 213, acct: 'capex', amountC: -400000,
      memo: '中央厨房冷链配送·番禺中央厨房 2026年12月2日 5 趟（运费 3000 + 损耗 1000）',
      bizRef: { type: 'kitchen', id: 'k1' } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  chain: (GAME.state.cross && GAME.state.cross.supply426) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.supply426)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('产业链读现账：采购价波动→损耗配送→出品成本占比→毛利现金，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'supply426View(1)');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.supply426.priceSwing).toMatchObject(
    { count: 3, topName: '牛肉', topPct: 20 });
  /* 加权：基期 50*40+100*5+60*3=2680，眼下 50*48+100*4.5+60*3=3030 */
  expect(v.group.supply426.priceSwing.pct).toBe(13.1);
  expect(v.group.supply426.coldChain).toMatchObject(
    { freightYuan: 9000, wasteYuan: 3000, count: 2, wastePct: 25 });
  expect(v.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '出品成本占比偏厚', deductYuan: 80000, deductCount: 2,
    monthRevYuan: 200000, ratePct: 40, dailyRevYuan: 8600, orders: 240,
    ticketYuan: 36, perOrderDeductYuan: 14, mgr: '陈店长' });
  expect(v.chain.map(s => s.key)).toEqual(
    ['price', 'cold', 'rate', 'ticket', 'margin', 'money', 'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('牛肉');
  expect(chainText).toContain('损耗');
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('采购');
  expect(chainText).toContain('中央仓');
  expect(v.steps.prep).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 300, totalYuan: 1800 });
  expect(v.steps.care).toMatchObject(
    { can: true, baseYuan: 1000, subYuan: 300, totalYuan: 1300 });
  expect(J(g, 'supply426View(2)').sel).toMatchObject(
    { phase: 'paying', ratePct: 30, deductYuan: 30000 });
  const calm = J(g, 'supply426View(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.sel.deductYuan).toBeNull();
  expect(calm.sel.canHelp).toBe(true);
  expect(J(g, 'supply426View(4)').sel.phase).toBe('closed');
  expect(J(g, 'supply426View(5)').sel.phase).toBe('missing');
  const html = ev(g, 'supply426CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-sup426-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('现账无生产者明说暂缺：没行情价没冷链流水不编数，干预照常可办', () => {
  const g = fresh();
  ev(g, `GAME.state.inventory = { items: [] };
    GAME.state.money.journal = GAME.state.money.journal.filter(
      e => String(e.memo).indexOf('冷链配送') < 0);`);
  const v = J(g, 'supply426View(1)');
  expect(v.group.supply426.priceSwing).toBeNull();
  expect(v.group.supply426.coldChain).toBeNull();
  expect(v.chain[0].value).toBe('暂缺');
  expect(v.chain[1].value).toBe('暂缺');
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.prep.can).toBe(true);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看不归因', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `supply426Help(1, 'prep')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1800);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `supply426Help(1, 'prep')`);
  const r = J(g, `supply426Help(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('SU-20261203-001');
  expect(r.ratePctBefore).toBe(40);
  expect(r.deductYuanBefore).toBe(80000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1800);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-180000);
  expect(hit.bizRef).toEqual({ type: 'supply426', id: 1 });
  expect(hit.memo).toContain('集中锁价谈判');
  expect(hit.memo).toContain('出品成本占比40%');
  /* 干预钱不进本月食材花费重复算 */
  expect(J(g, 'supply426View(1)').sel.deductYuan).toBe(80000);
  J(g, `supply426Help(1, 'care')`);
  const again = J(g, `supply426Help(1, 'care', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1800);
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'food', amountC: -6840000,
      memo: '食材采购', bizRef: { type: 'store', id: 1 } },
    { day: 243, acct: 'rev_store', amountC: 19000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  const v = J(g, 'supply426View(1)');
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `supply426Act('care', 1)`);
  const r2 = J(g, `supply426Act('care', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('SV-20270102-002');
  expect(r2.totalYuan).toBe(1300);
  expect(r2.ratePctBefore).toBe(36);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `supply426Help(4, 'prep')`).ok).toBe(false);
  expect(J(g, `supply426Help(5, 'prep')`).ok).toBe(false);
  expect(J(g, `supply426Help(99, 'prep')`).ok).toBe(false);
  expect(J(g, `supply426Help(1, 'bogus')`).ok).toBe(false);
  expect(J(g, `supply426Help(1, 'prep', true)`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `supply426Help(1, 'prep')`);
  expect(J(g, `supply426Help(1, 'prep', true)`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  J(g, `supply426Help(1, 'prep')`);
  expect(J(g, `supply426Help(1, 'prep', true)`).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.supply426');
  const fake = { ...saved.entries[0], storeId: '2',
    storeName: '行无疆·北京1店', docNo: 'SU-20261203-777', seqNo: 777 };
  ev(g, `supply426Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'supply426View(1)');
  expect(v.history[0].docNo).toBe('SU-20261203-001');
  expect(v.history.some(e => e.docNo === 'SU-20261203-777')).toBe(false);
  ev(g, 'supply426Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
