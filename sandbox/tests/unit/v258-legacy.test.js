/* twin v2.58 · 海外遗留收尾（集团账配合）：
 * 累计投入与贡献出口（筹备四步/开业费/区域办公室设立费分摊/
 * 逐日净额累计/欠账，逐家对平，旧档缺记录标暂无）、本月单列
 * 出口（外币与折人民币营收/成本/净额/现金变化，逐日账不全标
 * 暂无）、母公司往来记账（下拨只补欠账、上划只结盈利待收，
 * 只记店账不动现金、与逐日净额分开不双计、同一单号只记一次）、
 * 默认开局零变化。加载方式同 v257。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; overseasV255Tick(${d});`);
const contrib = (g, id) => J(g, `overseasStoreContribution(${id ? `'${id}'` : ''})`);
const month = (g, id, ym) => J(g, `overseasStoreMonth('${id}'${ym ? `,'${ym}'` : ''})`);

function newGame(cashYuan = 50000000) {
  const g = createGame(); // 开局第 214 天 = 2026-12-03
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.stores.list = Array.from({ length: 8 }, (_, i) => ({
      id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', health: 80,
      revenue: 6000, rating: 4.5, staff: 12 }));
    GAME.state.stores.total = 8;`);
  return g;
}
/* 首店新加坡第 359 天（2027-04-27）开业，同 v257 节奏。 */
function openOne(g) {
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
}
function openTwo(g) {
  openOne(g);
  expect(J(g, `GAME.mut.overseas.startResearch('bangkok')`).ok).toBe(true);
  setDay(g, 419);
  expect(J(g, `GAME.mut.overseas.startSecondPrep('bangkok')`).ok).toBe(true);
  setDay(g, 439); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 464); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 504); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 534);
  expect(J(g, `GAME.mut.overseas.buildSupply('sea')`).ok).toBe(true);
  expect(J(g, 'GAME.mut.overseas.openStore()').storeNo).toBe(2);
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-2', 150000)`).ok).toBe(true);
}

test('零变化：没开海外店出口标暂无、往来记账拒绝、不落键不动现金', () => {
  const g = newGame();
  const c = contrib(g, 'ov-store-1');
  expect(c.available).toBe(false);
  expect(c.contributionCny).toBeNull();
  expect(c.notes.join('')).toContain('暂无');
  expect(J(g, 'overseasStoresContribution()')).toEqual([]);
  expect(J(g, 'overseasStoresMonth()')).toEqual([]);
  const m = month(g, 'ov-store-1');
  expect(m.available).toBe(false);
  expect(m.revenueCny).toBeNull();
  expect(m.ym).toBe('2026-12');
  const no = J(g, `GAME.mut.overseas.recordTransfer('ov-store-1','in',1000)`);
  expect(no.ok).toBe(false);
  expect(no.cashMoved).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(50000000);
  expect(ev(g, 'typeof GAME.sel.overseasStoreContribution')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.overseasStoreMonth')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.overseas.recordTransfer')).toBe('function');
});

test('累计贡献出口：筹备四步+开业费+净额累计逐笔对平，外币累计与逐日账一致', () => {
  const g = newGame();
  openOne(g);
  setDay(g, 389); // 结算 30 天
  const c = contrib(g, 'ov-store-1');
  expect(c.available).toBe(true);
  expect(c.complete).toBe(true);
  expect(c.prep.spentCny).toBe(180000 + 90000 + 450000 + 220000);
  expect(c.prep.stages.map(s => [s.stageId, s.cost])).toEqual([
    ['site', 180000], ['license', 90000], ['fitout', 450000], ['team', 220000]]);
  expect(c.openCostCny).toBe(150000);
  expect(c.regionSetup).toMatchObject({ available: true, allocCny: 0 });
  expect(c.investedCny).toBe(940000 + 150000);
  const totals = J(g, 'GAME.state.overseas.stores[0].totals');
  expect(c.operating).toMatchObject({ days: 30, netCny: totals.netCny,
    cashDeltaCny: totals.cashDeltaCny, revenueCny: totals.revenueCny });
  expect(c.monthlyFeesCny).toBe(18000); // 第 389 天一期线路月费走口袋
  expect(c.contributionCny).toBe(totals.netCny - c.investedCny - c.monthlyFeesCny);
  expect(c.settledCashCny).toBe(totals.cashDeltaCny - c.investedCny -
    c.advanceGivenCny + c.advanceRecalledCny);
  expect(c.unsettledCny).toBe(c.contributionCny - c.settledCashCny);
  expect(c.unsettledCny).toBe(c.receivableCny - c.debtCny + c.workingCashCny);
  expect(c.balanced).toBe(true);
  // 外币累计 = 逐日账外币逐笔加总
  const ledger = J(g, 'GAME.state.overseas.stores[0].ledger');
  const fxSum = k => Math.round(ledger.reduce((a, e) => a + e[k], 0) * 100) / 100;
  expect(c.operating.revenueFx).toBeCloseTo(fxSum('revenueFx'), 2);
  expect(c.operating.costFx).toBeCloseTo(fxSum('totalCostFx'), 2);
  expect(c.operating.netFx).toBeCloseTo(fxSum('netFx'), 2);
  // 只读出口不改店账、不动现金；总览里同一份数
  const before = ev(g, 'JSON.stringify(GAME.state.overseas)');
  const cashBefore = cash(g);
  contrib(g); J(g, 'overseasStoresContribution()'); month(g, 'ov-store-1');
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(before);
  expect(cash(g)).toBe(cashBefore);
  const ovStore = J(g, 'overseasOverview()').stores[0];
  expect(ovStore.contribution.contributionCny).toBe(c.contributionCny);
  expect(ovStore.month.ym).toBe(month(g, 'ov-store-1').ym);
  expect(ev(g, 'overseasHTML()')).toContain('一共投入 ¥1,090,000');
});

test('区域办公室设立费分摊：两家平摊对回设立费，逐家贡献各扣自己那份', () => {
  const g = newGame();
  openTwo(g);
  const setup = J(g, 'GAME.mut.overseas.setupRegionOffice()');
  expect(setup.ok).toBe(true);
  expect(setup.allocations.map(a => [a.storeId, a.amountCny]))
    .toEqual([['ov-store-1', 150000], ['ov-store-2', 150000]]);
  expect(setup.allocations.reduce((a, x) => a + x.amountCny, 0)).toBe(300000);
  setDay(g, 564);
  const list = J(g, 'overseasStoresContribution()');
  expect(list.length).toBe(2);
  for (const c of list) {
    expect(c.complete).toBe(true);
    expect(c.regionSetup.allocCny).toBe(150000);
    expect(c.investedCny).toBe(940000 + 150000 + 150000);
    expect(c.contributionCny).toBe(c.operating.netCny - c.investedCny - c.monthlyFeesCny);
    expect(c.balanced).toBe(true);
  }
  // 存档往返后分摊与筹备留档照常读；删掉店账快照能从筹备记录补回
  ev(g, `GAME.state.overseas = JSON.parse(JSON.stringify(GAME.state.overseas));
    delete GAME.state.overseas.stores[0].prepSpentCny;
    delete GAME.state.overseas.stores[0].prepStages;
    delete GAME.state.overseas.stores[1].prepSpentCny;
    delete GAME.state.overseas.stores[1].prepStages;`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(contrib(g, 'ov-store-1').prep.spentCny).toBe(940000);
  expect(contrib(g, 'ov-store-2').prep.spentCny).toBe(940000);
  expect(contrib(g, 'ov-store-1').regionSetup.allocCny).toBe(150000);
  expect(contrib(g, 'ov-store-1').complete).toBe(true);
});

test('本月单列出口：跨月逐日账分月加总，外币/人民币/现金变化对平', () => {
  const g = newGame();
  openOne(g); // 第 359 天 = 2027-04-27 开业
  setDay(g, 365); // 结算到 2027-05-03：4 月 3 天、5 月 3 天
  const apr = month(g, 'ov-store-1', '2027-04');
  const may = month(g, 'ov-store-1', '2027-05');
  expect(apr).toMatchObject({ available: true, complete: true, days: 3, currency: 'SGD' });
  expect(may).toMatchObject({ available: true, complete: true, days: 3 });
  const ledger = J(g, 'GAME.state.overseas.stores[0].ledger');
  const sumDays = (days, k) => ledger.filter(e => days.includes(e.day))
    .reduce((a, e) => a + e[k], 0);
  expect(apr.revenueCny).toBe(Math.round(sumDays([360, 361, 362], 'revenueCny')));
  expect(apr.netFx).toBeCloseTo(sumDays([360, 361, 362], 'netFx'), 2);
  expect(may.cashDeltaCny).toBe(Math.round(sumDays([363, 364, 365], 'cashDeltaCny')));
  expect(apr.revenueCny - apr.costCny).toBe(apr.netCny);
  // 外币逐日各取整到分，营收−花费与净额差一分钱以内
  expect(Math.abs(may.revenueFx - may.costFx - may.netFx)).toBeLessThanOrEqual(0.02);
  // 不带月份默认本月；筹备/开业钱另列不混进经营数
  expect(month(g, 'ov-store-1').ym).toBe('2027-05');
  expect(apr.setupPaidCny).toBe(150000); // 4 月只有开业费
  const jan = month(g, 'ov-store-1', '2027-01'); // 筹备头两步在 1 月点开
  expect(jan).toMatchObject({ available: true, days: 0, revenueCny: 0,
    setupPaidCny: 180000 + 90000 });
  // 还没到的月份与坏月份标暂无
  expect(month(g, 'ov-store-1', '2027-06').available).toBe(false);
  expect(month(g, 'ov-store-1', '2027-13').available).toBe(false);
  expect(J(g, `overseasStoresMonth('2027-05')`)[0].netCny).toBe(may.netCny);
  expect(ev(g, 'overseasHTML()')).toContain('本月（2027-05）到眼下结算了 3 天');
});

test('往来记账：下拨补欠账、上划结待收，只记店账不动现金不双计，单号防重', () => {
  const g = newGame();
  openOne(g);
  setDay(g, 389);
  // 摆一笔欠账与一笔盈利待收：欠账来自没付成的亏损（净额已扣、
  // 现金没出），待收来自没进现金的盈利（净额已加、现金没进），
  // 累计跟着摆，对平关系才成立。
  ev(g, `GAME.state.overseas.stores[0].debtCny = 50000;
    GAME.state.overseas.stores[0].receivableCny = 30000;
    GAME.state.overseas.stores[0].totals.revenueCny += 30000;
    GAME.state.overseas.stores[0].totals.costCny += 50000;
    GAME.state.overseas.stores[0].totals.netCny -= 20000;`);
  const cashBefore = cash(g);
  const totalsBefore = ev(g, 'JSON.stringify(GAME.state.overseas.stores[0].totals)');
  const c0 = contrib(g, 'ov-store-1');
  const down = J(g, `GAME.mut.overseas.recordTransfer('ov-store-1','in',20000,{transferId:'gf-1'})`);
  expect(down).toMatchObject({ ok: true, cashMoved: false, debtCny: 30000,
    transferInCny: 20000 });
  expect(cash(g)).toBe(cashBefore); // 现金在集团账那边进出，这边不动
  expect(ev(g, 'JSON.stringify(GAME.state.overseas.stores[0].totals)')).toBe(totalsBefore);
  // 同一单号重试不重复记
  const dup = J(g, `GAME.mut.overseas.recordTransfer('ov-store-1','in',20000,{transferId:'gf-1'})`);
  expect(dup).toMatchObject({ ok: true, already: true, debtCny: 30000 });
  const up = J(g, `GAME.mut.overseas.recordTransfer('ov-store-1','up',12000,{transferId:'gf-2'})`);
  expect(up).toMatchObject({ ok: true, direction: 'out', receivableCny: 18000,
    transferOutCny: 12000 });
  expect(cash(g)).toBe(cashBefore);
  const c1 = contrib(g, 'ov-store-1');
  expect(c1.contributionCny).toBe(c0.contributionCny); // 贡献不变
  expect(c1.settledCashCny).toBe(c0.settledCashCny - 20000 + 12000);
  expect(c1.unsettledCny).toBe(c1.receivableCny - c1.debtCny + c1.workingCashCny);
  expect(c1.balanced).toBe(true);
  expect(c1.transfers).toMatchObject({ inCny: 20000, outCny: 12000, count: 2 });
  // 超过欠账/待收、方向金额不对都拒绝且零副作用
  for (const code of [
    `GAME.mut.overseas.recordTransfer('ov-store-1','in',30001)`,
    `GAME.mut.overseas.recordTransfer('ov-store-1','out',18001)`,
    `GAME.mut.overseas.recordTransfer('ov-store-1','sideways',100)`,
    `GAME.mut.overseas.recordTransfer('ov-store-1','in',0)`,
    `GAME.mut.overseas.recordTransfer('ov-store-9','in',100)`]) {
    expect(J(g, code).ok, code).toBe(false);
  }
  expect(contrib(g, 'ov-store-1').transfers.count).toBe(2);
  expect(cash(g)).toBe(cashBefore);
  // 本月单列里往来另列，现金变化含往来与不含往来分开
  const m = month(g, 'ov-store-1');
  expect(m.transferInCny).toBe(20000);
  expect(m.transferOutCny).toBe(12000);
  expect(m.cashChangeWithTransfersCny).toBe(m.cashDeltaCny - 20000 + 12000);
  expect(ev(g, 'overseasHTML()')).toContain('没有算两遍');
});

test('旧档缺记录标暂无：筹备/开业费/分摊/外币累计不编数，本月账不全不顶替', () => {
  const g = newGame();
  // 旧档样本：只有经营累计与欠账，筹备与开业费记录都丢了，
  // 区域办公室设立过但没留分摊记录，逐日账只剩一天。
  ev(g, `GAME.state.overseas = {
    research: {}, prep: null, prepHistory: [], supply: null, supplies: [],
    supplyHistory: [], storeHistory: [], log: [], lastTickDay: 214, seq: 1,
    regionOffice: { status: 'active', openedDay: 200, setupCost: 300000,
      monthlyFee: 45000, nextChargeDay: 230, totalPaid: 300000, debtCny: 0,
      closedDay: null },
    regionHistory: [],
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore', status: 'open',
      openedDay: 150, currency: 'SGD', currencyLabel: '新加坡元', fxBase: 5.35,
      rentMonth: 98000, laborMonth: 26000, tasteFit: 82, competition: 78,
      sizeYi: 420, teamSize: 12, wageMonth: 2167,
      debtCny: 40000, receivableCny: 0, lastSettledDay: 214,
      totals: { days: 64, revenueCny: 2000000, costCny: 1700000,
        netCny: 300000, cashDeltaCny: 260000 },
      ledger: [{ day: 214, storeId: 'ov-store-1', kind: 'open', currency: 'SGD',
        rate: 5.35, revenueFx: 1000, totalCostFx: 800, netFx: 200,
        revenueCny: 5350, costCny: 4280, netCny: 1070, cashDeltaCny: 1070,
        debtAddedCny: 0, debtRepaidCny: 0, receivableAddedCny: 0, debtCny: 40000 }] }],
    store: null };
    GAME.state.overseas.store = GAME.state.overseas.stores[0];`);
  const c = contrib(g, 'ov-store-1');
  expect(c.available).toBe(true);
  expect(c.complete).toBe(false);
  expect(c.prep).toMatchObject({ available: false, spentCny: null });
  expect(c.openCostCny).toBeNull();
  expect(c.regionSetup).toMatchObject({ available: false, allocCny: null });
  expect(c.investedCny).toBeNull();
  expect(c.contributionCny).toBeNull();
  expect(c.operating).toMatchObject({ netCny: 300000, cashDeltaCny: 260000,
    revenueFx: null });
  expect(c.debtCny).toBe(40000);
  expect(c.transfers).toMatchObject({ inCny: 0, outCny: 0, count: 0 });
  expect(c.notes.join('')).toContain('暂无');
  // 本月应有 3 天（12 月 1-3 日已结算）只剩 1 天：整月标暂无
  const m = month(g, 'ov-store-1', '2026-12');
  expect(m.available).toBe(false);
  expect(m.revenueCny).toBeNull();
  expect(m.foundDays).toBe(1);
  expect(m.notes.join('')).toContain('不拿半截月顶替');
  // Restore 自愈不把暂无编成数，往后结算外币累计仍标暂无
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(contrib(g, 'ov-store-1').prep.spentCny).toBeNull();
  expect(contrib(g, 'ov-store-1').regionSetup.allocCny).toBeNull();
  setDay(g, 215);
  expect(contrib(g, 'ov-store-1').operating.revenueFx).toBeNull();
  expect(contrib(g, 'ov-store-1').operating.days).toBe(65);
  // 旧店欠账照样能下拨补账记账（第 215 天盈利先还了一截，
  // 按眼下欠账整笔下拨）
  const debtNow = ev(g, 'GAME.state.overseas.stores[0].debtCny');
  expect(debtNow).toBeGreaterThan(0);
  expect(debtNow).toBeLessThan(40000);
  const down = J(g, `GAME.mut.overseas.recordTransfer('ov-store-1','down',${debtNow})`);
  expect(down).toMatchObject({ ok: true, debtCny: 0, transferInCny: debtNow });
});

test('界面文案无禁词：贡献与本月单列、往来、旧档暂无三种样子都查', () => {
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  const g1 = newGame();
  openTwo(g1);
  J(g1, 'GAME.mut.overseas.setupRegionOffice()');
  setDay(g1, 564);
  ev(g1, 'GAME.state.overseas.stores[0].debtCny = 5000;');
  J(g1, `GAME.mut.overseas.recordTransfer('ov-store-1','in',5000)`);
  const g2 = newGame();
  ev(g2, `GAME.state.overseas = { stores: [{ id: 'ov-store-1', storeNo: 1,
      marketId: 'bangkok', status: 'open', openedDay: 150, debtCny: 0,
      receivableCny: 0, lastSettledDay: 214,
      totals: { days: 1, revenueCny: 1, costCny: 1, netCny: 0, cashDeltaCny: 0 },
      ledger: [] }], store: null, log: [], lastTickDay: 214, seq: 1 };`);
  for (const html of [ev(g1, 'overseasHTML()'), ev(g2, 'overseasHTML()'),
                      ev(newGame(), 'overseasHTML()')]) {
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(ev(g1, 'overseasHTML()')).toContain('区域办公室设立费分到这家 ¥150,000');
  expect(ev(g2, 'overseasHTML()')).toContain('暂无');
});
