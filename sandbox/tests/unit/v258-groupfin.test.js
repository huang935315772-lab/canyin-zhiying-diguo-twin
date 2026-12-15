/* twin v2.58 · 子公司深化：
 * 本月单列（海外逐日账 / 区域结算记录，读不到暂无、不与母公司
 * 月账双计）、内部资金调拨（下拨 / 上划真动现金、欠账先还、
 * 抵消列示、现金不够整笔拒绝）、考核与分红上缴（按真实净贡献
 * 定档、达标才分红、真进母公司现金、记录留档）、设立筹备费
 * 纳入累计贡献对平；默认开局零变化、旧档懒补齐。 */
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

/* 开局第 214 天（2026-12-03），现金 ¥500万，母公司当月净利润
 * 固定样本 ¥234,567。 */
function newGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'groupfin.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.money.loan = 1800000;
    finMonthPL = function () {
      return { ym: '2026-12', revC: 123456700, netC: 23456700, partial: false };
    };`);
  return g;
}
/* 海外样本：累计净额 130万、126万已进母公司现金、4万未结清；
 * 筹备费 80万 + 开业费 15万；本月逐日账两笔（营收 50万、
 * 利润 4万、现金变化 4万），上月一笔不算进本月。 */
function injectOverseas(g) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore', status: 'open',
      openedDay: 150, openCost: 150000, debtCny: 0, receivableCny: 40000,
      ledger: [
        { day: 200, revenueCny: 999000, netCny: 99000, cashDeltaCny: 99000 },
        { day: 212, revenueCny: 300000, netCny: 50000, cashDeltaCny: 50000 },
        { day: 214, revenueCny: 200000, netCny: -10000, cashDeltaCny: -10000 }],
      totals: { days: 64, revenueCny: 2600000, costCny: 1300000,
        netCny: 1300000, cashDeltaCny: 1260000 } }],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, log: [], lastTickDay: 214, seq: 3 };`);
}
/* 区域样本：协同累计省 19.2万、运营费已付 8万；设立费 30万
 * 在它自己的记录里；本月结算一期：运营费 4万、协同省 6万。 */
function injectRegion(g) {
  ev(g, `GAME.state.region = {
    clusters: { gba: { active: true, synergy: true, sinceDay: 160,
      closedDay: null, nextBillDay: 250, arrears: 0,
      feesPaid: 80000, savingsGot: 192000 } },
    log: [
      { id: 'region1', day: 160, amount: -300000,
        text: '粤港澳大湾区区域总部设立了，设立费 ¥300,000 已付清（含头一个月），往后每满 30 天运营费 ¥40,000。' },
      { id: 'region2', day: 213, amount: 20000,
        text: '粤港澳大湾区区域总部运营费 ¥40,000 已付。协同把几座城的货拢到一处订送，按 5 家店算，这一期省下 ¥60,000，已经进账。' }],
    lastDay: 214, lastTickDay: 214, seq: 2 };`);
}

test('零变化：没登记不落新键，只读/渲染不动现金；读不到本月与设立费标暂无不编数', () => {
  const g = newGame();
  const ov0 = J(g, 'groupfinOverview()');
  expect(ov0.subs).toEqual([]);
  expect(ov0.consolidated).toMatchObject({ cashYuan: 5000000, subCashYuan: 0,
    monthSubProfitTotalYuan: 0 });
  ev(g, 'groupfinHTML()');
  expect(J(g, 'groupfinV258Tick(400)').changed).toBe(false);
  expect(ev(g, 'GAME.state.groupfin')).toBeUndefined();
  expect(cash(g)).toBe(5000000);

  // v2.57 式样本：没有逐日账、没有设立记录——本月与设立费暂无，
  // 累计贡献与从前一致，不拿定价冒充实付
  ev(g, `GAME.state.overseas = { stores: [{ id: 'ov-store-1', storeNo: 1,
      marketId: 'singapore', status: 'open', debtCny: 0, receivableCny: 40000,
      totals: { days: 64, revenueCny: 2000000, costCny: 1700000,
        netCny: 300000, cashDeltaCny: 260000 } }], store: null, log: [] };
    GAME.state.region = { clusters: { gba: { active: true, synergy: true,
      arrears: 0, feesPaid: 80000, savingsGot: 192000 } }, log: [] };`);
  J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  const before = ev(g, 'JSON.stringify(GAME.state.groupfin)');
  const ov = J(g, 'groupfinOverview()');
  ev(g, 'groupfinHTML()');
  expect(ev(g, 'JSON.stringify(GAME.state.groupfin)')).toBe(before); // 只读不落新字段
  for (const sub of ov.subs) {
    expect(sub.month.available).toBe(false);
    expect(sub.month.profitYuan).toBeNull();
    expect(sub.month.note).toContain('暂无');
    expect(sub.founding.knownYuan).toBeNull();
    expect(sub.founding.note).toContain('暂无');
    expect(sub.cashYuan).toBe(0);
    expect(sub.assessments).toEqual([]);
  }
  expect(ov.consolidated).toMatchObject({ standaloneTotalYuan: 212000,
    settledTotalYuan: 172000, unsettledTotalYuan: 40000,
    contributionBalanced: true, monthSubProfitTotalYuan: null,
    monthSubComplete: false, monthNetYuan: 234567 });
  expect(ev(g, 'groupfinHTML()')).toContain('本月营收');
});

test('本月单列与累计贡献补齐：海外逐日账、区域结算记录、设立筹备费纳入且对平', () => {
  const g = newGame();
  injectOverseas(g); injectRegion(g);
  const ovBefore = ev(g, 'JSON.stringify(GAME.state.overseas)');
  const rgBefore = ev(g, 'JSON.stringify(GAME.state.region)');
  J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  expect(cash(g)).toBe(4800000);
  const ov = J(g, 'groupfinOverview()');
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(ovBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.region)')).toBe(rgBefore);
  const ovSub = ov.subs.find(s => s.kind === 'overseas');
  const rgSub = ov.subs.find(s => s.kind === 'region');
  // 海外本月：只加当月逐日账，上月那笔不进来
  expect(ovSub.month).toMatchObject({ ym: '2026-12', available: true,
    revenueYuan: 500000, profitYuan: 40000, cashChangeYuan: 40000 });
  // 区域本月：营收暂无，利润 = 协同省 6万 - 运营费 4万
  expect(rgSub.month).toMatchObject({ ym: '2026-12', available: true,
    revenueYuan: null, profitYuan: 20000, cashChangeYuan: 20000,
    savingsYuan: 60000, feeYuan: 40000 });
  expect(rgSub.month.note).toContain('营收暂无');
  // 累计贡献含设立筹备费：海外 130万-95万-10万=25万；
  // 区域 19.2万-8万-30万-10万=-28.8万
  expect(ovSub.founding).toMatchObject({ knownYuan: 950000, prepYuan: 800000,
    openYuan: 150000, complete: true });
  expect(rgSub.founding).toMatchObject({ knownYuan: 300000, complete: true });
  expect(ovSub).toMatchObject({ standaloneYuan: 250000, settledYuan: 210000,
    unsettledYuan: 40000 });
  expect(rgSub).toMatchObject({ standaloneYuan: -288000, settledYuan: -288000,
    unsettledYuan: 0 });
  expect(ovSub.lines).toContainEqual(expect.objectContaining(
    { label: '筹备与开业费（已付）', amountYuan: -950000 }));
  expect(rgSub.lines).toContainEqual(expect.objectContaining(
    { label: '区域总部设立费（已付）', amountYuan: -300000 }));
  const con = ov.consolidated;
  expect(con).toMatchObject({ standaloneTotalYuan: -38000,
    settledTotalYuan: -78000, unsettledTotalYuan: 40000,
    contributionBalanced: true, eliminationTotalYuan: 78000,
    monthSubProfitTotalYuan: 60000, monthSubComplete: true,
    monthNetYuan: 234567 }); // 本月单列不叠加进合并净利润
  expect(con.monthNote).toContain('不再加一遍');
  expect(con.cashReconciliation).toMatchObject({ balanced: true,
    consolidatedCashYuan: 4800000, subCashYuan: 0 });
});

test('资金调拨：下拨/上划真动现金、抵消列示、合并现金含子公司账上现金', () => {
  const g = newGame();
  injectOverseas(g);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(cash(g)).toBe(4900000);
  const down = J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'down', 80000)`);
  expect(down).toMatchObject({ ok: true, amountYuan: 80000, subCashYuan: 80000 });
  expect(cash(g)).toBe(4820000);
  let ov = J(g, 'groupfinOverview()');
  expect(ov.consolidated).toMatchObject({ cashYuan: 4900000, // 母482万+子8万
    parentCashYuan: 4820000, subCashYuan: 80000,
    standaloneTotalYuan: 250000, settledTotalYuan: 130000,
    unsettledTotalYuan: 120000, contributionBalanced: true });
  expect(ov.consolidated.eliminations.map(e => e.amountYuan))
    .toContain(80000); // 调拨抵消
  const up = J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'up', 30000)`);
  expect(up).toMatchObject({ ok: true, arrearsPaidYuan: 0, subCashYuan: 50000 });
  expect(cash(g)).toBe(4850000);
  ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0]).toMatchObject({ cashYuan: 50000,
    transfersDownYuan: 80000, transfersUpYuan: 30000 });
  expect(ov.subs[0].transfers.map(t => [t.dir, t.amountYuan]))
    .toEqual([['down', 80000], ['up', 30000]]);
  expect(ov.consolidated.cashReconciliation.balanced).toBe(true);
  expect(ov.log.some(e => e.text.includes('下拨'))).toBe(true);
  expect(ov.log.some(e => e.text.includes('上划'))).toBe(true);
});

test('上划先还欠账：欠管理费时上划先补清，剩下的才算上划', () => {
  const g = newGame();
  injectOverseas(g);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'down', 80000)`);
  // 到管理费那天母公司现金不够，记欠账 1.2万
  ev(g, 'GAME.state.money.cash = 1000; GAME.state.time.day = 244;');
  J(g, 'groupfinV258Tick(244)');
  expect(J(g, 'groupfinOverview()').subs[0].arrearsYuan).toBe(12000);
  const up = J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'up', 50000)`);
  expect(up).toMatchObject({ ok: true, arrearsPaidYuan: 12000, subCashYuan: 30000 });
  expect(cash(g)).toBe(51000); // 1000 + 上划 5万真进母公司
  const sub = J(g, 'groupfinOverview()').subs[0];
  expect(sub).toMatchObject({ arrearsYuan: 0, mgmtFeesPaidYuan: 12000,
    cashYuan: 30000, transfersUpYuan: 50000 });
  expect(sub.transfers[1]).toMatchObject({ dir: 'up', arrearsPaidYuan: 12000 });
});

test('考核与分红：达标才分红、上限为未分净贡献一半、真进现金且留档', () => {
  const g = newGame();
  injectOverseas(g); injectRegion(g);
  const r1 = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  const r2 = J(g, `GAME.mut.groupfin.register('region:gba')`);
  // 没考核不能分红，零副作用
  const snap = ev(g, 'JSON.stringify(GAME.state.groupfin)');
  const early = J(g, `GAME.mut.groupfin.dividend('${r1.sub.id}', 10000)`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('先考核');
  expect(cash(g)).toBe(4800000);
  expect(ev(g, 'JSON.stringify(GAME.state.groupfin)')).toBe(snap);
  // 海外累计净贡献 25万、本月利润 4万：达标，上限 12.5万
  const a1 = J(g, `GAME.mut.groupfin.assess('${r1.sub.id}')`);
  expect(a1).toMatchObject({ ok: true, grade: '达标', dividendCapYuan: 125000 });
  expect(a1.assessment).toMatchObject({ day: 214, netContributionYuan: 250000,
    monthProfitYuan: 40000 });
  // 区域累计还没回正：待改进，整改话明示差多少，不能分红
  const a2 = J(g, `GAME.mut.groupfin.assess('${r2.sub.id}')`);
  expect(a2).toMatchObject({ ok: true, grade: '待改进', dividendCapYuan: 0 });
  expect(a2.text).toContain('还差 ¥288,000');
  const noDiv = J(g, `GAME.mut.groupfin.dividend('${r2.sub.id}', 10000)`);
  expect(noDiv.ok).toBe(false);
  expect(cash(g)).toBe(4800000);
  // 超上限整笔拒绝
  const over = J(g, `GAME.mut.groupfin.dividend('${r1.sub.id}', 125001)`);
  expect(over.ok).toBe(false);
  expect(over.reason).toContain('最多可分红上缴 ¥125,000');
  expect(cash(g)).toBe(4800000);
  // 分红 10万真进母公司现金，累计贡献不变、已进出增加
  const div = J(g, `GAME.mut.groupfin.dividend('${r1.sub.id}', 100000)`);
  expect(div).toMatchObject({ ok: true, amountYuan: 100000,
    dividendsPaidYuan: 100000 });
  expect(cash(g)).toBe(4900000);
  const ov = J(g, 'groupfinOverview()');
  const ovSub = ov.subs.find(s => s.kind === 'overseas');
  expect(ovSub).toMatchObject({ standaloneYuan: 250000, settledYuan: 310000,
    unsettledYuan: -60000, dividendsPaidYuan: 100000,
    dividendAvailableYuan: 25000 }); // 本次考核上限还剩 2.5万
  expect(ovSub.assessments.length).toBe(1);
  expect(ov.consolidated).toMatchObject({ contributionBalanced: true,
    monthNetYuan: 234567 }); // 分红不算本月利润
  expect(ov.consolidated.eliminations.map(e => e.amountYuan)).toContain(-100000);
  expect(ov.log.some(e => e.text.includes('分红上缴 ¥100,000'))).toBe(true);
  // 剩余额度用完后不能再分
  expect(J(g, `GAME.mut.groupfin.dividend('${r1.sub.id}')`).ok).toBe(true);
  expect(cash(g)).toBe(4925000);
  const done = J(g, `GAME.mut.groupfin.dividend('${r1.sub.id}', 1)`);
  expect(done.ok).toBe(false);
  expect(cash(g)).toBe(4925000);
});

test('拒绝零副作用：现金不够下拨、账上不够上划、金额不对，什么都不改', () => {
  const g = newGame(150000);
  injectOverseas(g);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(cash(g)).toBe(50000);
  const snap = ev(g, 'JSON.stringify(GAME.state.groupfin)');
  const cases = [
    `GAME.mut.groupfin.transfer('${r.sub.id}', 'down', 60000)`,
    `GAME.mut.groupfin.transfer('${r.sub.id}', 'up', 10000)`,
    `GAME.mut.groupfin.transfer('${r.sub.id}', 'down', 0)`,
    `GAME.mut.groupfin.transfer('${r.sub.id}', 'sideways', 10000)`,
    `GAME.mut.groupfin.transfer('sub-不存在', 'down', 10000)`,
    `GAME.mut.groupfin.assess('sub-不存在')`,
    `GAME.mut.groupfin.dividend('${r.sub.id}', -5)`,
  ];
  for (const code of cases) {
    expect(J(g, code).ok, code).toBe(false);
    expect(cash(g)).toBe(50000);
    expect(ev(g, 'JSON.stringify(GAME.state.groupfin)')).toBe(snap);
  }
  expect(J(g, cases[0]).reason).toContain('现金不够');
  expect(J(g, cases[1]).reason).toContain('账上现金只有 ¥0');
});

test('旧档懒补齐：v2.57 登记账没有新字段，Restore 后调拨考核照常', () => {
  const g = newGame();
  injectRegion(g);
  ev(g, `GAME.state.groupfin = { subs: [
      { id: 'sub-1', sourceId: 'region:gba', kind: 'region',
        name: '粤港澳大湾区子公司', active: true, registeredDay: 214,
        nextBillDay: 244, setupFeesPaidYuan: 100000, mgmtFeesPaidYuan: 0,
        arrearsYuan: 0, registerCount: 1 }],
    log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
  expect(ev(g, 'groupfinRestore()')).toBe(true);
  const ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0]).toMatchObject({ cashYuan: 0, transfersDownYuan: 0,
    dividendsPaidYuan: 0, standaloneYuan: -288000 });
  const down = J(g, `GAME.mut.groupfin.transfer('sub-1', 'down')`); // 预设 5万
  expect(down).toMatchObject({ ok: true, amountYuan: 50000, subCashYuan: 50000 });
  expect(cash(g)).toBe(4950000);
  const a = J(g, `GAME.mut.groupfin.assess('sub-1')`);
  expect(a.grade).toBe('待改进');
  expect(J(g, 'groupfinOverview()').subs[0].assessments.length).toBe(1);
});

test('界面：本月单列、调拨考核分红按钮齐全，无禁词', () => {
  const g = newGame();
  injectOverseas(g); injectRegion(g);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'down', 80000)`);
  J(g, `GAME.mut.groupfin.assess('${r.sub.id}')`);
  const html = ev(g, 'groupfinHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('资金调拨、考核与分红');
  expect(html).toContain('本月（2026-12）营收');
  expect(html).toContain('本月（2026-12）利润');
  expect(html).toContain('本月（2026-12）现金变化');
  expect(html).toContain('筹备与开业费（已付）');
  expect(html).toContain(`GAME.mut.groupfin.transfer('${r.sub.id}','down')`);
  expect(html).toContain(`GAME.mut.groupfin.transfer('${r.sub.id}','up',50000)`);
  expect(html).toContain(`GAME.mut.groupfin.assess('${r.sub.id}')`);
  expect(html).toContain(`GAME.mut.groupfin.dividend('${r.sub.id}')`);
  expect(html).toContain('分红上缴 ¥125,000');
  expect(html).toContain('同一笔钱没有算两遍');
  expect(ev(g, 'typeof GAME.mut.groupfin.transfer')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.groupfin.assess')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.groupfin.dividend')).toBe('function');
  expect(ev(g, 'typeof groupfinV258Tick')).toBe('function');
});
