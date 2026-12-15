/* twin v2.57 · 估值报告股权拆分新股东单列 + 分红新股东单独账户：
 * 逐股东单列（名称/份额/占比/每份价/金额）、余项只剩归属不到
 * 的部分并明示、合计与股权价值逐分对平、读不到标暂无；分红
 * 新股东份额单独计提（不混其他股东应付、计提不划现金）、支付
 * 真扣、现金不够记欠账日界重试；默认开局零变化、旧档可读。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const row = (split, key) => split.rows.find(r => r.key === key);

/* 现金 ¥5,000万；总份额 1,000万份（创始人78/平台10/投资人12）；
 * 估值 ¥5亿 → 每份 ¥50，转股价 ¥60 */
function newGame() {
  const g = createGame();
  load(g, 'capops.js');
  ev(g, `GAME.state.money.cash = 50000000;
    GAME.state.capital = { equityStruct: { founderPct: 78, familyPct: 0,
      platformPct: 10, investorPct: 12, optionPoolPct: 0, employeePct: 0,
      regCapitalC: 1000000000, history: [] } };
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 }, synth: { midC: 48000000000 } }] };
    GAME.state.employees.list = [{ name: '张三' }, { name: '李四' }];`);
  return g;
}
function convertBond(g) {
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.time.day = 394; capopsV255Tick(394);');
  return J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
}
/* 真资本账 + 估值报告文件，供分红与报告渲染用 */
function newGameFull() {
  const g = createGameWithNewMods();
  load(g, 'capops.js');
  ev(g, `capState(); GAME.state.money.cash = 50000000;
    GAME.state.capital.equityStruct = { founderPct: 78, familyPct: 0,
      platformPct: 10, investorPct: 12, optionPoolPct: 0, employeePct: 0,
      bondholderPct: 0, treasuryPct: 0, esop2Pct: 0,
      regCapitalC: 1000000000, history: [] };
    GAME.state.capital.payablesC = 0; GAME.state.capital.taxPayableC = 0;
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 } }] };
    GAME.state.employees.list = [{ name: '张三' }, { name: '李四' }];`);
  return g;
}
const REP = `({ id: 'VAL-1', dateLabel: '2026年12月', periodLabel: '本期',
  synth: { midC: 50000000000, lowC: 45000000000, highC: 55000000000 },
  bridge: { evC: 50000000000, cashC: 0, debtC: 0, nonOpC: 0, minorityC: 0,
    prefC: 0, equityC: 50000000000, netDebtC: 0, leaseNote: '租金已扣除',
    split: { founderC: 39000000000, platformC: 5000000000, investorC: 6000000000 } },
  wacc: { waccBp: 1000, rfBp: 250, kdBp: 400 },
  dcfBase: { ok: false, message: '参数不全' }, comps: { ok: false, note: '样本不足' },
  compTx: { ok: false, note: '' },
  scenarios: { pess: { scenario: { name: '悲观', gBp: 100 }, dcf: { ok: false }, waccBp: 1100 },
    base: { scenario: { name: '基准', gBp: 200 }, dcf: { ok: false }, waccBp: 1000 },
    opt: { scenario: { name: '乐观', gBp: 300 }, dcf: { ok: false }, waccBp: 900 } },
  adjustments: [], assumptions: ['按账目编制'], integrity: [], limitations: ['仅供参考'] })`;

test('零变化：无新股东时拆分逐股东对平、只读不落键、分红账户为零', () => {
  const g = newGame();
  const split = J(g, 'capopsEquitySplit(50000000000)');
  expect(split.available).toBe(true);
  expect(row(split, 'founder')).toMatchObject({ label: '创始人', shares: 7800000, pct: 78, perShareC: 5000, valueC: 39000000000, isNewHolder: false });
  expect(row(split, 'platform').valueC).toBe(5000000000);
  expect(row(split, 'investor').valueC).toBe(6000000000);
  expect(row(split, 'bondholder')).toMatchObject({ shares: 0, valueC: 0, isNewHolder: true });
  expect(split.remainderShares).toBe(0);
  expect(split.remainderC).toBe(0);
  expect(split.totalC).toBe(50000000000);
  expect(split.note).toContain('余项为零');
  const ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv).toEqual({ payableYuan: 0, paidYuan: 0, grossAccruedYuan: 0, taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] });
  expect(J(g, 'capopsNewHolderDividendPlan(100000000)')).toBeNull();
  expect(ev(g, 'capopsHTML()')).toContain('新股东分红账户');
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
  expect(cash(g)).toBe(50000000);
});

test('转股后拆分：新股东单列名称/份额/占比/每份价，合计对平不双计', () => {
  const g = newGame();
  const cv = convertBond(g);
  expect(cv.shares).toBe(83333);
  const split = J(g, 'capopsEquitySplit(50000000000)');
  const bh = row(split, 'bondholder');
  expect(bh.label).toBe('可转债转股股东');
  expect(bh.isNewHolder).toBe(true);
  expect(bh.shares).toBe(83333);
  expect(bh.pct).toBeGreaterThan(0.82);
  expect(bh.pct).toBeLessThan(0.83);
  expect(bh.perShareC).toBe(4959); // ¥5亿 ÷ 10,083,333 份
  expect(bh.valueC).toBeGreaterThan(410000000);
  expect(bh.valueC).toBeLessThan(420000000);
  expect(row(split, 'founder').shares).toBe(7800000);
  expect(split.remainderC).toBe(0);
  expect(split.totalShares).toBe(10083333);
  expect(split.totalC).toBe(50000000000); // 逐分对平
  const pctUnits = split.rows.reduce((a, r) => a + Math.round(r.pct * 10000), 0)
    + Math.round(split.remainderPct * 10000);
  expect(pctUnits).toBe(1000000);
  // 二期认购后同样单列为新股东
  J(g, 'GAME.mut.capops.setupEsop2({poolShares:100000})');
  J(g, `GAME.mut.capops.subscribeEsop2('张三', 10000)`);
  const split2 = J(g, 'capopsEquitySplit(50000000000)');
  expect(row(split2, 'esop2')).toMatchObject({ label: '员工持股计划二期', shares: 10000, isNewHolder: true });
  expect(row(split2, 'esop2').valueC).toBeGreaterThan(0);
  expect(split2.totalC).toBe(50000000000);
});

test('余项：登记占比没占满时只剩归属不到的部分并明示，不摊给别人', () => {
  const g = newGame();
  ev(g, `GAME.state.capital.equityStruct = { founderPct: 70, familyPct: 0,
    platformPct: 10, investorPct: 10, optionPoolPct: 0, employeePct: 0,
    regCapitalC: 1000000000, history: [] };`);
  const split = J(g, 'capopsEquitySplit(50000000000)');
  expect(row(split, 'founder')).toMatchObject({ shares: 7000000, pct: 70, valueC: 35000000000 });
  expect(split.remainderShares).toBe(1000000);
  expect(split.remainderPct).toBe(10);
  expect(split.remainderC).toBe(5000000000);
  expect(split.totalC).toBe(50000000000);
  expect(split.note).toContain('归属不到具体股东');
  expect(split.note).toContain('没有摊进');
});

test('持股账读不到：拆分标暂无不编数，报告不拿旧拆分冒充', () => {
  const g = newGameFull();
  convertBond(g);
  ev(g, 'GAME.state.capital = null;');
  const split = J(g, 'capopsEquitySplit(50000000000)');
  expect(split.available).toBe(false);
  expect(split.rows).toEqual([]);
  expect(split.totalC).toBeNull();
  expect(split.note).toContain('暂无');
  const html = ev(g, `valReportHTML(${REP})`);
  expect(html).toContain('股权拆分暂无');
  expect(html).not.toContain('可转债转股股东（新股东）');
});

test('估值报告：新股东单列一行，份额/占比/每份价/金额与合计齐全', () => {
  const g = newGameFull();
  convertBond(g);
  const html = ev(g, `valReportHTML(${REP})`);
  expect(html).toContain('可转债转股股东（新股东）');
  expect(html).toContain('83,333 份');
  expect(html).toContain('创始人');
  expect(html).toContain('员工持股平台');
  expect(html).toContain('早期投资人');
  expect(html).toContain('合计');
  expect(html).toContain('10,083,333 份');
  expect(html).toContain('新股东单列，合计与股权价值对平');
  expect(html).not.toContain('尚未归属到具体股东的部分');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(ev(g, 'typeof GAME.sel.capopsEquitySplit')).toBe('function');
});

test('分红单独账户：计提不划现金不混其他应付，支付真扣，总额不双计', () => {
  const g = newGameFull();
  convertBond(g);
  const before = cash(g);
  const r = J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`); // 分红 ¥100万
  expect(r.ok).toBe(true);
  expect(r.newHolderDividend.amountYuan).toBe(6611); // 0.8264% × ¥100万
  expect(r.newHolderDividend.holders[0]).toMatchObject({ key: 'bondholder', label: '可转债转股股东', amountYuan: 6611 });
  expect(r.othersPayableC).toBe(100000000 - r.founderGrossC - 826400);
  expect(ev(g, 'GAME.state.capital.payablesC')).toBe(r.othersPayableC);
  expect(cash(g)).toBe(before - 773554); // 现金只划创始人毛额，其余股东+新股东记应付留账（v2.93） // 计提税后那截现金先留公司，税款随分红划出（v2.58）
  let ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.payableYuan).toBe(6611);
  expect(ov.newHolderDiv.paidYuan).toBe(0);
  expect(ov.newHolderDiv.entries.map(e => e.kind)).toEqual(['计提']);
  expect(ov.newHolderDiv.entries[0].holders[0].amountYuan).toBe(6611);
  expect(ev(g, 'capopsHTML()')).toContain('支付新股东分红');

  const pay = J(g, 'GAME.mut.capops.payNewHolderDividend()');
  expect(pay).toMatchObject({ ok: true, paidYuan: 6611, shortfallYuan: 0, payableYuan: 0 });
  expect(cash(g)).toBe(before - 773554 - 6611); // 创始人毛额+新股东到手，其余应付仍留账 // 两段合计正好分红总额，不双扣
  ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.paidYuan).toBe(6611);
  expect(ov.newHolderDiv.entries.map(e => e.kind)).toEqual(['计提', '支付']);
  expect(J(g, 'GAME.mut.capops.payNewHolderDividend()').ok).toBe(false);
});

test('分红欠账：现金不够能付多少付多少、记欠账明示，日界重试付清不重复记账', () => {
  const g = newGameFull();
  convertBond(g);
  J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`);
  ev(g, 'GAME.state.money.cash = 1000;');
  const pay = J(g, 'GAME.mut.capops.payNewHolderDividend()');
  expect(pay).toMatchObject({ ok: true, paidYuan: 1000, shortfallYuan: 5611, payableYuan: 5611 });
  expect(pay.text).toContain('记欠账');
  expect(cash(g)).toBe(0);
  let ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.entries.map(e => e.kind)).toEqual(['计提', '支付', '欠账']);
  // 现金仍不够，日界重试不重复记欠账
  ev(g, 'GAME.state.time.day = 395; capopsV255Tick(395);');
  ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.entries.filter(e => e.kind === '欠账').length).toBe(1);
  expect(ov.newHolderDiv.payableYuan).toBe(5611);
  // 现金宽裕后日界自动付清
  ev(g, 'GAME.state.money.cash = 50000; GAME.state.time.day = 396; capopsV255Tick(396);');
  ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.payableYuan).toBe(0);
  expect(ov.newHolderDiv.paidYuan).toBe(6611);
  expect(cash(g)).toBe(50000 - 5611);
});

test('无新股东分红：创始人那份划现金、其他股东应付照旧、不落新账', () => {
  const g = newGameFull();
  const before = cash(g);
  const r = J(g, `capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })`); // ¥10万
  expect(r.ok).toBe(true);
  expect(r.newHolderDividend).toBeNull();
  expect(r.othersPayableC).toBe(2200000); // 平台10%+投资人12%
  expect(ev(g, 'GAME.state.capital.payablesC')).toBe(2200000);
  expect(cash(g)).toBe(before - 78000); // 只划创始人毛额（v2.93）
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
});

test('旧档可读：无新股东分红账户键时照常，补记转股后拆分与分红单列', () => {
  const g = newGameFull();
  ev(g, `GAME.state.capops = {
    bonds: [{ id: 'cb-1', principalYuan: 5000000, issueDay: 214, maturityDay: 1294,
      convPriceC: 6000, nextCouponDay: 394, status: '已转股', convertedShares: 83333 }],
    buybacks: [], treasuryShares: 0, treasuryCostYuan: 0, cancelledShares: 0,
    totalBoughtShares: 0, convertedShares: 83333, esop2: null,
    log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
  expect(ev(g, 'capopsRestore()')).toBe(true);
  const split = J(g, 'capopsEquitySplit(50000000000)');
  expect(row(split, 'bondholder').shares).toBe(83333);
  expect(split.totalC).toBe(50000000000);
  expect(J(g, 'capopsOverview()').newHolderDiv).toEqual({ payableYuan: 0, paidYuan: 0, grossAccruedYuan: 0, taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] });
  const r = J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`);
  expect(r.newHolderDividend.amountYuan).toBe(6611);
  expect(J(g, 'capopsOverview()').newHolderDiv.payableYuan).toBe(6611);
});

test('界面文案：新股东分红账户无禁词，信托与期权分红明示不重复', () => {
  const g = newGameFull();
  convertBond(g);
  J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`);
  const html = ev(g, 'capopsHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('新股东分红账户');
  expect(html).toContain('不混进其他股东应付');
  expect(html).toContain('员工持股信托与期权的分红不在这个账户里');
  expect(html).toContain('计提');
});
