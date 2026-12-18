/* twin v4.31 · 后厨工位哪一环最吃紧（kitchen431.js）：
 * 备料/烹制/装盘/出餐四环照单量、人手、设备维保流水、
 * 顾客评分现账看瓶颈，工位单量暂缺明说不编；亲手办高
 * 峰加派或工位疏通（两步确认、公司现金 misc 一处出口
 * 留单号 KQ/KS、同店隔三十天、拒绝零副作用）；一个月
 * 回看只对照不归因；干预钱不进设备维保花费重复算。 */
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

/* 游戏日 214 = 2026年12月3日。天河店一天 360 单、20 人
 * 在岗，每人约 18 单，烹制吃紧是瓶颈；本月营收 ¥200,000，
 * 设备维保 ¥10,000 净额（9,000+4,000−3,000 退款）、约占
 * 营收 5%，日营收 ¥8,600，高峰加派 ¥1,200、工位疏通
 * ¥950。北京1店每人约 11 单瓶颈偏紧、没单独记设备维
 * 保；深圳店后厨转得开；广州旧店没开门；上海店营收流
 * 水暂缺；成都店单量暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'kitchen431.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 360, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      staff: 16, rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 176, netProfit: 500 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      staff: 12, rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 96, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      staff: 10, rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·上海店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      staff: 14, rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·成都店', city: '成都', zone: '春熙路',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 58,
      staff: 10, rating: 4.4, health: 86, revenue: 5400,
      lastDay: { revenue: 5200, orders: 0, netProfit: 600 } }
  ];
  GAME.state.money.journal = [
    { day: 212, acct: 'misc', amountC: -900000,
      memo: '后厨设备维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -400000,
      memo: '灶台检修费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 300000,
      memo: '设备维保退款', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -6400000,
      memo: '食材采购', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9500000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 213, acct: 'rev_store', amountC: -500000,
      memo: '门店营收退款 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'rev_store', amountC: 8000000,
      memo: '门店营收 行无疆·成都店', bizRef: { type: 'store', id: 6 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  kitchen: (GAME.state.cross && GAME.state.cross.kitchen431) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.kitchen431)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('四环读现账：瓶颈照单量人手维保派生，暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'kitchen431View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.tightCount).toBe(1);
  expect(v.group.busyCount).toBe(1);
  expect(v.group.calmCount).toBe(1);
  const v1 = J(g, 'kitchen431View(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'tight',
    phaseName: '瓶颈吃紧', bottleneck: 'cook', bottleneckName: '烹制',
    bottleneckLevel: 3, orders: 360, staff: 20, ops: 18,
    maintYuan: 10000, maintCount: 2, maintRatePct: 5,
    monthRevYuan: 200000, dailyRevYuan: 8600, mgr: '陈店长' });
  expect(v1.stations.map(s => s.key)).toEqual(
    ['prep', 'cook', 'plate', 'serve']);
  expect(v1.stations.map(s => s.levelName)).toEqual(
    ['偏紧', '吃紧', '吃紧', '偏紧']);
  expect(v1.stations.filter(s => s.isBottleneck).map(s => s.key))
    .toEqual(['cook']);
  const basisText = v1.stations.map(s => s.basis).join('');
  expect(basisText).toContain('暂缺不编');
  expect(basisText).toContain('不重复算');
  expect(v1.sel.flowTxt).toContain('烹制吃紧（瓶颈）');
  expect(v1.steps.peak).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 300, totalYuan: 1200 });
  expect(v1.steps.flow).toMatchObject(
    { can: true, baseYuan: 650, subYuan: 300, totalYuan: 950 });
  const v2 = J(g, 'kitchen431View(2)');
  expect(v2.sel).toMatchObject({ phase: 'busy', bottleneck: 'cook',
    ops: 11, maintYuan: null, canHelp: true });
  expect(v2.sel.missing.join('')).toContain('设备维保花费');
  expect(J(g, 'kitchen431View(3)').sel).toMatchObject(
    { phase: 'calm', monthRevYuan: 90000, maintYuan: null });
  expect(J(g, 'kitchen431View(4)').sel.phase).toBe('closed');
  const noRev = J(g, 'kitchen431View(5)');
  expect(noRev.sel.phase).toBe('missing');
  expect(noRev.steps.peak.can).toBe(false);
  const noOrders = J(g, 'kitchen431View(6)');
  expect(noOrders.sel.phase).toBe('missing');
  expect(noOrders.sel.missing.join('')).toContain('单量');
  expect(noOrders.stations).toEqual([]);
  const html = ev(g, 'kitchen431CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-k431-act');
  expect(html).toContain('备料');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `kitchen431Help(1, 'peak')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1200);
  expect(ask.msg).toContain('瓶颈在烹制');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `kitchen431Help(1, 'peak')`);
  const r = J(g, `kitchen431Help(1, 'peak', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('KQ-20261203-001');
  expect(r.bottleneckBefore).toBe('cook');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-120000);
  expect(hit.bizRef).toEqual({ type: 'kitchen431', id: 1 });
  expect(hit.memo).toContain('高峰加派');
  expect(hit.memo).toContain('瓶颈烹制');
  /* 干预钱不进本月设备维保花费重复算 */
  expect(J(g, 'kitchen431View(1)').sel.maintYuan).toBe(10000);
  const again = J(g, `kitchen431Help(1, 'flow')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'misc', amountC: -570000,
      memo: '后厨设备维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 243, acct: 'rev_store', amountC: 19000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  const v = J(g, 'kitchen431View(1)');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].maintYuanBefore).toBe(10000);
  expect(v.history[0].maintYuanNow).toBe(5700);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `kitchen431Act('flow', 1)`);
  const r2 = J(g, `kitchen431Act('flow', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('KS-20270102-002');
  expect(r2.totalYuan).toBe(950);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `kitchen431Help(4, 'peak')`).ok).toBe(false); /* 没开门 */
  expect(J(g, `kitchen431Help(5, 'peak')`).ok).toBe(false); /* 营收暂缺 */
  expect(J(g, `kitchen431Help(6, 'peak')`).ok).toBe(false); /* 单量暂缺 */
  expect(J(g, `kitchen431Help(99, 'peak')`).ok).toBe(false);
  expect(J(g, `kitchen431Help(1, 'bogus')`).ok).toBe(false);
  expect(J(g, `kitchen431Help(1, 'peak', true)`).ok).toBe(false); /* 没先问 */
  /* 问后样子变了：拒绝重确认，不扣款 */
  J(g, `kitchen431Help(1, 'peak')`);
  ev(g, 'GAME.state.stores.list[0].staff = 21;');
  const drift = J(g, `kitchen431Help(1, 'peak', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  ev(g, 'GAME.state.stores.list[0].staff = 20;');
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `kitchen431Help(1, 'peak')`);
  expect(J(g, `kitchen431Help(1, 'peak', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  J(g, `kitchen431Help(1, 'peak')`);
  const r = J(g, `kitchen431Help(1, 'peak', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.kitchen431');
  const fake = { ...saved.entries[0], storeId: '2', storeName: '行无疆·北京1店',
    docNo: 'KQ-20261203-777', seqNo: 777 };
  ev(g, `kitchen431Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'kitchen431View(1)');
  expect(v.history[0].docNo).toBe('KQ-20261203-001');
  expect(v.history.some(e => e.docNo === 'KQ-20261203-777')).toBe(false);
  /* entries 丢了但凭证还在：照凭证重建，冷却不失效 */
  ev(g, `kitchen431Restore({ v: 1, seq: 0, engagedDay: 214, stores: {}, entries: [] })`);
  const v2 = J(g, 'kitchen431View(1)');
  expect(v2.history[0].docNo).toBe('KQ-20261203-001');
  expect(J(g, `kitchen431Help(1, 'flow')`).msg).toContain('2027年1月2日');
  ev(g, 'kitchen431Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
