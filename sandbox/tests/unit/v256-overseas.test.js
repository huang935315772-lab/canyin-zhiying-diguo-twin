/* twin v2.56 · 海外扩张二期：
 * 第二家海外店（满 60 天且经营达标才筹备、四步逐步真扣、多店
 * 各自记账暂停关店独立、同市场共用一条跨境线路维护费只扣一次）、
 * 海外区域办公室（设立/月运营真扣、协同封顶只算一次、欠账明示
 * 还清才恢复协同、可撤销）、本地化菜单与本地供应链（改档真扣
 * 14 天过渡、本地仓/本地供应商月维护真扣、当地与跨境分开记
 * 不双计）、旧档自愈、默认零变化。加载方式同 v255。 */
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
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; overseasV256Tick(${d});`);
const ov = g => J(g, 'overseasOverview()');
/* 调研 + 四步筹备：第 214 调研，244 出报告开筹备，359 筹备完成。 */
function prepReady(g, id = 'singapore') {
  expect(J(g, `GAME.mut.overseas.startResearch('${id}')`).ok).toBe(true);
  setDay(g, 244);
  expect(J(g, `GAME.mut.overseas.startPrep('${id}')`).ok).toBe(true);
  setDay(g, 264); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 289); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 329); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 359);
  expect(ov(g).prep.status).toBe('ready');
}
function openFirst(g, id = 'singapore', supplyMode = 'sea') {
  prepReady(g, id);
  if (supplyMode) expect(J(g, `GAME.mut.overseas.buildSupply('${supplyMode}')`).ok).toBe(true);
  const r = J(g, 'GAME.mut.overseas.openStore()');
  expect(r.ok).toBe(true);
  expect(r.openedDay).toBe(359);
  // 供应链月费走店里口袋：开业后预拨周转金付往后月费
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 300000)`).ok).toBe(true);
  return r;
}
/* 第二家：首店第 359 天开业，第 419 天满 60 天开筹备，
 * 四步 439/464/504/534 依次办完，第 534 天开业。 */
function openTwo(g, secondId = 'bangkok', secondSupply = 'sea') {
  openFirst(g, 'singapore', 'sea');
  if (secondId !== 'singapore') {
    expect(J(g, `GAME.mut.overseas.startResearch('${secondId}')`).ok).toBe(true);
  }
  setDay(g, 419);
  expect(ov(g).nextStoreGate.eligible).toBe(true);
  expect(J(g, `GAME.mut.overseas.startSecondPrep('${secondId}')`).ok).toBe(true);
  setDay(g, 439); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 464); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 504); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 534);
  expect(ov(g).prep.status).toBe('ready');
  if (secondSupply && secondId !== 'singapore') {
    const b = J(g, `GAME.mut.overseas.buildSupply('${secondSupply}')`);
    expect(b.ok).toBe(true);
    expect(b.marketId).toBe(secondId); // 筹备中搭的是第二家那市场的线路
  }
  const r = J(g, 'GAME.mut.overseas.openStore()');
  expect(r.ok).toBe(true);
  expect(r.openedDay).toBe(534);
  expect(r.storeNo).toBe(2);
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-2', 150000)`).ok).toBe(true);
  return r;
}

test('默认开局零变化：新入口全拒绝不落键，tick 零变化', () => {
  const g = newGame();
  const o = ov(g);
  expect(o.stores).toEqual([]);
  expect(o.store).toBeNull();
  expect(o.regionOffice).toBeNull();
  expect(o.liveStoreCount).toBe(0);
  const html = ev(g, 'overseasHTML()');
  expect(html).not.toContain('经营账');
  expect(html).not.toContain('setupRegionOffice');
  expect(html).not.toContain('setLocalization');
  for (const code of [
    `GAME.mut.overseas.startSecondPrep('singapore')`,
    'GAME.mut.overseas.setupRegionOffice()',
    'GAME.mut.overseas.closeRegionOffice()',
    'GAME.mut.overseas.repayRegionDebt()',
    `GAME.mut.overseas.setLocalization('fusion')`,
    `GAME.mut.overseas.buildLocalSupply('warehouse')`,
    'GAME.mut.overseas.stopLocalSupply()',
    'GAME.mut.overseas.resumeLocalSupply()',
  ]) {
    expect(J(g, code).ok, code).toBe(false);
  }
  expect(J(g, 'overseasV256Tick(400)')).toEqual({ ok: true, changed: false });
  expect(ev(g, 'overseasRestore()')).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(50000000);
});

test('第二家门槛：满 60 天、盈利、无欠账、营业中，差哪样明说且零副作用', () => {
  const g = newGame();
  openFirst(g);
  // 还没满 60 天
  setDay(g, 389);
  let gate = ov(g).nextStoreGate;
  expect(gate.eligible).toBe(false);
  expect(gate.ageDays).toBe(30);
  expect(gate.earliestDay).toBe(419);
  const before = cash(g);
  const no = J(g, `GAME.mut.overseas.startSecondPrep('singapore')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('还差 30 天');
  expect(cash(g)).toBe(before);
  expect(ov(g).prep.openedStoreId).toBe('ov-store-1'); // 筹备没被动过
  expect(ev(g, 'overseasHTML()')).toContain('还差 30 天');
  // 满 60 天但暂停营业
  setDay(g, 419);
  expect(ov(g).nextStoreGate.eligible).toBe(true);
  expect(ov(g).nextStoreGate.netCny).toBeGreaterThan(0);
  expect(J(g, 'GAME.mut.overseas.pauseStore()').ok).toBe(true);
  expect(ov(g).nextStoreGate.eligible).toBe(false);
  expect(J(g, `GAME.mut.overseas.startSecondPrep('singapore')`).reason).toContain('暂停营业');
  expect(J(g, 'GAME.mut.overseas.resumeStore()').ok).toBe(true);
  // 有欠账
  ev(g, 'GAME.state.overseas.stores[0].debtCny = 5000;');
  expect(J(g, `GAME.mut.overseas.startSecondPrep('singapore')`).reason).toContain('还欠着');
  ev(g, 'GAME.state.overseas.stores[0].debtCny = 0;');
  // 累计没盈利
  const net = ev(g, 'GAME.state.overseas.stores[0].totals.netCny');
  ev(g, 'GAME.state.overseas.stores[0].totals.netCny = -1;');
  expect(J(g, `GAME.mut.overseas.startSecondPrep('singapore')`).reason).toContain('没赚到钱');
  ev(g, `GAME.state.overseas.stores[0].totals.netCny = ${net};`);
  // 没调研完的新市场也不能筹备
  expect(J(g, `GAME.mut.overseas.startSecondPrep('sydney')`).reason).toContain('还没调研完');
  expect(cash(g)).toBeGreaterThan(before); // 只有经营结算进出，没有筹备扣费
  expect(ov(g).stores.length).toBe(1);
});

test('第二家开在新市场：四步逐步真扣、多店各自记账汇总不双计、暂停关店逐店独立', () => {
  const g = newGame();
  const r2 = openTwo(g, 'bangkok');
  expect(r2.label).toBe('曼谷第2家店');
  let o = ov(g);
  expect(o.stores.length).toBe(2);
  expect(o.liveStoreCount).toBe(2);
  expect(o.store.label).toBe('新加坡首店'); // 旧读法仍是第一家
  expect(o.supplies.length).toBe(2);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(8); // 不进国内名单
  // 逐日结算 10 天：两家各记各的，现金变化 = 两家净额进出（月费走口袋）
  const cashBefore = cash(g);
  const tick = J(g, '(GAME.state.time.day = 544, overseasV256Tick(544))');
  expect(tick.settledDays).toBe(20);
  o = ov(g);
  const [s1, s2] = o.stores;
  expect(s1.ledger.filter(e => e.day > 534).length).toBe(10);
  expect(s2.totals.days).toBe(10);
  expect(s2.ledger.every(e => e.storeId === 'ov-store-2' && e.currency === 'THB')).toBe(true);
  expect(s1.ledger.filter(e => e.day > 534).every(e => e.currency === 'SGD')).toBe(true);
  expect(tick.netCny).toBe(
    s1.ledger.filter(e => e.day > 534).reduce((a, e) => a + e.netCny, 0) +
    s2.ledger.reduce((a, e) => a + e.netCny, 0));
  expect(cash(g)).toBe(cashBefore + tick.cashDeltaCny - tick.charged);
  // 同日重复 tick 幂等
  expect(J(g, 'overseasV256Tick(544)').settledDays).toBe(0);
  expect(cash(g)).toBe(cashBefore + tick.cashDeltaCny - tick.charged);
  // 两家满了，不能再筹备第三家
  expect(J(g, `GAME.mut.overseas.startPrep('singapore')`).ok).toBe(false);
  // 暂停第二家，第一家照常
  expect(J(g, `GAME.mut.overseas.pauseStore('ov-store-2')`).ok).toBe(true);
  setDay(g, 547);
  o = ov(g);
  expect(o.stores[1].ledger.filter(e => e.day > 544).every(e => e.kind === 'paused')).toBe(true);
  expect(o.stores[0].ledger.filter(e => e.day > 544).every(e => e.kind === 'open')).toBe(true);
  expect(J(g, `GAME.mut.overseas.resumeStore('ov-store-2')`).ok).toBe(true);
  // 关第二家：遣散退租真扣，曼谷线路停，新加坡线路和第一家不受影响
  const cashClose = cash(g);
  const close = J(g, `GAME.mut.overseas.closeStore('ov-store-2')`);
  expect(close.ok).toBe(true);
  expect(close.severance).toBe(11000 * 2);
  expect(close.leaseExit).toBe(46000);
  expect(cash(g)).toBe(cashClose - close.paid + close.workingCashReturnedCny);
  o = ov(g);
  expect(o.stores[1].status).toBe('closed');
  expect(o.supplies.find(x => x.marketId === 'bangkok').status).toBe('stopped');
  expect(o.supplies.find(x => x.marketId === 'singapore').status).toBe('active');
  const days2 = o.stores[1].totals.days;
  const days1 = o.stores[0].totals.days;
  setDay(g, 557);
  o = ov(g);
  expect(o.stores[1].totals.days).toBe(days2); // 关了不再结算
  expect(o.stores[0].totals.days).toBe(days1 + 10);
});

test('第二家开在同一市场：共用一条线路维护费只扣一次，关一家线路不停', () => {
  const g = newGame();
  openTwo(g, 'singapore');
  let o = ov(g);
  expect(o.stores.map(s => s.label)).toEqual(['新加坡首店', '新加坡第2家店']);
  expect(o.supplies.length).toBe(1);
  // 30 天：维护费只收一次 ¥18,000（平摊两家口袋），两家关税各按自己的货量
  const cashBefore = cash(g);
  const tick = J(g, '(GAME.state.time.day = 564, overseasV256Tick(564))');
  expect(tick.charged).toBe(0);
  expect(tick.monthlyFeePocketUsed).toBe(18000);
  expect(cash(g)).toBe(cashBefore + tick.cashDeltaCny);
  o = ov(g);
  for (const s of o.stores) {
    const es = s.ledger.filter(e => e.day > 534);
    expect(es.length).toBe(30);
    expect(es.every(e => e.supplyMode === 'sea' && e.tariffFx > 0)).toBe(true);
  }
  expect(ev(g, 'overseasHTML()')).toContain('两家店共用，维护费只扣一次');
  // 关第一家，第二家和线路照常
  expect(J(g, `GAME.mut.overseas.closeStore('ov-store-1')`).ok).toBe(true);
  o = ov(g);
  expect(o.supplies[0].status).toBe('active');
  const days2 = o.stores[1].totals.days;
  setDay(g, 574);
  expect(ov(g).stores[1].totals.days).toBe(days2 + 10);
});

test('区域办公室：满两家才设立、设立与月费真扣、协同封顶只算一次、可撤销', () => {
  const g = newGame();
  openFirst(g);
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(false);
  // 补开第二家（同市场省调研）
  setDay(g, 419);
  expect(J(g, `GAME.mut.overseas.startSecondPrep('singapore')`).ok).toBe(true);
  setDay(g, 439); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 464); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 504); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 534);
  expect(J(g, 'GAME.mut.overseas.openStore()').ok).toBe(true);
  // 现金不够设立整笔拒绝
  const cashAll = cash(g);
  ev(g, 'GAME.state.money.cash = 299999;');
  const no = J(g, 'GAME.mut.overseas.setupRegionOffice()');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(ov(g).regionOffice).toBeNull();
  ev(g, `GAME.state.money.cash = ${cashAll};`);
  const setup = J(g, 'GAME.mut.overseas.setupRegionOffice()');
  expect(setup.ok).toBe(true);
  expect(cash(g)).toBe(cashAll - 300000);
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(false);
  expect(cash(g)).toBe(cashAll - 300000);
  // 协同逐日进各店账：两家都有、合计不超封顶、净额公式含节省
  setDay(g, 544);
  let o = ov(g);
  for (const s of o.stores) {
    const es = s.ledger.filter(e => e.day > 534);
    expect(es.length).toBe(10);
    for (const e of es) {
      expect(e.regionSavingFx).toBeGreaterThan(0);
      expect(e.netFx).toBeCloseTo(e.revenueFx - e.rentFx - e.laborFx - e.foodFx -
        e.localPremiumFx - e.tariffFx - e.freightFx + e.regionSavingFx, 1);
    }
  }
  const savingDay = o.stores.reduce((a, s) =>
    a + s.ledger.find(e => e.day === 544).regionSavingCny, 0);
  expect(savingDay).toBeGreaterThan(0);
  expect(savingDay).toBeLessThanOrEqual(1500);
  // 封顶：把两家租金工资底数放大，合计仍封顶 ¥1,500 只算一次
  ev(g, `GAME.state.overseas.stores.forEach(s => { s.rentMonth = 2000000; s.laborMonth = 1000000; });`);
  setDay(g, 545);
  o = ov(g);
  const capped = o.stores.reduce((a, s) =>
    a + s.ledger.find(e => e.day === 545).regionSavingCny, 0);
  expect(capped).toBeGreaterThan(1400);
  expect(capped).toBeLessThanOrEqual(1502); // 汇率折算取整的零头
  ev(g, `GAME.state.overseas.stores[0].rentMonth = 98000; GAME.state.overseas.stores[0].laborMonth = 26000;
    GAME.state.overseas.stores[1].rentMonth = 98000; GAME.state.overseas.stores[1].laborMonth = 26000;`);
  // 月运营费第 564 天真扣 ¥45,000（线路维护费下回第 569 天，不在这段里）
  const tick = J(g, '(GAME.state.time.day = 564, overseasV256Tick(564))');
  expect(tick.charged).toBe(45000);
  // 撤销后不再扣运营费、协同停
  expect(J(g, 'GAME.mut.overseas.closeRegionOffice()').ok).toBe(true);
  const tick2 = J(g, '(GAME.state.time.day = 594, overseasV256Tick(594))');
  expect(tick2.charged).toBe(0); // 线路月费走口袋，不扣公司现金
  expect(tick2.monthlyFeePocketUsed + tick2.monthlyFeeDebtAdded).toBe(18000);
  o = ov(g);
  expect(o.regionOffice.status).toBe('closed');
  expect(o.stores[0].ledger.filter(e => e.day > 564)
    .every(e => e.regionSavingFx === 0)).toBe(true);
});

test('区域办公室月费现金不够记欠账明示，还清前协同停，亲手还账恢复', () => {
  const g = newGame();
  openTwo(g, 'singapore'); // 第 534 天两家齐
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true); // 下回第 564 天扣
  setDay(g, 563);
  ev(g, 'GAME.state.money.cash = 10000;');
  const tick = J(g, '(GAME.state.time.day = 564, overseasV256Tick(564))');
  // 运营费 ¥45,000 只付得起 ¥10,000（线路维护费同日也到期，
  // 但走店里口袋不占公司现金，运营费付 ¥10,000）
  expect(tick.regionDebtAdded).toBe(35000);
  let o = ov(g);
  expect(o.regionOffice.debtCny).toBe(35000);
  expect(o.regionOffice.savingActive).toBe(false);
  // 欠账当天协同就停
  expect(o.stores.every(s =>
    s.ledger.find(e => e.day === 564).regionSavingFx === 0)).toBe(true);
  expect(ev(g, 'overseasHTML()')).toContain('还欠着运营费');
  expect(ev(g, 'overseasHTML()')).toContain('repayRegionDebt');
  // 现金不够全还：能还多少还多少
  ev(g, 'GAME.state.money.cash = 5000;');
  const part = J(g, 'GAME.mut.overseas.repayRegionDebt()');
  expect(part.ok).toBe(true);
  expect(part.paid).toBe(5000);
  expect(part.debtCny).toBe(30000);
  expect(cash(g)).toBe(0);
  // 撤销再重设，欠账带过来不清零
  expect(J(g, 'GAME.mut.overseas.closeRegionOffice()').debtCny).toBe(30000);
  ev(g, 'GAME.state.money.cash = 400000;');
  const resetup = J(g, 'GAME.mut.overseas.setupRegionOffice()');
  expect(resetup.ok).toBe(true);
  expect(resetup.debtCny).toBe(30000);
  expect(ov(g).regionOffice.savingActive).toBe(false);
  // 还清后协同恢复
  ev(g, 'GAME.state.money.cash = 100000;');
  const full = J(g, 'GAME.mut.overseas.repayRegionDebt()');
  expect(full.debtCny).toBe(0);
  expect(cash(g)).toBe(70000);
  setDay(g, 565);
  o = ov(g);
  expect(o.regionOffice.savingActive).toBe(true);
  expect(o.stores.every(s =>
    s.ledger.find(e => e.day === 565).regionSavingFx > 0)).toBe(true);
  expect(J(g, 'GAME.mut.overseas.repayRegionDebt()').ok).toBe(false); // 没欠账不用还
});

test('本地化菜单：改档真扣、14 天过渡、过渡中不能再改、生效后客流与当地占比落账', () => {
  const g = newGame();
  openFirst(g, 'singapore', 'sea'); // 第 359 天开业，原味档
  setDay(g, 365);
  let e = ov(g).store.ledger.at(-1);
  expect(e.localizationTier).toBe('original');
  expect(e.guestFactor).toBe(1);
  expect(e.localShare).toBe(0);
  expect(e.localPremiumFx).toBe(0);
  // 同档拒绝、现金不够拒绝，都零副作用
  expect(J(g, `GAME.mut.overseas.setLocalization('original')`).ok).toBe(false);
  const before = cash(g);
  ev(g, 'GAME.state.money.cash = 79999;');
  expect(J(g, `GAME.mut.overseas.setLocalization('fusion')`).ok).toBe(false);
  expect(cash(g)).toBe(79999);
  expect(ov(g).store.localization.transitioning).toBe(false);
  ev(g, `GAME.state.money.cash = ${before};`);
  const r = J(g, `GAME.mut.overseas.setLocalization('fusion')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(80000);
  expect(r.effectiveDay).toBe(379);
  expect(cash(g)).toBe(before - 80000);
  // 过渡中再改拒绝
  expect(J(g, `GAME.mut.overseas.setLocalization('local')`).ok).toBe(false);
  expect(cash(g)).toBe(before - 80000);
  // 过渡期逐日挪：客流估算与当地占比都在旧档新档之间
  setDay(g, 372);
  e = ov(g).store.ledger.at(-1);
  expect(e.pendingTier).toBe('fusion');
  expect(e.guestFactor).toBeGreaterThan(1);
  expect(e.guestFactor).toBeLessThan(1.07);
  expect(e.localShare).toBeGreaterThan(0);
  expect(e.localShare).toBeLessThan(0.4);
  expect(e.localShare + e.crossBorderShare).toBeCloseTo(1, 4);
  // 生效后：融合档客流估算多 7%、四成当地买付差价、六成跨境算关税，不双计
  setDay(g, 380);
  const o = ov(g);
  expect(o.store.localization.tier).toBe('fusion');
  expect(o.store.localization.transitioning).toBe(false);
  e = o.store.ledger.at(-1);
  expect(e.day).toBe(380);
  expect(e.guestFactor).toBe(1.07);
  expect(e.localShare).toBe(0.4);
  expect(e.crossBorderShare).toBe(0.6);
  expect(e.localPremiumFx).toBeCloseTo(e.foodFx * 0.4 * 0.25, 1);
  expect(e.tariffFx).toBeCloseTo(e.foodFx * 0.6 * 0.02, 1);
  expect(e.netFx).toBeCloseTo(e.revenueFx - e.rentFx - e.laborFx - e.foodFx -
    e.localPremiumFx - e.tariffFx - e.freightFx + e.regionSavingFx, 1);
});

test('本地供应链：本地仓/本地供应商真扣、差价降低、跨境占比下降、月费与停用恢复', () => {
  const g = newGame();
  openTwo(g, 'bangkok'); // 第 534 天两家齐，都有跨境线路
  // 第一家搭本地仓（原味档）：至少五成当地买、差价 8%，跨境只剩五成
  const before = cash(g);
  const build = J(g, `GAME.mut.overseas.buildLocalSupply('warehouse', 'ov-store-1')`);
  expect(build.ok).toBe(true);
  expect(cash(g)).toBe(before - 220000);
  expect(J(g, `GAME.mut.overseas.buildLocalSupply('supplier', 'ov-store-1')`).ok).toBe(false);
  expect(cash(g)).toBe(before - 220000);
  // 第二家签本地供应商：至少三成当地买、差价 15%
  expect(J(g, `GAME.mut.overseas.buildLocalSupply('supplier', 'ov-store-2')`).ok).toBe(true);
  setDay(g, 540);
  let o = ov(g);
  let e1 = o.stores[0].ledger.at(-1);
  expect(e1.localSupplyKind).toBe('warehouse');
  expect(e1.localShare).toBe(0.5);
  expect(e1.crossBorderShare).toBe(0.5);
  expect(e1.localPremiumRate).toBe(0.08);
  expect(e1.localPremiumFx).toBeCloseTo(e1.foodFx * 0.5 * 0.08, 1);
  expect(e1.tariffFx).toBeCloseTo(e1.foodFx * 0.5 * 0.02, 1);
  let e2 = o.stores[1].ledger.at(-1);
  expect(e2.localSupplyKind).toBe('supplier');
  expect(e2.localShare).toBe(0.3);
  expect(e2.localPremiumFx).toBeCloseTo(e2.foodFx * 0.3 * 0.15, 1);
  expect(e2.tariffFx).toBeCloseTo(e2.foodFx * 0.7 * 0.08, 1); // 曼谷关税 8%
  // 月维护费第 564 天：本地仓 ¥16,000 + 本地供应商 ¥9,000 + 曼谷线路 ¥18,000
  // （新加坡线路维护费第 539 天已扣过，下回第 569 天）
  const tick = J(g, '(GAME.state.time.day = 564, overseasV256Tick(564))');
  expect(tick.charged).toBe(0); // 月费全走各店口袋
  expect(tick.monthlyFeePocketUsed).toBe(16000 + 9000 + 18000);
  // 停用本地仓：差价回到 25%、当地占比回到菜单档位（原味 0）
  expect(J(g, `GAME.mut.overseas.stopLocalSupply('ov-store-1')`).ok).toBe(true);
  setDay(g, 565);
  e1 = ov(g).stores[0].ledger.at(-1);
  expect(e1.localSupplyKind).toBeNull();
  expect(e1.localShare).toBe(0);
  expect(e1.localPremiumFx).toBe(0);
  // 恢复先付一个月维护费，走这家店口袋
  const cashResume = cash(g);
  const resume = J(g, `GAME.mut.overseas.resumeLocalSupply('ov-store-1')`);
  expect(resume.ok).toBe(true);
  expect(resume.pocketUsed).toBe(16000);
  expect(cash(g)).toBe(cashResume);
  // 没走跨境线路时本地仓把全量差价从 25% 降到 8%
  expect(J(g, `GAME.mut.overseas.stopSupply('singapore')`).ok).toBe(true);
  setDay(g, 566);
  e1 = ov(g).stores[0].ledger.at(-1);
  expect(e1.supplyMode).toBe('local');
  expect(e1.localShare).toBe(1);
  expect(e1.crossBorderShare).toBe(0);
  expect(e1.tariffFx).toBe(0);
  expect(e1.freightFx).toBe(0);
  expect(e1.localPremiumFx).toBeCloseTo(e1.foodFx * 0.08, 1);
});

test('本地供应链月费走店里口袋：公司现金见底也不停，恢复先付一个月', () => {
  const g = newGame();
  openFirst(g, 'singapore', null); // 没跨境线路，免干扰；口袋已预拨
  expect(J(g, `GAME.mut.overseas.buildLocalSupply('warehouse')`).ok).toBe(true);
  setDay(g, 388); // 下回维护费第 389 天
  ev(g, 'GAME.state.money.cash = 100;');
  setDay(g, 389);
  const o = ov(g);
  expect(o.store.localSupply.status).toBe('active'); // 月费口袋付，不停
  expect(o.store.monthlyFeesCny).toBe(16000);
  const e = o.store.ledger.at(-1);
  expect(e.day).toBe(389);
  expect(e.localPremiumRate).toBe(0.08);
  expect(ev(g, 'overseasHTML()')).toContain('从这家店口袋付');
  // 停用再恢复：先付的一个月走口袋，公司现金不动
  expect(J(g, 'GAME.mut.overseas.stopLocalSupply()').ok).toBe(true);
  const cashBefore = cash(g);
  const resume = J(g, 'GAME.mut.overseas.resumeLocalSupply()');
  expect(resume.ok).toBe(true);
  expect(resume.pocketUsed).toBe(16000);
  expect(cash(g)).toBe(cashBefore);
  setDay(g, 390);
  expect(ov(g).store.ledger.at(-1).localPremiumRate).toBe(0.08);
});

test('旧档自愈与存档往返：v2.55 单店档补新字段，两店档读回不串账', () => {
  const g = newGame();
  openFirst(g);
  setDay(g, 370);
  // 模拟 v2.55 存档：删掉 v2.56 新字段
  ev(g, `delete GAME.state.overseas.stores; delete GAME.state.overseas.supplies;
    delete GAME.state.overseas.regionOffice; delete GAME.state.overseas.regionHistory;
    delete GAME.state.overseas.store.localization;
    delete GAME.state.overseas.store.localSupply;
    delete GAME.state.overseas.store.id; delete GAME.state.overseas.store.storeNo;
    delete GAME.state.overseas.prep.openedStoreId; delete GAME.state.overseas.prep.ordinal;`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  let o = ov(g);
  expect(o.stores.length).toBe(1);
  expect(o.store.id).toBe('ov-store-1');
  expect(o.store.localization.tier).toBe('original');
  expect(o.store.localSupply).toBeNull();
  expect(o.regionOffice).toBeNull();
  expect(o.supplies.length).toBe(1);
  const cashBefore = cash(g);
  setDay(g, 375);
  o = ov(g);
  expect(o.store.totals.days).toBe(16);
  expect(cash(g)).toBe(cashBefore +
    o.store.ledger.filter(e => e.day > 370).reduce((a, e) => a + e.cashDeltaCny, 0));
  // 两店 + 区域办公室存档往返（JSON 深拷贝后 store/stores 是两份）
  const g2 = newGame();
  openTwo(g2, 'bangkok');
  expect(J(g2, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true);
  expect(J(g2, `GAME.mut.overseas.setLocalization('fusion', 'ov-store-2')`).ok).toBe(true);
  setDay(g2, 540);
  ev(g2, 'GAME.state.overseas = JSON.parse(JSON.stringify(GAME.state.overseas));');
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(ev(g2, 'GAME.state.overseas.store === GAME.state.overseas.stores[0]')).toBe(true);
  expect(ev(g2, 'GAME.state.overseas.supply === GAME.state.overseas.supplies[0]')).toBe(true);
  expect(ov(g2).stores[1].localization.pendingTier).toBe('fusion');
  const cash2 = cash(g2);
  const tick = J(g2, '(GAME.state.time.day = 550, overseasV256Tick(550))');
  expect(tick.settledDays).toBe(20);
  expect(cash(g2)).toBe(cash2 + tick.cashDeltaCny - tick.charged);
  o = ov(g2);
  expect(o.stores.length).toBe(2);
  expect(o.stores[1].localization.tier).toBe('fusion'); // 第 548 天过渡完
  expect(o.regionOffice.status).toBe('active');
});

test('界面文案无禁词，按钮直调 GAME.mut.overseas，入口齐全', () => {
  const g = newGame();
  openTwo(g, 'bangkok');
  expect(J(g, 'GAME.mut.overseas.setupRegionOffice()').ok).toBe(true);
  setDay(g, 545);
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  const g2 = newGame();
  openFirst(g2);
  setDay(g2, 419);
  const htmls = [ev(g, 'overseasHTML()'), ev(g2, 'overseasHTML()'), ev(newGame(), 'overseasHTML()')];
  for (const html of htmls) {
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(htmls[0]).toContain('新加坡首店经营账');
  expect(htmls[0]).toContain('曼谷第2家店经营账');
  expect(htmls[0]).toContain('海外区域办公室');
  expect(htmls[0]).toContain('GAME.mut.overseas.closeRegionOffice()');
  expect(htmls[0]).toContain(`GAME.mut.overseas.setLocalization('fusion','ov-store-1')`);
  expect(htmls[0]).toContain(`GAME.mut.overseas.buildLocalSupply('warehouse','ov-store-2')`);
  expect(htmls[0]).toContain(`GAME.mut.overseas.pauseStore('ov-store-2')`);
  expect(htmls[1]).toContain(`GAME.mut.overseas.startSecondPrep('singapore')`);
  for (const fn of ['startResearch', 'startPrep', 'startSecondPrep', 'startNextStage',
    'pausePrep', 'resumePrep', 'abandonPrep', 'buildSupply', 'stopSupply',
    'resumeSupply', 'openStore', 'pauseStore', 'resumeStore', 'closeStore',
    'setupRegionOffice', 'closeRegionOffice', 'repayRegionDebt', 'setLocalization',
    'buildLocalSupply', 'stopLocalSupply', 'resumeLocalSupply', 'tick']) {
    expect(ev(g, `typeof GAME.mut.overseas.${fn}`), fn).toBe('function');
  }
  expect(ev(g, 'GAME.mut.overseas.tick === overseasV256Tick')).toBe(true);
  expect(ev(g, 'overseasV255Tick === overseasV256Tick')).toBe(true);
  expect(ev(g, 'overseasV254Tick === overseasV256Tick')).toBe(true);
});
