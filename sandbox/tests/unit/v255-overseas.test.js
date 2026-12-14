/* twin v2.55 · A 组海外首店开业：
 * 筹备完成择日开业真扣开业费、逐日外币结算按当日汇率折人民币
 * 真进/真出现金（租金/工资/食材/关税运费或本地采购差价）、
 * 亏损现金不够记欠账盈利先还、暂停租金照付、关店遣散退租真扣
 * 后停结算、旧档自愈、默认零变化。加载方式同 v254。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame(cashYuan = 10000000) {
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
const store = g => J(g, 'overseasOverview()').store;
/* 调研 + 四步筹备全走完：第 214 调研，244 出报告开筹备，
 * 264/289/329/359 四步依次办完，停在待择日开业。 */
function prepReady(g, id = 'singapore') {
  expect(J(g, `GAME.mut.overseas.startResearch('${id}')`).ok).toBe(true);
  setDay(g, 244);
  expect(J(g, `GAME.mut.overseas.startPrep('${id}')`).ok).toBe(true);
  setDay(g, 264); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 289); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 329); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 359);
  expect(J(g, 'overseasOverview()').prep.status).toBe('ready');
}
function opened(g, id = 'singapore', supplyMode = null) {
  prepReady(g, id);
  if (supplyMode) expect(J(g, `GAME.mut.overseas.buildSupply('${supplyMode}')`).ok).toBe(true);
  const r = J(g, 'GAME.mut.overseas.openStore()');
  expect(r.ok).toBe(true);
  return r;
}

test('默认开局零变化：没开业零营收，只读渲染不落键，tick 零变化', () => {
  const g = newGame();
  const ov = J(g, 'overseasOverview()');
  expect(ov.store).toBeNull();
  expect(ov.openCost).toBe(150000);
  const html = ev(g, 'overseasHTML()');
  expect(html).not.toContain('openStore');
  expect(html).not.toContain('经营账');
  expect(J(g, 'overseasV255Tick(400)')).toEqual({ ok: true, changed: false });
  expect(J(g, 'overseasV254Tick(400)')).toEqual({ ok: true, changed: false });
  expect(ev(g, 'overseasRestore()')).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(10000000);
});

test('未筹备完不能开业：没动过/筹备中都拒绝，零副作用', () => {
  const g = newGame();
  const r1 = J(g, 'GAME.mut.overseas.openStore()');
  expect(r1.ok).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(10000000);
  ev(g, `GAME.mut.overseas.startResearch('singapore')`);
  setDay(g, 244);
  ev(g, `GAME.mut.overseas.startPrep('singapore')`); // 第一步在办
  const before = cash(g);
  const r2 = J(g, 'GAME.mut.overseas.openStore()');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('还没筹备完');
  expect(store(g)).toBeNull();
  expect(cash(g)).toBe(before);
  // 暂停/恢复/关店没店也不能动
  expect(J(g, 'GAME.mut.overseas.pauseStore()').ok).toBe(false);
  expect(J(g, 'GAME.mut.overseas.resumeStore()').ok).toBe(false);
  expect(J(g, 'GAME.mut.overseas.closeStore()').ok).toBe(false);
  expect(cash(g)).toBe(before);
});

test('开业现金不够整笔拒绝零副作用，够了真扣开业费定团队币种', () => {
  const g = newGame();
  prepReady(g);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('筹备完成，待择日开业');
  expect(html).toContain('GAME.mut.overseas.openStore()');
  expect(html).toContain('开业费 ¥150,000');
  expect(html).toContain('新加坡元');
  expect(html).toContain('今日汇率');
  ev(g, 'GAME.state.money.cash = 149999');
  const no = J(g, 'GAME.mut.overseas.openStore()');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(store(g)).toBeNull();
  expect(J(g, 'overseasOverview()').prep.status).toBe('ready');
  expect(cash(g)).toBe(149999);
  ev(g, 'GAME.state.money.cash = 1000000');
  const r = J(g, 'GAME.mut.overseas.openStore()');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(150000);
  expect(r.openedDay).toBe(359);
  expect(r.currency).toBe('SGD');
  expect(r.teamSize).toBe(12);
  expect(r.laborMonth).toBe(26000);
  expect(r.wageMonth).toBe(Math.round(26000 / 12));
  expect(r.rentMonth).toBe(98000);
  expect(cash(g)).toBe(1000000 - 150000);
  const so = store(g);
  expect(so.status).toBe('open');
  expect(so.openedDay).toBe(359);
  expect(so.currency).toBe('SGD');
  expect(so.totals.days).toBe(0); // 开业当天不结算，明日起逐日
  // 不进国内门店名单
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(8);
  expect(ev(g, 'GAME.state.stores.total')).toBe(8);
  // 重复开业不重复扣
  expect(J(g, 'GAME.mut.overseas.openStore()').ok).toBe(false);
  expect(cash(g)).toBe(850000);
  // 开业当天 tick 不结算
  expect(J(g, 'overseasV255Tick(359)').settledDays).toBe(0);
  expect(cash(g)).toBe(850000);
});

test('逐日结算真账：走跨境线路关税运费按货量，净额折人民币进出现金对平', () => {
  const g = newGame();
  opened(g, 'singapore', 'sea'); // 第 359 天开业，线路维护费下回第 389 天
  const before = cash(g);
  setDay(g, 360);
  let so = store(g);
  expect(so.totals.days).toBe(1);
  const e = so.ledger[0];
  expect(e.day).toBe(360);
  expect(e.kind).toBe('open');
  expect(e.currency).toBe('SGD');
  expect(e.supplyMode).toBe('sea');
  expect(e.revenueFx).toBeGreaterThan(0);
  expect(e.rentFx).toBeCloseTo(98000 / 5.35 / 30, 1);
  expect(e.laborFx).toBeCloseTo(26000 / 5.35 / 30, 1);
  expect(e.foodFx).toBeCloseTo(e.revenueFx * 0.32, 1);
  expect(e.tariffFx).toBeCloseTo(e.foodFx * 0.02, 1); // 新加坡关税 2%
  expect(e.freightFx).toBeGreaterThan(0);
  expect(e.localPremiumFx).toBe(0);
  expect(e.netFx).toBeCloseTo(
    e.revenueFx - e.rentFx - e.laborFx - e.foodFx - e.tariffFx - e.freightFx, 1);
  expect(e.rate).toBe(ev(g, `overseasFxRate('singapore', 360)`));
  expect(e.netCny).toBe(Math.round(e.netFx * e.rate));
  expect(e.cashDeltaCny).toBe(e.netCny); // 现金充足，净额全进/全出
  expect(cash(g)).toBe(before + e.netCny);
  // 同日重复 tick 不重算
  expect(J(g, 'overseasV255Tick(360)').settledDays).toBe(0);
  expect(cash(g)).toBe(before + e.netCny);
  // 再过 9 天逐日补齐，累计与现金对平
  setDay(g, 369);
  so = store(g);
  expect(so.totals.days).toBe(10);
  expect(so.ledger.length).toBe(10);
  expect(so.totals.netCny).toBe(so.ledger.reduce((a, x) => a + x.netCny, 0));
  expect(so.totals.revenueCny - so.totals.costCny).toBe(so.totals.netCny);
  expect(cash(g)).toBe(before + so.totals.cashDeltaCny);
  // 跨过维护费日：第 389 天月费 ¥18,000 走店里口袋/欠账，不扣公司现金
  const cash369 = cash(g);
  const net369 = so.totals.cashDeltaCny;
  setDay(g, 389);
  so = store(g);
  expect(so.totals.days).toBe(30);
  expect(so.monthlyFeesCny).toBe(18000);
  expect(cash(g)).toBe(cash369 + (so.totals.cashDeltaCny - net369));
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('新加坡首店经营账');
  expect(html).toContain('今日汇率');
  expect(html).toContain('关税');
  expect(html).toContain('GAME.mut.overseas.pauseStore()');
  expect(html).toContain('GAME.mut.overseas.closeStore()');
});

test('没搭线路本地采购价高 25% 明示进账，搭好线路后改走关税运费', () => {
  const g = newGame();
  opened(g, 'kualalumpur'); // 没搭线路
  const html0 = ev(g, 'overseasHTML()');
  expect(html0).toContain('本地采购');
  expect(html0).toContain('价钱高 25%');
  setDay(g, 365);
  let so = store(g);
  expect(so.currency).toBe('MYR');
  for (const e of so.ledger) {
    expect(e.supplyMode).toBe('local');
    expect(e.tariffFx).toBe(0);
    expect(e.freightFx).toBe(0);
    expect(e.localPremiumFx).toBeCloseTo(e.foodFx * 0.25, 1);
    expect(e.netCny).toBe(e.cashDeltaCny);
  }
  // 开业后也能搭线路，之后改走关税运费、不再付差价
  expect(J(g, `GAME.mut.overseas.buildSupply('sea')`).ok).toBe(true);
  setDay(g, 370);
  so = store(g);
  const later = so.ledger.filter(e => e.day > 365);
  expect(later.length).toBe(5);
  for (const e of later) {
    expect(e.supplyMode).toBe('sea');
    expect(e.localPremiumFx).toBe(0);
    expect(e.tariffFx).toBeCloseTo(e.foodFx * 0.06, 1); // 吉隆坡关税 6%
    expect(e.freightFx).toBeGreaterThan(0);
  }
});

test('汇率确定性按日演算：同日同数、围着底数小幅涨落、账上汇率对得上', () => {
  const g = newGame();
  const r1 = ev(g, `overseasFxRate('bangkok', 500)`);
  expect(ev(g, `overseasFxRate('bangkok', 500)`)).toBe(r1);
  expect(r1).toBeGreaterThan(0.21 * 0.97);
  expect(r1).toBeLessThan(0.21 * 1.03);
  const rates = new Set();
  for (let d = 400; d < 430; d++) rates.add(ev(g, `overseasFxRate('singapore', ${d})`));
  expect(rates.size).toBeGreaterThan(10); // 按日真涨落，不是死数
  for (const r of rates) {
    expect(r).toBeGreaterThan(5.35 * 0.97);
    expect(r).toBeLessThan(5.35 * 1.03);
  }
  expect(ev(g, `overseasFxRate('nowhere', 400)`)).toBeNull();
  opened(g, 'bangkok', 'sea');
  setDay(g, 370);
  for (const e of store(g).ledger) {
    expect(e.rate).toBe(ev(g, `overseasFxRate('bangkok', ${e.day})`));
    expect(e.netCny).toBe(Math.round(e.netFx * e.rate));
  }
  expect(ev(g, 'overseasHTML()')).toContain('泰铢');
});

test('亏损现金不够记欠账明示，盈利先还欠账，每日账对平', () => {
  const g = newGame();
  opened(g, 'singapore', 'sea');
  expect(J(g, 'GAME.mut.overseas.pauseStore()').ok).toBe(true); // 暂停日只付租金
  ev(g, 'GAME.state.money.cash = 100');
  setDay(g, 360);
  let so = store(g);
  let e = so.ledger[0];
  expect(e.kind).toBe('paused');
  expect(e.revenueFx).toBe(0);
  expect(e.netCny).toBeLessThan(-3000); // 日租约 ¥3,267
  expect(cash(g)).toBe(0); // 现金付光
  expect(e.cashDeltaCny).toBe(-100);
  expect(e.debtAddedCny).toBe(-e.netCny - 100);
  expect(so.debtCny).toBe(e.debtAddedCny);
  expect(ev(g, 'overseasHTML()')).toContain('还欠着');
  // 恢复营业、现金仍为 0：逐日账恒对平，欠账只增不藏，现金不为负
  expect(J(g, 'GAME.mut.overseas.resumeStore()').ok).toBe(true);
  setDay(g, 420);
  so = store(g);
  expect(cash(g)).toBeGreaterThanOrEqual(0);
  for (const x of so.ledger) {
    expect(x.netCny).toBe(
      x.cashDeltaCny + x.debtRepaidCny - x.debtAddedCny + x.receivableAddedCny);
  }
  const repaid = so.ledger.reduce((a, x) => a + x.debtRepaidCny, 0);
  const added = so.ledger.reduce((a, x) => a + x.debtAddedCny, 0);
  // 欠账 = 逐日亏损添的 - 盈利还的 + 两期线路月费记的欠账（第 389/419 天）
  expect(so.monthlyFeesCny).toBe(18000 * 2);
  expect(so.debtCny).toBe(added - repaid + so.monthlyFeesCny);
  expect(repaid).toBeGreaterThan(0); // 盈利日确实先还了欠账
  // 起始现金 100 + 结算现金进出；月费走口袋/欠账，不扣公司现金
  expect(cash(g)).toBe(100 + so.totals.cashDeltaCny);
});

test('暂停营业租金照付没营收，恢复后照常结算', () => {
  const g = newGame();
  opened(g, 'singapore', 'sea');
  setDay(g, 365);
  const before = cash(g);
  expect(J(g, 'GAME.mut.overseas.pauseStore()').ok).toBe(true);
  expect(J(g, 'GAME.mut.overseas.pauseStore()').ok).toBe(false);
  setDay(g, 368);
  let so = store(g);
  const pausedDays = so.ledger.filter(e => e.day > 365);
  expect(pausedDays.length).toBe(3);
  for (const e of pausedDays) {
    expect(e.kind).toBe('paused');
    expect(e.revenueFx).toBe(0);
    expect(e.laborFx).toBe(0);
    expect(e.foodFx).toBe(0);
    expect(e.rentFx).toBeGreaterThan(0);
    expect(e.netCny).toBeLessThan(0);
  }
  expect(cash(g)).toBe(before + pausedDays.reduce((a, e) => a + e.cashDeltaCny, 0));
  expect(J(g, 'GAME.mut.overseas.resumeStore()').ok).toBe(true);
  setDay(g, 370);
  so = store(g);
  expect(so.ledger.filter(e => e.day > 368).every(e => e.kind === 'open' && e.revenueFx > 0)).toBe(true);
  // 营业中不能放弃筹备
  expect(J(g, 'GAME.mut.overseas.abandonPrep()').ok).toBe(false);
});

test('关店真扣遣散退租、线路停、停结算留档，之后重新筹备', () => {
  const g = newGame();
  opened(g, 'singapore', 'sea');
  setDay(g, 380);
  const before = cash(g);
  const r = J(g, 'GAME.mut.overseas.closeStore()');
  expect(r.ok).toBe(true);
  expect(r.severance).toBe(26000 * 2);
  expect(r.leaseExit).toBe(98000);
  expect(r.closeCost).toBe(150000);
  expect(r.paid).toBe(150000);
  expect(r.debtAdded).toBe(0);
  expect(cash(g)).toBe(before - 150000);
  let so = store(g);
  expect(so.status).toBe('closed');
  expect(so.closedDay).toBe(380);
  expect(J(g, 'overseasOverview()').supply.status).toBe('stopped');
  const days = so.totals.days;
  const ledgerLen = so.ledger.length;
  setDay(g, 500); // 关店后不再结算、不再扣维护费
  expect(cash(g)).toBe(before - 150000);
  so = store(g);
  expect(so.totals.days).toBe(days);
  expect(so.ledger.length).toBe(ledgerLen);
  // 关掉的店不能直接重开、不能恢复、不能再搭线路
  expect(J(g, 'GAME.mut.overseas.openStore()').ok).toBe(false);
  expect(J(g, 'GAME.mut.overseas.resumeStore()').ok).toBe(false);
  expect(J(g, `GAME.mut.overseas.buildSupply('air')`).ok).toBe(false);
  expect(J(g, 'GAME.mut.overseas.closeStore()').ok).toBe(false);
  expect(cash(g)).toBe(before - 150000);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('已经关了');
  expect(html).toContain('留档');
  // 重新筹备：旧店留档进历史，第一步重新真扣
  const again = J(g, `GAME.mut.overseas.startPrep('singapore')`);
  expect(again.ok).toBe(true);
  expect(cash(g)).toBe(before - 150000 - 180000);
  expect(ev(g, 'GAME.state.overseas.storeHistory.length')).toBe(1);
  expect(ev(g, 'GAME.state.overseas.storeHistory[0].status')).toBe('closed');
  expect(store(g)).toBeNull();
});

test('关店现金不够：能付多少付多少，余下记欠账明示', () => {
  const g = newGame();
  opened(g, 'sydney'); // 遣散 30000×2 + 退租 88000 = 148000
  setDay(g, 365);
  ev(g, 'GAME.state.money.cash = 48000');
  const r = J(g, 'GAME.mut.overseas.closeStore()');
  expect(r.ok).toBe(true);
  expect(r.closeCost).toBe(148000);
  expect(r.paid).toBe(48000);
  expect(r.debtAdded).toBe(100000);
  expect(cash(g)).toBe(0);
  const so = store(g);
  expect(so.status).toBe('closed');
  expect(so.debtCny).toBe(100000);
  expect(ev(g, 'overseasHTML()')).toContain('还欠');
  setDay(g, 400);
  expect(cash(g)).toBe(0); // 关店后零结算
});

test('逐日账封顶 90 天，累计天数与现金仍对平；旧 tick 名兼容结算', () => {
  const g = newGame(20000000);
  opened(g, 'singapore'); // 无线路，免维护费干扰对平
  const before = cash(g);
  ev(g, 'GAME.state.time.day = 479; overseasV254Tick(479);'); // 旧名也能结算 120 天
  const so = store(g);
  expect(so.totals.days).toBe(120);
  expect(so.ledger.length).toBe(90);
  expect(so.ledger[0].day).toBe(390);
  expect(so.ledger[89].day).toBe(479);
  expect(cash(g)).toBe(before + so.totals.cashDeltaCny);
  expect(so.totals.netCny).toBe(so.totals.cashDeltaCny); // 现金充足无欠账
});

test('旧档自愈：v2.54 档无门店字段补齐可开业，残缺门店补底数重算累计', () => {
  const g = newGame();
  prepReady(g);
  // 模拟 v2.54 存档：删掉 v2.55 新增字段
  ev(g, 'delete GAME.state.overseas.store; delete GAME.state.overseas.storeHistory;');
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(store(g)).toBeNull();
  expect(J(g, 'GAME.mut.overseas.openStore()').ok).toBe(true);
  // 残缺门店：字段大半缺失、累计缺失、账里混坏条目
  const g2 = newGame();
  ev(g2, `GAME.state.overseas = {
    research: {}, prep: { marketId: 'bangkok', status: 'ready', stageIndex: 4, spent: 940000 },
    supply: null, log: [], lastTickDay: 400, seq: 0,
    store: { marketId: 'bangkok', status: 'open', openedDay: 390,
      ledger: [
        { day: 391, netCny: 1000, revenueCny: 5000, cashDeltaCny: 1000 },
        { day: 392, netCny: -500, revenueCny: 4000, cashDeltaCny: -500 },
        'junk', { noDay: 1 }
      ] }
  }; GAME.state.time.day = 400;`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const so = store(g2);
  expect(so.status).toBe('open');
  expect(so.currency).toBe('THB');
  expect(so.rentMonth).toBe(46000);
  expect(so.laborMonth).toBe(11000);
  expect(so.teamSize).toBe(14);
  expect(so.totals.days).toBe(2);
  expect(so.totals.netCny).toBe(500);
  expect(so.totals.revenueCny).toBe(9000);
  expect(so.totals.costCny).toBe(8500);
  expect(so.ledger.length).toBe(2);
  // 自愈后从眼下接着结算，不回头补算 393~400 的旧日子
  const before = cash(g2);
  setDay(g2, 401);
  const so2 = store(g2);
  expect(so2.totals.days).toBe(3);
  expect(so2.ledger[2].day).toBe(401);
  expect(cash(g2)).toBe(before + so2.ledger[2].cashDeltaCny);
  // 坏市场门店清掉
  ev(g2, `GAME.state.overseas.store = { marketId: 'nowhere', status: 'open' };`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(store(g2)).toBeNull();
});

test('界面文案无禁词，按钮直调 GAME.mut.overseas，入口齐全', () => {
  const g = newGame();
  opened(g, 'singapore', 'sea');
  setDay(g, 370);
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  const g2 = newGame();
  prepReady(g2, 'sydney');
  const htmls = [ev(g, 'overseasHTML()'), ev(g2, 'overseasHTML()'), ev(newGame(), 'overseasHTML()')];
  for (const html of htmls) {
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(htmls[0]).toContain('GAME.mut.overseas.pauseStore()');
  expect(htmls[0]).toContain('GAME.mut.overseas.closeStore()');
  expect(htmls[1]).toContain('GAME.mut.overseas.openStore()');
  expect(htmls[1]).toContain('澳元');
  for (const fn of ['startResearch', 'startPrep', 'startNextStage', 'pausePrep',
    'resumePrep', 'abandonPrep', 'buildSupply', 'stopSupply', 'resumeSupply',
    'openStore', 'pauseStore', 'resumeStore', 'closeStore', 'tick']) {
    expect(ev(g, `typeof GAME.mut.overseas.${fn}`)).toBe('function');
  }
  expect(ev(g, 'GAME.mut.overseas.tick === overseasV255Tick')).toBe(true);
  expect(ev(g, 'typeof overseasV254Tick')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.overseasOverview')).toBe('function');
});
