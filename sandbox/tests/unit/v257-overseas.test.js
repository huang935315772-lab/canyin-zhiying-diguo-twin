/* twin v2.57 · 海外第三家门槛评估与开放：
 * 门槛比第二家更严（两家都在营业、较新一家开业满 90 天、两家
 * 各自累计净额为正且合计满 ¥500,000、两家无欠账、区域办公室已
 * 设立且运营费无欠账），逐项明示达标/还没达标；达标才筹备第三
 * 家（四步逐步真扣），上限三家未关店、第四家拦截；三店各自记
 * 账/暂停/关店、净额折人民币不双计，区域协同三家合计仍封顶
 * ¥1,500 只算一次；默认零变化、已有两家的旧档可继续评估。
 * 加载方式同 v255/v256。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame(cashYuan = 50000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.stores.list = Array.from({ length: 8 }, (_, i) => ({
      id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', health: 80,
      revenue: 6000, rating: 4.5, staff: 12 }));
    GAME.state.stores.total = 8;`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; overseasV255Tick(${d});`);
const ov = g => J(g, 'overseasOverview()');
const gate = g => ov(g).nextStoreGate;
const check = (g, id) => gate(g).checks.find(c => c.id === id);
/* 首店新加坡第 359 天开业，第二家曼谷第 534 天开业（同 v256）。 */
function openTwo(g, secondId = 'bangkok') {
  expect(J(g, `GAME.mut.overseas.startResearch('singapore')`).ok).toBe(true);
  setDay(g, 244);
  expect(J(g, `GAME.mut.overseas.startPrep('singapore')`).ok).toBe(true);
  setDay(g, 264); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 289); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 329); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 359);
  expect(J(g, `GAME.mut.overseas.buildSupply('sea')`).ok).toBe(true);
  expect(J(g, 'GAME.mut.overseas.openStore()').openedDay).toBe(359);
  // 供应链月费走店里口袋：开业后预拨周转金付往后月费
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 300000)`).ok).toBe(true);
  if (secondId !== 'singapore') {
    expect(J(g, `GAME.mut.overseas.startResearch('${secondId}')`).ok).toBe(true);
  }
  setDay(g, 419);
  expect(J(g, `GAME.mut.overseas.startSecondPrep('${secondId}')`).ok).toBe(true);
  setDay(g, 439); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 464); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 504); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 534);
  if (secondId !== 'singapore') {
    expect(J(g, `GAME.mut.overseas.buildSupply('sea')`).ok).toBe(true);
  }
  const r = J(g, 'GAME.mut.overseas.openStore()');
  expect(r.ok).toBe(true);
  expect(r.openedDay).toBe(534);
  expect(r.storeNo).toBe(2);
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-2', 150000)`).ok).toBe(true);
  return r;
}
/* 两家齐后设立区域办公室、调研吉隆坡；第 624 天较新一家满 90 天，
 * 五样门槛全达标（两家合计累计净额约 ¥57.6 万）。 */
function readyForThird(g) {
  openTwo(g, 'bangkok');
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true);
  expect(J(g, `GAME.mut.overseas.startResearch('kualalumpur')`).ok).toBe(true);
  setDay(g, 624);
  expect(gate(g).eligible).toBe(true);
}
/* 第三家吉隆坡：第 624 天开筹备，四步 644/669/709/739 办完开业。 */
function openThree(g) {
  readyForThird(g);
  expect(J(g, `GAME.mut.overseas.startThirdPrep('kualalumpur')`).ok).toBe(true);
  setDay(g, 644); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 669); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 709); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 739);
  expect(ov(g).prep.status).toBe('ready');
  expect(J(g, `GAME.mut.overseas.buildSupply('sea')`).ok).toBe(true);
  const r = J(g, 'GAME.mut.overseas.openStore()');
  expect(r.ok).toBe(true);
  expect(r.openedDay).toBe(739);
  expect(r.storeNo).toBe(3);
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-3', 150000)`).ok).toBe(true);
  return r;
}

test('默认开局零变化：第三家入口拒绝不落键，tick 零变化', () => {
  const g = newGame();
  const o = ov(g);
  expect(o.maxStores).toBe(3);
  expect(o.liveStoreCount).toBe(0);
  expect(o.nextStoreGate).toMatchObject({ eligible: true, liveCount: 0, targetOrdinal: 1, checks: [] });
  expect(o.thirdStoreMinDays).toBe(90);
  expect(o.thirdStoreMinNetCny).toBe(500000);
  const html = ev(g, 'overseasHTML()');
  expect(html).not.toContain('startThirdPrep');
  expect(html).not.toContain('第三家店的门槛');
  const no = J(g, `GAME.mut.overseas.startThirdPrep('singapore')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('先把首店开起来');
  expect(J(g, 'overseasV255Tick(400)')).toEqual({ ok: true, changed: false });
  expect(ev(g, 'overseasRestore()')).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(50000000);
  expect(ev(g, 'typeof GAME.mut.overseas.startThirdPrep')).toBe('function');
  expect(ev(g, 'GAME.mut.overseas.tick === overseasV255Tick')).toBe(true);
});

test('第三家门槛逐项评估：没满 90 天、合计净额不够、没设区域办公室分别明示且拦截零副作用', () => {
  const g = newGame();
  openTwo(g, 'bangkok'); // 第 534 天两家齐，没设区域办公室
  expect(J(g, `GAME.mut.overseas.startResearch('kualalumpur')`).ok).toBe(true);
  // 第 564 天：较新一家只开了 30 天，合计净额也不够，区域办公室没设立
  setDay(g, 564);
  let gt = gate(g);
  expect(gt.eligible).toBe(false);
  expect(gt.targetOrdinal).toBe(3);
  expect(gt.checks.map(c => c.id)).toEqual(['bothOpen', 'age', 'net', 'debt', 'regionOffice']);
  expect(check(g, 'bothOpen').ok).toBe(true);
  expect(check(g, 'age').ok).toBe(false);
  expect(check(g, 'age').detail).toContain('还差 60 天');
  expect(check(g, 'net').ok).toBe(false);
  expect(check(g, 'net').detail).toContain('两家合计');
  expect(check(g, 'net').detail).toContain('还差');
  expect(check(g, 'debt').ok).toBe(true);
  expect(check(g, 'regionOffice').ok).toBe(false);
  expect(check(g, 'regionOffice').detail).toContain('还没设立');
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('筹备第三家店的门槛比第二家更严');
  expect(html).toContain('还没达标：较新一家开业满 90 天');
  expect(html).toContain('达标：两家店都在营业');
  expect(html).not.toContain('startThirdPrep');
  expect(html).toContain('setupRegionOffice'); // 先设立区域办公室的入口在
  const before = cash(g);
  const prepBefore = ov(g).prep;
  for (const code of [`GAME.mut.overseas.startThirdPrep('kualalumpur')`,
                      `GAME.mut.overseas.startPrep('kualalumpur')`]) {
    const no = J(g, code);
    expect(no.ok, code).toBe(false);
    expect(no.reason).toContain('筹备第三家还差');
    expect(no.reason).toContain('较新一家开业满 90 天');
    expect(no.reason).toContain('区域办公室');
    expect(no.gate.checks.length).toBe(5);
  }
  expect(cash(g)).toBe(before);
  expect(ov(g).prep).toEqual(prepBefore); // 筹备没被动过
  expect(ov(g).stores.length).toBe(2);
  // 设立区域办公室后只剩天数与净额；第 594 天还差 30 天
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true);
  setDay(g, 594);
  expect(check(g, 'regionOffice').ok).toBe(true);
  expect(check(g, 'age').detail).toContain('还差 30 天');
  expect(gate(g).eligible).toBe(false);
  expect(J(g, `GAME.mut.overseas.startThirdPrep('kualalumpur')`).reason)
    .toContain('还差 30 天');
  // 第 623 天还差 1 天，第 624 天满 90 天全达标
  setDay(g, 623);
  expect(check(g, 'net').ok).toBe(true);
  expect(check(g, 'age').detail).toContain('还差 1 天');
  expect(gate(g).eligible).toBe(false);
  setDay(g, 624);
  gt = gate(g);
  expect(gt.eligible).toBe(true);
  expect(gt.checks.every(c => c.ok)).toBe(true);
  expect(gt.combinedNetCny).toBeGreaterThanOrEqual(500000);
  expect(ev(g, 'overseasHTML()')).toContain(`GAME.mut.overseas.startThirdPrep('kualalumpur')`);
  expect(ev(g, 'overseasHTML()')).toContain('在吉隆坡筹备第三家店');
});

test('第三家门槛逐项拦截：暂停营业、单店没盈利、店欠账、区域办公室欠账/撤销', () => {
  const g = newGame();
  readyForThird(g); // 第 624 天全达标
  const before = cash(g);
  const blocked = (id, word) => {
    expect(gate(g).eligible, id).toBe(false);
    expect(check(g, id).ok, id).toBe(false);
    const no = J(g, `GAME.mut.overseas.startThirdPrep('kualalumpur')`);
    expect(no.ok, id).toBe(false);
    expect(no.reason, id).toContain(word);
    expect(cash(g), id).toBe(before);
    expect(ov(g).stores.length, id).toBe(2);
    expect(ev(g, 'overseasHTML()'), id).toContain('还没达标');
    expect(ev(g, 'overseasHTML()'), id).not.toContain('startThirdPrep');
  };
  // 一家暂停营业
  expect(J(g, `GAME.mut.overseas.pauseStore('ov-store-2')`).ok).toBe(true);
  blocked('bothOpen', '暂停营业');
  expect(J(g, `GAME.mut.overseas.resumeStore('ov-store-2')`).ok).toBe(true);
  expect(gate(g).eligible).toBe(true);
  // 合计够但有一家累计没盈利
  const net2 = ev(g, 'GAME.state.overseas.stores[1].totals.netCny');
  ev(g, 'GAME.state.overseas.stores[1].totals.netCny = -1;');
  blocked('net', '有一家还没赚到钱');
  ev(g, `GAME.state.overseas.stores[1].totals.netCny = ${net2};`);
  // 两家各自为正但合计不够
  const net1 = ev(g, 'GAME.state.overseas.stores[0].totals.netCny');
  ev(g, 'GAME.state.overseas.stores[0].totals.netCny = 1000;');
  blocked('net', '还差');
  ev(g, `GAME.state.overseas.stores[0].totals.netCny = ${net1};`);
  expect(gate(g).eligible).toBe(true);
  // 店里有欠账
  ev(g, 'GAME.state.overseas.stores[0].debtCny = 5000;');
  blocked('debt', '还欠着 ¥5,000');
  ev(g, 'GAME.state.overseas.stores[0].debtCny = 0;');
  // 区域办公室欠运营费
  ev(g, 'GAME.state.overseas.regionOffice.debtCny = 7000;');
  blocked('regionOffice', '还欠着运营费 ¥7,000');
  ev(g, 'GAME.state.overseas.regionOffice.debtCny = 0;');
  expect(gate(g).eligible).toBe(true);
  // 区域办公室撤销后也不行
  expect(J(g, 'GAME.mut.overseas.closeRegionOffice()').ok).toBe(true);
  expect(check(g, 'regionOffice').detail).toContain('还没设立');
  expect(J(g, `GAME.mut.overseas.startThirdPrep('kualalumpur')`).ok).toBe(false);
  // 第二家入口在两家时指明下一家是第三家
  expect(J(g, `GAME.mut.overseas.startSecondPrep('kualalumpur')`).reason)
    .toContain('下一家是第三家');
});

test('达标筹备第三家：四步逐步真扣、开业真扣，第三家独立成店', () => {
  const g = newGame();
  readyForThird(g);
  // 没调研完的市场仍不能筹备
  expect(J(g, `GAME.mut.overseas.startThirdPrep('sydney')`).reason).toContain('还没调研完');
  let before = cash(g);
  const first = J(g, `GAME.mut.overseas.startThirdPrep('kualalumpur')`);
  expect(first.ok).toBe(true);
  expect(first.ordinal).toBe(3);
  expect(first.cost).toBe(180000);
  expect(cash(g)).toBe(before - 180000);
  expect(ov(g).prep.label).toBe('吉隆坡第3家店');
  // 筹备中不能再开一家筹备
  expect(J(g, `GAME.mut.overseas.startThirdPrep('singapore')`).ok).toBe(false);
  for (const [day, cost] of [[644, 90000], [669, 450000], [709, 220000]]) {
    setDay(g, day);
    before = cash(g);
    const r = J(g, 'GAME.mut.overseas.startNextStage()');
    expect(r.ok).toBe(true);
    expect(r.cost).toBe(cost);
    expect(cash(g)).toBe(before - cost); // 当天点开当天真扣，不多不少
  }
  setDay(g, 739);
  expect(ov(g).prep.status).toBe('ready');
  expect(ov(g).prep.spent).toBe(180000 + 90000 + 450000 + 220000);
  expect(ov(g).liveStoreCount).toBe(2); // 没开业不算一家、不结算
  expect(J(g, `GAME.mut.overseas.buildSupply('sea')`).ok).toBe(true);
  before = cash(g);
  const open = J(g, 'GAME.mut.overseas.openStore()');
  expect(open.ok).toBe(true);
  expect(open.storeNo).toBe(3);
  expect(open.label).toBe('吉隆坡第3家店');
  expect(cash(g)).toBe(before - 150000);
  const o = ov(g);
  expect(o.stores.map(s => s.label)).toEqual(['新加坡首店', '曼谷第2家店', '吉隆坡第3家店']);
  expect(o.liveStoreCount).toBe(3);
  expect(o.supplies.length).toBe(3);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(8); // 不进国内名单
  expect(ev(g, 'overseasHTML()')).toContain('海外已经有三家店在开着');
  expect(ev(g, 'overseasHTML()')).toContain('吉隆坡第3家店经营账');
});

test('三店记账不双计：逐日各自结算汇总对平、暂停关店逐店独立、区域协同封顶只算一次', () => {
  const g = newGame();
  openThree(g); // 第 739 天三家齐
  const daysBefore = ov(g).stores.map(s => s.totals.days);
  const cashBefore = cash(g);
  const tick = J(g, '(GAME.state.time.day = 749, overseasV255Tick(749))');
  expect(tick.settledDays).toBe(30); // 三家各 10 天
  let o = ov(g);
  o.stores.forEach((s, i) => expect(s.totals.days).toBe(daysBefore[i] + 10));
  expect(o.stores[2].ledger.length).toBe(10);
  expect(o.stores[2].ledger.every(e => e.storeId === 'ov-store-3' && e.currency === 'MYR')).toBe(true);
  expect(o.stores[0].ledger.filter(e => e.day > 739).every(e => e.currency === 'SGD')).toBe(true);
  expect(o.stores[1].ledger.filter(e => e.day > 739).every(e => e.currency === 'THB')).toBe(true);
  const netSum = o.stores.reduce((a, s) =>
    a + s.ledger.filter(e => e.day > 739).reduce((x, e) => x + e.netCny, 0), 0);
  const cashSum = o.stores.reduce((a, s) =>
    a + s.ledger.filter(e => e.day > 739).reduce((x, e) => x + e.cashDeltaCny, 0), 0);
  expect(tick.netCny).toBe(netSum);
  expect(tick.cashDeltaCny).toBe(cashSum);
  expect(cash(g)).toBe(cashBefore + tick.cashDeltaCny - tick.charged);
  // 同日重复 tick 幂等
  expect(J(g, 'overseasV255Tick(749)').settledDays).toBe(0);
  expect(cash(g)).toBe(cashBefore + tick.cashDeltaCny - tick.charged);
  // 区域协同三家都有、合计不超封顶；底数放大后仍封顶 ¥1,500 只算一次
  for (const s of o.stores) {
    expect(s.ledger.find(e => e.day === 749).regionSavingFx).toBeGreaterThan(0);
  }
  const saving749 = o.stores.reduce((a, s) =>
    a + s.ledger.find(e => e.day === 749).regionSavingCny, 0);
  expect(saving749).toBeLessThanOrEqual(1500);
  ev(g, `GAME.state.overseas.stores.forEach(s => { s.rentMonth = 2000000; s.laborMonth = 1000000; });`);
  setDay(g, 750);
  o = ov(g);
  const capped = o.stores.reduce((a, s) =>
    a + s.ledger.find(e => e.day === 750).regionSavingCny, 0);
  expect(capped).toBeGreaterThan(1400);
  expect(capped).toBeLessThanOrEqual(1502); // 汇率折算取整的零头
  ev(g, `GAME.state.overseas.stores[0].rentMonth = 98000; GAME.state.overseas.stores[0].laborMonth = 26000;
    GAME.state.overseas.stores[1].rentMonth = 46000; GAME.state.overseas.stores[1].laborMonth = 11000;
    GAME.state.overseas.stores[2].rentMonth = 42000; GAME.state.overseas.stores[2].laborMonth = 13000;`);
  // 暂停第三家，前两家照常
  expect(J(g, `GAME.mut.overseas.pauseStore('ov-store-3')`).ok).toBe(true);
  setDay(g, 753);
  o = ov(g);
  expect(o.stores[2].ledger.filter(e => e.day > 750).every(e => e.kind === 'paused')).toBe(true);
  expect(o.stores[0].ledger.filter(e => e.day > 750).every(e => e.kind === 'open')).toBe(true);
  expect(o.stores[1].ledger.filter(e => e.day > 750).every(e => e.kind === 'open')).toBe(true);
  expect(J(g, `GAME.mut.overseas.resumeStore('ov-store-3')`).ok).toBe(true);
  // 关第三家：遣散退租真扣，吉隆坡线路停，前两家和线路不受影响
  const cashClose = cash(g);
  const close = J(g, `GAME.mut.overseas.closeStore('ov-store-3')`);
  expect(close.ok).toBe(true);
  expect(close.severance).toBe(13000 * 2);
  expect(close.leaseExit).toBe(42000);
  expect(cash(g)).toBe(cashClose - close.paid + close.workingCashReturnedCny);
  o = ov(g);
  expect(o.stores[2].status).toBe('closed');
  expect(o.supplies.find(x => x.marketId === 'kualalumpur').status).toBe('stopped');
  expect(o.supplies.find(x => x.marketId === 'singapore').status).toBe('active');
  expect(o.supplies.find(x => x.marketId === 'bangkok').status).toBe('active');
  expect(o.regionOffice.savingActive).toBe(true); // 还剩两家，协同照常
  const d3 = o.stores[2].totals.days;
  const d1 = o.stores[0].totals.days;
  setDay(g, 763);
  o = ov(g);
  expect(o.stores[2].totals.days).toBe(d3); // 关了不再结算
  expect(o.stores[0].totals.days).toBe(d1 + 10);
});

test('第三家开在同一市场：三家共用一条线路维护费只扣一次', () => {
  const g = newGame();
  openTwo(g, 'singapore'); // 两家都在新加坡，共用一条线路
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true);
  setDay(g, 624);
  expect(gate(g).eligible).toBe(true);
  expect(J(g, `GAME.mut.overseas.startThirdPrep('singapore')`).ok).toBe(true);
  setDay(g, 644); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 669); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 709); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 739);
  expect(J(g, 'GAME.mut.overseas.openStore()').storeNo).toBe(3);
  let o = ov(g);
  expect(o.stores.map(s => s.label)).toEqual(['新加坡首店', '新加坡第2家店', '新加坡第3家店']);
  expect(o.supplies.length).toBe(1);
  expect(ev(g, 'overseasHTML()')).toContain('这条线路三家店共用，维护费只扣一次');
  // 往后 30 天：线路维护费只收一次 ¥18,000（平摊三家口袋），
  // 区域办公室运营费 ¥45,000 照旧扣公司现金
  const cashBefore = cash(g);
  const tick = J(g, '(GAME.state.time.day = 769, overseasV255Tick(769))');
  expect(tick.settledDays).toBe(90);
  expect(tick.charged).toBe(45000);
  expect(tick.monthlyFeePocketUsed + tick.monthlyFeeDebtAdded).toBe(18000);
  expect(cash(g)).toBe(cashBefore + tick.cashDeltaCny - tick.charged);
  o = ov(g);
  for (const s of o.stores) {
    expect(s.ledger.filter(e => e.day > 739).length).toBe(30);
    expect(s.ledger.filter(e => e.day > 739)
      .every(e => e.supplyMode === 'sea' && e.tariffFx > 0)).toBe(true);
  }
  // 关一家，线路和另两家照常
  expect(J(g, `GAME.mut.overseas.closeStore('ov-store-1')`).ok).toBe(true);
  expect(ov(g).supplies[0].status).toBe('active');
  const d3 = ov(g).stores[2].totals.days;
  setDay(g, 779);
  expect(ov(g).stores[2].totals.days).toBe(d3 + 10);
});

test('第四家明确拦截：筹备与开业入口都拒绝并说明，零副作用', () => {
  const g = newGame();
  openThree(g);
  const gt = gate(g);
  expect(gt.eligible).toBe(false);
  expect(gt.liveCount).toBe(3);
  expect(gt.targetOrdinal).toBe(4);
  expect(gt.reason).toContain('不再筹备第四家');
  const before = cash(g);
  const prepBefore = ov(g).prep;
  for (const code of [`GAME.mut.overseas.startPrep('singapore')`,
                      `GAME.mut.overseas.startSecondPrep('singapore')`,
                      `GAME.mut.overseas.startThirdPrep('singapore')`]) {
    const no = J(g, code);
    expect(no.ok, code).toBe(false);
    expect(no.reason, code).toContain('第四家');
    expect(no.reason, code).toContain('先关掉一家');
  }
  expect(cash(g)).toBe(before);
  expect(ov(g).prep).toEqual(prepBefore);
  expect(ov(g).stores.length).toBe(3);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('海外三家店都在开着，先把这三家安顿好，眼下不再筹备第四家');
  expect(html).not.toContain('startThirdPrep');
  expect(html).not.toContain('startSecondPrep');
  // 就算有一份筹备完成待开业的记录，开业入口也拦第四家
  ev(g, `GAME.state.overseas.prep.openedStoreId = null;
    GAME.state.overseas.prep.readyDay = 99999;`);
  const noOpen = J(g, 'GAME.mut.overseas.openStore()');
  expect(noOpen.ok).toBe(false);
  expect(noOpen.reason).toContain('第四家');
  expect(cash(g)).toBe(before);
  expect(ov(g).stores.length).toBe(3);
});

test('旧档可读：已有两家的档读回可继续评估第三家，缺区域办公室字段不崩', () => {
  const g = newGame();
  openTwo(g, 'bangkok');
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true);
  expect(J(g, `GAME.mut.overseas.startResearch('kualalumpur')`).ok).toBe(true);
  setDay(g, 600);
  // 存档往返：store/stores、supply/supplies 是两份拷贝，读回重新对齐
  ev(g, 'GAME.state.overseas = JSON.parse(JSON.stringify(GAME.state.overseas));');
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(ev(g, 'GAME.state.overseas.store === GAME.state.overseas.stores[0]')).toBe(true);
  expect(ov(g).stores.length).toBe(2);
  expect(gate(g).checks.length).toBe(5);
  expect(check(g, 'age').ok).toBe(false); // 较新一家开了 66 天
  setDay(g, 624);
  expect(gate(g).eligible).toBe(true);
  expect(J(g, `GAME.mut.overseas.startThirdPrep('kualalumpur')`).ok).toBe(true);
  // 更旧的档：没有区域办公室这两个键，评估照常、只是那一样没达标
  const g2 = newGame();
  openTwo(g2, 'bangkok');
  ev(g2, `delete GAME.state.overseas.regionOffice;
    delete GAME.state.overseas.regionHistory;`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(ov(g2).regionOffice).toBeNull();
  setDay(g2, 624);
  expect(check(g2, 'age').ok).toBe(true);
  expect(check(g2, 'net').ok).toBe(true);
  expect(check(g2, 'regionOffice').ok).toBe(false);
  expect(gate(g2).eligible).toBe(false);
  expect(J(g2, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true);
  expect(gate(g2).eligible).toBe(true);
});

test('界面文案无禁词：评估中、达标、三家满员三种样子都查', () => {
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  const g1 = newGame();
  openTwo(g1, 'bangkok');
  setDay(g1, 564); // 评估中、还没达标
  const g2 = newGame();
  readyForThird(g2); // 全达标
  const g3 = newGame();
  openThree(g3);
  setDay(g3, 749); // 三家满员
  for (const html of [ev(g1, 'overseasHTML()'), ev(g2, 'overseasHTML()'),
                      ev(g3, 'overseasHTML()'), ev(newGame(), 'overseasHTML()')]) {
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(ev(g3, 'overseasHTML()')).toContain('三家合计封顶 ¥1,500');
  expect(ev(g3, 'overseasHTML()')).toContain(`GAME.mut.overseas.pauseStore('ov-store-3')`);
});
