/* twin v3.59 · 门店设备资产（equip359.js）：选店看主要设备
 * 健康（读 equipSafe339 现账）、已用/剩余寿命、账面净值
 * 与月折旧（残值 5% 直线法、原值按业态规模估算标明、
 * 折旧只记台账不扣现金防双计）、保养到期、故障风险；
 * 亲手保养/维修/换新真扣现金经一处科目挂店号、报废残
 * 值真入现金，健康回升只经本卡台账不叠改现账；拒绝零
 * 副作用，只看不落键、开局零变化。 */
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

/* 游戏日 214。1店快餐店况 55、座位 60、日营收 9900，
 * 设备健康约五十上下（可修）；2店烘焙店况 90、座位 24，
 * 设备还新（净值高、换新须确认）；3店店况 10，设备用到
 * 底（可报废）。 */
function fresh(withSafe = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend/earn 落 journal，与正式拼版一致 */
  if (withSafe) load(g, 'store-equipsafe-ops.js');
  load(g, 'equip359.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中',
      revenue: 9900, health: 55, rating: 4.2 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '烘焙',
      area: 80, seats: 24, staff: 6, status: '营业中',
      revenue: 4200, health: 90, rating: 4.2 },
    { id: 3, name: '行无疆·北京1店', city: '北京', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中',
      revenue: 3000, health: 10, rating: 4.2 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const item = (g, storeId, name) =>
  J(g, `equip359View(${storeId})`).items.find(x => x.name === name);

test('主要设备与折旧：原值估算标明、残值5%直线法、保养到期与故障风险', () => {
  const g = fresh();
  const v = J(g, `equip359View(1)`);
  expect(v.known).toBe(true);
  expect(v.kindName).toBe('快餐');
  expect(v.items.map(x => x.name)).toEqual(['冷藏柜', '灶台', '保温柜', '排烟系统', '收银系统']);
  const fridge = v.items[0];
  /* 座位 60 系数 1：冷藏柜常价 ¥28,000、寿命 8 年 */
  expect(fridge.originalYuan).toBe(28000);
  expect(fridge.originalSrc).toBe('est');
  expect(fridge.lifeYears).toBe(8);
  expect(fridge.residualYuan).toBe(1400);
  expect(fridge.monthlyDepYuan).toBe(Math.round((28000 - 1400) / 96));
  expect(fridge.netYuan).toBe(Math.max(1400, 28000 - fridge.accumDepYuan));
  expect(fridge.usedYears + fridge.remainYears).toBeCloseTo(8, 0);
  expect(fridge.health).toBeLessThan(60);
  expect(fridge.riskTxt).toContain('▲');
  expect(fridge.maintainDue).toBe(true);
  expect(fridge.nextMaintainTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.totalNetYuan).toBe(v.items.reduce((n, x) => n + x.netYuan, 0));
  expect(v.text).toContain('只记设备账，不从现金里扣');
  /* 2店座位 24 系数 0.82：烤箱 ¥24,000×0.82 取整到百 */
  const oven = item(g, 2, '烤箱');
  expect(oven.originalYuan).toBe(19700);
  expect(oven.residualYuan).toBe(985);
  expect(oven.monthlyDepYuan).toBe(Math.round((19700 - 985) / 96));
  const html = ev(g, `equip359CardHTML(1)`);
  expect(html).toContain('不是买入发票价');
  expect(html).toContain('折旧只记设备账，不从现金里扣');
  expect(html).toContain('安排保养');
  expect(html).toContain('故障维修');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `equip359CardHTML(1); equip359View(2); equip359View(3);
    _equip359SelStore = 2; equip359CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.equip359)`)).toBe(false);
});

test('安排保养：真扣现金挂店号、健康只经本卡抬升、冷却防刷', () => {
  const g = fresh();
  const beforeItem = item(g, 1, '冷藏柜');
  const safeBefore = J(g, `equipSafe339View(1).equipments`);
  const r = J(g, `equip359Maintain(1, '冷藏柜')`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^BY-\d{8}-001$/);
  expect(r.cost).toBe(beforeItem.maintainCost);
  expect(r.healthAfter).toBe(Math.min(98, beforeItem.health + 8));
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  /* 本卡健康抬了，equipSafe 现账一分没改，不双计 */
  expect(item(g, 1, '冷藏柜').health).toBe(r.healthAfter);
  expect(J(g, `equipSafe339View(1).equipments`)).toEqual(safeBefore);
  expect(item(g, 1, '冷藏柜').maintainDue).toBe(false);
  /* 冷却内再保养拒绝零副作用 */
  const before = snap(g);
  const again = J(g, `equip359Maintain(1, '冷藏柜')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('故障维修：仅健康低于60可修、停机损失只估算不另扣', () => {
  const g = fresh();
  const stove = item(g, 1, '灶台');
  expect(stove.health).toBeLessThan(60);
  expect(stove.canRepair).toBe(true);
  expect(stove.downtimeLossYuan).toBe(9900 * stove.downtimeDays);
  const r = J(g, `equip359Repair(1, '灶台')`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^WX-\d{8}-001$/);
  expect(r.healthAfter).toBe(Math.min(98, stove.health + 18));
  expect(r.downtimeLossYuan).toBe(stove.downtimeLossYuan);
  expect(r.basis).toContain('估算，不另扣现金');
  /* 现金只扣维修费，停机损失没有再扣一遍 */
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  expect(item(g, 1, '灶台').health).toBe(r.healthAfter);
  /* 还新的设备不许抢修，零副作用 */
  const before = snap(g);
  const healthy = J(g, `equip359Repair(2, '烤箱')`);
  expect(healthy.ok).toBe(false);
  expect(healthy.reason).toBe('healthy');
  expect(snap(g)).toEqual(before);
});

test('更新换新大额确认：旧净值高没确认不动、确认后新设备入账折旧重算', () => {
  const g = fresh();
  const oven = item(g, 2, '烤箱');
  expect(oven.needConfirmReplace).toBe(true);
  const before = snap(g);
  const no = J(g, `equip359Replace(2, '烤箱')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toBe('confirm');
  expect(no.needConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const r = J(g, `equip359Replace(2, '烤箱', { confirm: true })`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^HX-\d{8}-001$/);
  expect(r.cost).toBe(oven.replaceCost);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('capex');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 2 });
  const after = item(g, 2, '烤箱');
  expect(after.gen).toBe(1);
  expect(after.originalSrc).toBe('paid');
  expect(after.usedYears).toBe(0);
  expect(after.netYuan).toBe(r.cost);
  expect(after.accumDepYuan).toBe(0);
  expect(after.monthlyDepYuan).toBe(
    Math.round((r.cost - Math.round(r.cost * 0.05)) / 96));
  expect(after.health).toBe(96);
  /* 刚换新九十天内不再换同一件 */
  const snapAfter = snap(g);
  const again = J(g, `equip359Replace(2, '烤箱', { confirm: true })`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(snapAfter);
});

test('更新换新净值低不用确认：用到头的设备直接换', () => {
  const g = fresh();
  const v = J(g, `equip359View(3)`);
  const worst = [...v.items].sort((a, b) => a.health - b.health)[0];
  expect(worst.needConfirmReplace).toBe(false);
  const r = J(g, `equip359Replace(3, ${JSON.stringify(worst.name)})`);
  expect(r.ok).toBe(true);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  expect(item(g, 3, worst.name).netYuan).toBe(r.cost);
});

test('报废处置：仅贴近残值/超寿命可报、残值真入现金、台账注销', () => {
  const g = fresh();
  const v = J(g, `equip359View(3)`);
  const worst = [...v.items].sort((a, b) => a.health - b.health)[0];
  expect(worst.canScrap).toBe(true);
  const r = J(g, `equip359Scrap(3, ${JSON.stringify(worst.name)})`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^BF-\d{8}-001$/);
  expect(r.recoveryYuan).toBe(worst.residualYuan);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 + r.recoveryYuan);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('capex');
  expect(entry.amountC).toBe(r.recoveryYuan * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 3 });
  const after = item(g, 3, worst.name);
  expect(after.status).toBe('scrapped');
  expect(after.riskTxt).toContain('已报废注销');
  /* 注销后再办事拒绝零副作用 */
  const before = snap(g);
  expect(J(g, `equip359Scrap(3, ${JSON.stringify(worst.name)})`).reason)
    .toBe('scrapped');
  expect(J(g, `equip359Maintain(3, ${JSON.stringify(worst.name)})`).reason)
    .toBe('scrapped');
  expect(snap(g)).toEqual(before);
});

test('报废条件不满足拒绝：还新的设备不许报废', () => {
  const g = fresh();
  const before = snap(g);
  const r = J(g, `equip359Scrap(2, '烤箱')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('condition');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.equip359)`)).toBe(false);
});

test('拒绝零副作用：假店、假设备、原型键、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `equip359Maintain(999, '冷藏柜')`).reason).toBe('store');
  expect(J(g, `equip359Repair('__proto__', '冷藏柜')`).reason).toBe('store');
  expect(J(g, `equip359Maintain(1, '中央空调')`).reason).toBe('equip');
  expect(J(g, `equip359Scrap(1, '__proto__')`).reason).toBe('equip');
  expect(J(g, `equip359Replace(1, 'constructor', { confirm: true })`).reason)
    .toBe('equip');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.money.cash = 10;`);
  const poor = snap(g);
  expect(J(g, `equip359Maintain(1, '冷藏柜')`).reason).toBe('cash');
  expect(J(g, `equip359Repair(1, '灶台')`).reason).toBe('cash');
  expect(J(g, `equip359Replace(1, '冷藏柜', { confirm: true })`).reason)
    .toBe('cash');
  expect(snap(g)).toEqual(poor);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.equip359)`)).toBe(false);
});

test('读不到明说暂缺不编：健康账缺、现账文件不在场都不办事', () => {
  const g = fresh();
  ev(g, `delete GAME.state.stores.list[0].health;`);
  const v = J(g, `equip359View(1)`);
  expect(v.known).toBe(false);
  expect(v.items.length).toBeGreaterThan(0);
  expect(v.items[0].health).toBe(null);
  expect(v.items[0].netYuan).toBe(null);
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  expect(J(g, `equip359Maintain(1, '冷藏柜')`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  const g2 = fresh(false);
  const v2 = J(g2, `equip359View(1)`);
  expect(v2.known).toBe(false);
  expect(v2.items).toEqual([]);
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `equip359Maintain(1, '冷藏柜')`).ok).toBe(false);
});

test('折旧随日子真走：入账冻结后净值逐月变小、不扣现金', () => {
  const g = fresh();
  const r = J(g, `equip359Replace(3, '收银系统', { confirm: true })`);
  expect(r.ok).toBe(true);
  const cashAfter = ev(g, `GAME.state.money.cash`);
  ev(g, `GAME.state.time.day += 365;`);
  const after = item(g, 3, '收银系统');
  expect(after.usedYears).toBe(1);
  expect(after.remainYears).toBe(4);
  /* 寿命 5 年：一年折掉 (原值-残值)/5 */
  const expectAccum = Math.round(
    (r.cost - Math.round(r.cost * 0.05)) / 5);
  expect(after.accumDepYuan).toBe(expectAccum);
  expect(after.netYuan).toBe(r.cost - expectAccum);
  expect(ev(g, `GAME.state.money.cash`)).toBe(cashAfter);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `equip359Maintain(1, '冷藏柜');`);
  expect(ev(g, `!!GAME.state.cross.equip359`)).toBe(true);
  ev(g, `equip359Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    assets: {
      '1|冷藏柜': { storeId: 1, name: '冷藏柜', installDay: 100,
        originalYuan: 28000, originalSrc: 'est', lifeYears: 8,
        status: 'active', boost: 8, boostDay: 99999,
        lastMaintainDay: 99999, gen: 0, extra: 'drop' },
      '__proto__': { storeId: '__proto__', name: 'x', installDay: 1,
        originalYuan: 1, lifeYears: 8 },
      '2|烤箱': { storeId: 2, name: '烤箱', installDay: 99999,
        originalYuan: 99999999, lifeYears: 99, status: 'hack' }
    },
    entries: [
      { docNo: 'BY-20261203-005', kind: 'maintain', storeId: 1,
        storeName: '行无疆·广州1店', name: '冷藏柜',
        amountYuan: 560, day: 99999, basis: '保养',
        __proto__: { polluted: 1 }, extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', storeId: 1, name: '冷藏柜',
        amountYuan: 10, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.equip359`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(Object.keys(st.assets).sort()).toEqual(['1|冷藏柜', '2|烤箱']);
  expect(st.assets['1|冷藏柜'].extra).toBeUndefined();
  expect(st.assets['1|冷藏柜'].boostDay).toBe(0);
  expect(st.assets['1|冷藏柜'].lastMaintainDay).toBe(0);
  expect(st.assets['2|烤箱'].installDay).toBeLessThanOrEqual(214);
  expect(st.assets['2|烤箱'].originalYuan).toBeLessThanOrEqual(5000000);
  expect(st.assets['2|烤箱'].lifeYears).toBeLessThanOrEqual(20);
  expect(st.assets['2|烤箱'].status).toBe('active');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  /* 旧档没有这一格：清残留不串档 */
  ev(g, `equip359Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.equip359)`)).toBe(false);
});
