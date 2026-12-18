/* twin v4.36 · 库存真批次（batch436.js）阶段二一步：
 * 按食材列批次数量、采购价、保质状态与先到期先出顺序，
 * 标准耗用对实际日耗、临期/过期风险照现账派生，暂缺
 * 明说不编；亲手办临期食材先用调拨或批次盘点核查（两
 * 步确认、公司现金 misc 一处出口留单号 BT/BU、隔三十
 * 天、拒绝零副作用）；一个月回看只对照不归因；干预钱
 * 挂本卡编号不进临期货值重复算。 */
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

/* 游戏日 214 = 2026年12月3日。仓里五味料：五花肉两批
 * （12月1日到货 100 斤 ¥17.50/斤保质 3 天、今天到期；
 * 12月3日到货 80 斤 ¥18/斤、还剩 2 天），鸡蛋一批
 * （11月24日到货 400 个、还剩 5 天但按日耗 40 个卖不
 * 完），青菜一批已过期 2 天，大米一批还新鲜，神秘香
 * 料没批次登记、保质天数暂缺。临期 3 批货值 ¥4,200，
 * 过期 1 批。标准耗用（照配方×销量）五花肉 25 斤、
 * 鸡蛋 35 个，仓里日耗账面 30 斤、40 个，各多 5。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'batch436.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', status: '营业中' }
  ];
  GAME.state.inventory.items = [
    ['五花肉（冷鲜）', '120 斤', '30 斤', 4, '正常'],
    ['鸡蛋', '300 个', '40 个', 7.5, '正常'],
    ['青菜（时令）', '50 斤', '20 斤', 2.5, '偏低'],
    ['大米（东北）', '800 斤', '50 斤', 16, '正常'],
    ['神秘香料', '10 斤', '1 斤', 10, '正常']
  ];
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.supply356 = { v: 1, seq: 5, orders: [
    { docNo: 'CG-20261129-001', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '广州鲜供', qty: 100, unitPrice: 17.5, totalYuan: 1750,
      day: 209, arriveDay: 211 },
    { docNo: 'CG-20261201-002', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '广州鲜供', qty: 80, unitPrice: 18, totalYuan: 1440,
      day: 211, arriveDay: 213 },
    { docNo: 'CG-20261123-003', storeId: 1, inv: '鸡蛋',
      supName: '城南蛋行', qty: 400, unitPrice: 5.05, totalYuan: 2020,
      day: 203, arriveDay: 205 },
    { docNo: 'CG-20261128-004', storeId: 1, inv: '青菜（时令）',
      supName: '江南菜场', qty: 60, unitPrice: 4.5, totalYuan: 270,
      day: 208, arriveDay: 210 },
    { docNo: 'CG-20261118-005', storeId: 1, inv: '大米（东北）',
      supName: '北粮供应', qty: 1000, unitPrice: 3.2, totalYuan: 3200,
      day: 198, arriveDay: 200 },
    { docNo: 'CG-20261203-006', storeId: 1, inv: '鸡蛋',
      supName: '城南蛋行', qty: 200, unitPrice: 5.2, totalYuan: 1040,
      day: 214, arriveDay: 216 }
  ] };
  GAME.state.dishes = {
    menu: [1, 2],
    library: [
      { id: 1, name: '红烧肉', recipe: [
        { inv: '五花肉（冷鲜）', qty: 0.25 }, { inv: '鸡蛋', qty: 1 }] },
      { id: 2, name: '肉末蒸蛋', recipe: [
        { inv: '五花肉（冷鲜）', qty: 0.3 }, { inv: '鸡蛋', qty: 2 }] }
    ],
    stockUse: { '五花肉（冷鲜）': 25, '鸡蛋': 35 }
  };
  GAME.state.money.journal = [];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, items: GAME.state.inventory.items,
  batch: (GAME.state.cross && GAME.state.cross.batch436) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.batch436)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('真批次读现账：数量采购价保质先到期先出，标准对实际，暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'batch436View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group).toMatchObject({ invCount: 5, batchCount: 6,
    nearCount: 3, expiredCount: 1, unknownCount: 1,
    nearValueYuan: 2386, expiredValueYuan: 225 });
  const pork = v.rows.find(r => r.inv === '五花肉（冷鲜）');
  expect(pork).toMatchObject({ stockQty: 120, dailyUse: 30,
    shelfDays: 3, batchCount: 2, nearCount: 2 });
  expect(pork.batches[0]).toMatchObject({ docNo: 'CG-20261129-001',
    qty: 100, unitPrice: 17.5, supName: '广州鲜供',
    inTxt: '2026年11月30日', expiryTxt: '2026年12月3日',
    daysLeft: 0, status: 'near', fefoOrder: 1 });
  expect(pork.batches[1]).toMatchObject({ docNo: 'CG-20261201-002',
    qty: 80, unitPrice: 18, daysLeft: 2, status: 'near', fefoOrder: 2 });
  expect(pork.batches[0].fefoTxt).toContain('先出');
  const egg = v.rows.find(r => r.inv === '鸡蛋');
  expect(egg.batches.length).toBe(1); /* 还没到货的不算仓里批次 */
  expect(egg.batches[0]).toMatchObject({ qty: 400, daysLeft: 5,
    status: 'near', atRiskQty: 120 });
  const greens = v.rows.find(r => r.inv === '青菜（时令）');
  expect(greens.batches[0]).toMatchObject({ status: 'expired',
    daysLeft: -2, fefoOrder: null });
  expect(greens.batches[0].statusTxt).toContain('已过期');
  const spice = v.rows.find(r => r.inv === '神秘香料');
  expect(spice.shelfDays).toBe(null);
  expect(spice.batches[0].status).toBe('unknown');
  expect(spice.missing.join('')).toContain('保质');
  expect(spice.batches[0].docNo).toBe('');
  /* 标准耗用对实际日耗：有现账的摆差异，没有的明说暂缺 */
  expect(pork.use).toMatchObject({ stdQty: 25, actualQty: 30, diffQty: 5 });
  expect(egg.use).toMatchObject({ stdQty: 35, actualQty: 40, diffQty: 5 });
  const rice = v.rows.find(r => r.inv === '大米（东北）');
  expect(rice.use.stdQty).toBe(null);
  expect(rice.use.txt).toContain('暂缺');
  expect(v.steps.transfer).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 48, totalYuan: 848 });
  expect(v.steps.count).toMatchObject(
    { can: true, baseYuan: 600, subYuan: 240, totalYuan: 840 });
  const html = ev(g, 'batch436CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-b436-act');
  expect(html).toContain('先到期先出');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `batch436Help('transfer')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(848);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `batch436Help('transfer')`);
  const r = J(g, `batch436Help('transfer', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('BT-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 848);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-84800);
  expect(hit.bizRef).toEqual({ type: 'batch436', id: 'hq' });
  expect(hit.memo).toContain('临期食材先用调拨');
  /* 干预钱不进临期货值重复算，仓里量不被这张卡改 */
  expect(J(g, 'batch436View()').group.nearValueYuan).toBe(2386);
  expect(J(g, 'GAME.state.inventory.items')).toEqual(before.items);
  /* 重复点击：冷却挡下，不双扣 */
  const again = J(g, `batch436Help('count')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `batch436Help('transfer', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 848);
  adv(g, 30);
  const v = J(g, 'batch436View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].nearCountBefore).toBe(3);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `batch436Act('count')`);
  const r2 = J(g, `batch436Act('count', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('BU-20270102-002');
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `batch436Help('bogus')`).ok).toBe(false);
  expect(J(g, `batch436Help('transfer', true)`).ok).toBe(false); /* 没先问 */
  J(g, `batch436Help('transfer')`);
  ev(g, `GAME.state.cross.supply356.orders.push(
    { docNo: 'CG-20261203-007', storeId: 1, inv: '鸡蛋',
      supName: '城南蛋行', qty: 100, unitPrice: 5.1, totalYuan: 510,
      day: 213, arriveDay: 214 });`);
  const drift = J(g, `batch436Help('transfer', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  ev(g, 'GAME.state.cross.supply356.orders.pop(); GAME.state.money.cash = 100;');
  J(g, `batch436Help('transfer')`);
  expect(J(g, `batch436Help('transfer', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  /* 库存账暂缺时不办 */
  ev(g, 'GAME.state.inventory.items = null;');
  expect(J(g, `batch436Help('count')`).ok).toBe(false);
  expect(J(g, 'batch436View()').known).toBe(false);
  ev(g, `GAME.state.inventory.items = ${JSON.stringify(before.items)};`);
  J(g, `batch436Help('transfer')`);
  const r = J(g, `batch436Help('transfer', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.batch436');
  const fake = { ...saved.entries[0], docNo: 'BT-20261203-777', seqNo: 777 };
  ev(g, `batch436Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'batch436View()');
  expect(v.history[0].docNo).toBe('BT-20261203-001');
  expect(v.history.some(e => e.docNo === 'BT-20261203-777')).toBe(false);
  ev(g, `batch436Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g, 'batch436View()').history[0].docNo).toBe('BT-20261203-001');
  expect(J(g, `batch436Help('count')`).msg).toContain('2027年1月2日');
  ev(g, 'batch436Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
